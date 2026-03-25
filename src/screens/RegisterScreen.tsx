// src/screens/RegisterScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Alert, ActivityIndicator, KeyboardAvoidingView, ScrollView,
  Platform, Switch
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme }     from '../contexts/ThemeContext';
import { useI18n }      from '../i18n';
import { useA11y }      from '../contexts/AccessibilityContext';
import { useAuthStore } from '../store/authStore';
import { apiClient }    from '../services/api';
import {
  extractValidationErrors,
  getErrorMessage,
} from '../utils/errorValidation';

const REGISTER_ERROR_MAP: Record<string, string> = {
  dateOfBirth: 'dob',
  full_name: 'fullName',
  voter_id: 'voterId',
  wardId: 'wardId',
  localityId: 'localityId',
  mobile_number: 'mobile',
  pinCode: 'pincode',
  pincode: 'pincode',
};

const mapRegisterErrors = (errors: Record<string, string>) => {
  const mapped: Record<string, string> = {};
  Object.entries(errors).forEach(([key, value]) => {
    if (key === 'general') return;
    mapped[REGISTER_ERROR_MAP[key] ?? key] = value;
  });
  return mapped;
};

export const RegisterScreen = ({ navigation }: { navigation: any }) => {
  const { theme } = useTheme();
  const { t }     = useI18n();
  const { fs }    = useA11y();
  const { clearAuth } = useAuthStore();

  const [form, setForm] = useState({
    fullName:'', mobile:'', email:'', voterId:'', dob:'',
    gender:'', occupation:'', isDisabled:false,
    wardId:0, localityId:0, address:'', pincode:'', preferredLang:'en',
  });
  const [wards,      setWards]      = useState<any[]>([]);
  const [localities, setLocalities] = useState<any[]>([]);
  const [loading,    setLoading]    = useState(false);
  const [errors,     setErrors]     = useState<Record<string,string>>({});

  useEffect(() => {
    apiClient.get('/masters/wards').then(r => setWards(r.data.data || []));
  }, []);

  useEffect(() => {
    if (form.wardId) {
      apiClient.get(`/masters/localities?wardId=${form.wardId}`)
        .then(r => setLocalities(r.data.data || []));
    }
  }, [form.wardId]);

  const validate = (): boolean => {
    const errs: Record<string,string> = {};
    if (!form.fullName.trim() || form.fullName.length < 2) errs.fullName = t.auth.nameMin;
    if (!/^[6-9][0-9]{9}$/.test(form.mobile))              errs.mobile   = t.auth.invalidMobile;
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      errs.email = (t.auth as any).emailInvalid || 'Invalid email';
    if (form.voterId && !/^[A-Z]{3}[0-9]{7}$/.test(form.voterId.toUpperCase()))
      errs.voterId = t.auth.voterFormat;
    if (form.dob) {
      const age = (Date.now() - new Date(form.dob).getTime()) / (365.25*24*3600*1000);
      if (age < 18) errs.dob = t.auth.dobMin;
    }
    if (!form.wardId) errs.wardId = t.auth.ward + ' required';
    if (form.pincode.trim() && !/^[1-9][0-9]{5}$/.test(form.pincode.trim()))
      errs.pincode = (t.auth as any).pincodeInvalid || 'Invalid pincode';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) return;
    Alert.alert(
      'Confirm Registration',
      'Please confirm that you want to create this citizen account now.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Create Account',
          onPress: async () => {
            setLoading(true);
            try {
              await apiClient.post('/auth/register', {
                ...form,
                email:       form.email.trim() || undefined,
                voterId:     form.voterId.toUpperCase() || undefined,
                dateOfBirth: form.dob || undefined,
                gender:      form.gender || undefined,
                occupation:  form.occupation || undefined,
              });
              await clearAuth();
              Alert.alert(
                'Registered',
                'Account created successfully. Please login with OTP.',
                [{ text: 'OK', onPress: () => navigation.replace('Login', { mobile: form.mobile }) }],
              );
            } catch (e: any) {
              const rawMessage = getErrorMessage(e, t.common.error);
              if (rawMessage.toLowerCase().includes('mobile already registered')) {
                Alert.alert(
                  'Mobile Already Registered',
                  'This mobile number is already registered. Please login using OTP.',
                  [
                    { text: 'Login', onPress: () => navigation.replace('Login', { mobile: form.mobile }) },
                    { text: 'Cancel', style: 'cancel' }
                  ]
                );
                return;
              }

              const validationErrors = extractValidationErrors(e);
              const mappedErrors = mapRegisterErrors(validationErrors);
              if (Object.keys(mappedErrors).length) {
                setErrors((prev) => ({ ...prev, ...mappedErrors }));
              }

              const message = validationErrors.general || rawMessage;
              if (validationErrors.general || Object.keys(mappedErrors).length === 0) {
                Alert.alert('Registration Failed', message);
              }
            } finally { setLoading(false); }
          }
        }
      ]
    );
  };

  const s = StyleSheet.create({
    container:  { flex:1, backgroundColor:theme.background },
    header:     { backgroundColor:theme.surface, paddingTop:Platform.OS==='ios'?52:16,
                  paddingBottom:12, paddingHorizontal:16, borderBottomWidth:1,
                  borderBottomColor:theme.border, flexDirection:'row', alignItems:'center' },
    title:      { fontSize:fs(19), fontWeight:'800', color:theme.text, flex:1, textAlign:'center' },
    scroll:     { padding:16 },
    label:      { fontSize:fs(13), fontWeight:'600', color:theme.text, marginBottom:6, marginTop:12 },
    input:      { backgroundColor:theme.inputBg, borderWidth:1.5, borderColor:theme.border,
                  borderRadius:10, paddingHorizontal:13, paddingVertical:12,
                  fontSize:fs(15), color:theme.text },
    error:      { fontSize:fs(12), color:theme.danger, marginTop:4 },
    chip:       { paddingHorizontal:12, paddingVertical:7, borderRadius:18, borderWidth:1.5,
                  borderColor:theme.border, marginRight:8, marginBottom:6, backgroundColor:theme.inputBg },
    chipActive: { backgroundColor:theme.primary, borderColor:theme.primary },
    chipText:   { fontSize:fs(13), color:theme.text },
    chipTextA:  { color:'#fff', fontWeight:'600' },
    submitBtn:  { backgroundColor:theme.primary, borderRadius:12, paddingVertical:14,
                  alignItems:'center', marginTop:24, marginBottom:8 },
    submitText: { color:'#fff', fontSize:fs(16), fontWeight:'800' },
    sectionDiv: { height:1, backgroundColor:theme.border, marginVertical:16 },
    switchRow:  { flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginTop:12 },
  });

  const genders     = ['Male','Female','Other','PreferNotToSay'];
  const occupations = ['Farmer','GovernmentEmployee','PrivateEmployee','SelfEmployed',
                       'Student','Homemaker','DailyWageLaborer','Unemployed','Retired','Other'];

  return (
    <View style={s.container}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{marginRight:8}}>
          <Ionicons name="arrow-back" size={fs(22)} color={theme.primary} />
        </TouchableOpacity>
        <Text style={s.title}>{t.auth.registerTitle}</Text>
        <View style={{width:40}}/>
      </View>

      <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
        <ScrollView style={s.scroll} keyboardShouldPersistTaps="handled">

          <Text style={s.label}>{t.auth.mobilePlaceholder} *</Text>
          <TextInput style={s.input} keyboardType="phone-pad" maxLength={10}
            placeholder="10-digit mobile" placeholderTextColor={theme.textSecondary}
            value={form.mobile} onChangeText={v => setForm(p => ({...p, mobile:v}))}/>
          {errors.mobile && <Text style={s.error}>{errors.mobile}</Text>}

          <Text style={s.label}>{t.auth.fullName}</Text>
          <TextInput style={s.input} placeholder={t.auth.namePlaceholder}
            placeholderTextColor={theme.textSecondary}
            value={form.fullName} onChangeText={v => setForm(p => ({...p, fullName:v}))}/>
          {errors.fullName && <Text style={s.error}>{errors.fullName}</Text>}

          <Text style={s.label}>{(t.auth as any).email || 'Email'}</Text>
          <TextInput
            style={s.input}
            placeholder={(t.auth as any).emailPlaceholder || 'name@example.com'}
            placeholderTextColor={theme.textSecondary}
            keyboardType="email-address"
            autoCapitalize="none"
            value={form.email}
            onChangeText={(v) => setForm((p) => ({ ...p, email: v }))}
          />
          {errors.email && <Text style={s.error}>{errors.email}</Text>}

          <Text style={s.label}>{t.auth.voterId}</Text>
          <TextInput style={s.input} placeholder={t.auth.voterPlaceholder}
            placeholderTextColor={theme.textSecondary} autoCapitalize="characters" maxLength={10}
            value={form.voterId} onChangeText={v => setForm(p => ({...p, voterId:v.toUpperCase()}))}/>
          {errors.voterId && <Text style={s.error}>{errors.voterId}</Text>}

          <Text style={s.label}>{t.auth.dob}</Text>
          <TextInput style={s.input} placeholder="YYYY-MM-DD"
            placeholderTextColor={theme.textSecondary} keyboardType="numeric"
            value={form.dob} onChangeText={v => setForm(p => ({...p, dob:v}))}/>
          {errors.dob && <Text style={s.error}>{errors.dob}</Text>}

          <Text style={s.label}>{t.auth.gender}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {genders.map(g => (
              <TouchableOpacity key={g} style={[s.chip, form.gender===g && s.chipActive]}
                onPress={() => setForm(p => ({...p, gender:g}))}>
                <Text style={[s.chipText, form.gender===g && s.chipTextA]}>{g}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={s.label}>{t.auth.occupation}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {occupations.map(o => (
              <TouchableOpacity key={o} style={[s.chip, form.occupation===o && s.chipActive]}
                onPress={() => setForm(p => ({...p, occupation:o}))}>
                <Text style={[s.chipText, form.occupation===o && s.chipTextA]}>{o}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={s.switchRow}>
            <Text style={s.label}>{t.auth.disability}</Text>
            <Switch value={form.isDisabled}
              onValueChange={v => setForm(p => ({...p, isDisabled:v}))}
              trackColor={{false:theme.border, true:theme.primary}}/>
          </View>

          <View style={s.sectionDiv}/>

          <Text style={s.label}>{t.auth.ward}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {wards.map(w => (
              <TouchableOpacity key={w.id} style={[s.chip, form.wardId===w.id && s.chipActive]}
                onPress={() => setForm(p => ({...p, wardId:w.id, localityId:0}))}>
                <Text style={[s.chipText, form.wardId===w.id && s.chipTextA]}>{w.wardNameEn}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          {errors.wardId && <Text style={s.error}>{errors.wardId}</Text>}

          {localities.length > 0 && (
            <>
              <Text style={s.label}>{t.auth.locality}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {localities.map(l => (
                  <TouchableOpacity key={l.id}
                    style={[s.chip, form.localityId===l.id && s.chipActive]}
                    onPress={() => setForm(p => ({...p, localityId:l.id}))}>
                    <Text style={[s.chipText, form.localityId===l.id && s.chipTextA]}>
                      {l.localityNameEn}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </>
          )}

          <Text style={s.label}>Address</Text>
          <TextInput style={[s.input, {minHeight:70, textAlignVertical:'top'}]}
            placeholder="House No., Street, Area" multiline
            placeholderTextColor={theme.textSecondary}
            value={form.address} onChangeText={v => setForm(p => ({...p, address:v}))}/>

          <Text style={s.label}>{(t.auth as any).pincode || 'Pincode'}</Text>
          <TextInput
            style={s.input}
            placeholder={(t.auth as any).pincodePlaceholder || '6-digit pincode'}
            placeholderTextColor={theme.textSecondary}
            keyboardType="numeric"
            maxLength={6}
            value={form.pincode}
            onChangeText={(v) => setForm((p) => ({ ...p, pincode: v.replace(/[^0-9]/g, '') }))}
          />
          {errors.pincode && <Text style={s.error}>{errors.pincode}</Text>}

          <Text style={s.label}>{t.auth.language}</Text>
          <View style={{flexDirection:'row', gap:10}}>
            {(['en','or'] as const).map(l => (
              <TouchableOpacity key={l}
                style={[s.chip, {flex:1, alignItems:'center'}, form.preferredLang===l && s.chipActive]}
                onPress={() => setForm(p => ({...p, preferredLang:l}))}>
                <Text style={[s.chipText, form.preferredLang===l && s.chipTextA]}>
                  {l==='en' ? '🇬🇧 English' : '🔵 Odia'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={s.submitBtn} onPress={handleRegister} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff"/> :
              <Text style={s.submitText}>{t.auth.createAccount}</Text>}
          </TouchableOpacity>

          <TouchableOpacity style={{alignItems:'center', marginBottom:24}}
            onPress={() => navigation.navigate('Login')}>
            <Text style={{fontSize:fs(13), color:theme.primary, fontWeight:'600'}}>
              Already registered? Login
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default RegisterScreen;
