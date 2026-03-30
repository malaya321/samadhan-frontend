import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useI18n } from '../i18n';
import { useA11y } from '../contexts/AccessibilityContext';
import { useAuthStore } from '../store/authStore';
import { apiClient } from '../services/api';
import {
  extractValidationErrors,
  getErrorMessage,
} from '../utils/errorValidation';

export const OtpLoginScreen = ({ navigation, route }: { navigation: any; route?: any }) => {
  const { theme } = useTheme();
  const { t } = useI18n();
  const { fs } = useA11y();
  const { setTokens, setProfile } = useAuthStore();

  const [step, setStep] = useState<'mobile' | 'otp'>('mobile');
  const [mobile, setMobile] = useState(() => String(route?.params?.mobile ?? ''));
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [mobileErr, setMobileErr] = useState('');
  const [otpErr, setOtpErr] = useState('');
  const otpInputs = useRef<TextInput[]>([]);
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);

  useEffect(() => {
    if (countdown <= 0) {
      return;
    }

    const timer = setTimeout(() => setCountdown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const validateMobile = (value: string) => /^[6-9][0-9]{9}$/.test(value);

  const handleSendOtp = async () => {
    if (!validateMobile(mobile)) {
      setMobileErr(t.auth.invalidMobile);
      return;
    }

    setMobileErr('');
    setLoading(true);
    try {
      await apiClient.post('/auth/send-otp', { mobile, purpose: 'Login' });
      setStep('otp');
      setCountdown(60);
      otpInputs.current[0]?.focus();
      Alert.alert('OTP Sent', `A login OTP has been sent to +91 ${mobile}.`);
    } catch (error: any) {
      const validationErrors = extractValidationErrors(error);
      if (validationErrors.mobile) {
        setMobileErr(validationErrors.mobile);
        setLoading(false);
        return;
      }

      const rawMessage = getErrorMessage(error, t.common.error);
      if (rawMessage.includes('OTP_LIMIT')) {
        Alert.alert('Limit Reached', t.auth.limitReached);
      } else if (rawMessage.toLowerCase().includes('not registered')) {
        Alert.alert('Not Registered', 'Mobile not registered. Please register first.', [
          { text: 'Register', onPress: () => navigation.navigate('Register') },
          { text: 'OK' },
        ]);
      } else {
        Alert.alert('Error', rawMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    const code = otpDigits.join('');
    if (code.length !== 6) {
      setOtpErr(t.auth.otpRequired);
      return;
    }

    setOtpErr('');
    setLoading(true);
    try {
      const { data } = await apiClient.post('/auth/verify-otp', { mobile, otpCode: code });
      await setTokens(data.accessToken, data.refreshToken);
      await setProfile(data.profile);
    } catch (error: any) {
      const validationErrors = extractValidationErrors(error);
      if (validationErrors.otpCode) {
        setOtpErr(validationErrors.otpCode);
      } else if (validationErrors.general) {
        setOtpErr(validationErrors.general);
      } else {
        setOtpErr(getErrorMessage(error, 'Invalid OTP. Please try again.'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOtpDigit = (text: string, index: number) => {
    const digits = [...otpDigits];
    digits[index] = text.replace(/[^0-9]/g, '').slice(-1);
    setOtpDigits(digits);

    if (text && index < 5) {
      otpInputs.current[index + 1]?.focus();
    }
    if (!text && index > 0) {
      otpInputs.current[index - 1]?.focus();
    }
  };

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background, justifyContent: 'center', paddingHorizontal: 24 },
    card: { backgroundColor: theme.surface, borderRadius: 16, padding: 28, elevation: 4 },
    logo: { alignItems: 'center', marginBottom: 28 },
    logoText: { fontSize: fs(28), fontWeight: '800', color: '#001f3f' },
    subtitle: { fontSize: fs(12), color: '#001f3f', textAlign: 'center', marginTop: 4 },
    label: { fontSize: fs(13), fontWeight: '600', color: theme.text, marginBottom: 6 },
    input: {
      backgroundColor: theme.inputBg,
      borderWidth: 1.5,
      borderColor: theme.border,
      borderRadius: 10,
      paddingHorizontal: 14,
      paddingVertical: 13,
      fontSize: fs(16),
      color: theme.text,
    },
    errorText: { fontSize: fs(12), color: theme.danger, marginTop: 4 },
    btn: {
      backgroundColor: theme.primary,
      borderRadius: 10,
      paddingVertical: 14,
      alignItems: 'center',
      marginTop: 18,
    },
    btnText: { color: '#fff', fontSize: fs(16), fontWeight: '700' },
    linkBtn: { alignItems: 'center', marginTop: 14 },
    linkText: { color: theme.primary, fontSize: fs(14), fontWeight: '600' },
    linkTextHighlighted: { color: '#001f3f', fontSize: fs(14), fontWeight: '600' },
    otpRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 12 },
    otpBox: {
      width: 46,
      height: 54,
      borderWidth: 2,
      borderColor: theme.border,
      borderRadius: 10,
      textAlign: 'center',
      fontSize: fs(22),
      color: theme.text,
      backgroundColor: theme.inputBg,
    },
    resend: { alignItems: 'center', marginTop: 10 },
    resendText: { fontSize: fs(13), color: theme.textSecondary },
    triStripe: { flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden', marginBottom: 20 },
    saffron: { flex: 1, backgroundColor: '#FF9933' },
    white: { flex: 1, backgroundColor: '#FFFFFF', borderTopWidth: 0.5, borderBottomWidth: 0.5, borderColor: '#E0E0E0' },
    green: { flex: 1, backgroundColor: '#138808' },
  });

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.card}>
        <View style={styles.triStripe}>
          <View style={styles.saffron} />
          <View style={styles.white} />
          <View style={styles.green} />
        </View>
        <View style={styles.logo}>
          <Text style={styles.logoText}>{t.auth.title}</Text>
          <Text style={styles.subtitle}>{t.auth.subtitle}</Text>
        </View>

        {step === 'mobile' ? (
          <>
            <Text style={styles.label}>{t.auth.mobilePlaceholder}</Text>
            <TextInput
              style={styles.input}
              placeholder={t.auth.mobilePlaceholder}
              placeholderTextColor={theme.textSecondary}
              keyboardType="phone-pad"
              maxLength={10}
              value={mobile}
              onChangeText={(value) => {
                setMobile(value);
                if (mobileErr) {
                  setMobileErr('');
                }
              }}
              accessible
              accessibilityLabel="Mobile number input"
            />
            {mobileErr ? <Text style={styles.errorText}>{mobileErr}</Text> : null}
            <TouchableOpacity
              style={styles.btn}
              onPress={handleSendOtp}
              disabled={loading}
              accessible
              accessibilityRole="button"
              accessibilityLabel={t.auth.sendOtp}
            >
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>{t.auth.sendOtp}</Text>}
            </TouchableOpacity>
            <TouchableOpacity style={styles.linkBtn} onPress={() => navigation.navigate('Register')}>
              <Text style={styles.linkTextHighlighted}>{t.auth.register}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.linkBtn} onPress={() => navigation.navigate('StaffLogin')}>
              <Text style={styles.linkTextHighlighted}>Staff / Officer login</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.label}>{t.auth.otpSent} +91 {mobile.slice(0, 3)}XXXXXXX</Text>
            <View style={styles.otpRow}>
              {otpDigits.map((digit, index) => (
                <TextInput
                  key={index}
                  ref={(ref) => {
                    if (ref) {
                      otpInputs.current[index] = ref;
                    }
                  }}
                  style={[styles.otpBox, digit ? { borderColor: theme.primary } : {}]}
                  value={digit}
                  maxLength={1}
                  keyboardType="numeric"
                  onChangeText={(value) => handleOtpDigit(value, index)}
                  accessible
                  accessibilityLabel={`OTP digit ${index + 1}`}
                />
              ))}
            </View>
            {otpErr ? <Text style={styles.errorText}>{otpErr}</Text> : null}
            <TouchableOpacity style={styles.btn} onPress={handleVerify} disabled={loading} accessibilityRole="button">
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>{t.auth.verifyLogin}</Text>}
            </TouchableOpacity>
            <View style={styles.resend}>
              {countdown > 0 ? (
                <Text style={styles.resendText}>{t.auth.resendIn} {countdown}{t.auth.seconds}</Text>
              ) : (
                <TouchableOpacity onPress={handleSendOtp}>
                  <Text style={styles.linkText}>{t.auth.resendOtp}</Text>
                </TouchableOpacity>
              )}
            </View>
            <TouchableOpacity style={styles.linkBtn} onPress={() => setStep('mobile')}>
              <Text style={styles.linkText}>Back to mobile</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
};

export default OtpLoginScreen;
