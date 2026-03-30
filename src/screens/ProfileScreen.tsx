import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, Switch, Alert
} from 'react-native';
import { useTheme }     from '../contexts/ThemeContext';
import { useI18n }      from '../i18n';
import { useA11y }      from '../contexts/AccessibilityContext';
import { useAuthStore } from '../store/authStore';
import { apiClient }    from '../services/api';
import { useBiometric } from '../hooks';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const ProfileScreen = ({ navigation }: { navigation: any }) => {
  const { theme, isDark, toggleDark } = useTheme();
  const { t, lang, setLang }          = useI18n();
  const { fs, fontScale, setFontScale, toggleHighContrast, highContrast } = useA11y();
  const { profile, logout }           = useAuthStore();
  const insets = useSafeAreaInsets();
  const initial = (profile?.fullName?.trim()?.[0] ?? 'P').toUpperCase();

  const [biometricEnabled,   setBioEnable] = useState(profile?.biometricEnabled ?? false);
  const { isAvailable: biometricAvailable, authenticate } = useBiometric();

  const handleBiometricToggle = async () => {
    if (!biometricAvailable) {
      Alert.alert('Not Available', 'Biometric hardware not available on this device');
      return;
    }
    const success = await authenticate('Verify identity to toggle biometric lock');
    if (success) {
      const next = !biometricEnabled;
      setBioEnable(next);
      try { await apiClient.patch('/citizens/profile', { biometricEnabled: next }); } catch {}
      Alert.alert('Preference Updated', `Biometric lock ${next ? 'enabled' : 'disabled'} successfully.`);
    }
  };

  const handleLogout = () => {
    Alert.alert(t.profile.logout, 'Are you sure you want to logout?', [
      { text: t.common.cancel, style:'cancel' },
      { text: t.profile.logout, style:'destructive', onPress: logout }
    ]);
  };

  const clayBase = '#f4f5fb';
  const s = StyleSheet.create({
    container: { flex:1, backgroundColor: clayBase, paddingTop: insets.top },
    heroCard: {
      margin: 16,
      borderRadius: 34,
      padding: 12,
      backgroundColor: clayBase,
      shadowColor: '#ffffff',
      shadowOffset: { width: -8, height: -8 },
      shadowOpacity: 1,
      shadowRadius: 10,
      elevation: 5,
      borderWidth: 0.4,
      borderColor: '#e8ecf6',
    },
    heroInner: {
      backgroundColor: '#ffffff',
      borderRadius: 30,
      paddingVertical: 32,
      paddingHorizontal: 26,
      alignItems: 'center',
      shadowColor: '#b3b9c6',
      shadowOffset: { width: 8, height: 12 },
      shadowOpacity: 0.25,
      shadowRadius: 18,
      elevation: 6,
    },
    avatar: {
      width: 90,
      height: 90,
      borderRadius: 48,
      backgroundColor: theme.primary + '20',
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: 0,
      borderWidth: 2,
      borderColor: '#fff',
    },
    initialText: { fontSize: fs(36), color: theme.primary, fontWeight: '800' },
    name: { fontSize: fs(20), fontWeight: '800', color: theme.text, marginTop: 14 },
    mobile: { fontSize: fs(14), color: theme.textSecondary, marginTop: 4 },
    statsWrap: { flexDirection:'row', marginTop:20, justifyContent:'space-between', width:'100%' },
    statCard: {
      flex: 1,
      marginHorizontal: 6,
      backgroundColor: '#ffffff',
      borderRadius: 20,
      paddingVertical: 16,
      alignItems: 'center',
      borderWidth: 0.5,
      borderColor: '#dfe3eb',
      shadowColor: '#ffffff',
      shadowOffset: { width: -6, height: -6 },
      shadowOpacity: 1,
      shadowRadius: 10,
      elevation: 3,
    },
    statValue: { fontSize: fs(22), fontWeight: '800', color: theme.primary },
    statLabel: { fontSize: fs(11), color: theme.textSecondary, textTransform: 'uppercase', letterSpacing: 0.3 },
    statRow: { flexDirection: 'row', marginTop: 28, justifyContent: 'space-between', width: '100%' },
    section: {
      backgroundColor: clayBase,
      borderRadius: 20,
      marginHorizontal: 16,
      marginTop: 16,
      padding: 18,
      borderWidth: 0.3,
      borderColor: '#e4e7f0',
      shadowColor: '#ffffff',
      shadowOffset: { width: -5, height: -5 },
      shadowOpacity: 1,
      shadowRadius: 10,
      elevation: 2,
    },
    sectionClayd: {
      backgroundColor: '#ffffff',
      borderRadius: 18,
      padding: 16,
      borderWidth: 0.4,
      borderColor: '#e4e7f0',
      shadowColor: '#bfc5d3',
      shadowOffset: { width: 6, height: 6 },
      shadowOpacity: 0.35,
      shadowRadius: 10,
      elevation: 4,
    },
    sectionHdr:{ fontSize:fs(12), fontWeight:'700', color:theme.textSecondary, marginBottom:12, letterSpacing:0.4 },
    row:       { flexDirection:'row', justifyContent:'space-between', alignItems:'center',
                 paddingVertical:12, borderBottomWidth:0.8, borderBottomColor:theme.border },
    rowLast:   { borderBottomWidth:0 },
    rowIconLabel:{ flexDirection:'row', alignItems:'center' },
    rowIcon:   { marginRight:10 },
    rowLabel:  { fontSize:fs(14), color:theme.text },
    rowSub:    { fontSize:fs(12), color:theme.textSecondary },
    langPicker:{ flexDirection:'row', gap:10, justifyContent:'space-between' },
    langChoice:{ flex:1, paddingVertical:14, borderRadius:12, borderWidth:1.5, alignItems:'center', flexDirection:'row',
                 justifyContent:'center', gap:6 },
    logoutBtn: { margin:16, backgroundColor:theme.danger, borderRadius:14,
                 paddingVertical:14, alignItems:'center', flexDirection:'row', justifyContent:'center', gap:8 },
    logoutText:{ color:'#fff', fontSize:fs(16), fontWeight:'700' },
  });

  return (
    <ScrollView style={s.container} contentContainerStyle={{paddingBottom:32}}>
      {/* Profile card */}
      <View style={s.heroCard}>
        <View style={s.heroInner}>
          <View style={s.avatar}>
            <Text style={s.initialText}>{initial}</Text>
          </View>
          <Text style={s.name}>{profile?.fullName || 'Citizen'}</Text>
          <Text style={s.mobile}>+91 {profile?.mobile}</Text>
          {profile?.voterId && (
            <Text style={[s.mobile, { marginTop: 4 }]}>🪪 {profile.voterId}</Text>
          )}
          <View style={s.statRow}>
            {[
              { val: profile?.totalComplaints || 0, lbl: t.profile.complaints },
              { val: '–', lbl: t.profile.resolved },
            ].map((stat) => (
              <View key={stat.lbl} style={s.statCard}>
                <Text style={s.statValue}>{stat.val}</Text>
                <Text style={s.statLabel}>{stat.lbl}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      {/* Appearance */}
      <View style={[s.section, s.sectionClayd]}>
        <Text style={s.sectionHdr}>APPEARANCE</Text>
        <View style={s.row}>
          <View style={s.rowIconLabel}>
            <Ionicons name="moon-outline" size={18} color={theme.text} style={s.rowIcon} />
            <Text style={s.rowLabel}>{t.profile.darkMode}</Text>
          </View>
          <Switch value={isDark} onValueChange={toggleDark}
            trackColor={{false:theme.border, true:theme.primary}}/>
        </View>
        <View style={s.row}>
          <View>
            <View style={s.rowIconLabel}>
              <Ionicons name="text-outline" size={16} color={theme.text} style={s.rowIcon} />
              <Text style={s.rowLabel}>{t.profile.fontSize}</Text>
            </View>
            <Text style={s.rowSub}>{Math.round(fontScale*100)}%</Text>
          </View>
          <View style={{flexDirection:'row', gap:8, alignItems:'center'}}>
            {[0.8, 1.0, 1.3, 1.6, 2.0].map(scale => (
              <TouchableOpacity key={scale}
                style={{width:32, height:32, borderRadius:6,
                  backgroundColor:Math.abs(fontScale-scale)<0.05 ? theme.primary : theme.inputBg,
                  justifyContent:'center', alignItems:'center'}}
                onPress={() => setFontScale(scale)}>
                <Text style={{color:Math.abs(fontScale-scale)<.05?'#fff':theme.text,
                  fontSize:11, fontWeight:'700'}}>
                  {scale===1?'A':scale<1?'a':'A+'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
        <View style={[s.row, {borderBottomWidth:0}]}>
          <View style={s.rowIconLabel}>
            <Ionicons name="contrast-outline" size={18} color={theme.text} style={s.rowIcon} />
            <Text style={s.rowLabel}>High Contrast</Text>
          </View>
          <Switch value={highContrast} onValueChange={toggleHighContrast}
            trackColor={{false:theme.border, true:theme.primary}}/>
        </View>
      </View>

      {/* Language */}
      <View style={[s.section, s.sectionClayd]}>
        <Text style={s.sectionHdr}>LANGUAGE</Text>
        <View style={{flexDirection:'row', gap:10}}>
          {[
            { code: 'en', icon: 'globe-outline', label: 'English' },
            { code: 'or', icon: 'language-outline', label: 'ଓଡ଼ିଆ' },
          ].map((choice) => (
            <TouchableOpacity
              key={choice.code}
              style={{
                flex: 1,
                paddingVertical: 12,
                borderRadius: 10,
                alignItems: 'center',
                flexDirection: 'row',
                justifyContent: 'center',
                gap: 6,
                backgroundColor: lang === choice.code ? theme.primary : theme.inputBg,
                borderWidth: 1.5,
                borderColor: lang === choice.code ? theme.primary : theme.border,
              }}
              onPress={() => setLang(choice.code as 'en' | 'or')}
            >
              <Ionicons
                name={choice.icon as Ionicons['name']}
                size={18}
                color={lang === choice.code ? '#fff' : theme.text}
              />
              <Text
                style={{
                  fontSize: fs(15),
                  fontWeight: '700',
                  color: lang === choice.code ? '#fff' : theme.text,
                }}
              >
                {choice.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Security */}
      {/* <View style={s.section}>
        <Text style={s.sectionHdr}>SECURITY</Text>
        {biometricAvailable && (
          <View style={s.row}>
            <View>
              <View style={s.rowIconLabel}>
                <Ionicons name="lock-closed-outline" size={16} color={theme.text} style={s.rowIcon} />
                <Text style={s.rowLabel}>{t.profile.biometric}</Text>
              </View>
              <Text style={s.rowSub}>Fingerprint / Face unlock on app open</Text>
            </View>
            <Switch value={biometricEnabled} onValueChange={handleBiometricToggle}
              trackColor={{false:theme.border, true:theme.primary}}/>
          </View>
        )}
      </View> */}

        <TouchableOpacity style={s.logoutBtn} onPress={handleLogout}>
          <View style={{flexDirection:'row', alignItems:'center', gap:8}}>
            <Ionicons name="log-out-outline" size={18} color="#fff" />
            <Text style={s.logoutText}>{t.profile.logout}</Text>
          </View>
        </TouchableOpacity>
    </ScrollView>
  );
};

export default ProfileScreen;
