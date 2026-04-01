// src/screens/SubmitScreen.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Linking,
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
import Ionicons from 'react-native-vector-icons/Ionicons';
import CustomAlert, { CustomAlertProps } from '../components/CustomAlert';
import { getVideoMetaData, Video } from 'react-native-compressor';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

Geolocation.setRNConfiguration({
  skipPermissionRequests: true,
  authorizationLevel: 'whenInUse',
});

const ministerImage = require('../../assets/icon/ministerimage.png');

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

type AlertPayload = Omit<CustomAlertProps, 'visible' | 'onClose'> & {
  onClose?: () => void;
};

const MAX_EVIDENCE_FILE_SIZE = 50 * 1024 * 1024;

const bytesToMegabytes = (bytes?: number) =>
  bytes != null ? `${(bytes / (1024 * 1024)).toFixed(2)} MB` : 'unknown size';

const parseNumberValue = (value: unknown) => {
  if (value === null || value === undefined) return undefined;
  const numeric = typeof value === 'string' ? Number(value) : Number(value);
  return Number.isFinite(numeric) ? numeric : undefined;
};

const getEvidenceFileName = (
  asset: { fileName?: string | null; mime?: string | null },
  kind: EvidenceFile['kind'],
) => {
  if (asset.fileName?.trim()) return asset.fileName;

  const parsedExt = asset.mime?.split('/')[1]?.split(';')[0];
  const fallbackExt = kind === 'video' ? 'mp4' : 'jpg';
  const extension = parsedExt || fallbackExt;
  const uniqueSuffix = `${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
  return `evidence_${kind}_${uniqueSuffix}.${extension}`;
};

export const SubmitScreen = ({ navigation }: { navigation: any }) => {
  const { theme } = useTheme();
  const { t } = useI18n();
  const { fs } = useA11y();
  const insets = useSafeAreaInsets();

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
  const [attachmentWarning, setAttachmentWarning] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgressValue, setUploadProgressValue] = useState(0);
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertPayload, setAlertPayload] = useState<AlertPayload | null>(null);
  const progressAnim = useRef(new Animated.Value(0)).current;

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

  const closeAlert = () => {
    setAlertVisible(false);
  };

  const handleAlertClose = () => {
    alertPayload?.onClose?.();
    closeAlert();
  };

  const showAlert = (payload: AlertPayload) => {
    setAlertPayload(payload);
    setAlertVisible(true);
  };

  const showOversizedAlert = (label: string) => {
    showAlert({
      type: 'warning',
      title: 'File Too Large',
      message: `${label} must be 50 MB or smaller.`,
      confirmText: 'OK',
    });
  };

  const animateProgress = (value: number) => {
    Animated.timing(progressAnim, {
      toValue: value,
      duration: 400,
      useNativeDriver: false,
    }).start();
  };

  const styles = makeStyles(theme, fs, insets);
  const renderLabel = (text: string, icon: string) => (
    <View style={styles.labelRow}>
      <Ionicons name={icon} size={16} color={theme.primary} />
      <Text style={styles.labelText}>{text}</Text>
    </View>
  );
  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  const resetForm = () => {
    setWardId(null);
    setLocalityId(null);
    setLocalities([]);
    setCategoryId(null);
    setIssueType('');
    setDescription('');
    setAddress('');
    setIsAnonymous(false);
    setGps(null);
    setAttachments([]);
    setErrors({});
    setAttachmentWarning(null);
  };

  const addAssets = async (assets: NonNullable<ImagePickerResponse['assets']>, actionLabel: string) => {
    const normalized = await Promise.all(
      assets.map(async (asset) => {
        const mime = asset.mimeType ?? asset.type;
        if (!mime || !asset.uri || !/^(image|video)\//i.test(mime)) {
          return null;
        }
        const kind: EvidenceFile['kind'] = mime.startsWith('video/') ? 'video' : 'photo';
        let uri = asset.uri!;
        let finalSize = asset.fileSize;

        if (kind === 'video') {
          console.log('Compressing video, original size:', bytesToMegabytes(asset.fileSize));
          try {
            uri = await Video.compress(asset.uri!, {
              compressionMethod: 'auto',
              quality: 0.7,
            });
          } catch (compressionError) {
            console.warn('Video compression failed', compressionError);
          }

          try {
            const metadata = await getVideoMetaData(uri);
            const metadataSize = parseNumberValue(metadata?.size);
            if (metadataSize) {
              finalSize = metadataSize;
            }
          } catch (metadataError) {
            console.warn('Unable to read compressed video metadata', metadataError);
          }

          console.log('Compressing video, compressed size:', bytesToMegabytes(finalSize));
        }

        const sizeForEntry = finalSize ?? asset.fileSize;
        if (kind === 'video' && sizeForEntry && sizeForEntry > MAX_EVIDENCE_FILE_SIZE) {
          showOversizedAlert('Video');
          return null;
        }

        return { file: asset, mime, kind, uri, size: sizeForEntry };
      }),
    );

    const nextItems = normalized
      .filter(
        (entry): entry is {
          file: typeof assets[number];
          mime: string;
          kind: EvidenceFile['kind'];
          uri: string;
          size?: number;
        } => Boolean(entry),
      )
      .filter((entry) => {
        const actualSize = entry.size ?? entry.file.fileSize;
        return !actualSize || actualSize <= MAX_EVIDENCE_FILE_SIZE;
      })
      .map((entry): EvidenceFile => ({
        uri: entry.uri,
        type: entry.mime,
        name: getEvidenceFileName(entry.file, entry.kind),
        kind: entry.kind,
      }));

    if (nextItems.length === 0) {
      setAttachmentWarning('Each evidence file must be an image/video and 50MB or smaller.');
      return;
    }

    let nextWarning: string | null = null;
    setAttachments((previous) => {
      if (previous.length >= 5) {
        nextWarning = 'Maximum of 5 attachments reached.';
        return previous;
      }

      const availableSlots = 5 - previous.length;
      const toAdd = nextItems.slice(0, availableSlots);
      if (toAdd.length === 0) {
        nextWarning = 'Maximum of 5 attachments reached.';
        return previous;
      }

      const newList = [...previous, ...toAdd];
      nextWarning =
        toAdd.length < nextItems.length
          ? 'Only 5 attachments are allowed; extra files were skipped.'
          : null;

      return newList;
    });

    setAttachmentWarning(nextWarning);
  };

const requestPermission = async (permission: string) => {
  const result = await request(permission);
  return result === RESULTS.GRANTED || result === RESULTS.LIMITED;
};

const showLocationSettingsAlert = () => {
  Alert.alert(
    'Location Permission',
    'Please enable location access from Settings so we can capture your current position.',
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Open Settings',
        onPress: () => Linking.openSettings().catch(() => {}),
      },
    ],
  );
};

const requestLocationPermission = async () => {
  const permission = Platform.OS === 'ios'
    ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE
    : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;

  const status = await request(permission);
  if (status === RESULTS.BLOCKED) {
    showLocationSettingsAlert();
    return false;
  }

  if (status === RESULTS.DENIED || status === RESULTS.UNAVAILABLE) {
    Alert.alert('Permission Needed', 'Location permission is required.');
    return false;
  }

  return status === RESULTS.GRANTED || status === RESULTS.LIMITED;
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
      saveToPhotos: false,
    };
    const response = await launchCamera(options);
    if (response.assets?.length) {
      await addAssets(response.assets, 'photo');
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
      saveToPhotos: false,
    };
    const response = await launchCamera(options);
    if (response.assets?.length) {
      await addAssets(response.assets, 'video');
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
      await addAssets(response.assets, 'media');
    }
  };

  const captureGps = async () => {
    setGpsLoading(true);
    try {
    if (!(await requestLocationPermission())) {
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
    } catch (error) {
      console.warn('captureGps error', error);
    if ((error as any)?.code === 1) {
      showLocationSettingsAlert();
    } else {
      Alert.alert('GPS Error', 'Unable to capture your current location.');
    }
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

  const createFileFormData = (file: EvidenceFile): FormData => {
    const formData = new FormData();
    
    const fileObject = {
      uri: file.uri,
      type: file.type,
      name: file.name,
    };
    
    formData.append('file', fileObject as any);
    formData.append('fileName', file.name);
    formData.append('fileType', file.type);
    formData.append('fileKind', file.kind);
    
    return formData;
  };

  const uploadFile = async (complaintId: string | number, file: EvidenceFile, retryCount = 0): Promise<any> => {
    const maxRetries = 2;
    const formData = createFileFormData(file);
    
    try {
      const response = await apiClient.post(`/complaints/${complaintId}/attachments`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Accept': 'application/json',
        },
        timeout: 30000,
      });
      
      console.log(`File ${file.name} uploaded successfully`, response.data);
      return response.data;
    } catch (error) {
      console.error(`Failed to upload ${file.name}:`, error);
      
      if (retryCount < maxRetries) {
        console.log(`Retrying upload for ${file.name}, attempt ${retryCount + 1}`);
        await new Promise(resolve => setTimeout(resolve, 1000 * (retryCount + 1)));
        return uploadFile(complaintId, file, retryCount + 1);
      }
      
      throw new Error(`Failed to upload ${file.name} after ${maxRetries} attempts`);
    }
  };

  const showProgress = (value: number) => {
    setUploadProgressValue(value);
    animateProgress(value);
  };

  const uploadAttachmentsSequential = async (complaintId: string | number, files: EvidenceFile[]) => {
    const errors: string[] = [];
    setUploading(true);
    showProgress(0);

    for (let index = 0; index < files.length; index++) {
      const file = files[index];
      try {
        await uploadFile(complaintId, file);
        const percent = Math.round(((index + 1) / files.length) * 100);
        showProgress(percent);
      } catch (error: any) {
        errors.push(error.message || `Failed to upload ${file.name}`);
      }
    }

    setUploading(false);
    return errors;
  };

  const processSubmit = async () => {
    setSubmitting(true);
    try {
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

      const netState = await NetInfo.fetch();
      if (!netState.isConnected) {
        await saveOfflineComplaint(`LOCAL_${Date.now()}`, payload, attachments);
        resetForm();
        showAlert({
          type: 'info',
          title: 'Saved Offline',
          message: 'The complaint has been queued and will sync when connectivity returns.',
          confirmText: 'View Cases',
          onConfirm: () => navigation.navigate('MyCases'),
        });
        return;
      }

      console.log('Creating complaint with payload:', payload);
      const response = await apiClient.post('/complaints', payload);
      console.log('Complaint created:', response.data);

      const complaintId = response.data?.complaintId || response.data?.id;
      if (!complaintId) {
        throw new Error('Complaint creation failed - no ID returned');
      }

      if (attachments.length > 0) {
        console.log(`Uploading ${attachments.length} attachments for complaint ${complaintId}`);
        const uploadErrors = await uploadAttachmentsSequential(complaintId, attachments);
        if (uploadErrors.length > 0) {
          const message = uploadErrors.filter(Boolean).join('\n');
          showAlert({
            type: 'warning',
            title: 'Partial Success',
            message: `Complaint #${complaintId} was created but some files failed to upload.\n${message}`,
            confirmText: 'View Cases',
            onConfirm: () => navigation.navigate('MyCases'),
          });
          resetForm();
          return;
        }
        console.log('All files uploaded successfully');
      }

      const complaintNumber = response.data?.complaintNumber || complaintId;
      const attachmentsCount = attachments.length;
      resetForm();
      showAlert({
        type: 'success',
        title: 'Success',
        message: `Complaint #${complaintNumber} submitted successfully with ${attachmentsCount} attachment(s).`,
        illustration: ministerImage,
        illustrationSize: 'hero',
        illustrationStyle: { borderRadius: 32 },
        confirmText: 'View Cases',
        onConfirm: () => navigation.navigate('MyCases'),
      });
    } catch (error: unknown) {
      console.error('Submission error:', error);
      const validationErrors = extractValidationErrors(error);
      setErrors((previous) => ({ ...previous, ...validationErrors }));
      let errorMessage = getErrorMessage(error, t.common.error);
      if (error instanceof Error) {
        if (error.message.includes('network') || error.message.includes('Network')) {
          errorMessage = 'Network error. Please check your internet connection and try again.';
        } else if (error.message.includes('timeout')) {
          errorMessage = 'Request timed out. Please check your connection and try again.';
        } else if (error.message.includes('upload')) {
          errorMessage = 'File upload failed. Please check your file sizes and try again.';
        }
      }
      showAlert({
        type: 'error',
        title: 'Error',
        message: errorMessage,
      });
    } finally {
      setSubmitting(false);
      setUploading(false);
      setUploadProgressValue(0);
      animateProgress(0);
    }
  };

  const handleSubmit = () => {
    if (!validate()) return;
    showAlert({
      type: 'info',
      title: 'Confirm Complaint Submission',
      message: 'Please confirm that you want to submit this complaint now.',
      confirmText: 'Submit',
      cancelText: 'Cancel',
      showCancel: true,
      onConfirm: processSubmit,
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerTitleRow}>
          <Ionicons name="send-outline" size={20} color="#fff" />
          <Text style={styles.headerTitle}>{t.submit.title}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={styles.scroll} contentContainerStyle={{ paddingBottom: 32 }}>
          <View style={styles.card}>
            {uploading && (
              <View style={styles.uploadProgress}>
                <Text style={styles.progressLabel}>Uploading {uploadProgressValue}%</Text>
                <View style={styles.progressTrack}>
                  <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
                </View>
              </View>
            )}
            <View style={styles.sectionTitleRow}>
              <Ionicons name="clipboard-outline" size={20} color={theme.primary} />
              <Text style={styles.sectionTitle}>{t.submit.sectionTitle}</Text>
            </View>
            
            {renderLabel(t.submit.wardLabel, 'map-outline')}
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {wards.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.chip, wardId === item.id && styles.chipActive]}
                  onPress={() => {
                    setWardId(item.id);
                    setLocalityId(null);
                  }}
                >
                  <Text style={[styles.chipText, wardId === item.id && styles.chipTextActive]}>{item.wardNameEn}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            {errors.wardId ? <Text style={styles.error}>{errors.wardId}</Text> : null}

            {renderLabel(t.submit.localityLabel, 'location-outline')}
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {localities.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.chip, localityId === item.id && styles.chipActive]}
                  onPress={() => {
                    setLocalityId(item.id);
                  }}
                  accessibilityState={{ selected: localityId === item.id }}
                >
                  <Text style={[styles.chipText, localityId === item.id && styles.chipTextActive]}>
                    {item.localityNameEn}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            {wardId && localities.length === 0 && (
              <Text style={styles.hintText}>Select ward to show locality options.</Text>
            )}
            {errors.localityId ? <Text style={styles.error}>{errors.localityId}</Text> : null}

            {renderLabel(t.submit.categoryLabel, 'layers-outline')}
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {categories.map((item) => (
                <TouchableOpacity
                  key={item.id}
              style={[styles.chip, categoryId === item.id && styles.chipActive]}
                  onPress={() => {
                    setCategoryId(item.id);
                  }}
                >
                  <Text style={[styles.chipText, categoryId === item.id && styles.chipTextActive]}>
                    {item.iconEmoji ? `${item.iconEmoji} ` : ''}{item.nameEn}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            {errors.categoryId ? <Text style={styles.error}>{errors.categoryId}</Text> : null}

            {renderLabel(t.submit.issueTypeLabel, 'alert-circle-outline')}
            <TextInput
              style={styles.input}
              value={issueType}
              onChangeText={setIssueType}
              placeholder={t.submit.issueTypePlaceholder}
              placeholderTextColor={theme.textSecondary}
            />
            {errors.issueType ? <Text style={styles.error}>{errors.issueType}</Text> : null}

            {renderLabel(t.submit.descriptionLabel, 'document-text-outline')}
            <TextInput
              style={[styles.input, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              placeholder={t.submit.descPlaceholder}
              placeholderTextColor={theme.textSecondary}
              multiline
              numberOfLines={5}
            />
            {errors.description ? <Text style={styles.error}>{errors.description}</Text> : null}

            {renderLabel(t.submit.addressLabel, 'home-outline')}
            <TextInput
              style={[styles.input, styles.textArea]}
              value={address}
              onChangeText={setAddress}
              placeholder="Address"
              placeholderTextColor={theme.textSecondary}
              multiline
              numberOfLines={3}
            />

            <View style={[styles.switchRow, styles.switchLabelRow]}>
              <View style={styles.switchLabelContent}>
                <Ionicons name="eye-off-outline" size={16} color={theme.primary} />
                <Text style={styles.labelText}>{t.submit.anonymous}</Text>
              </View>
              <Switch
                value={isAnonymous}
                onValueChange={(value) => {
                  setIsAnonymous(value);
                }}
                trackColor={{ false: '#767577', true: theme.primary }}
                thumbColor="#fff"
              />
            </View>

            {renderLabel(t.submit.gpsLabel, 'navigate-outline')}
            <TouchableOpacity style={styles.actionBtn} onPress={() => captureGps().catch(() => {})} disabled={gpsLoading}>
              {gpsLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <View style={styles.actionBtnContent}>
                  <Ionicons name="navigate-circle-outline" size={16} color="#fff" />
                  <Text style={styles.actionBtnText}>
                    {gps ? `${gps.lat.toFixed(6)}, ${gps.lng.toFixed(6)}` : t.submit.gpsButton}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
            {errors.gps ? <Text style={styles.error}>{errors.gps}</Text> : null}

            {renderLabel(t.submit.evidenceLabel, 'image-outline')}
            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.mediaBtn} onPress={() => pickPhoto().catch(() => {})}>
                <View style={styles.mediaBtnContent}>
                  <Ionicons name="camera-outline" size={16} color="#fff" />
                  <Text style={styles.mediaBtnText}>{t.submit.takePhoto}</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity style={styles.mediaBtn} onPress={() => recordVideo().catch(() => {})}>
                <View style={styles.mediaBtnContent}>
                  <Ionicons name="videocam-outline" size={16} color="#fff" />
                  <Text style={styles.mediaBtnText}>{t.submit.recordVideo}</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity style={styles.mediaBtn} onPress={() => pickMedia().catch(() => {})}>
                <View style={styles.mediaBtnContent}>
                  <Ionicons name="images-outline" size={16} color="#fff" />
                  <Text style={styles.mediaBtnText}>{t.submit.chooseMedia}</Text>
                </View>
              </TouchableOpacity>
            </View>
            {errors.attachments ? <Text style={styles.error}>{errors.attachments}</Text> : null}
            {attachmentWarning ? <Text style={styles.warningText}>{attachmentWarning}</Text> : null}

            <View style={styles.previewGrid}>
              {attachments.map((item, index) => (
                <View key={`${item.uri}_${index}`} style={styles.previewCard}>
              {item.kind === 'photo' ? (
                <Image source={{ uri: item.uri }} style={styles.previewImage} />
              ) : (
                <View style={styles.fileBox}>
                  <Ionicons name="videocam-outline" size={18} color={theme.primary} style={styles.fileIcon} />
                  <Text style={styles.fileType}>{item.kind.toUpperCase()}</Text>
                  <Text style={styles.fileName} numberOfLines={3}>{item.name}</Text>
                </View>
              )}
                  <TouchableOpacity
                    style={styles.removeBtn}
                    onPress={() => {
                      setAttachments((previous) => previous.filter((_, currentIndex) => currentIndex !== index));
                      setAttachmentWarning(null);
                    }}
                  >
                    <Text style={styles.removeText}>x</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>

            <TouchableOpacity style={[styles.submitBtn, submitting && styles.disabledBtn]} onPress={handleSubmit} disabled={submitting}>
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <View style={styles.submitBtnContent}>
                  <Ionicons name="send-outline" size={18} color="#fff" />
                  <Text style={styles.submitBtnText}>{t.submit.submitBtn}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      {alertPayload && (
        <CustomAlert
          visible={alertVisible}
          {...alertPayload}
          onClose={handleAlertClose}
        />
      )}
    </View>
  );
};

const makeStyles = (theme: any, fs: (value: number) => number, insets: { top: number }) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: insets.top + 16,
    paddingBottom: 12,
    backgroundColor: theme.primary,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  backBtn: { padding: 8 },
  headerTitle: { fontSize: fs(18), fontWeight: '700', color: '#fff', marginLeft: 6 },
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  scroll: { flex: 1 },
  card: { backgroundColor: theme.surface, margin: 16, padding: 16, borderRadius: 16, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8 },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  sectionTitle: { fontSize: fs(18), fontWeight: '700', color: theme.primary, marginBottom: 4 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14, marginBottom: 8 },
  labelText: { fontSize: fs(14), fontWeight: '600', color: theme.text },
  chip: { paddingHorizontal: 14, paddingVertical: 8, backgroundColor: theme.inputBg || '#f5f5f5', borderRadius: 20, marginRight: 8, borderWidth: 1, borderColor: theme.border || '#e0e0e0' },
  chipActive: { backgroundColor: '#0B296E', borderColor: '#0B296E' },
  chipText: { fontSize: fs(13), color: theme.text },
  chipTextActive: { color: '#fff', fontWeight: '700' },
  hintText: { fontSize: fs(13), color: '#0B296E', marginTop: 6, marginLeft: 4 },
  input: { backgroundColor: theme.inputBg || '#f5f5f5', borderRadius: 12, padding: 12, fontSize: fs(14), color: theme.text, borderWidth: 1, borderColor: theme.border || '#e0e0e0' },
  textArea: { minHeight: 80, textAlignVertical: 'top' as const },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  switchLabelRow: { marginTop: 14, marginBottom: 8 },
  switchLabelContent: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actionBtn: { backgroundColor: theme.primary, borderRadius: 12, padding: 14, alignItems: 'center', marginTop: 4 },
  actionBtnContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  actionBtnText: { color: '#fff', fontSize: fs(14), fontWeight: '700' },
  actionsRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  mediaBtn: { flex: 1, backgroundColor: theme.primary, borderRadius: 12, padding: 12, alignItems: 'center' },
  mediaBtnContent: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  mediaBtnText: { color: '#fff', fontSize: fs(12), fontWeight: '700', textAlign: 'center' },
  previewGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 },
  previewCard: { width: (width - 72) / 3, height: (width - 72) / 3, borderRadius: 10, overflow: 'hidden', position: 'relative', marginRight: 8, marginBottom: 8, backgroundColor: theme.inputBg || '#f5f5f5', borderWidth: 1, borderColor: theme.border || '#e0e0e0' },
  previewImage: { width: '100%', height: '100%' },
  fileBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 8 },
  fileIcon: { marginBottom: 8 },
  fileType: { fontSize: fs(12), fontWeight: '800', color: theme.primary, marginBottom: 6 },
  fileName: { fontSize: fs(11), color: theme.text, textAlign: 'center' },
  removeBtn: { position: 'absolute', top: 5, right: 5, backgroundColor: 'rgba(0,0,0,0.55)', width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  removeText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  submitBtn: { backgroundColor: '#138808', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 16 },
  submitBtnContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  submitBtnText: { color: '#fff', fontSize: fs(16), fontWeight: '700' },
  disabledBtn: { opacity: 0.6 },
  warningText: { color: '#FFA000', fontSize: fs(12), marginTop: 4 },
  error: { color: '#C62828', fontSize: fs(12), marginTop: 4 },
  uploadProgress: {
    marginBottom: 14,
  },
  progressLabel: {
    fontSize: fs(12),
    color: theme.textSecondary,
    marginBottom: 6,
    fontWeight: '600',
  },
  progressTrack: {
    height: 6,
    borderRadius: 4,
    backgroundColor: '#E0E4EA',
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    borderRadius: 4,
    backgroundColor: theme.primary,
  },
});

export default SubmitScreen;
