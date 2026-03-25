// src/screens/NotificationsScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList,
  Platform, ActivityIndicator
} from 'react-native';
import { useTheme }  from '../contexts/ThemeContext';
import { useA11y }   from '../contexts/AccessibilityContext';
import { apiClient } from '../services/api';

export const NotificationsScreen = ({ navigation }: { navigation: any }) => {
  const { theme } = useTheme();
  const { fs }    = useA11y();

  const [items,   setItems]   = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page,    setPage]    = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const load = async (p = 1) => {
    try {
      const { data } = await apiClient.get(`/notifications?page=${p}&pageSize=20`);
      const newItems = data.data?.items || [];
      setItems(prev => p===1 ? newItems : [...prev, ...newItems]);
      setHasMore(newItems.length === 20);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const channelColors: Record<string,string> = {
    SMS:'#1565C0', Push:'#FF9933'
  };
  const eventIcons: Record<string,string> = {
    Submitted:'📝', DeptAssigned:'🏢', StatusChanged:'🔄',
    SlaWarning:'⚠️', Escalated:'🚨', Resolved:'✅'
  };

  const s = StyleSheet.create({
    container: { flex:1, backgroundColor:theme.background },
    header:    { backgroundColor:theme.surface, paddingTop:Platform.OS==='ios'?52:16,
                 paddingBottom:12, paddingHorizontal:16, borderBottomWidth:1,
                 borderBottomColor:theme.border, flexDirection:'row', alignItems:'center' },
    title:     { fontSize:fs(18), fontWeight:'800', color:theme.text, flex:1 },
    card:      { backgroundColor:theme.surface, marginHorizontal:12, marginTop:10,
                 borderRadius:12, padding:14, elevation:1 },
    row:       { flexDirection:'row', alignItems:'flex-start', gap:12 },
    icon:      { fontSize:24, marginTop:2 },
    eventTxt:  { fontSize:fs(13), fontWeight:'700', color:theme.text },
    msgTxt:    { fontSize:fs(12), color:theme.textSecondary, marginTop:3, lineHeight:18 },
    timeTxt:   { fontSize:fs(11), color:theme.textSecondary, marginTop:4 },
    badge:     { paddingHorizontal:7, paddingVertical:2, borderRadius:8, alignSelf:'flex-start' },
    emptyTxt:  { textAlign:'center', color:theme.textSecondary, marginTop:40, fontSize:fs(15) },
  });

  if (loading) return (
    <View style={{flex:1, justifyContent:'center', backgroundColor:theme.background}}>
      <ActivityIndicator color={theme.primary} size="large"/>
    </View>
  );

  return (
    <View style={s.container}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{marginRight:12}}>
          <Text style={{fontSize:fs(22), color:theme.primary}}>←</Text>
        </TouchableOpacity>
        <Text style={s.title}>🔔 Notifications</Text>
      </View>

      <FlatList
        data={items}
        keyExtractor={(x,i) => x.id || String(i)}
        ListEmptyComponent={<Text style={s.emptyTxt}>No notifications yet</Text>}
        onEndReached={() => { if (hasMore) { setPage(p => { load(p+1); return p+1; }); } }}
        onEndReachedThreshold={0.3}
        contentContainerStyle={{paddingBottom:24}}
        renderItem={({item}) => (
          <View style={s.card}>
            <View style={s.row}>
              <Text style={s.icon}>{eventIcons[item.eventType]||'📣'}</Text>
              <View style={{flex:1}}>
                <View style={{flexDirection:'row', justifyContent:'space-between'}}>
                  <Text style={s.eventTxt}>
                    {item.eventType?.replace(/([A-Z])/g,' $1').trim()}
                  </Text>
                  <View style={[s.badge, {backgroundColor:(channelColors[item.channel]||'#666')+'22'}]}>
                    <Text style={{fontSize:fs(9), fontWeight:'700',
                      color:channelColors[item.channel]||'#666'}}>{item.channel}</Text>
                  </View>
                </View>
                <Text style={s.msgTxt}>{item.message}</Text>
                <Text style={s.timeTxt}>
                  {new Date(item.sentAt).toLocaleString('en-IN')} · {item.status}
                </Text>
              </View>
            </View>
          </View>
        )}/>
    </View>
  );
};

export default NotificationsScreen;
