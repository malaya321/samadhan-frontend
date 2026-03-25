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

export const ProfileScreen = ({ navigation }: { navigation: any }) => {
  const { theme, isDark, toggleDark } = useTheme();
  const { t, lang, setLang }          = useI18n();
  const { fs, fontScale, setFontScale, toggleHighContrast, highContrast } = useA11y();
  const { profile, logout }           = useAuthStore();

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

  const s = StyleSheet.create({
    container: { flex:1, backgroundColor:theme.background },
    section:   { backgroundColor:theme.surface, borderRadius:14, marginHorizontal:16,
                 marginTop:12, padding:16, elevation:1 },
    sectionHdr:{ fontSize:fs(13), fontWeight:'700', color:theme.textSecondary, marginBottom:8 },
    avatar:    { width:72, height:72, borderRadius:36, backgroundColor:theme.primary,
                 justifyContent:'center', alignItems:'center' },
    avatarTxt: { fontSize:fs(28), color:'#fff', fontWeight:'700' },
    name:      { fontSize:fs(18), fontWeight:'800', color:theme.text, marginTop:8 },
    mobile:    { fontSize:fs(14), color:theme.textSecondary, marginTop:2 },
    row:       { flexDirection:'row', justifyContent:'space-between', alignItems:'center',
                 paddingVertical:13, borderBottomWidth:.5, borderBottomColor:theme.border },
    rowLabel:  { fontSize:fs(14), color:theme.text },
    rowSub:    { fontSize:fs(12), color:theme.textSecondary },
    logoutBtn: { margin:16, backgroundColor:theme.danger, borderRadius:12,
                 paddingVertical:14, alignItems:'center' },
    logoutText:{ color:'#fff', fontSize:fs(16), fontWeight:'700' },
  });

  return (
    <ScrollView style={s.container} contentContainerStyle={{paddingBottom:32}}>
      {/* Profile card */}
      <View style={[s.section, {alignItems:'center', paddingVertical:24}]}>
        <View style={s.avatar}>
          <Text style={s.avatarTxt}>{profile?.fullName?.[0]?.toUpperCase() || 'U'}</Text>
        </View>
        <Text style={s.name}>{profile?.fullName || 'Citizen'}</Text>
        <Text style={s.mobile}>+91 {profile?.mobile}</Text>
        {profile?.voterId && (
          <Text style={[s.mobile, {marginTop:4}]}>🪪 {profile.voterId}</Text>
        )}
        <View style={{flexDirection:'row', marginTop:16, gap:24}}>
          {[
            { val:profile?.totalComplaints||0, lbl:t.profile.complaints },
            { val:'–', lbl:t.profile.resolved }
          ].map(stat => (
            <View key={stat.lbl} style={{alignItems:'center'}}>
              <Text style={{fontSize:fs(22), fontWeight:'800', color:theme.primary}}>{stat.val}</Text>
              <Text style={{fontSize:fs(12), color:theme.textSecondary}}>{stat.lbl}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Appearance */}
      <View style={s.section}>
        <Text style={s.sectionHdr}>APPEARANCE</Text>
        <View style={s.row}>
          <Text style={s.rowLabel}>🌙 {t.profile.darkMode}</Text>
          <Switch value={isDark} onValueChange={toggleDark}
            trackColor={{false:theme.border, true:theme.primary}}/>
        </View>
        <View style={s.row}>
          <View>
            <Text style={s.rowLabel}>🔡 {t.profile.fontSize}</Text>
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
          <Text style={s.rowLabel}>🔲 High Contrast</Text>
          <Switch value={highContrast} onValueChange={toggleHighContrast}
            trackColor={{false:theme.border, true:theme.primary}}/>
        </View>
      </View>

      {/* Language */}
      <View style={s.section}>
        <Text style={s.sectionHdr}>LANGUAGE</Text>
        <View style={{flexDirection:'row', gap:10}}>
          {(['en','or'] as const).map(l => (
            <TouchableOpacity key={l}
              style={{flex:1, paddingVertical:12, borderRadius:10, alignItems:'center',
                backgroundColor:lang===l ? theme.primary : theme.inputBg,
                borderWidth:1.5, borderColor:lang===l ? theme.primary : theme.border}}
              onPress={() => setLang(l)}>
              <Text style={{fontSize:fs(15), fontWeight:'700', color:lang===l?'#fff':theme.text}}>
                {l==='en' ? '🇬🇧 English' : '🔵 ଓ‌ଡ‌ି‌ଆ'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Security */}
      <View style={s.section}>
        <Text style={s.sectionHdr}>SECURITY</Text>
        {biometricAvailable && (
          <View style={s.row}>
            <View>
              <Text style={s.rowLabel}>🔐 {t.profile.biometric}</Text>
              <Text style={s.rowSub}>Fingerprint / Face unlock on app open</Text>
            </View>
            <Switch value={biometricEnabled} onValueChange={handleBiometricToggle}
              trackColor={{false:theme.border, true:theme.primary}}/>
          </View>
        )}
      </View>

      <TouchableOpacity style={s.logoutBtn} onPress={handleLogout}>
        <Text style={s.logoutText}>🚪 {t.profile.logout}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

export default ProfileScreen;
