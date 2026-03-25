// src/screens/ServicesScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  FlatList, ScrollView, Platform, ActivityIndicator
} from 'react-native';
import { useTheme }  from '../contexts/ThemeContext';
import { useI18n }   from '../i18n';
import { useA11y }   from '../contexts/AccessibilityContext';
import { apiClient } from '../services/api';

export const ServicesScreen = ({ navigation }: { navigation: any }) => {
  const { theme }   = useTheme();
  const { t, lang } = useI18n();
  const { fs }      = useA11y();

  const [services, setServices] = useState<any[]>([]);
  const [myApps,   setMyApps]   = useState<any[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [tab,      setTab]      = useState<'browse'|'myapps'>('browse');

  useEffect(() => {
    Promise.all([
      apiClient.get('/services'),
      apiClient.get('/services/my-applications'),
    ]).then(([svcRes, appRes]) => {
      setServices(svcRes.data.data || []);
      setMyApps(appRes.data.data?.items || []);
    }).finally(() => setLoading(false));
  }, []);

  const appStatusColors: Record<string,string> = {
    Submitted:'#0277BD', UnderReview:'#F57F17', DocumentsPending:'#BF360C',
    Approved:'#2E7D32', Rejected:'#C62828', Withdrawn:'#757575', Completed:'#138808'
  };

  const s = StyleSheet.create({
    container: { flex:1, backgroundColor:theme.background },
    header:    { backgroundColor:theme.surface, paddingTop:Platform.OS==='ios'?52:16,
                 paddingBottom:12, paddingHorizontal:16, borderBottomWidth:1, borderBottomColor:theme.border },
    title:     { fontSize:fs(20), fontWeight:'800', color:theme.text },
    tabRow:    { flexDirection:'row', paddingHorizontal:16, paddingVertical:10,
                 backgroundColor:theme.surface, borderBottomWidth:1, borderBottomColor:theme.border },
    tabBtn:    { flex:1, paddingVertical:9, alignItems:'center', borderRadius:8 },
    tabActive: { backgroundColor:theme.primary+'22' },
    tabText:   { fontSize:fs(13), color:theme.textSecondary, fontWeight:'600' },
    tabTextA:  { color:theme.primary },
    svcCard:   { backgroundColor:theme.surface, borderRadius:14, padding:16, margin:6, flex:1,
                 alignItems:'center', elevation:2 },
    svcIcon:   { fontSize:30, marginBottom:8 },
    svcName:   { fontSize:fs(12), textAlign:'center', color:theme.text, fontWeight:'600', lineHeight:16 },
    svcFee:    { fontSize:fs(11), color:theme.textSecondary, marginTop:4 },
    svcDays:   { fontSize:fs(10), color:theme.secondary, marginTop:2 },
    applyBtn:  { backgroundColor:theme.primary, borderRadius:8, paddingHorizontal:12,
                 paddingVertical:6, marginTop:8 },
    applyText: { color:'#fff', fontSize:fs(11), fontWeight:'700' },
    appRow:    { backgroundColor:theme.surface, borderRadius:12, padding:14,
                 marginHorizontal:16, marginTop:10, elevation:1 },
    appNum:    { fontSize:fs(12), fontWeight:'700', color:theme.primary },
    appName:   { fontSize:fs(14), fontWeight:'600', color:theme.text, marginTop:4 },
    appStatus: { paddingHorizontal:8, paddingVertical:3, borderRadius:10, alignSelf:'flex-start', marginTop:6 },
    appDate:   { fontSize:fs(11), color:theme.textSecondary, marginTop:4 },
  });

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.title}>{t.services.title}</Text>
      </View>
      <View style={s.tabRow}>
        {(['browse','myapps'] as const).map(tb => (
          <TouchableOpacity key={tb} style={[s.tabBtn, tab===tb && s.tabActive]}
            onPress={() => setTab(tb)}>
            <Text style={[s.tabText, tab===tb && s.tabTextA]}>
              {tb==='browse' ? '🔍 Browse Services' : `📄 My Applications (${myApps.length})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? <ActivityIndicator color={theme.primary} style={{marginTop:40}} size="large"/> : (
        tab === 'browse' ? (
          <FlatList data={services} numColumns={2} keyExtractor={x=>x.id}
            contentContainerStyle={{padding:10}}
            renderItem={({item:svc}) => (
              <View style={s.svcCard}>
                <Text style={s.svcIcon}>{svc.iconEmoji||'🏛️'}</Text>
                <Text style={s.svcName}>
                  {lang==='or' && svc.nameOr ? svc.nameOr : svc.nameEn}
                </Text>
                <Text style={s.svcFee}>
                  {svc.feeAmount > 0
                    ? t.services.fee.replace('{{amount}}', svc.feeAmount)
                    : t.services.free}
                </Text>
                <Text style={s.svcDays}>
                  {t.services.processingDays.replace('{{days}}', svc.processingDays)}
                </Text>
                <TouchableOpacity style={s.applyBtn}
                  onPress={() => navigation.navigate('ServiceApply', {service:svc})}>
                  <Text style={s.applyText}>{t.services.apply}</Text>
                </TouchableOpacity>
              </View>
            )}/>
        ) : (
          <ScrollView contentContainerStyle={{paddingBottom:24}}>
            {myApps.length === 0 ? (
              <View style={{alignItems:'center', paddingVertical:40}}>
                <Text style={{fontSize:40}}>📄</Text>
                <Text style={{fontSize:fs(15), color:theme.textSecondary, marginTop:12}}>
                  No applications yet
                </Text>
              </View>
            ) : myApps.map((app: any) => (
              <View key={app.id} style={s.appRow}>
                <Text style={s.appNum}>{app.applicationNumber}</Text>
                <Text style={s.appName}>
                  {lang==='or' && app.serviceNameOr ? app.serviceNameOr : app.serviceNameEn}
                </Text>
                <View style={[s.appStatus, {backgroundColor:(appStatusColors[app.status]||'#666')+'22'}]}>
                  <Text style={{color:appStatusColors[app.status]||'#666', fontSize:fs(11), fontWeight:'700'}}>
                    {app.status}
                  </Text>
                </View>
                <Text style={s.appDate}>Applied: {new Date(app.createdAt).toLocaleDateString('en-IN')}</Text>
              </View>
            ))}
          </ScrollView>
        )
      )}
    </View>
  );
};

export default ServicesScreen;
