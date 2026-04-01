// src/screens/ServicesScreen.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  FlatList, ScrollView, Platform, ActivityIndicator
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme }  from '../contexts/ThemeContext';
import { useI18n }   from '../i18n';
import { useA11y }   from '../contexts/AccessibilityContext';
import { apiClient } from '../services/api';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const ServicesScreen = ({ navigation, route }: { navigation: any; route: any }) => {
  const { theme }   = useTheme();
  const { t, lang } = useI18n();
  const { fs }      = useA11y();
  const insets     = useSafeAreaInsets();

  const [services, setServices] = useState<any[]>([]);
  const [myApps,   setMyApps]   = useState<any[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [tab,      setTab]      = useState<'browse'|'myapps'>('browse');

  const fetchData = useCallback(() => {
    setLoading(true);
    Promise.all([
      apiClient.get('/services'),
      apiClient.get('/services/my-applications'),
    ]).then(([svcRes, appRes]) => {
      setServices(svcRes.data.data || []);
      setMyApps(appRes.data.data?.items || []);
    }).finally(() => setLoading(false));
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [fetchData]),
  );

  const appStatusColors: Record<string,string> = {
    Submitted:'#0277BD', UnderReview:'#F57F17', DocumentsPending:'#BF360C',
    Approved:'#2E7D32', Rejected:'#C62828', Withdrawn:'#757575', Completed:'#138808'
  };

  const s = StyleSheet.create({
    container: { flex:1, backgroundColor:theme.background },
    header:    { backgroundColor:theme.surface, paddingTop:insets.top + 16,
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
    appList: {
      paddingHorizontal: 16,
      paddingBottom: 32,
    },
    appCard: {
      backgroundColor: theme.surface,
      borderRadius: 18,
      padding: 16,
      marginTop: 12,
      shadowColor: '#000',
      shadowOpacity: 0.15,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
      elevation: 5,
      borderWidth: 1,
      borderColor: theme.border,
    },
    appTopRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    appNum:    { fontSize:fs(12), fontWeight:'700', color:theme.primary },
    appName:   { fontSize:fs(15), fontWeight:'700', color:theme.text, marginTop:6 },
    appStatus: {
      paddingHorizontal:10,
      paddingVertical:4,
      borderRadius:12,
      marginLeft:8,
      borderWidth:1,
    },
    appDate:   { fontSize:fs(11), color:theme.textSecondary, marginTop:6 },
    appDetailRow: {
      marginTop: 10,
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    detailLabel: {
      fontSize: fs(10),
      color: theme.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: 0.4,
    },
    detailValue: {
      fontSize: fs(11),
      color: theme.text,
      fontWeight: '700',
    },
    emptyContainer: {
      alignItems:'center',
      paddingVertical:40,
    },
    emptyIcon: {
      fontSize:48,
      marginBottom:12,
    },
    emptyText: {
      fontSize:fs(15),
      color:theme.textSecondary,
      textAlign:'center',
      maxWidth:240,
    },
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
            <Ionicons
              name={tb === 'browse' ? 'search-outline' : 'document-text-outline'}
              size={16}
              color={tab === tb ? theme.primary : theme.textSecondary}
              style={{ marginBottom: 2 }}
            />
            <Text style={[s.tabText, tab===tb && s.tabTextA]}>
              {tb==='browse'
                ? t.services.browseLabel
                : t.services.myAppsLabel.replace('{{count}}', String(myApps.length))}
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
          <>
            {myApps.length === 0 ? (
              <View style={s.emptyContainer}>
                <Text style={s.emptyIcon}>📄</Text>
                <Text style={s.emptyText}>{t.services.noApplications}</Text>
              </View>
            ) : (
              <FlatList
                data={myApps}
                contentContainerStyle={s.appList}
                keyExtractor={(app) => app.id}
                renderItem={({ item: app }) => (
                  <View style={s.appCard}>
                    <View style={s.appTopRow}>
                      <Text style={s.appNum}>{app.applicationNumber}</Text>
                      <View
                        style={[
                          s.appStatus,
                          {
                            backgroundColor: `${(appStatusColors[app.status] || '#666')}22`,
                            borderColor: appStatusColors[app.status] || theme.border,
                          },
                        ]}
                      >
                        <Text style={{
                          color: appStatusColors[app.status] || theme.text,
                          fontSize: fs(11),
                          fontWeight: '700',
                        }}>
                          {app.status}
                        </Text>
                      </View>
                    </View>
                    <Text style={s.appName}>
                      {lang==='or' && app.serviceNameOr ? app.serviceNameOr : app.serviceNameEn}
                    </Text>
                    <Text style={s.appDate}>
                      {t.services.appliedLabel}: {new Date(app.createdAt).toLocaleDateString('en-IN')}
                    </Text>
                    <View style={s.appDetailRow}>
                      <View>
                        <Text style={s.detailLabel}>{t.services.feeLabel}</Text>
                        <Text style={s.detailValue}>
                          {app.feeAmount ? `₹${app.feeAmount}` : t.services.free}
                        </Text>
                      </View>
                      <View>
                        <Text style={s.detailLabel}>{t.services.processingLabel}</Text>
                        <Text style={s.detailValue}>
                          {t.services.processingDays.replace('{{days}}', String(app.processingDays ?? app.processingTime ?? ''))}
                        </Text>
                      </View>
                      <View>
                        <Text style={s.detailLabel}>{t.services.categoryLabel}</Text>
                        <Text style={s.detailValue}>
                          {lang==='or' && app.serviceNameOr ? app.serviceNameOr : app.serviceNameEn}
                        </Text>
                      </View>
                    </View>
                  </View>
                )}
              />
            )}
          </>
        )
      )}
    </View>
  );
};

export default ServicesScreen;
