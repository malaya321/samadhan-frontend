import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  Animated,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useI18n } from '../i18n';
import { useA11y } from '../contexts/AccessibilityContext';
import { apiClient } from '../services/api';
import Ionicons from 'react-native-vector-icons/Ionicons';
import CustomAlert, { CustomAlertType } from '../components/CustomAlert';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

type AlertConfig = {
  visible: boolean;
  title: string;
  message: string;
  type: CustomAlertType;
  confirmText: string;
  cancelText: string;
  showCancel: boolean;
  onConfirm?: () => void;
};

export const ServiceApplyScreen = ({ route, navigation }: { route: any; navigation: any }) => {
  const service = route.params?.service;
  const { theme } = useTheme();
  const { fs } = useA11y();
  const { t, lang } = useI18n();
  const insets = useSafeAreaInsets();

  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [alertConfig, setAlertConfig] = useState<AlertConfig>({
    visible: false,
    title: '',
    message: '',
    type: 'info',
    confirmText: 'OK',
    cancelText: t.common.cancel,
    showCancel: false,
  });

  if (!service) return null;

  const heroName = lang === 'or' && service.nameOr ? service.nameOr : service.nameEn;

  const showAlert = (payload: Omit<AlertConfig, 'visible'>) => {
    setAlertConfig({
      visible: true,
      ...payload,
    });
  };

  const closeAlert = () => {
    setAlertConfig((prev) => ({ ...prev, visible: false }));
  };

  const submitApplication = async () => {
    setLoading(true);
    try {
      const { data } = await apiClient.post('/services/apply', {
        serviceId: service.id,
        notes: notes.trim(),
      });
      const applicationNumber = data?.data?.applicationNumber || 'Submitted';
      setSubmitted(applicationNumber);
      setNotes('');
    } catch (error: any) {
      showAlert({
        title: t.common.error,
        message: error?.response?.data?.title || error?.message || t.common.error,
        type: 'error',
        confirmText: 'OK',
        cancelText: t.common.cancel,
        showCancel: false,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = () => {
    if (loading) return;
    if (!notes.trim()) {
      showAlert({
        title: t.services.required,
        message: t.services.notesHint,
        type: 'warning',
        confirmText: 'OK',
        cancelText: t.common.cancel,
        showCancel: false,
      });
      return;
    }

    showAlert({
      title: t.services.confirmTitle,
      message: t.services.confirmBody,
      type: 'info',
      confirmText: t.services.submitButton,
      cancelText: t.common.cancel,
      showCancel: true,
      onConfirm: submitApplication,
    });
  };

  const heroHighlights = [
    {
      label: t.services.feeLabel,
      value: service.feeAmount > 0 ? `₹${service.feeAmount.toLocaleString()}` : t.services.free,
      icon: 'cash-outline',
      color: '#4CAF50',
    },
    {
      label: t.services.processingLabel,
      value: t.services.processingDays.replace('{{days}}', String(service.processingDays)),
      icon: 'time-outline',
      color: '#FF9800',
    },
    {
      label: t.services.categoryLabel,
      value: service.category || 'General',
      icon: 'layers-outline',
      color: theme.primary,
    },
  ];

  const documentTranslations: Record<string, { en: string; or: string }> = {
    General: { en: 'General', or: 'ସାଧାରଣ' },
    'Aadhaar of all family members': {
      en: 'Aadhaar of all family members',
      or: 'ସମଗ୍ର ପରିବାର ସଦସ୍ୟଙ୍କର ଆଧାର ପତ୍ର',
    },
    'Income proof': { en: 'Income proof', or: 'ଆୟ ପ୍ରମାଣପତ୍ର' },
    'Address proof': { en: 'Address proof', or: 'ଠିକଣା ପ୍ରମାଣପତ୍ର' },
    'Plot number': { en: 'Plot number', or: 'ପ୍ଲଟ୍ ନମ୍ବର' },
    'Khata number': { en: 'Khata number', or: 'ଖାତା ନମ୍ବର' },
    'Death proof': { en: 'Death proof', or: 'ମୃତ୍ୟୁ ପ୍ରମାଣପତ୍ର' },
    'Identity proof of informant': {
      en: 'Identity proof of informant',
      or: 'ସୂଚକଙ୍କର ପରିଚୟ ପ୍ରମାଣପତ୍ର',
    },
    Aadhaar: { en: 'Aadhaar', or: 'ଆଧାର' },
    'Ration card': { en: 'Ration card', or: 'ରାସନ୍ କାର୍ଡ୍' },
    'Self-declaration': { en: 'Self-declaration', or: 'ସ୍ୱୟଂ ଘୋଷଣା' },
    'Age proof': { en: 'Age proof', or: 'ବୟସ ପ୍ରମାଣପତ୍ର' },
    'Voter Id': { en: 'Voter Id', or: 'ଭୋଟର ପରିଚୟ ପତ୍ର' },
    'Community proof': { en: 'Community proof', or: 'ସମୁଦାୟ ପ୍ରମାଣପତ୍ର' },
    'Electricity/water bill': {
      en: 'Electricity/water bill',
      or: 'ବିଦ୍ୟୁତ/ପାଣି ବିଲ୍',
    },
    'Age proof (60+)': { en: 'Age proof (60+)', or: 'ବୟସ ପ୍ରମାଣପତ୍ର (60+)' },
    'Bank passbook': { en: 'Bank passbook', or: 'ବ୍ୟାଙ୍କ୍ ପାସବୁକ୍' },
    'Income certificate': { en: 'Income certificate', or: 'ଆୟ ପ୍ରମାଣପତ୍ର' },
    'Patient hospital ID': { en: 'Patient hospital ID', or: 'ରୋଗୀ ହସ୍ପିଟାଲ୍ ଆଇଡି' },
    'Donor ID (if donation)': {
      en: 'Donor ID (if donation)',
      or: 'ଦାନଦାତା ଆଇଡି (ଦାନ ହେଲେ)',
    },
    'Property number': { en: 'Property number', or: 'ସଂପତ୍ତି ନମ୍ବର' },
    'Previous tax receipt': {
      en: 'Previous tax receipt',
      or: 'ପୂର୍ବ ଟେକ୍ସ ରଶିଦ',
    },
    'Job card (if existing)': { en: 'Job card (if existing)', or: 'କାର୍ଯ୍ୟ ଚାର୍ଡ୍ (ଯଦି ଅଛି)' },
    'Mark sheet': { en: 'Mark sheet', or: 'ମାର୍କସିଟ୍' },
    'Husband death certificate': {
      en: 'Husband death certificate',
      or: 'ପତିଙ୍କର ମୃତ୍ୟୁ ପ୍ରମାଣପତ୍ର',
    },
    'Doctor certificate': { en: 'Doctor certificate', or: 'ଡାକ୍ତର ପ୍ରମାଣପତ୍ର' },
    'Passport photo': { en: 'Passport photo', or: 'ପାସପୋର୍ଟ ଫଟୋ' },
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingTop: insets.top + 16,
      paddingBottom: 16,
      backgroundColor: theme.surface,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 2,
    },
    backButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: `${theme.primary}12`,
      justifyContent: 'center',
      alignItems: 'center',
    },
    headerContent: {
      flex: 1,
      marginLeft: 12,
    },
    headerTitle: {
      fontSize: fs(20),
      fontWeight: '800',
      color: theme.text,
    },
    headerSubtitle: {
      fontSize: fs(12),
      color: theme.textSecondary,
      marginTop: 2,
    },
    headerIcon: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: `${theme.primary}15`,
      justifyContent: 'center',
      alignItems: 'center',
    },
    scrollContent: {
      paddingBottom: 120,
    },
    // Hero Section
    heroSection: {
      margin: 16,
      backgroundColor: theme.surface,
      borderRadius: 24,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: theme.border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 12,
      elevation: 4,
    },
    heroGradient: {
      padding: 24,
      alignItems: 'center',
      backgroundColor: `${theme.primary}08`,
    },
    heroIconContainer: {
      width: 80,
      height: 80,
      borderRadius: 40,
      backgroundColor: theme.primary,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 16,
      shadowColor: theme.primary,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 5,
    },
    heroTitle: {
      fontSize: fs(26),
      fontWeight: '800',
      color: theme.text,
      textAlign: 'center',
      marginBottom: 8,
    },
    heroDescription: {
      fontSize: fs(13),
      color: theme.textSecondary,
      textAlign: 'center',
      lineHeight: fs(20),
    },
    highlightsContainer: {
      flexDirection: 'row',
      padding: 16,
      borderTopWidth: 1,
      borderTopColor: theme.border,
    },
    highlightItem: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 8,
    },
    highlightIcon: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: `${theme.primary}10`,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 8,
    },
    highlightLabel: {
      fontSize: fs(11),
      color: theme.textSecondary,
      marginBottom: 4,
    },
    highlightValue: {
      fontSize: fs(14),
      fontWeight: '700',
      color: theme.text,
    },
    // Documents Section
    documentsSection: {
      marginHorizontal: 16,
      marginTop: 16,
      backgroundColor: theme.surface,
      borderRadius: 20,
      padding: 20,
      borderWidth: 1,
      borderColor: theme.border,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 16,
    },
    sectionHeaderIcon: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: `${theme.primary}12`,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 12,
    },
    sectionTitle: {
      fontSize: fs(16),
      fontWeight: '700',
      color: theme.text,
    },
    sectionSubtitle: {
      fontSize: fs(12),
      color: theme.textSecondary,
      marginTop: 2,
    },
    docList: {
      marginTop: 8,
    },
    docItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    docIcon: {
      width: 32,
      height: 32,
      borderRadius: 8,
      backgroundColor: `${theme.primary}08`,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 12,
    },
    docText: {
      flex: 1,
      fontSize: fs(13),
      color: theme.text,
      lineHeight: fs(18),
    },
    // Notes Section
    notesSection: {
      marginHorizontal: 16,
      marginTop: 16,
      backgroundColor: theme.surface,
      borderRadius: 20,
      padding: 20,
      borderWidth: 1,
      borderColor: theme.border,
    },
    notesHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    notesLabelContainer: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    notesLabel: {
      fontSize: fs(16),
      fontWeight: '700',
      color: theme.text,
      marginLeft: 8,
    },
    notesHint: {
      fontSize: fs(12),
      color: theme.textSecondary,
      marginBottom: 12,
      lineHeight: fs(18),
    },
    notesInputContainer: {
      backgroundColor: theme.inputBg,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.border,
      overflow: 'hidden',
    },
    notesInput: {
      minHeight: 140,
      padding: 16,
      fontSize: fs(14),
      color: theme.text,
      textAlignVertical: 'top',
    },
    notesFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 12,
      paddingVertical: 8,
      backgroundColor: `${theme.primary}05`,
      borderTopWidth: 1,
      borderTopColor: theme.border,
    },
    notesCounter: {
      fontSize: fs(11),
      color: theme.textSecondary,
    },
    notesOptional: {
      fontSize: fs(11),
      color: theme.textSecondary,
      fontWeight: '500',
    },
    // Submit Button
    submitButtonContainer: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: theme.background,
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderTopWidth: 1,
      borderTopColor: theme.border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: -2 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 8,
    },
    submitButton: {
      backgroundColor: theme.primary,
      borderRadius: 16,
      paddingVertical: 16,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: 8,
      shadowColor: theme.primary,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 4,
    },
    submitButtonText: {
      color: '#fff',
      fontSize: fs(16),
      fontWeight: '800',
      letterSpacing: 0.5,
    },
    // Success Screen
    successContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 32,
      backgroundColor: theme.background,
    },
    successCard: {
      alignItems: 'center',
      backgroundColor: theme.surface,
      borderRadius: 32,
      padding: 32,
      width: width - 64,
      borderWidth: 1,
      borderColor: theme.border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
      elevation: 5,
    },
    successIconContainer: {
      width: 96,
      height: 96,
      borderRadius: 48,
      backgroundColor: `${theme.secondary}20`,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 24,
    },
    successTitle: {
      fontSize: fs(24),
      fontWeight: '800',
      color: theme.text,
      textAlign: 'center',
      marginBottom: 12,
    },
    successInfo: {
      fontSize: fs(14),
      color: theme.textSecondary,
      textAlign: 'center',
      marginBottom: 8,
    },
    successNumber: {
      fontSize: fs(18),
      fontWeight: '700',
      color: theme.primary,
      marginVertical: 8,
    },
    successSub: {
      fontSize: fs(12),
      color: theme.textSecondary,
      textAlign: 'center',
      lineHeight: fs(18),
      marginBottom: 24,
    },
    successButton: {
      backgroundColor: theme.primary,
      borderRadius: 14,
      paddingHorizontal: 32,
      paddingVertical: 14,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    successButtonText: {
      color: '#fff',
      fontSize: fs(14),
      fontWeight: '700',
    },
  });

  if (submitted) {
    return (
      <View style={styles.successContainer}>
        <View style={styles.successCard}>
          <View style={styles.successIconContainer}>
            <Ionicons name="checkmark-circle" size={56} color={theme.secondary} />
          </View>
          <Text style={styles.successTitle}>{t.services.applySuccess}</Text>
          <Text style={styles.successInfo}>{t.services.appNumber}</Text>
          <Text style={styles.successNumber}>{submitted}</Text>
          <Text style={styles.successSub}>{t.services.successSub}</Text>
          <TouchableOpacity style={styles.successButton} onPress={() => navigation.navigate('Services')}>
            <Ionicons name="document-text-outline" size={18} color="#fff" />
            <Text style={styles.successButtonText}>{t.services.viewMyApps}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={22} color={theme.primary} />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>{t.services.applyHeader}</Text>
          <Text style={styles.headerSubtitle}>{t.services.applySubtitle}</Text>
        </View>
        <View style={styles.headerIcon}>
          <Ionicons name="document-text-outline" size={22} color={theme.primary} />
        </View>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView 
          contentContainerStyle={styles.scrollContent} 
          showsVerticalScrollIndicator={false}
        >
          {/* Hero Section */}
          <View style={styles.heroSection}>
            <View style={styles.heroGradient}>
              <View style={styles.heroIconContainer}>
                <Ionicons name="medal-outline" size={40} color="#fff" />
              </View>
              <Text style={styles.heroTitle}>{heroName}</Text>
              <Text style={styles.heroDescription}>
                {service.description || t.services.heroDescription}
              </Text>
            </View>
            
            <View style={styles.highlightsContainer}>
              {heroHighlights.map((item, index) => (
                <View key={item.label} style={[styles.highlightItem, index < heroHighlights.length - 1 && { borderRightWidth: 1, borderRightColor: theme.border }]}>
                  <View style={[styles.highlightIcon, { backgroundColor: `${item.color}15` }]}>
                    <Ionicons name={item.icon} size={20} color={item.color} />
                  </View>
                  <Text style={styles.highlightLabel}>{item.label}</Text>
                  <Text style={styles.highlightValue}>{item.value}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Required Documents */}
          {service.requiredDocs?.length > 0 && (
            <View style={styles.documentsSection}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionHeaderIcon}>
                  <Ionicons name="document-attach-outline" size={20} color={theme.primary} />
                </View>
                <View>
                  <Text style={styles.sectionTitle}>{t.services.documentsTitle}</Text>
                  <Text style={styles.sectionSubtitle}>{t.services.documentsSubtitle}</Text>
                </View>
              </View>
              <View style={styles.docList}>
                {service.requiredDocs.map((doc: string, index: number) => {
                  const translatedDoc =
                    lang === 'or' && documentTranslations[doc]
                      ? documentTranslations[doc].or
                      : doc;
                  return (
                    <View key={`${doc}-${index}`} style={styles.docItem}>
                      <View style={styles.docIcon}>
                        <Ionicons name="document-text-outline" size={18} color={theme.primary} />
                      </View>
                      <Text style={styles.docText}>{translatedDoc}</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* Additional Notes */}
          <View style={styles.notesSection}>
            <View style={styles.notesHeader}>
                <View style={styles.notesLabelContainer}>
                  <Ionicons name="create-outline" size={20} color={theme.primary} />
                  <Text style={styles.notesLabel}>{t.services.additionalInfoLabel}</Text>
                </View>
              <Ionicons name="help-circle-outline" size={20} color={theme.primary} />
            </View>
            <Text style={styles.notesHint}>
              {t.services.notesHint}
            </Text>
            <View style={styles.notesInputContainer}>
              <TextInput
                style={styles.notesInput}
                placeholder={t.services.notesPlaceholder}
                placeholderTextColor={theme.textSecondary}
                value={notes}
                onChangeText={setNotes}
                multiline
                maxLength={500}
              />
              <View style={styles.notesFooter}>
                <Text style={styles.notesOptional}>{t.services.notesOptional}</Text>
                <Text style={styles.notesCounter}>
                  {t.services.notesCounter.replace('{{count}}', String(notes.length))}
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>

        <View style={styles.submitButtonContainer}>
          <TouchableOpacity style={styles.submitButton} onPress={handleSubmit} disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Ionicons name="send-outline" size={20} color="#fff" />
                <Text style={styles.submitButtonText}>{t.services.submitButtonLabel.toUpperCase()}</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      <CustomAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={closeAlert}
        onConfirm={alertConfig.onConfirm}
        confirmText={alertConfig.confirmText}
        cancelText={alertConfig.cancelText}
        showCancel={alertConfig.showCancel}
      />
    </View>
  );
};

export default ServiceApplyScreen;
