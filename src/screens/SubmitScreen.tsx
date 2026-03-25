import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import { launchCamera, launchImageLibrary, type ImageLibraryOptions, type CameraOptions, type ImagePickerResponse } from 'react-native-image-picker';
import Geolocation from '@react-native-community/geolocation';
import { useA11y } from '../contexts/AccessibilityContext';
import { useTheme } from '../contexts/ThemeContext';
import { useI18n } from '../i18n';
import { saveOfflineComplaint } from '../services/OfflineQueue';
import { apiClient } from '../services/api';
import { extractValidationErrors, getErrorMessage } from '../utils/errorValidation';

Geolocation.setRNConfiguration({
  skipPermissionRequests: true,
  authorizationLevel: 'whenInUse',
});

const { width } = Dimensions.get('window');

interface WardOption {
  id: number;
  wardNameEn: string;
}

interface LocalityOption {
  id: number;
  localityNameEn: string;
}

interface CategoryOption {
  id: number;
  nameEn: string;
  iconEmoji?: string;
}

type EvidenceFile = {
  uri: string;
  type: string;
  name: string;
  kind: 'photo' | 'video';
};

export const SubmitScreen = ({ navigation }: { navigation: any }) => {
  const { theme } = useTheme();
  const { t } = useI18n();
  const { fs } = useA11y();

  const [wardId, setWardId] = useState<number | null>(null);
  const [localityId, setLocalityId] = useState<number | null>(null);
  const [wards, setWards] = useState<WardOption[]>([]);
  const [localities, setLocalities] = useState<LocalityOption[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [issueType, setIssueType] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [gps, setGps] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [attachments, setAttachments] = useState<EvidenceFile[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([apiClient.get('/masters/wards'), apiClient.get('/masters/categories')])
      .then(([wardsRes, categoriesRes]) => {
        setWards((wardsRes.data?.data || wardsRes.data || []) as WardOption[]);
        setCategories((categoriesRes.data?.data || categoriesRes.data || []) as CategoryOption[]);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!wardId) {
      setLocalities([]);
      return;
    }

    apiClient.get(`/masters/localities?wardId=${wardId}`)
      .then((response) => setLocalities((response.data?.data || response.data || []) as LocalityOption[]))
      .catch(() => setLocalities([]));
  }, [wardId]);

  const styles = makeStyles(theme, fs);

  const addAssets = (assets: NonNullable<ImagePickerResponse['assets']>, actionLabel: string) => {
    const nextItems = assets
      .map((asset) => ({
        ...asset,
        mime: asset.mimeType ?? asset.type,
      }))
      .filter((asset) => asset.uri && asset.mime && /^(image|video)\//i.test(asset.mime))
      .filter((asset) => !asset.fileSize || asset.fileSize <= 10 * 1024 * 1024)
      .map((asset): EvidenceFile => ({
        uri: asset.uri!,
        type: asset.mime!,
        name: asset.fileName || `evidence_${Date.now()}`,
        kind: asset.mime!.startsWith('video/') ? 'video' : 'photo',
      }));

    if (nextItems.length === 0) {
      Alert.alert('Unsupported File', 'Please select image or video files up to 10MB each.');
      return;
    }

    setAttachments((previous) => [...previous, ...nextItems].slice(0, 5));
    Alert.alert('Evidence Added', `${nextItems.length} ${actionLabel} file(s) ready to submit.`);
  };

  const requestPermission = async (permission: string) => {
    const result = await request(permission);
    return result === RESULTS.GRANTED || result === RESULTS.LIMITED;
  };

  const pickPhoto = async () => {
    const permission =
      Platform.OS === 'ios' ? PERMISSIONS.IOS.CAMERA : PERMISSIONS.ANDROID.CAMERA;
    if (!(await requestPermission(permission))) {
      Alert.alert('Permission Needed', 'Camera permission is required to capture a photo.');
      return;
    }

    const options: CameraOptions = {
      mediaType: 'photo',
      quality: 0.8,
    };
    const response = await launchCamera(options);
    if (response.assets?.length) {
      addAssets(response.assets, 'photo');
    }
  };

  const recordVideo = async () => {
    const permission =
      Platform.OS === 'ios' ? PERMISSIONS.IOS.CAMERA : PERMISSIONS.ANDROID.CAMERA;
    if (!(await requestPermission(permission))) {
      Alert.alert('Permission Needed', 'Camera permission is required to record a video.');
      return;
    }

    const options: CameraOptions = {
      mediaType: 'video',
      videoQuality: 'high',
      durationLimit: 120,
    };
    const response = await launchCamera(options);
    if (response.assets?.length) {
      addAssets(response.assets, 'video');
    }
  };

  const pickMedia = async () => {
    const permission = Platform.OS === 'ios'
      ? PERMISSIONS.IOS.PHOTO_LIBRARY
      : Platform.Version >= 33
        ? PERMISSIONS.ANDROID.READ_MEDIA_IMAGES
        : PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE;

    if (!(await requestPermission(permission))) {
      Alert.alert('Permission Needed', 'Media library permission is required to attach evidence.');
      return;
    }

    const options: ImageLibraryOptions = {
      mediaType: 'mixed',
      selectionLimit: Math.max(1, 5 - attachments.length),
      quality: 0.8,
    };
    const response = await launchImageLibrary(options);
    if (response.assets?.length) {
      addAssets(response.assets, 'media');
    }
  };

  const captureGps = async () => {
    setGpsLoading(true);
    try {
      const permission = Platform.OS === 'ios'
        ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE
        : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;
      if (!(await requestPermission(permission))) {
        Alert.alert('Permission Needed', 'Location permission is required.');
        return;
      }

      if (Platform.OS === 'ios') {
        await Geolocation.requestAuthorization('whenInUse');
      }

      const fetchPosition = (highAccuracy: boolean, timeout: number) =>
        new Promise<{ coords: { latitude: number; longitude: number } }>((resolve, reject) => {
          Geolocation.getCurrentPosition(
            resolve,
            reject,
            {
              enableHighAccuracy: highAccuracy,
              timeout,
              maximumAge: 15000,
            },
          );
        });

      let position;
      try {
        position = await fetchPosition(true, 25000);
      } catch (firstError) {
        console.warn('High accuracy location failed, retrying with low accuracy', firstError);
        position = await fetchPosition(false, 45000);
      }
      setGps({
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      });
      Alert.alert('Location Captured', 'Current GPS location added successfully.');
    } catch (error) {
      console.warn('captureGps error', error);
      Alert.alert('GPS Error', 'Unable to capture your current location.');
    } finally {
      setGpsLoading(false);
    }
  };

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (!wardId) nextErrors.wardId = 'Ward is required.';
    if (!localityId) nextErrors.localityId = 'Locality is required.';
    if (!categoryId) nextErrors.categoryId = 'Category is required.';
    if (!gps) nextErrors.gps = 'GPS location is required.';
    if (issueType.trim().length < 3) nextErrors.issueType = 'Issue type must be at least 3 characters.';
    if (description.trim().length < 20) nextErrors.description = 'Description must be at least 20 characters.';
    if (attachments.length === 0) nextErrors.attachments = 'At least 1 image or video evidence file is required.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    Alert.alert(
      'Confirm Complaint Submission',
      'Please confirm that you want to submit this complaint now.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Submit',
          onPress: async () => {
            setSubmitting(true);
            const payload = {
              categoryId,
              issueType: issueType.trim(),
              description: description.trim(),
              wardId,
              localityId,
              address: address.trim(),
              latitude: gps?.lat,
              longitude: gps?.lng,
              isAnonymous,
            };

            try {
              const netState = await NetInfo.fetch();
              if (!netState.isConnected) {
                await saveOfflineComplaint(`LOCAL_${Date.now()}`, payload, attachments);
                Alert.alert('Saved Offline', 'The complaint has been queued and will sync when connectivity returns.');
                navigation.navigate('MyCases');
                return;
              }

              const response = await apiClient.post('/complaints', payload);
              const complaintId = response.data?.complaintId || response.data?.id;
              if (!complaintId) throw new Error('Complaint creation failed.');

              for (const item of attachments) {
                const formData = new FormData();
                formData.append('file', { uri: item.uri, name: item.name, type: item.type } as never);
                await apiClient.post(`/complaints/${complaintId}/attachments`, formData, {
                  headers: { 'Content-Type': 'multipart/form-data' },
                });
              }

              Alert.alert('Success', `Complaint #${response.data?.complaintNumber || complaintId} submitted successfully.`, [
                { text: 'View Cases', onPress: () => navigation.navigate('MyCases') },
                { text: 'OK', onPress: () => navigation.goBack() },
              ]);
            } catch (error: unknown) {
              const validationErrors = extractValidationErrors(error);
              setErrors((previous) => ({ ...previous, ...validationErrors }));
              Alert.alert('Error', validationErrors.general || getErrorMessage(error, t.common.error));
            } finally {
              setSubmitting(false);
            }
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>{'<'}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Submit Complaint</Text>
        <View style={{ width: 40 }} />
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={styles.scroll} contentContainerStyle={{ paddingBottom: 32 }}>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Complaint Submission</Text>
            <Text style={styles.label}>Ward</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {wards.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.chip, wardId === item.id && styles.chipActive]}
                  onPress={() => {
                    setWardId(item.id);
                    setLocalityId(null);
                    Alert.alert('Ward Selected', `${item.wardNameEn} selected.`);
                  }}
                >
                  <Text style={[styles.chipText, wardId === item.id && styles.chipTextActive]}>{item.wardNameEn}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            {errors.wardId ? <Text style={styles.error}>{errors.wardId}</Text> : null}

            <Text style={styles.label}>Locality</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {localities.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.chip, localityId === item.id && styles.chipActive]}
                  onPress={() => {
                    setLocalityId(item.id);
                    Alert.alert('Locality Selected', `${item.localityNameEn} selected.`);
                  }}
                >
                  <Text style={[styles.chipText, localityId === item.id && styles.chipTextActive]}>{item.localityNameEn}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            {errors.localityId ? <Text style={styles.error}>{errors.localityId}</Text> : null}

            <Text style={styles.label}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {categories.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.chip, categoryId === item.id && styles.chipActive]}
                  onPress={() => {
                    setCategoryId(item.id);
                    Alert.alert('Category Selected', `${item.nameEn} selected.`);
                  }}
                >
                  <Text style={[styles.chipText, categoryId === item.id && styles.chipTextActive]}>
                    {item.iconEmoji ? `${item.iconEmoji} ` : ''}{item.nameEn}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            {errors.categoryId ? <Text style={styles.error}>{errors.categoryId}</Text> : null}

            <Text style={styles.label}>Issue Type</Text>
            <TextInput
              style={styles.input}
              value={issueType}
              onChangeText={setIssueType}
              placeholder="Issue type"
              placeholderTextColor={theme.textSecondary}
            />
            {errors.issueType ? <Text style={styles.error}>{errors.issueType}</Text> : null}

            <Text style={styles.label}>Detailed Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              placeholder="Describe the issue in detail"
              placeholderTextColor={theme.textSecondary}
              multiline
              numberOfLines={5}
            />
            {errors.description ? <Text style={styles.error}>{errors.description}</Text> : null}

            <Text style={styles.label}>Address (Optional)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={address}
              onChangeText={setAddress}
              placeholder="Address"
              placeholderTextColor={theme.textSecondary}
              multiline
              numberOfLines={3}
            />

            <View style={styles.switchRow}>
              <Text style={styles.label}>Submit Anonymously</Text>
              <Switch
                value={isAnonymous}
                onValueChange={(value) => {
                  setIsAnonymous(value);
                  Alert.alert('Preference Updated', `Anonymous submission ${value ? 'enabled' : 'disabled'}.`);
                }}
                trackColor={{ false: '#767577', true: theme.primary }}
                thumbColor="#fff"
              />
            </View>

            <Text style={styles.label}>GPS Location</Text>
            <TouchableOpacity style={styles.actionBtn} onPress={() => captureGps().catch(() => {})} disabled={gpsLoading}>
              {gpsLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.actionBtnText}>
                  {gps ? `${gps.lat.toFixed(6)}, ${gps.lng.toFixed(6)}` : 'Capture Current Location'}
                </Text>
              )}
            </TouchableOpacity>
            {errors.gps ? <Text style={styles.error}>{errors.gps}</Text> : null}

            <Text style={styles.label}>Evidence Files</Text>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.mediaBtn} onPress={() => pickPhoto().catch(() => {})}>
                <Text style={styles.mediaBtnText}>Take Photo</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.mediaBtn} onPress={() => recordVideo().catch(() => {})}>
                <Text style={styles.mediaBtnText}>Record Video</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.mediaBtn} onPress={() => pickMedia().catch(() => {})}>
                <Text style={styles.mediaBtnText}>Choose Media</Text>
              </TouchableOpacity>
            </View>
            {errors.attachments ? <Text style={styles.error}>{errors.attachments}</Text> : null}

            <View style={styles.previewGrid}>
              {attachments.map((item, index) => (
                <View key={`${item.uri}_${index}`} style={styles.previewCard}>
                  {item.kind === 'photo' ? (
                    <Image source={{ uri: item.uri }} style={styles.previewImage} />
                  ) : (
                    <View style={styles.fileBox}>
                      <Text style={styles.fileType}>{item.kind.toUpperCase()}</Text>
                      <Text style={styles.fileName} numberOfLines={3}>{item.name}</Text>
                    </View>
                  )}
                  <TouchableOpacity
                    style={styles.removeBtn}
                    onPress={() => {
                      setAttachments((previous) => previous.filter((_, currentIndex) => currentIndex !== index));
                      Alert.alert('Removed', 'Evidence file removed from this complaint.');
                    }}
                  >
                    <Text style={styles.removeText}>x</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>

            <TouchableOpacity style={[styles.submitBtn, submitting && styles.disabledBtn]} onPress={handleSubmit} disabled={submitting}>
              {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Submit Complaint</Text>}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const makeStyles = (theme: any, fs: (value: number) => number) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: Platform.OS === 'ios' ? 48 : 16, paddingBottom: 12, backgroundColor: theme.primary, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  backBtn: { padding: 8 },
  backText: { fontSize: fs(24), color: '#fff' },
  headerTitle: { fontSize: fs(18), fontWeight: '700', color: '#fff' },
  scroll: { flex: 1 },
  card: { backgroundColor: theme.surface, margin: 16, padding: 16, borderRadius: 16, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8 },
  sectionTitle: { fontSize: fs(18), fontWeight: '700', color: theme.primary, marginBottom: 16 },
  label: { fontSize: fs(14), fontWeight: '600', color: theme.text, marginTop: 14, marginBottom: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, backgroundColor: theme.inputBg || '#f5f5f5', borderRadius: 20, marginRight: 8, borderWidth: 1, borderColor: theme.border || '#e0e0e0' },
  chipActive: { backgroundColor: theme.primary, borderColor: theme.primary },
  chipText: { fontSize: fs(13), color: theme.text },
  chipTextActive: { color: '#fff', fontWeight: '700' },
  input: { backgroundColor: theme.inputBg || '#f5f5f5', borderRadius: 12, padding: 12, fontSize: fs(14), color: theme.text, borderWidth: 1, borderColor: theme.border || '#e0e0e0' },
  textArea: { minHeight: 80, textAlignVertical: 'top' as const },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  actionBtn: { backgroundColor: theme.primary, borderRadius: 12, padding: 14, alignItems: 'center', marginTop: 4 },
  actionBtnText: { color: '#fff', fontSize: fs(14), fontWeight: '700' },
  actionsRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  mediaBtn: { flex: 1, backgroundColor: theme.primary, borderRadius: 12, padding: 12, alignItems: 'center' },
  mediaBtnText: { color: '#fff', fontSize: fs(12), fontWeight: '700', textAlign: 'center' },
  previewGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 },
  previewCard: { width: (width - 72) / 3, height: (width - 72) / 3, borderRadius: 10, overflow: 'hidden', position: 'relative', marginRight: 8, marginBottom: 8, backgroundColor: theme.inputBg || '#f5f5f5', borderWidth: 1, borderColor: theme.border || '#e0e0e0' },
  previewImage: { width: '100%', height: '100%' },
  fileBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 8 },
  fileType: { fontSize: fs(12), fontWeight: '800', color: theme.primary, marginBottom: 6 },
  fileName: { fontSize: fs(11), color: theme.text, textAlign: 'center' },
  removeBtn: { position: 'absolute', top: 5, right: 5, backgroundColor: 'rgba(0,0,0,0.55)', width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  removeText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  submitBtn: { backgroundColor: '#138808', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 16 },
  submitBtnText: { color: '#fff', fontSize: fs(16), fontWeight: '700' },
  disabledBtn: { opacity: 0.6 },
  error: { color: '#C62828', fontSize: fs(12), marginTop: 4 },
});

export default SubmitScreen;
