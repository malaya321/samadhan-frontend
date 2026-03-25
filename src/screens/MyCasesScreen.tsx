// src/screens/MyCasesScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  FlatList, ActivityIndicator
} from 'react-native';
import { useTheme }  from '../contexts/ThemeContext';
import { useI18n }   from '../i18n';
import { useA11y }   from '../contexts/AccessibilityContext';
import { apiClient } from '../services/api';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const cardStyles = StyleSheet.create({
  caseCard:    { borderRadius:18, padding:18, marginBottom:16, elevation:3,
                 shadowColor:'#000', shadowOffset:{width:0,height:4}, shadowOpacity:.08, shadowRadius:8 },
  caseHeader:  { flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:10 },
  caseNum:     { fontWeight:'700' },
  badge:       { paddingHorizontal:10, paddingVertical:4, borderRadius:12 },
  badgeText:   { fontWeight:'700' },
  catName:     { fontWeight:'600', marginLeft:10 },
  descPreview: { lineHeight:20, marginBottom:12 },
  caseFooter:  { flexDirection:'row', justifyContent:'space-between', alignItems:'center' },
});

export const MyCasesScreen = ({ navigation }: { navigation: any }) => {
  const { theme } = useTheme();
  const { t }     = useI18n();
  const { fs }    = useA11y();

  const [cases,   setCases]   = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter,  setFilter]  = useState<'all'|'open'|'resolved'>('all');
  const [summary, setSummary] = useState({ total:0, open:0, resolved:0 });
  const insets = useSafeAreaInsets();

  const statusColors: Record<string,string> = {
    New:'#0277BD', Waiting:'#F57F17', InProgress:'#2E7D32',
    Escalated:'#7B1FA2', Resolved:'#138808', Rejected:'#C62828',
    Withdrawn:'#757575', Reopened:'#E65C00'
  };

  const openStatuses = ['New','Waiting','InProgress','Escalated','Reopened'];

  const fetchCases = async () => {
    setLoading(true);
    try {
      const { data } = await apiClient.get('/complaints');
      setCases(data.data?.items || []);
      const items = data.data?.items || [];
      setSummary({
        total: items.length,
        open: items.filter((c:any) => openStatuses.includes(c.status)).length,
        resolved: items.filter((c:any) => c.status === 'Resolved').length,
      });
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchCases(); }, []);

  const filtered = cases.filter(c =>
    filter === 'all'      ? true :
    filter === 'open'     ? openStatuses.includes(c.status) :
    filter === 'resolved' ? c.status === 'Resolved' : true
  );

  const renderCase = ({ item: c }: { item: any }) => (
    <TouchableOpacity style={[cardStyles.caseCard, {backgroundColor:theme.surface}]}
      onPress={() => navigation.navigate('ComplaintDetail', { complaint: c })}>
      <View style={cardStyles.caseHeader}>
        <Text style={[cardStyles.caseNum, {color:theme.primary, fontSize:fs(13)}]}>
          {c.complaintNumber}
        </Text>
        <View style={[cardStyles.badge, {backgroundColor:(statusColors[c.status]||'#666')+'22'}]}>
          <Text style={[cardStyles.badgeText, {color:statusColors[c.status]||'#666', fontSize:fs(11)}]}>
            {(t.status as any)[c.status] || c.status}
          </Text>
        </View>
      </View>
      <View style={{flexDirection:'row', alignItems:'center', marginBottom:6}}>
        <Text style={{fontSize:fs(18)}}>{c.categoryIcon || '📋'}</Text>
        <Text style={[cardStyles.catName, {color:theme.text, fontSize:fs(14)}]}>{c.categoryEn}</Text>
        {c.priority !== 'Normal' && (
          <View style={[cardStyles.badge, {backgroundColor:'#C6282820', marginLeft:6}]}>
            <Text style={{color:'#C62828', fontSize:fs(10), fontWeight:'700'}}>{c.priority}</Text>
          </View>
        )}
      </View>
      <Text style={[cardStyles.descPreview, {color:theme.textSecondary, fontSize:fs(14)}]}
        numberOfLines={2}>{c.description}</Text>
      <View style={cardStyles.caseFooter}>
        <Text style={{fontSize:fs(11), color:theme.textSecondary}}>
          📍 {c.wardNameEn} · {c.localityNameEn}
        </Text>
        <Text style={{fontSize:fs(11), color:c.slaBreached?theme.danger:theme.textSecondary}}>
          {c.slaBreached ? `⚠️ ${t.cases.slaBreached}` :
           c.dueDate     ? `📅 ${c.dueDate}` :
           `🕐 ${c.ageDays}d`}
        </Text>
        </View>
    </TouchableOpacity>
  );

  const s = StyleSheet.create({
    container:       { flex:1, backgroundColor:theme.background, paddingTop: insets.top },
    filterRow:       { flexDirection:'row', paddingHorizontal:16, paddingVertical:12,
                       backgroundColor:theme.surface, borderRadius:14, margin:16,
                       borderWidth:1, borderColor:theme.border, elevation:2 },
    filterChip:      { paddingHorizontal:14, paddingVertical:8, borderRadius:999,
                       borderWidth:1.5, borderColor:theme.border, marginRight:10 },
    filterActive:    { backgroundColor:theme.primary, borderColor:theme.primary },
    filterText:      { fontSize:fs(13), color:theme.text },
    filterTextActive:{ color:'#fff', fontWeight:'700' },
    summaryRow:      { flexDirection:'row', justifyContent:'space-between', paddingHorizontal:16, marginTop:8, marginBottom:6 },
    summaryCard:     { flex:1, backgroundColor:'#fff', borderRadius:18, padding:12, alignItems:'center',
                       marginHorizontal:4, borderWidth:1, borderColor:'#F2F2F2',
                       shadowColor:'#000', shadowOffset:{width:0,height:4}, shadowOpacity:0.05, shadowRadius:6, elevation:2 },
    summaryLabel:    { fontSize:fs(10), color:theme.textSecondary, textTransform:'uppercase', letterSpacing:0.5 },
    summaryValue:    { fontSize:fs(18), fontWeight:'800', color:theme.primary, marginTop:6 },
  });

  return (
    <View style={s.container}>
      <View style={s.filterRow}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {(['all','open','resolved'] as const).map(f => (
            <TouchableOpacity key={f} style={[s.filterChip, filter===f && s.filterActive]}
              onPress={() => setFilter(f)}>
              <Text style={[s.filterText, filter===f && s.filterTextActive]}>
                {(t.cases as any)[f] || f}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
       <Text style={{marginLeft:'auto', fontSize:fs(12), color:theme.textSecondary}}>
         {filtered.length}
       </Text>
      </View>

      <View style={s.summaryRow}>
        <View style={s.summaryCard}>
          <Text style={s.summaryLabel}>{t.cases.all || 'Total'}</Text>
          <Text style={s.summaryValue}>{summary.total}</Text>
        </View>
        <View style={s.summaryCard}>
          <Text style={s.summaryLabel}>{t.cases.open || 'Open'}</Text>
          <Text style={s.summaryValue}>{summary.open}</Text>
        </View>
        <View style={s.summaryCard}>
          <Text style={s.summaryLabel}>{t.cases.resolved || 'Resolved'}</Text>
          <Text style={s.summaryValue}>{summary.resolved}</Text>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator style={{marginTop:40}} color={theme.primary} size="large"/>
      ) : filtered.length === 0 ? (
        <View style={{flex:1, justifyContent:'center', alignItems:'center', padding:32}}>
          <Text style={{fontSize:44, marginBottom:12}}>📋</Text>
          <Text style={{fontSize:fs(16), color:theme.text, fontWeight:'700'}}>{t.cases.empty}</Text>
          <Text style={{fontSize:fs(13), color:theme.textSecondary, marginTop:6, textAlign:'center'}}>
            {t.cases.emptyHint}
          </Text>
        </View>
      ) : (
        <FlatList data={filtered} keyExtractor={x=>x.id}
          renderItem={renderCase} contentContainerStyle={{padding:16}}
          onRefresh={fetchCases} refreshing={loading}/>
      )}
    </View>
  );
};

export default MyCasesScreen;
