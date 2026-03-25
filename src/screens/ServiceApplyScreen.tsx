// src/screens/ServiceApplyScreen.tsx
import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Alert, ActivityIndicator, KeyboardAvoidingView, Platform
} from 'react-native';
import { useTheme }  from '../contexts/ThemeContext';
import { useI18n }   from '../i18n';
import { useA11y }   from '../contexts/AccessibilityContext';
import { apiClient } from '../services/api';

export const ServiceApplyScreen = ({ route, navigation }: { route: any; navigation: any }) => {
  const service     = route.params?.service;
  const { theme }   = useTheme();
  const { fs }      = useA11y();
  const { t, lang } = useI18n();

  const [notes,     setNotes]     = useState('');
  const [loading,   setLoading]   = useState(false);
  const [submitted, setSubmitted] = useState<string|null>(null);

  if (!service) return null;

  const handleSubmit = async () => {
    if (!notes.trim()) { Alert.alert('Required', 'Please add application notes'); return; }
    Alert.alert(
      'Confirm Application',
      'Please confirm that you want to submit this service application now.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Submit',
          onPress: async () => {
            setLoading(true);
            try {
              const { data } = await apiClient.post('/services/apply', {
                serviceId: service.id, notes: notes.trim()
              });
              const applicationNumber = data.data?.applicationNumber || 'Submitted';
              setSubmitted(applicationNumber);
              Alert.alert('Application Confirmed', `Application ${applicationNumber} submitted successfully.`);
            } catch (e: any) {
              Alert.alert('Error', e.response?.data?.title || t.common.error);
            } finally { setLoading(false); }
          }
        }
      ]
    );
  };

  const s = StyleSheet.create({
    container:    { flex:1, backgroundColor:theme.background },
    header:       { backgroundColor:theme.surface, paddingTop:Platform.OS==='ios'?52:16,
                    paddingBottom:12, paddingHorizontal:16, flexDirection:'row', alignItems:'center',
                    borderBottomWidth:1, borderBottomColor:theme.border },
    title:        { fontSize:fs(18), fontWeight:'800', color:theme.text, flex:1 },
    card:         { backgroundColor:theme.surface, borderRadius:14, margin:14, padding:18, elevation:2 },
    svcIcon:      { fontSize:48, textAlign:'center', marginBottom:8 },
    svcTitle:     { fontSize:fs(22), fontWeight:'800', color:theme.primary, textAlign:'center' },
    row:          { flexDirection:'row', justifyContent:'space-between', paddingVertical:8,
                    borderBottomWidth:.5, borderBottomColor:theme.border+'55' },
    label:        { fontSize:fs(13), color:theme.textSecondary },
    value:        { fontSize:fs(13), color:theme.text, fontWeight:'600', textAlign:'right', flex:1 },
    input:        { backgroundColor:theme.inputBg, borderWidth:1.5, borderColor:theme.border,
                    borderRadius:10, padding:12, fontSize:fs(14), color:theme.text,
                    minHeight:80, textAlignVertical:'top', marginTop:8 },
    btn:          { backgroundColor:theme.primary, borderRadius:12, padding:15, alignItems:'center', margin:14 },
    btnTxt:       { color:'#fff', fontSize:fs(16), fontWeight:'800' },
    success:      { flex:1, justifyContent:'center', alignItems:'center', padding:28 },
    successIcon:  { fontSize:64, marginBottom:16 },
    successTitle: { fontSize:fs(22), fontWeight:'800', color:theme.secondary, textAlign:'center' },
    successNum:   { fontSize:fs(16), color:theme.text, fontWeight:'700', marginTop:8 },
    successSub:   { fontSize:fs(13), color:theme.textSecondary, textAlign:'center', marginTop:8 },
    backBtn:      { marginTop:24, backgroundColor:theme.primary+'22', borderRadius:10,
                    paddingHorizontal:20, paddingVertical:12 },
  });

  if (submitted) return (
    <View style={[s.container, s.success]}>
      <Text style={s.successIcon}>✅</Text>
      <Text style={s.successTitle}>{t.services.applySuccess || 'Application Submitted'}</Text>
      <Text style={s.successNum}>{t.services.appNumber}: {submitted}</Text>
      <Text style={s.successSub}>You can track your application in My Services</Text>
      <TouchableOpacity style={s.backBtn} onPress={() => navigation.navigate('Services')}>
        <Text style={{color:theme.primary, fontWeight:'700', fontSize:fs(14)}}>
          View My Applications
        </Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={s.container}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{marginRight:12}}>
          <Text style={{fontSize:fs(22), color:theme.primary}}>←</Text>
        </TouchableOpacity>
        <Text style={s.title}>{t.services.apply}</Text>
      </View>

      <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
        <ScrollView>
          <View style={s.card}>
            <Text style={s.svcIcon}>{service.iconEmoji||'🏛️'}</Text>
            <Text style={s.svcTitle}>
              {lang==='or' && service.nameOr ? service.nameOr : service.nameEn}
            </Text>
            {[
              { l:'Fee',             v:service.feeAmount>0 ? `₹${service.feeAmount}` : 'Free' },
              { l:'Processing Time', v:`${service.processingDays} working days` },
            ].map(r => (
              <View key={r.l} style={s.row}>
                <Text style={s.label}>{r.l}</Text>
                <Text style={s.value}>{r.v}</Text>
              </View>
            ))}

            {service.requiredDocs?.length > 0 && (
              <View style={{marginTop:12}}>
                <Text style={[s.label, {fontWeight:'700', marginBottom:6}]}>Required Documents:</Text>
                {service.requiredDocs.map((doc: string, i: number) => (
                  <Text key={i} style={{fontSize:fs(12), color:theme.text, marginBottom:3}}>• {doc}</Text>
                ))}
              </View>
            )}
          </View>

          <View style={{paddingHorizontal:14}}>
            <Text style={{fontSize:fs(14), fontWeight:'700', color:theme.text, marginBottom:4}}>
              Application Notes *
            </Text>
            <Text style={{fontSize:fs(12), color:theme.textSecondary, marginBottom:8}}>
              Briefly describe your requirement and any relevant details
            </Text>
            <TextInput style={s.input}
              placeholder="Enter your application details..."
              placeholderTextColor={theme.textSecondary}
              value={notes} onChangeText={setNotes} multiline maxLength={500}/>
            <Text style={{fontSize:fs(11), color:theme.textSecondary, textAlign:'right', marginTop:4}}>
              {notes.length}/500
            </Text>
          </View>
        </ScrollView>

        <TouchableOpacity style={s.btn} onPress={handleSubmit} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff"/> :
            <Text style={s.btnTxt}>{t.services.apply} →</Text>}
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </View>
  );
};

export default ServiceApplyScreen;
