// src/screens/ComplaintDetailScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  Platform, Alert, ActivityIndicator, TextInput, Modal, Linking
} from 'react-native';
import { useTheme }     from '../contexts/ThemeContext';
import { useI18n }      from '../i18n';
import { useA11y }      from '../contexts/AccessibilityContext';
import { useAuthStore } from '../store/authStore';
import { apiClient }    from '../services/api';

export const ComplaintDetailScreen = ({ route, navigation }: { route: any; navigation: any }) => {
  const { theme }   = useTheme();
  const { t, lang } = useI18n();
  const { fs }      = useA11y();
  const passedComplaint = route.params?.complaint;

  const [complaint,     setComplaint]     = useState<any>(passedComplaint);
  const [loading,       setLoading]       = useState(!passedComplaint);
  const [feedback,      setFeedback]      = useState<{rating:number;text:string}>({rating:0,text:''});
  const [showFeedback,  setShowFeedback]  = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [showReopenModal, setShowReopenModal] = useState(false);
  const [reopenReason, setReopenReason] = useState('');

  const statusColors: Record<string,string> = {
    New:'#0277BD', Waiting:'#F57F17', InProgress:'#2E7D32',
    Escalated:'#7B1FA2', Resolved:'#138808', Rejected:'#C62828',
    Withdrawn:'#757575', Reopened:'#E65C00'
  };

  useEffect(() => {
    if (!complaint && route.params?.complaintNumber) {
      apiClient.get(`/complaints/track/${route.params.complaintNumber}`)
        .then(r => setComplaint(r.data.data))
        .catch(() => Alert.alert('Error', 'Complaint not found'))
        .finally(() => setLoading(false));
    } else if (complaint?.id) {
      apiClient.get(`/complaints/${complaint.id}`)
        .then(r => setComplaint(r.data.data))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, []);

  const handleWithdraw = () => {
    Alert.alert('Withdraw Complaint', 'Are you sure you want to withdraw this complaint?', [
      { text:'Cancel', style:'cancel' },
      { text:'Withdraw', style:'destructive', onPress: async () => {
        setActionLoading(true);
        try {
          await apiClient.post(`/complaints/${complaint.id}/withdraw`, { reason:'Citizen request' });
          setComplaint((p: any) => ({...p, status:'Withdrawn'}));
          Alert.alert('Success', 'Complaint withdrawn successfully');
        } catch (e: any) {
          Alert.alert('Error', e.response?.data?.title || 'Could not withdraw');
        } finally { setActionLoading(false); }
      }}
    ]);
  };

  const handleReopen = () => {
    setReopenReason('');
    setShowReopenModal(true);
  };

  const submitReopen = async () => {
    if (!reopenReason.trim()) {
      Alert.alert('Reason Required', 'Please provide a reason for reopening.');
      return;
    }

    setActionLoading(true);
    try {
      await apiClient.post(`/complaints/${complaint.id}/reopen`, { reason: reopenReason.trim() });
      setComplaint((p: any) => ({ ...p, status: 'Reopened' }));
      setShowReopenModal(false);
      Alert.alert('Success', 'Complaint reopened');
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.title || 'Cannot reopen. Max 3 reopens allowed.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleFeedback = async () => {
    if (feedback.rating === 0) { Alert.alert('Error', 'Please select a rating'); return; }
    setActionLoading(true);
    try {
      await apiClient.post(`/complaints/${complaint.id}/feedback`,
        { rating:feedback.rating, feedback:feedback.text });
      setShowFeedback(false);
      Alert.alert('Thank You!', 'Your feedback has been submitted');
      setComplaint((p: any) => ({...p, citizenRating:feedback.rating}));
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.title || 'Could not submit feedback');
    } finally { setActionLoading(false); }
  };

  const s = StyleSheet.create({
    container:       { flex:1, backgroundColor:theme.background },
    header:          { flexDirection:'row', alignItems:'center', backgroundColor:theme.surface,
                       paddingTop:Platform.OS==='ios'?52:16, paddingBottom:12, paddingHorizontal:16,
                       borderBottomWidth:1, borderBottomColor:theme.border },
    headerNum:       { fontSize:fs(16), fontWeight:'700', color:theme.primary, flex:1 },
    card:            { backgroundColor:theme.surface, borderRadius:14, padding:16, margin:12,
                       elevation:2, shadowColor:'#000', shadowOffset:{width:0,height:2},
                       shadowOpacity:.08, shadowRadius:6 },
    row:             { flexDirection:'row', justifyContent:'space-between', paddingVertical:8,
                       borderBottomWidth:.5, borderBottomColor:theme.border+'88' },
    rowLabel:        { fontSize:fs(12), color:theme.textSecondary, flex:1 },
    rowValue:        { fontSize:fs(13), color:theme.text, fontWeight:'600', flex:2, textAlign:'right' },
    badge:           { paddingHorizontal:10, paddingVertical:4, borderRadius:12, alignSelf:'flex-start' },
    badgeText:       { fontWeight:'700', fontSize:fs(12) },
    sectionTitle:    { fontSize:fs(15), fontWeight:'700', color:theme.text, marginBottom:12 },
    timelineItem:    { flexDirection:'row', marginBottom:14 },
    timelineDot:     { width:12, height:12, borderRadius:6, marginTop:4, marginRight:12 },
    timelineContent: { flex:1 },
    timelineAction:  { fontSize:fs(13), fontWeight:'600', color:theme.text },
    timelineMeta:    { fontSize:fs(11), color:theme.textSecondary, marginTop:2 },
    actionBtn:       { flex:1, paddingVertical:12, borderRadius:10, alignItems:'center' },
    starRow:         { flexDirection:'row', justifyContent:'center', marginVertical:12, gap:8 },
    star:            { fontSize:36 },
  });

  if (loading || !complaint) return (
    <View style={{flex:1, justifyContent:'center', alignItems:'center', backgroundColor:theme.background}}>
      <ActivityIndicator color={theme.primary} size="large"/>
    </View>
  );

  const statusColor = statusColors[complaint.status] || '#666';
  const history     = complaint.history || [];
  const evidenceAttachments = complaint.evidenceAttachments || complaint.attachments || [];
  const resolutionMedia = complaint.resolutionMedia || [];
  const toAbsoluteUrl = (value?: string) => {
    if (!value) return '';
    if (value.startsWith('http://') || value.startsWith('https://')) return value;
    const baseUrl = (apiClient.defaults.baseURL || '').replace(/\/api\/v1\/?$/, '');
    return `${baseUrl}${value.startsWith('/') ? value : `/${value}`}`;
  };
  const canWithdraw = ['New','Waiting','InProgress'].includes(complaint.status);
  const canReopen   = complaint.status === 'Resolved' && (complaint.reopenCount||0) < 3 && !complaint.citizenRating;
  const canFeedback = complaint.status === 'Resolved' && !complaint.citizenRating;

  return (
    <View style={s.container}>
      <View style={s.header}>
        <TouchableOpacity style={{marginRight:12}} onPress={() => navigation.goBack()}>
          <Text style={{fontSize:fs(22), color:theme.primary}}>←</Text>
        </TouchableOpacity>
        <Text style={s.headerNum}>{complaint.complaintNumber}</Text>
        <View style={[s.badge, {backgroundColor:statusColor+'22'}]}>
          <Text style={[s.badgeText, {color:statusColor}]}>
            {(t.status as any)[complaint.status] || complaint.status}
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{paddingBottom:32}}>
        {/* Details */}
        <View style={s.card}>
          <Text style={s.sectionTitle}>📋 Complaint Details</Text>
          {[
            { l:'Category',   v:`${complaint.categoryIcon||''} ${complaint.categoryEn}` },
            { l:'Department', v:complaint.deptEn || 'Not Assigned' },
            { l:'Issue Type', v:complaint.issueType },
            { l:'Ward',       v:complaint.wardNameEn },
            { l:'Locality',   v:complaint.localityNameEn },
            { l:'Due Date',   v:complaint.dueDate ? new Date(complaint.dueDate).toLocaleDateString('en-IN') : '—' },
            { l:'Priority',   v:complaint.priority },
            { l:'Filed On',   v:new Date(complaint.createdAt).toLocaleDateString('en-IN') },
          ].map(r => (
            <View key={r.l} style={s.row}>
              <Text style={s.rowLabel}>{r.l}</Text>
              <Text style={s.rowValue}>{r.v}</Text>
            </View>
          ))}
          <View style={{marginTop:12}}>
            <Text style={[s.rowLabel, {marginBottom:6}]}>Description</Text>
            <Text style={{fontSize:fs(14), color:theme.text, lineHeight:22}}>{complaint.description}</Text>
          </View>
          {complaint.slaBreached && (
            <View style={{backgroundColor:'#C6282822', borderRadius:8, padding:10, marginTop:12}}>
              <Text style={{color:'#C62828', fontSize:fs(13), fontWeight:'700'}}>
                ⚠️ SLA Breached — This complaint is overdue
              </Text>
            </View>
          )}
          {complaint.resolutionNotes && (
            <View style={{backgroundColor:theme.secondary+'22', borderRadius:8, padding:10, marginTop:12}}>
              <Text style={{color:theme.secondary, fontSize:fs(12), fontWeight:'700'}}>✅ Resolution</Text>
              <Text style={{fontSize:fs(13), color:theme.text, marginTop:4}}>{complaint.resolutionNotes}</Text>
            </View>
          )}
        </View>

        {/* Timeline */}
        {(evidenceAttachments.length > 0 || resolutionMedia.length > 0) && (
          <View style={s.card}>
            <Text style={s.sectionTitle}>Media & Evidence</Text>
            {evidenceAttachments.length > 0 && (
              <View style={{ marginBottom: 12 }}>
                <Text style={[s.rowLabel, { marginBottom: 8 }]}>Citizen Evidence</Text>
                {evidenceAttachments.map((item: any, index: number) => (
                  <TouchableOpacity key={`evidence_${index}`} style={s.row} onPress={() => Linking.openURL(toAbsoluteUrl(item.url)).catch(() => {})}>
                    <Text style={s.rowLabel}>{item.mimeType?.startsWith('video/') ? 'Video' : 'File'}</Text>
                    <Text style={s.rowValue}>{item.originalName || 'Attachment'}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            {resolutionMedia.length > 0 && (
              <View>
                <Text style={[s.rowLabel, { marginBottom: 8 }]}>Resolution Media</Text>
                {resolutionMedia.map((item: any, index: number) => (
                  <TouchableOpacity key={`resolution_${index}`} style={s.row} onPress={() => Linking.openURL(toAbsoluteUrl(item.url)).catch(() => {})}>
                    <Text style={s.rowLabel}>{item.mimeType?.startsWith('video/') ? 'Video' : 'File'}</Text>
                    <Text style={s.rowValue}>{item.originalName || 'Resolution media'}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Timeline */}
        {history.length > 0 && (
          <View style={s.card}>
            <Text style={s.sectionTitle}>🕐 Activity Timeline</Text>
            {history.map((h: any, i: number) => (
              <View key={i} style={s.timelineItem}>
                <View style={[s.timelineDot, {backgroundColor:i===0?theme.primary:theme.border}]}/>
                <View style={s.timelineContent}>
                  <Text style={s.timelineAction}>
                    {h.actionTaken || (h.newStatus ? `Status: ${h.newStatus}` : 'Updated')}
                  </Text>
                  {h.remarks && (
                    <Text style={{fontSize:fs(12), color:theme.textSecondary, marginTop:2}}>{h.remarks}</Text>
                  )}
                  <Text style={s.timelineMeta}>
                    {h.changedByName || h.changedByType} · {new Date(h.createdAt).toLocaleString('en-IN')}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Feedback */}
        {canFeedback && (
          <View style={s.card}>
            <Text style={s.sectionTitle}>⭐ Rate your experience</Text>
            {!showFeedback ? (
              <TouchableOpacity style={{backgroundColor:theme.primary, borderRadius:10,
                paddingVertical:12, alignItems:'center'}} onPress={() => setShowFeedback(true)}>
                <Text style={{color:'#fff', fontWeight:'700', fontSize:fs(14)}}>{t.cases.feedback}</Text>
              </TouchableOpacity>
            ) : (
              <>
                <View style={s.starRow}>
                  {[1,2,3,4,5].map(star => (
                    <TouchableOpacity key={star} onPress={() => setFeedback(p=>({...p,rating:star}))}>
                      <Text style={s.star}>{feedback.rating>=star?'⭐':'☆'}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TextInput style={{backgroundColor:theme.inputBg, borderRadius:10, padding:12,
                  borderWidth:1, borderColor:theme.border, color:theme.text, fontSize:fs(14),
                  minHeight:80, textAlignVertical:'top'}}
                  placeholder="Share your experience (optional)"
                  placeholderTextColor={theme.textSecondary}
                  value={feedback.text}
                  onChangeText={v => setFeedback(p=>({...p,text:v}))}
                  multiline/>
                <TouchableOpacity style={{backgroundColor:theme.secondary, borderRadius:10,
                  paddingVertical:12, alignItems:'center', marginTop:12}}
                  onPress={handleFeedback} disabled={actionLoading}>
                  {actionLoading ? <ActivityIndicator color="#fff"/> :
                    <Text style={{color:'#fff', fontWeight:'700', fontSize:fs(14)}}>Submit Feedback</Text>}
                </TouchableOpacity>
              </>
            )}
          </View>
        )}

        {/* Actions */}
        <View style={{flexDirection:'row', gap:10, paddingHorizontal:12}}>
          {canWithdraw && (
            <TouchableOpacity style={[s.actionBtn, {borderWidth:1.5, borderColor:theme.danger}]}
              onPress={handleWithdraw} disabled={actionLoading}>
              <Text style={{color:theme.danger, fontWeight:'700', fontSize:fs(14)}}>{t.cases.withdraw}</Text>
            </TouchableOpacity>
          )}
          {canReopen && (
            <TouchableOpacity style={[s.actionBtn, {backgroundColor:theme.primary}]}
              onPress={handleReopen} disabled={actionLoading}>
              <Text style={{color:'#fff', fontWeight:'700', fontSize:fs(14)}}>{t.cases.reopen}</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      <Modal transparent visible={showReopenModal} animationType="fade">
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 20 }}>
          <View style={{ backgroundColor: theme.surface, borderRadius: 14, padding: 16 }}>
            <Text style={[s.sectionTitle, { marginBottom: 8 }]}>Reopen Complaint</Text>
            <Text style={{ color: theme.textSecondary, fontSize: fs(12), marginBottom: 10 }}>
              Please provide a reason for reopening this complaint.
            </Text>
            <TextInput
              style={{
                backgroundColor: theme.inputBg,
                borderRadius: 10,
                padding: 12,
                borderWidth: 1,
                borderColor: theme.border,
                color: theme.text,
                fontSize: fs(14),
                minHeight: 90,
                textAlignVertical: 'top',
              }}
              placeholder="Reason for reopening"
              placeholderTextColor={theme.textSecondary}
              value={reopenReason}
              onChangeText={setReopenReason}
              multiline
            />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <TouchableOpacity
                style={[s.actionBtn, { borderWidth: 1.5, borderColor: theme.border }]}
                onPress={() => setShowReopenModal(false)}
                disabled={actionLoading}
              >
                <Text style={{ color: theme.text, fontWeight: '700', fontSize: fs(14) }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.actionBtn, { backgroundColor: theme.primary }]}
                onPress={submitReopen}
                disabled={actionLoading}
              >
                {actionLoading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={{ color: '#fff', fontWeight: '700', fontSize: fs(14) }}>Reopen</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default ComplaintDetailScreen;
