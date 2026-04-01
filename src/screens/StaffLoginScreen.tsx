import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useA11y } from '../contexts/AccessibilityContext';
import { useTheme } from '../contexts/ThemeContext';
import staffApiClient from '../services/staffApi';
import { StaffProfile, useStaffStore } from '../store/staffStore';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type RoleHint = {
  key: string;
  title: string;
  subtitle: string;
  loginHint: string;
};

export const StaffLoginScreen = ({ navigation }: { navigation: any }) => {
  const { theme } = useTheme();
  const { fs } = useA11y();
  const { setSession } = useStaffStore();
  const insets = useSafeAreaInsets();
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState('helpdesk');

  const roleHints = useMemo<RoleHint[]>(
    () => [
      {
        key: 'helpdesk',
        title: 'Helpdesk Operator',
        subtitle: 'Walk-in registration and citizen support',
        loginHint: 'Use the office-issued helpdesk login',
      },
      {
        key: 'officer',
        title: 'Department Officer',
        subtitle: 'Assigned grievances and field actions',
        loginHint: 'Use your department officer login ID',
      },
      {
        key: 'supervisor',
        title: 'Supervisor',
        subtitle: 'SLA monitoring and reassignment controls',
        loginHint: 'Use your supervisor credentials',
      },
      {
        key: 'auditor',
        title: 'Auditor / MLA Office',
        subtitle: 'Audit trail, transparency, and review',
        loginHint: 'Use your audit or office admin account',
      },
      {
        key: 'driver',
        title: 'Emergency Driver',
        subtitle: 'Dispatch acceptance and live trip updates',
        loginHint: 'Use your assigned driver login for emergency duty',
      },
    ],
    [],
  );

  const submit = async () => {
    if (!loginId.trim() || !password.trim()) {
      Alert.alert('Required', 'Login ID and password are required.');
      return;
    }

    setLoading(true);
    try {
      const { data } = await staffApiClient.post('/staff/auth/login', {
        loginId: loginId.trim(),
        password: password.trim(),
      });

      const profile = (data.profile ?? {}) as StaffProfile;
      await setSession(data.accessToken as string, data.refreshToken as string, profile);
    } catch (error: any) {
      Alert.alert('Login failed', error?.response?.data?.error || 'Staff credentials were rejected.');
    } finally {
      setLoading(false);
    }
  };

  const selectedHint = roleHints.find((item) => item.key === selectedRole)?.loginHint ?? roleHints[0].loginHint;

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    content: { padding: 24, paddingBottom: 40, paddingTop: insets.top },
    card: {
      backgroundColor: theme.surface,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 24,
      marginTop: 24,
    },
    topStripe: {
      flexDirection: 'row',
      height: 6,
      borderRadius: 4,
      overflow: 'hidden',
      marginBottom: 18,
    },
    title: { color: theme.text, fontSize: fs(28), fontWeight: '800' },
    subtitle: { color: theme.textSecondary, fontSize: fs(13), marginTop: 8, lineHeight: fs(19) },
    sectionTitle: { color: theme.text, fontSize: fs(13), fontWeight: '700', marginBottom: 10, marginTop: 18 },
    roleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    roleCard: {
      width: '48%',
      borderRadius: 14,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.inputBg,
      padding: 14,
    },
    roleCardActive: { borderColor: theme.primary, backgroundColor: `${theme.primary}18` },
    roleTitle: { color: theme.text, fontSize: fs(12), fontWeight: '700' },
    roleSubtitle: { color: theme.textSecondary, fontSize: fs(11), marginTop: 4, lineHeight: fs(16) },
    hintBox: {
      marginTop: 14,
      borderRadius: 12,
      padding: 12,
      backgroundColor: `${theme.primary}14`,
      borderWidth: 1,
      borderColor: `${theme.primary}22`,
    },
    hintText: { color: theme.primary, fontSize: fs(12), fontWeight: '700' },
    label: { color: theme.textSecondary, fontSize: fs(12), fontWeight: '700', marginBottom: 6, marginTop: 12 },
    input: {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.inputBg,
      color: theme.text,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: fs(14),
    },
    primaryButton: {
      marginTop: 18,
      borderRadius: 12,
      backgroundColor: theme.primary,
      paddingVertical: 14,
      alignItems: 'center',
    },
    primaryLabel: { color: '#fff', fontSize: fs(15), fontWeight: '800' },
    secondaryButton: { marginTop: 12, alignItems: 'center' },
    secondaryLabel: { color: theme.textSecondary, fontSize: fs(13), fontWeight: '700' },
  });

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top + 24 : 0}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <View style={styles.topStripe}>
            <View style={{ flex: 1, backgroundColor: '#FF9933' }} />
            <View style={{ flex: 1, backgroundColor: '#FFFFFF' }} />
            <View style={{ flex: 1, backgroundColor: '#138808' }} />
          </View>

          <Text style={styles.title}>Staff Portal</Text>
          <Text style={styles.subtitle}>Helpdesk, officer, supervisor, emergency, and audit operations in the same Samadhan mobile application.</Text>

          <Text style={styles.sectionTitle}>Choose your role context</Text>
          <View style={styles.roleGrid}>
            {roleHints.map((role) => {
              const isActive = selectedRole === role.key;
              return (
                <TouchableOpacity
                  key={role.key}
                  style={[styles.roleCard, isActive && styles.roleCardActive]}
                  onPress={() => setSelectedRole(role.key)}
                >
                  <Text style={styles.roleTitle}>{role.title}</Text>
                  <Text style={styles.roleSubtitle}>{role.subtitle}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.hintBox}>
            <Text style={styles.hintText}>{selectedHint}</Text>
          </View>

          <Text style={styles.label}>Login ID</Text>
          <TextInput
            style={styles.input}
            value={loginId}
            onChangeText={setLoginId}
            autoCapitalize="none"
            placeholder="superadmin or issued office login"
            placeholderTextColor={theme.textSecondary}
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="Enter password"
            placeholderTextColor={theme.textSecondary}
          />

          <TouchableOpacity style={styles.primaryButton} onPress={submit} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryLabel}>Login to Staff Desk</Text>}
          </TouchableOpacity>

          <TouchableOpacity style={styles.secondaryButton} onPress={() => navigation.goBack()}>
            <Text style={styles.secondaryLabel}>Back to citizen login</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default StaffLoginScreen;
