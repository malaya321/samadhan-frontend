import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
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
import { useStaffStore } from '../store/staffStore';

type DeskSection = 'complaints' | 'emergency' | 'whatsapp' | 'audit';

interface StaffComplaint {
  id: string;
  complaintNumber: string;
  status: string;
  priority: string;
  category: string;
  department?: string;
  departmentId?: number | null;
  description: string;
  assignedOfficer?: string;
  escalationReason?: string | null;
  slaBreached: boolean;
}

interface StaffEmergencyRequest {
  id: string;
  requestNumber: string;
  status: string;
  priority: string;
  patientName: string;
  requesterMobile: string;
  emergencyType: string;
  pickupAddress: string;
  etaMinutes?: number | null;
  vehicle?: string | null;
  driver?: string | null;
}

interface WhatsAppItem {
  id: number;
  messageId: string;
  direction: string;
  kind: string;
  mobile: string;
  messageText: string;
  status: string;
}

interface AuditItem {
  id: number;
  tableName: string;
  action: string;
  createdAt: string;
  changedByType?: string;
}

interface DepartmentOption {
  id: number;
  nameEn: string;
}

export const StaffDeskScreen = () => {
  const { theme } = useTheme();
  const { fs } = useA11y();
  const { profile, logout } = useStaffStore();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [section, setSection] = useState<DeskSection>('complaints');
  const [complaints, setComplaints] = useState<StaffComplaint[]>([]);
  const [emergencyRequests, setEmergencyRequests] = useState<StaffEmergencyRequest[]>([]);
  const [whatsAppMessages, setWhatsAppMessages] = useState<WhatsAppItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditItem[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [reassignVisible, setReassignVisible] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState<StaffComplaint | null>(null);
  const [reassignDepartmentId, setReassignDepartmentId] = useState<number | null>(null);
  const [reassignOfficer, setReassignOfficer] = useState('');
  const [reassignOfficerMobile, setReassignOfficerMobile] = useState('');
  const [reassignReason, setReassignReason] = useState('');
  const [savingAction, setSavingAction] = useState(false);

  const role = profile?.role ?? 'Staff';

  const confirmLogout = () => {
    Alert.alert(
      'Confirm Logout',
      'Please confirm that you want to logout from the staff desk.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Logout', style: 'destructive', onPress: () => logout().catch(() => {}) },
      ],
    );
  };

  const availableSections = useMemo<Array<{ key: DeskSection; label: string }>>(() => {
    switch (role) {
      case 'Driver':
        return [{ key: 'emergency', label: 'Emergency' }];
      case 'Auditor':
        return [
          { key: 'audit', label: 'Audit' },
          { key: 'whatsapp', label: 'WhatsApp' },
          { key: 'complaints', label: 'Complaints' },
        ];
      case 'HelpdeskOperator':
        return [
          { key: 'complaints', label: 'Complaints' },
          { key: 'emergency', label: 'Emergency' },
          { key: 'whatsapp', label: 'WhatsApp' },
        ];
      default:
        return [
          { key: 'complaints', label: 'Complaints' },
          { key: 'emergency', label: 'Emergency' },
          { key: 'whatsapp', label: 'WhatsApp' },
          { key: 'audit', label: 'Audit' },
        ];
    }
  }, [role]);

  const load = useCallback(async () => {
    try {
      const [complaintRes, emergencyRes, whatsAppRes, auditRes, departmentRes] = await Promise.allSettled([
        staffApiClient.get('/staff/complaints/assigned?pageSize=20'),
        staffApiClient.get('/staff/emergency/requests'),
        staffApiClient.get('/staff/whatsapp/messages?take=20'),
        staffApiClient.get('/staff/audit/logs?take=20'),
        staffApiClient.get('/masters/departments'),
      ]);

      setComplaints(complaintRes.status === 'fulfilled' ? (complaintRes.value.data?.items ?? []) : []);
      setEmergencyRequests(emergencyRes.status === 'fulfilled' ? (emergencyRes.value.data?.items ?? []) : []);
      setWhatsAppMessages(whatsAppRes.status === 'fulfilled' ? (whatsAppRes.value.data?.items ?? []) : []);
      setAuditLogs(auditRes.status === 'fulfilled' ? (auditRes.value.data?.items ?? []) : []);
      setDepartments(
        departmentRes.status === 'fulfilled'
          ? (departmentRes.value.data?.data ?? departmentRes.value.data ?? [])
          : [],
      );
    } catch {
      setComplaints([]);
      setEmergencyRequests([]);
      setWhatsAppMessages([]);
      setAuditLogs([]);
      setDepartments([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  useEffect(() => {
    if (!availableSections.some((item) => item.key === section)) {
      setSection(availableSections[0]?.key ?? 'complaints');
    }
  }, [availableSections, section]);

  const updateComplaint = async (id: string, nextStatus: 'InProgress' | 'Resolved' | 'Escalated') => {
    Alert.alert(
      'Confirm Complaint Update',
      `Please confirm that you want to move this complaint to ${nextStatus}.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            try {
              await staffApiClient.post(`/staff/complaints/${id}/update`, {
                newStatus: nextStatus,
                notes:
                  nextStatus === 'Resolved'
                    ? 'Updated from the mobile staff desk after field action.'
                    : nextStatus === 'Escalated'
                      ? 'Escalated from the mobile staff desk for higher review.'
                      : 'Marked in progress from the mobile staff desk.',
                escalationReason:
                  nextStatus === 'Escalated'
                    ? 'Escalated from the mobile staff desk because departmental intervention or reassignment is required.'
                    : undefined,
              });
              await load();
              Alert.alert('Update Confirmed', `Complaint moved to ${nextStatus} successfully.`);
            } catch (error: any) {
              Alert.alert('Update failed', error?.response?.data?.error || 'Complaint status could not be updated.');
            }
          }
        }
      ]
    );
  };

  const updateEmergencyStatus = async (id: string, nextStatus: 'Accepted' | 'InTransit' | 'Completed') => {
    Alert.alert(
      'Confirm Emergency Update',
      `Please confirm that you want to mark this emergency request as ${nextStatus}.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            try {
              await staffApiClient.post(`/staff/emergency/requests/${id}/status`, {
                status: nextStatus,
                remarks: `Updated from the mobile ${role.toLowerCase()} desk.`,
              });
              await load();
              Alert.alert('Update Confirmed', `Emergency request marked ${nextStatus} successfully.`);
            } catch (error: any) {
              Alert.alert('Update failed', error?.response?.data?.error || 'Emergency status could not be updated.');
            }
          }
        }
      ]
    );
  };

  const openReassignModal = (complaint: StaffComplaint) => {
    setSelectedComplaint(complaint);
    setReassignDepartmentId(complaint.departmentId ?? null);
    setReassignOfficer(complaint.assignedOfficer || '');
    setReassignOfficerMobile('');
    setReassignReason('');
    setReassignVisible(true);
  };

  const submitReassignment = async () => {
    if (!selectedComplaint) return;
    if (!reassignDepartmentId) {
      Alert.alert('Department Required', 'Please select the destination department.');
      return;
    }
    if (reassignReason.trim().length < 15) {
      Alert.alert('Reason Required', 'Please enter a detailed reassignment reason of at least 15 characters.');
      return;
    }

    Alert.alert(
      'Confirm Reassignment',
      'Please confirm that you want to reassign this complaint to the selected department.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reassign',
          onPress: async () => {
            setSavingAction(true);
            try {
              await staffApiClient.post(`/staff/complaints/${selectedComplaint.id}/reassign`, {
                departmentId: reassignDepartmentId,
                assignedOfficer: reassignOfficer.trim() || null,
                assignedOfficerMobile: reassignOfficerMobile.trim() || null,
                reason: reassignReason.trim(),
              });
              setReassignVisible(false);
              setSelectedComplaint(null);
              await load();
              Alert.alert('Reassignment Confirmed', 'Complaint reassigned successfully.');
            } catch (error: any) {
              Alert.alert('Reassignment failed', error?.response?.data?.error || 'Complaint could not be reassigned.');
            } finally {
              setSavingAction(false);
            }
          }
        }
      ]
    );
  };

  const stats = useMemo(
    () => ({
      openComplaints: complaints.filter((item) => item.status !== 'Resolved').length,
      slaAlerts: complaints.filter((item) => item.slaBreached).length,
      activeTrips: emergencyRequests.filter((item) => item.status !== 'Completed' && item.status !== 'Cancelled').length,
      whatsAppQueue: whatsAppMessages.filter((item) => item.direction === 'Inbound').length,
    }),
    [complaints, emergencyRequests, whatsAppMessages],
  );

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    header: {
      backgroundColor: theme.primary,
      paddingTop: 52,
      paddingBottom: 20,
      paddingHorizontal: 20,
    },
    title: { color: '#fff', fontSize: fs(22), fontWeight: '800' },
    subtitle: { color: 'rgba(255,255,255,0.82)', fontSize: fs(13), marginTop: 4 },
    topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    logoutButton: {
      backgroundColor: 'rgba(255,255,255,0.18)',
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    logoutLabel: { color: '#fff', fontSize: fs(12), fontWeight: '700' },
    content: { padding: 16, paddingBottom: 40 },
    statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    statCard: {
      flexBasis: '48%',
      backgroundColor: theme.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 14,
    },
    statValue: { color: theme.text, fontSize: fs(22), fontWeight: '800' },
    statLabel: { color: theme.textSecondary, fontSize: fs(12), marginTop: 4 },
    segmentRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 18 },
    segment: {
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.surface,
    },
    segmentActive: { backgroundColor: theme.primary, borderColor: theme.primary },
    segmentLabel: { color: theme.text, fontSize: fs(12), fontWeight: '700' },
    segmentLabelActive: { color: '#fff' },
    card: {
      backgroundColor: theme.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 16,
      marginTop: 14,
    },
    cardTitle: { color: theme.text, fontSize: fs(14), fontWeight: '700' },
    cardBody: { color: theme.textSecondary, fontSize: fs(12), marginTop: 6, lineHeight: fs(18) },
    meta: { color: theme.textSecondary, fontSize: fs(11), marginTop: 4 },
    actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
    actionButton: {
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
      backgroundColor: theme.inputBg,
      borderWidth: 1,
      borderColor: theme.border,
    },
    actionPrimary: { backgroundColor: theme.primary, borderColor: theme.primary },
    actionSuccess: { backgroundColor: theme.secondary, borderColor: theme.secondary },
    actionDanger: { backgroundColor: theme.danger, borderColor: theme.danger },
    actionMuted: { backgroundColor: `${theme.primary}18`, borderColor: theme.primary },
    actionLabel: { color: theme.text, fontSize: fs(12), fontWeight: '700' },
    actionLabelLight: { color: '#fff' },
    actionLabelPrimary: { color: theme.primary },
    emptyState: { color: theme.textSecondary, fontSize: fs(13), marginTop: 14, textAlign: 'center' },
    modalBackdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.45)',
      justifyContent: 'center',
      padding: 16,
    },
    modalCard: {
      backgroundColor: theme.surface,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 18,
    },
    modalTitle: { color: theme.text, fontSize: fs(18), fontWeight: '800' },
    modalLabel: { color: theme.textSecondary, fontSize: fs(12), marginTop: 12, marginBottom: 6, fontWeight: '700' },
    modalInput: {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.inputBg,
      color: theme.text,
      paddingHorizontal: 12,
      paddingVertical: 12,
      fontSize: fs(13),
    },
    departmentRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    departmentChip: {
      borderRadius: 999,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.background,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    departmentChipActive: { borderColor: theme.primary, backgroundColor: `${theme.primary}18` },
    departmentChipLabel: { color: theme.text, fontSize: fs(12), fontWeight: '700' },
    departmentChipLabelActive: { color: theme.primary },
  });

  const renderComplaints = () =>
    complaints.length === 0 ? (
      <Text style={styles.emptyState}>No complaint assignments are available for this role.</Text>
    ) : (
      complaints.map((item) => (
        <View key={item.id} style={styles.card}>
          <Text style={styles.cardTitle}>{item.complaintNumber} - {item.category}</Text>
          <Text style={styles.cardBody}>{item.description}</Text>
          <Text style={styles.meta}>Status: {item.status} - Priority: {item.priority}</Text>
          <Text style={styles.meta}>
            Officer: {item.assignedOfficer || 'Unassigned'} - Dept: {item.department || 'Pending'}
          </Text>
          {item.escalationReason ? <Text style={styles.meta}>Escalation: {item.escalationReason}</Text> : null}
          <View style={styles.actionRow}>
            <TouchableOpacity style={[styles.actionButton, styles.actionPrimary]} onPress={() => updateComplaint(item.id, 'InProgress').catch(() => {})}>
              <Text style={[styles.actionLabel, styles.actionLabelLight]}>Mark In Progress</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionButton, styles.actionSuccess]} onPress={() => updateComplaint(item.id, 'Resolved').catch(() => {})}>
              <Text style={[styles.actionLabel, styles.actionLabelLight]}>Resolve</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionButton, styles.actionDanger]} onPress={() => updateComplaint(item.id, 'Escalated').catch(() => {})}>
              <Text style={[styles.actionLabel, styles.actionLabelLight]}>Escalate</Text>
            </TouchableOpacity>
            {role === 'Supervisor' ? (
              <TouchableOpacity style={[styles.actionButton, styles.actionMuted]} onPress={() => openReassignModal(item)}>
                <Text style={[styles.actionLabel, styles.actionLabelPrimary]}>Reassign</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      ))
    );

  const renderEmergency = () =>
    emergencyRequests.length === 0 ? (
      <Text style={styles.emptyState}>No emergency requests are waiting in this desk view.</Text>
    ) : (
      emergencyRequests.map((item) => (
        <View key={item.id} style={styles.card}>
          <Text style={styles.cardTitle}>{item.requestNumber} - {item.emergencyType}</Text>
          <Text style={styles.cardBody}>{item.patientName} - {item.pickupAddress}</Text>
          <Text style={styles.meta}>Status: {item.status} - Priority: {item.priority} - ETA: {item.etaMinutes ?? 'Pending'}</Text>
          <Text style={styles.meta}>Vehicle: {item.vehicle || 'Pending'} - Driver: {item.driver || 'Pending'}</Text>
          <View style={styles.actionRow}>
            <TouchableOpacity style={[styles.actionButton, styles.actionPrimary]} onPress={() => updateEmergencyStatus(item.id, 'Accepted').catch(() => {})}>
              <Text style={[styles.actionLabel, styles.actionLabelLight]}>Accept</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionButton, styles.actionSuccess]} onPress={() => updateEmergencyStatus(item.id, 'InTransit').catch(() => {})}>
              <Text style={[styles.actionLabel, styles.actionLabelLight]}>Start Trip</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionButton, styles.actionDanger]} onPress={() => updateEmergencyStatus(item.id, 'Completed').catch(() => {})}>
              <Text style={[styles.actionLabel, styles.actionLabelLight]}>Complete</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))
    );

  const renderWhatsApp = () =>
    whatsAppMessages.length === 0 ? (
      <Text style={styles.emptyState}>No WhatsApp stub activity has been logged yet.</Text>
    ) : (
      whatsAppMessages.map((item) => (
        <View key={item.id} style={styles.card}>
          <Text style={styles.cardTitle}>{item.kind} - {item.mobile}</Text>
          <Text style={styles.cardBody}>{item.messageText}</Text>
          <Text style={styles.meta}>Direction: {item.direction} - Status: {item.status} - Message ID: {item.messageId}</Text>
        </View>
      ))
    );

  const renderAudit = () =>
    auditLogs.length === 0 ? (
      <Text style={styles.emptyState}>No audit entries are available for the current time window.</Text>
    ) : (
      auditLogs.map((item) => (
        <View key={item.id} style={styles.card}>
          <Text style={styles.cardTitle}>{item.tableName} - {item.action}</Text>
          <Text style={styles.meta}>Changed by: {item.changedByType || 'System'}</Text>
          <Text style={styles.meta}>{new Date(item.createdAt).toLocaleString()}</Text>
        </View>
      ))
    );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.topRow}>
          <View>
            <Text style={styles.title}>{profile?.displayName || 'Staff Desk'}</Text>
            <Text style={styles.subtitle}>{role} - {profile?.departmentName || 'All departments'}</Text>
          </View>
          <TouchableOpacity style={styles.logoutButton} onPress={confirmLogout}>
            <Text style={styles.logoutLabel}>Logout</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load().catch(() => {});
            }}
          />
        }
      >
        {loading ? (
          <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 32 }} />
        ) : (
          <>
            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{stats.openComplaints}</Text>
                <Text style={styles.statLabel}>Open complaints</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{stats.slaAlerts}</Text>
                <Text style={styles.statLabel}>SLA alerts</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{stats.activeTrips}</Text>
                <Text style={styles.statLabel}>Active trips</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{stats.whatsAppQueue}</Text>
                <Text style={styles.statLabel}>WhatsApp queue</Text>
              </View>
            </View>

            <View style={styles.segmentRow}>
              {availableSections.map((item) => {
                const isActive = section === item.key;
                return (
                  <TouchableOpacity
                    key={item.key}
                    style={[styles.segment, isActive && styles.segmentActive]}
                    onPress={() => setSection(item.key)}
                  >
                    <Text style={[styles.segmentLabel, isActive && styles.segmentLabelActive]}>{item.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {section === 'complaints' && renderComplaints()}
            {section === 'emergency' && renderEmergency()}
            {section === 'whatsapp' && renderWhatsApp()}
            {section === 'audit' && renderAudit()}
          </>
        )}
      </ScrollView>

      <Modal visible={reassignVisible} transparent animationType="fade" onRequestClose={() => setReassignVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Supervisor Reassignment</Text>
            <Text style={styles.modalLabel}>
              {selectedComplaint ? `${selectedComplaint.complaintNumber} - ${selectedComplaint.category}` : 'Select complaint'}
            </Text>

            <Text style={styles.modalLabel}>Department</Text>
            <View style={styles.departmentRow}>
              {departments.map((department) => {
                const isActive = reassignDepartmentId === department.id;
                return (
                  <TouchableOpacity
                    key={department.id}
                    style={[styles.departmentChip, isActive && styles.departmentChipActive]}
                    onPress={() => setReassignDepartmentId(department.id)}
                  >
                    <Text style={[styles.departmentChipLabel, isActive && styles.departmentChipLabelActive]}>
                      {department.nameEn}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.modalLabel}>Assigned Officer</Text>
            <TextInput style={styles.modalInput} value={reassignOfficer} onChangeText={setReassignOfficer} placeholder="Officer name" placeholderTextColor={theme.textSecondary} />

            <Text style={styles.modalLabel}>Officer Mobile</Text>
            <TextInput
              style={styles.modalInput}
              value={reassignOfficerMobile}
              onChangeText={setReassignOfficerMobile}
              placeholder="Officer mobile"
              placeholderTextColor={theme.textSecondary}
              keyboardType="phone-pad"
              maxLength={10}
            />

            <Text style={styles.modalLabel}>Reassignment Reason</Text>
            <TextInput
              style={[styles.modalInput, { minHeight: 110, textAlignVertical: 'top' as const }]}
              value={reassignReason}
              onChangeText={setReassignReason}
              placeholder="Explain why this complaint is being reassigned"
              placeholderTextColor={theme.textSecondary}
              multiline
            />

            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.actionButton} onPress={() => setReassignVisible(false)}>
                <Text style={styles.actionLabel}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionButton, styles.actionPrimary]} onPress={() => submitReassignment().catch(() => {})} disabled={savingAction}>
                {savingAction ? <ActivityIndicator color="#fff" /> : <Text style={[styles.actionLabel, styles.actionLabelLight]}>Confirm Reassign</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default StaffDeskScreen;
