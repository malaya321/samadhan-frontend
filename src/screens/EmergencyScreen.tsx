import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { apiClient } from '../services/api';
import { useA11y } from '../contexts/AccessibilityContext';
import { useTheme } from '../contexts/ThemeContext';
import { useAuthStore } from '../store/authStore';
import { Locality, useMasters } from '../hooks';

interface EmergencyTrackResponse {
  requestNumber: string;
  status: string;
  pickupAddress: string;
  etaMinutes?: number | null;
}

export const EmergencyScreen = ({ navigation }: { navigation: any }) => {
  const { theme } = useTheme();
  const { fs } = useA11y();
  const { profile } = useAuthStore();
  const { wards, loadLocalities } = useMasters();
  const [patientName, setPatientName] = useState(profile?.fullName ?? '');
  const [contactNumber, setContactNumber] = useState(profile?.mobile ?? '');
  const [emergencyType, setEmergencyType] = useState('Medical emergency');
  const [pickupAddress, setPickupAddress] = useState('');
  const [destinationHospital, setDestinationHospital] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<'Normal' | 'High' | 'Critical'>('High');
  const [wardId, setWardId] = useState<string>(profile?.wardId ? String(profile.wardId) : '');
  const [localityId, setLocalityId] = useState<string>(profile?.localityId ? String(profile.localityId) : '');
  const [localities, setLocalities] = useState<Locality[]>([]);
  const [trackingNumber, setTrackingNumber] = useState('');
  const [tracking, setTracking] = useState<EmergencyTrackResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [trackingLoading, setTrackingLoading] = useState(false);

  useEffect(() => {
    if (!wardId) {
      setLocalities([]);
      setLocalityId('');
      return;
    }

    loadLocalities(Number(wardId))
      .then((items) => {
        setLocalities(items);
        if (items.length > 0 && !items.some((item) => String(item.id) === localityId)) {
          setLocalityId(String(items[0].id));
        }
      })
      .catch(() => {
        setLocalities([]);
      });
  }, [loadLocalities, localityId, wardId]);

  const submitRequest = async () => {
    if (!patientName.trim() || !contactNumber.trim() || !pickupAddress.trim()) {
      Alert.alert('Required', 'Patient name, contact number, and pickup address are required.');
      return;
    }

    Alert.alert(
      'Confirm Emergency Request',
      'Please confirm that you want to send this emergency request now.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send Request',
          onPress: async () => {
            setSubmitting(true);
            try {
              const { data } = await apiClient.post('/emergency/requests', {
                patientName: patientName.trim(),
                contactNumber: contactNumber.trim(),
                emergencyType: emergencyType.trim(),
                priority,
                pickupAddress: pickupAddress.trim(),
                wardId: wardId ? Number(wardId) : null,
                localityId: localityId ? Number(localityId) : null,
                destinationHospital: destinationHospital.trim() || null,
                notes: notes.trim() || null,
              });

              Alert.alert('Emergency request created', `Request number: ${data.requestNumber}`);
              setTrackingNumber(data.requestNumber ?? '');
              setTracking({
                requestNumber: data.requestNumber,
                status: data.status,
                pickupAddress: pickupAddress.trim(),
                etaMinutes: null,
              });
            } catch (error: any) {
              Alert.alert('Error', error?.response?.data?.error || 'Emergency request could not be submitted.');
            } finally {
              setSubmitting(false);
            }
          }
        }
      ]
    );
  };

  const trackRequest = async () => {
    if (!trackingNumber.trim()) {
      Alert.alert('Required', 'Enter an emergency request number to track.');
      return;
    }

    setTrackingLoading(true);
    try {
      const { data } = await apiClient.get(`/emergency/track/${encodeURIComponent(trackingNumber.trim())}`);
      setTracking({
        requestNumber: data.requestNumber,
        status: data.status,
        pickupAddress: data.pickupAddress,
        etaMinutes: data.etaMinutes,
      });
    } catch (error: any) {
      Alert.alert('Not found', error?.response?.data?.error || 'Emergency request not found.');
    } finally {
      setTrackingLoading(false);
    }
  };

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    header: {
      backgroundColor: theme.danger,
      paddingTop: 52,
      paddingBottom: 20,
      paddingHorizontal: 20,
    },
    backButton: {
      alignSelf: 'flex-start',
      backgroundColor: 'rgba(255,255,255,0.16)',
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    backLabel: { color: '#fff', fontSize: fs(13), fontWeight: '700' },
    title: { color: '#fff', fontSize: fs(22), fontWeight: '800', marginTop: 14 },
    subtitle: { color: 'rgba(255,255,255,0.82)', fontSize: fs(13), marginTop: 4 },
    content: { padding: 16, paddingBottom: 40 },
    card: {
      backgroundColor: theme.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 16,
      marginBottom: 14,
    },
    cardTitle: { color: theme.text, fontSize: fs(16), fontWeight: '700', marginBottom: 10 },
    label: { color: theme.textSecondary, fontSize: fs(12), marginBottom: 6, fontWeight: '600' },
    input: {
      backgroundColor: theme.inputBg,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 12,
      color: theme.text,
      paddingHorizontal: 14,
      paddingVertical: 12,
      marginBottom: 12,
      fontSize: fs(14),
    },
    textArea: { minHeight: 100, textAlignVertical: 'top' as const },
    chipRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
    chip: {
      flex: 1,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.border,
      paddingVertical: 10,
      alignItems: 'center',
      backgroundColor: theme.inputBg,
    },
    chipActive: { backgroundColor: theme.danger, borderColor: theme.danger },
    chipLabel: { color: theme.text, fontSize: fs(12), fontWeight: '700' },
    chipLabelActive: { color: '#fff' },
    selectorCard: {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.inputBg,
      padding: 12,
      marginBottom: 12,
    },
    selectorValue: { color: theme.text, fontSize: fs(13), fontWeight: '700' },
    selectorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
    selectorChip: {
      borderRadius: 999,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.background,
      paddingHorizontal: 10,
      paddingVertical: 8,
    },
    selectorChipActive: { borderColor: theme.primary, backgroundColor: `${theme.primary}18` },
    selectorChipLabel: { color: theme.text, fontSize: fs(12), fontWeight: '700' },
    selectorChipLabelActive: { color: theme.primary },
    primaryButton: {
      backgroundColor: theme.danger,
      borderRadius: 12,
      paddingVertical: 14,
      alignItems: 'center',
    },
    buttonLabel: { color: '#fff', fontSize: fs(15), fontWeight: '800' },
    infoLabel: { color: theme.textSecondary, fontSize: fs(12), marginTop: 4 },
    infoValue: { color: theme.text, fontSize: fs(14), fontWeight: '700', marginTop: 2 },
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backLabel}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Emergency Support</Text>
        <Text style={styles.subtitle}>Request emergency transport and track live dispatch from the Samadhan citizen app.</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Request emergency vehicle</Text>
          <Text style={styles.label}>Patient Name</Text>
          <TextInput style={styles.input} value={patientName} onChangeText={setPatientName} />

          <Text style={styles.label}>Contact Number</Text>
          <TextInput
            style={styles.input}
            value={contactNumber}
            onChangeText={setContactNumber}
            keyboardType="phone-pad"
            maxLength={10}
          />

          <Text style={styles.label}>Emergency Type</Text>
          <TextInput style={styles.input} value={emergencyType} onChangeText={setEmergencyType} />

          <Text style={styles.label}>Priority</Text>
          <View style={styles.chipRow}>
            {(['Normal', 'High', 'Critical'] as const).map((item) => {
              const isActive = priority === item;
              return (
                <TouchableOpacity
                  key={item}
                  style={[styles.chip, isActive && styles.chipActive]}
                  onPress={() => setPriority(item)}
                >
                  <Text style={[styles.chipLabel, isActive && styles.chipLabelActive]}>{item}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.selectorCard}>
            <Text style={styles.label}>Ward</Text>
            <Text style={styles.selectorValue}>
              {wards.find((item) => String(item.id) === wardId)?.wardNameEn || 'Choose ward'}
            </Text>
            <View style={styles.selectorRow}>
              {wards.slice(0, 8).map((item) => {
                const isActive = wardId === String(item.id);
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[styles.selectorChip, isActive && styles.selectorChipActive]}
                    onPress={() => setWardId(String(item.id))}
                  >
                    <Text style={[styles.selectorChipLabel, isActive && styles.selectorChipLabelActive]}>
                      {item.wardNumber}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {localities.length > 0 && (
            <View style={styles.selectorCard}>
              <Text style={styles.label}>Locality</Text>
              <Text style={styles.selectorValue}>
                {localities.find((item) => String(item.id) === localityId)?.localityNameEn || 'Choose locality'}
              </Text>
              <View style={styles.selectorRow}>
                {localities.slice(0, 8).map((item) => {
                  const isActive = localityId === String(item.id);
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[styles.selectorChip, isActive && styles.selectorChipActive]}
                      onPress={() => setLocalityId(String(item.id))}
                    >
                      <Text style={[styles.selectorChipLabel, isActive && styles.selectorChipLabelActive]}>
                        {item.localityNameEn}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          <Text style={styles.label}>Pickup Address</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={pickupAddress}
            onChangeText={setPickupAddress}
            multiline
          />

          <Text style={styles.label}>Destination Hospital</Text>
          <TextInput style={styles.input} value={destinationHospital} onChangeText={setDestinationHospital} />

          <Text style={styles.label}>Notes</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={notes}
            onChangeText={setNotes}
            multiline
          />

          <TouchableOpacity style={styles.primaryButton} onPress={submitRequest} disabled={submitting}>
            {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonLabel}>Request Emergency Vehicle</Text>}
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Track emergency request</Text>
          <Text style={styles.label}>Request Number</Text>
          <TextInput
            style={styles.input}
            value={trackingNumber}
            onChangeText={setTrackingNumber}
            placeholder="EMG-240317-0001"
            placeholderTextColor={theme.textSecondary}
          />
          <TouchableOpacity style={styles.primaryButton} onPress={trackRequest} disabled={trackingLoading}>
            {trackingLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonLabel}>Track Request</Text>}
          </TouchableOpacity>

          {tracking && (
            <View style={{ marginTop: 14 }}>
              <Text style={styles.infoLabel}>Current Status</Text>
              <Text style={styles.infoValue}>{tracking.status}</Text>
              <Text style={styles.infoLabel}>Pickup Address</Text>
              <Text style={styles.infoValue}>{tracking.pickupAddress}</Text>
              <Text style={styles.infoLabel}>ETA</Text>
              <Text style={styles.infoValue}>{tracking.etaMinutes ? `${tracking.etaMinutes} minutes` : 'Awaiting dispatch'}</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

export default EmergencyScreen;
