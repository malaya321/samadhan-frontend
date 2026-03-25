import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Text, TouchableOpacity, View } from 'react-native';
import CameraKitCameraScreen from 'react-native-camera-kit';
import { request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import { useTheme } from '../contexts/ThemeContext';
import { useI18n } from '../i18n';
import { useA11y } from '../contexts/AccessibilityContext';
import { apiClient } from '../services/api';

export const QRScanScreen = ({ navigation }: { navigation: any }) => {
  const { theme } = useTheme();
  const { t } = useI18n();
  const { fs } = useA11y();

  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [scanned, setScanned] = useState(false);

  const requestCameraPermission = useCallback(async () => {
    try {
      const permission =
        Platform.OS === 'ios' ? PERMISSIONS.IOS.CAMERA : PERMISSIONS.ANDROID.CAMERA;
      const result = await request(permission);
      const granted = result === RESULTS.GRANTED || result === RESULTS.LIMITED;
      setHasPermission(granted);
    } catch {
      setHasPermission(false);
    }
  }, []);

  useEffect(() => {
    requestCameraPermission();
  }, [requestCameraPermission]);

  const handleScan = async (value: string) => {
    if (scanned || !value) return;
    setScanned(true);
    const match = value.match(/SMD-\d{4}-\d{5}/);
    if (!match) {
      Alert.alert('Invalid QR', 'This QR code is not a valid Samadhan complaint number.', [
        { text: 'Scan Again', onPress: () => setScanned(false) },
      ]);
      return;
    }

    try {
      const { data: res } = await apiClient.get(`/complaints/track/${match[0]}`);
      navigation.navigate('ComplaintDetail', { complaint: res.data, fromQR: true });
    } catch {
      Alert.alert('Not Found', `Complaint ${match[0]} not found`, [
        { text: 'Scan Again', onPress: () => setScanned(false) },
      ]);
    }
  };

  const handleCameraRead = ({ nativeEvent }: { nativeEvent?: { codeStringValue?: string } }) => {
    const value = nativeEvent?.codeStringValue;
    if (!value) return;
    handleScan(value).catch(() => setScanned(false));
  };

  if (hasPermission === null) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.background }}>
        <ActivityIndicator color={theme.primary} size="large" />
      </View>
    );
  }

  if (!hasPermission) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: theme.background }}>
        <Text style={{ fontSize: fs(16), color: theme.text, textAlign: 'center' }}>
          Camera permission required to scan QR codes
        </Text>
        <TouchableOpacity
          style={{ marginTop: 16, backgroundColor: theme.primary, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 12 }}
          onPress={() => requestCameraPermission()}
        >
          <Text style={{ color: '#fff', fontSize: fs(15), fontWeight: '700' }}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <CameraKitCameraScreen
        style={{ flex: 1 }}
        scanBarcode={true}
        laserColor={theme.primary}
        frameColor="#fff"
        onReadCode={scanned ? undefined : handleCameraRead}
        showFrame={false}
      />

      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <View style={{ width: 260, height: 260, borderRadius: 16, borderWidth: 3, borderColor: theme.primary }}>
          {[
            { top: -2, left: -2, borderTopWidth: 6, borderLeftWidth: 6 },
            { top: -2, right: -2, borderTopWidth: 6, borderRightWidth: 6 },
            { bottom: -2, left: -2, borderBottomWidth: 6, borderLeftWidth: 6 },
            { bottom: -2, right: -2, borderBottomWidth: 6, borderRightWidth: 6 },
          ].map((corner, index) => (
            <View
              key={index}
              style={[{ position: 'absolute', width: 40, height: 40, borderColor: theme.primary, borderRadius: 4 }, corner]}
            />
          ))}
        </View>
        <Text style={{ color: '#fff', marginTop: 24, fontSize: fs(15), textAlign: 'center' }}>
          {'Point camera at complaint QR code\n(Format: SMD-YYYY-NNNNN)'}
        </Text>
        {scanned && (
          <TouchableOpacity
            style={{ marginTop: 20, backgroundColor: theme.primary, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 12 }}
            onPress={() => setScanned(false)}
          >
            <Text style={{ color: '#fff', fontSize: fs(15), fontWeight: '700' }}>Scan Again</Text>
          </TouchableOpacity>
        )}
      </View>

      <TouchableOpacity
        style={{ position: 'absolute', top: 52, left: 16, backgroundColor: 'rgba(0,0,0,.5)', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10 }}
        onPress={() => navigation.goBack()}
      >
        <Text style={{ color: '#fff', fontSize: fs(16) }}>{'< Back'}</Text>
      </TouchableOpacity>
    </View>
  );
};

export default QRScanScreen;
