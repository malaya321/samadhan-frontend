import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
} from 'react-native';
import { launchCamera, launchImageLibrary, type ImagePickerResponse } from 'react-native-image-picker';
import { getVideoMetaData, Video } from 'react-native-compressor';
import { isAxiosError } from 'axios';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useA11y } from '../contexts/AccessibilityContext';
import { useTheme } from '../contexts/ThemeContext';
import staffApiClient from '../services/staffApi';
import { useStaffStore } from '../store/staffStore';
import CustomAlert from '../components/CustomAlert';

type DeskSection = 'complaints' | 'emergency' | 'whatsapp' | 'audit';

interface SectionOption {
  key: DeskSection;
  label: string;
  icon: string;
}

const statusIconMap: Record<string, string> = {
  New: 'information-circle-outline',
  Waiting: 'time-outline',
  InProgress: 'play-forward-outline',
  Escalated: 'warning-outline',
  Resolved: 'checkmark-done-circle-outline',
  Rejected: 'close-circle-outline',
  Withdrawn: 'remove-circle-outline',
  Reopened: 'refresh-circle-outline',
};

const actionIconMap: Record<string, string> = {
  InProgress: 'play-forward-outline',
  Resolved: 'checkmark-done-outline',
  Escalated: 'arrow-up-outline',
};

const bytesToMegabytes = (bytes?: number) =>
  (bytes != null ? `${(bytes / (1024 * 1024)).toFixed(2)} MB` : 'unknown size');

const parseNumberValue = (value: unknown) => {
  if (value === null || value === undefined) return undefined;
  const numeric = typeof value === 'string' ? Number(value) : Number(value);
  return Number.isFinite(numeric) ? numeric : undefined;
};

const RESOLUTION_TIMEOUT_MS = 2 * 60 * 1000;

type ResolutionAsset = NonNullable<ImagePickerResponse['assets']>[number];

const getResolutionAttachmentName = (asset: ResolutionAsset, kind: 'photo' | 'video') => {
  const trimmedName = asset.fileName?.trim();
  if (trimmedName) return trimmedName;
  const fallbackExt = kind === 'video' ? 'mp4' : 'jpg';
  return `resolution_${kind}_${Date.now()}.${fallbackExt}`;
};

const resolveAttachmentMime = (asset: ResolutionAsset, kind: 'photo' | 'video') => {
  if (asset.type?.trim()) return asset.type;
  return kind === 'video' ? 'video/mp4' : 'image/jpeg';
};

const compressResolutionVideo = async (uri: string) => {
  try {
    const compressedUri = await Video.compress(uri, {
      compressionMethod: 'auto',
      quality: 0.7,
    });
    try {
      const metadata = await getVideoMetaData(compressedUri);
      const metadataSize = parseNumberValue(metadata?.size);
      if (metadataSize) {
        console.log('Resolution video compressed size:', bytesToMegabytes(metadataSize));
      }
    } catch (metadataError) {
      console.warn('Unable to read compressed resolution video metadata', metadataError);
    }
    return compressedUri;
  } catch (error) {
    console.warn('Resolution video compression failed', error);
    return uri;
  }
};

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
  const [resolutionModalVisible, setResolutionModalVisible] = useState(false);
  const [resolvingComplaint, setResolvingComplaint] = useState<StaffComplaint | null>(null);
  const [resolutionDescription, setResolutionDescription] = useState('');
  const [resolutionAttachments, setResolutionAttachments] = useState<Array<{ uri: string; type: string; name: string; kind: 'photo' | 'video' }>>([]);
  const [resolutionLoading, setResolutionLoading] = useState(false);
  const [resolutionError, setResolutionError] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [reassignErrors, setReassignErrors] = useState({
    department: '',
    reason: '',
  });
  const [customAlert, setCustomAlert] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info' as 'success' | 'error' | 'warning' | 'info',
    onConfirm: undefined as (() => void) | undefined,
    confirmText: 'OK',
    cancelText: 'Cancel',
    showCancel: false,
  });

  const role = profile?.role ?? 'Staff';

  const showAlert = (
    title: string,
    message: string,
    type: 'success' | 'error' | 'warning' | 'info' = 'info',
    onConfirm?: () => void,
    confirmText: string = 'OK',
    showCancel: boolean = false,
    cancelText: string = 'Cancel'
  ) => {
    setCustomAlert({
      visible: true,
      title,
      message,
      type,
      onConfirm,
      confirmText,
      showCancel,
      cancelText,
    });
  };

  const confirmLogout = () => {
    showAlert(
      'Confirm Logout',
      'Are you sure you want to logout from the staff desk?',
      'warning',
      () => logout().catch(() => {}),
      'Logout',
      true
    );
  };

  const availableSections = useMemo<SectionOption[]>(() => {
    const complaintSection: SectionOption = { key: 'complaints', label: 'Complaints', icon: 'alert-circle-outline' };
    const auditSection: SectionOption = { key: 'audit', label: 'Audit', icon: 'clipboard-outline' };
    switch (role) {
      case 'Driver':
        return [complaintSection];
      case 'Auditor':
        return [auditSection, complaintSection];
      case 'HelpdeskOperator':
        return [complaintSection];
      default:
        return [complaintSection, auditSection];
    }
  }, [role]);

  const renderSectionButton = (item: SectionOption) => {
    const isActive = section === item.key;
    return (
      <TouchableOpacity
        key={item.key}
        style={[styles.segment, isActive && styles.segmentActive]}
        onPress={() => setSection(item.key)}
      >
        <Ionicons
          name={item.icon}
          size={14}
          color={isActive ? '#fff' : theme.textSecondary}
          style={styles.segmentIcon}
        />
        <Text style={[styles.segmentLabel, isActive && styles.segmentLabelActive]}>{item.label}</Text>
      </TouchableOpacity>
    );
  };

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

  const openResolveModal = (complaint: StaffComplaint) => {
    setResolvingComplaint(complaint);
    setResolutionDescription('');
    setResolutionAttachments([]);
    setResolutionError('');
    setResolutionModalVisible(true);
  };

  const submitResolution = async () => {
    if (!resolvingComplaint) return;
    if (resolutionDescription.trim().length < 10) {
      setResolutionError('Please add at least 10 characters about the resolution.');
      return;
    }
    setResolutionLoading(true);
    try {
      await staffApiClient.post(
        `/staff/complaints/${resolvingComplaint.id}/update`,
        {
          newStatus: 'Resolved',
          notes: resolutionDescription.trim(),
        },
        { timeout: RESOLUTION_TIMEOUT_MS },
      );
      if (resolutionAttachments.length > 0) {
        await Promise.all(
          resolutionAttachments.map((attachment) => {
            const formData = new FormData();
            formData.append('file', {
              uri: attachment.uri,
              type: attachment.type,
              name: attachment.name,
            } as any);
            return staffApiClient.post(`/staff/complaints/${resolvingComplaint.id}/resolution-media`, formData, {
              headers: { 'Content-Type': 'multipart/form-data' },
              timeout: RESOLUTION_TIMEOUT_MS,
            });
          }),
        );
      }
      setResolutionModalVisible(false);
      setResolvingComplaint(null);
      await load();
      showAlert('Success', 'Complaint marked as resolved successfully!', 'success');
    } catch (error: unknown) {
      if (isAxiosError(error) && error.code === 'ECONNABORTED') {
        showAlert(
          'Timeout',
          'Marking this complaint resolved timed out after 2 minutes. Please try again.',
          'warning',
        );
      } else if (isAxiosError(error)) {
        showAlert('Error', error.response?.data?.error || 'Could not mark complaint as resolved.', 'error');
      } else {
        showAlert('Error', 'Could not mark complaint as resolved.', 'error');
      }
    } finally {
      setResolutionLoading(false);
    }
  };

  const addResolutionAttachment = async (asset: ResolutionAsset, mediaType: 'photo' | 'video') => {
    if (!asset.uri) return;
    let uri = asset.uri;
    let mime = resolveAttachmentMime(asset, mediaType);
    if (mediaType === 'video') {
      if (asset.fileSize) {
        console.log('Compressing resolution video, original size:', bytesToMegabytes(asset.fileSize));
      }
      uri = await compressResolutionVideo(uri);
      mime = 'video/mp4';
    }
    setResolutionAttachments((prev) => [
      ...prev,
      {
        uri,
        type: mime,
        name: getResolutionAttachmentName(asset, mediaType),
        kind: mediaType,
      },
    ]);
  };

  const pickResolutionMedia = async (mediaType: 'photo' | 'video') => {
    try {
      const response = await launchImageLibrary({
        mediaType,
        selectionLimit: 1,
      });
      if (response.assets?.length) {
        const asset = response.assets[0];
        await addResolutionAttachment(asset, mediaType);
      }
    } catch (err) {
      console.warn('pickResolutionMedia error', err);
    }
  };

  const captureResolutionMedia = async (mediaType: 'photo' | 'video') => {
    try {
      const response = await launchCamera({
        mediaType,
        selectionLimit: 1,
      });
      if (response.assets?.length) {
        const asset = response.assets[0];
        await addResolutionAttachment(asset, mediaType);
      }
    } catch (err) {
      console.warn('captureResolutionMedia error', err);
    }
  };

  const updateComplaint = async (complaint: StaffComplaint, nextStatus: 'InProgress' | 'Resolved' | 'Escalated') => {
    if (nextStatus === 'Resolved') {
      openResolveModal(complaint);
      return;
    }
    
    const statusMessages = {
      InProgress: 'in progress',
      Escalated: 'escalated'
    };
    
    showAlert(
      'Confirm Action',
      `Are you sure you want to move this complaint to ${statusMessages[nextStatus]}?`,
      'warning',
      async () => {
        try {
          await staffApiClient.post(`/staff/complaints/${complaint.id}/update`, {
            newStatus: nextStatus,
            notes:
              nextStatus === 'Escalated'
                ? 'Escalated from the mobile staff desk for higher review.'
                : 'Marked in progress from the mobile staff desk.',
            escalationReason:
              nextStatus === 'Escalated'
                ? 'Escalated from the mobile staff desk because departmental intervention or reassignment is required.'
                : undefined,
          });
          await load();
          const displayStatus = nextStatus === 'InProgress' ? 'in progress' : nextStatus.toLowerCase();
          setStatusMessage(`Complaint ${complaint.complaintNumber} now marked ${displayStatus}.`);
          showAlert('Success', `Complaint moved to ${nextStatus} successfully.`, 'success');
        } catch (error: any) {
          showAlert('Error', error?.response?.data?.error || 'Complaint status could not be updated.', 'error');
        }
      },
      'Confirm',
      true
    );
  };

  const updateEmergencyStatus = async (id: string, nextStatus: 'Accepted' | 'InTransit' | 'Completed') => {
    const statusDisplay = {
      Accepted: 'accepted',
      InTransit: 'in transit',
      Completed: 'completed'
    };
    
    showAlert(
      'Confirm Action',
      `Are you sure you want to mark this emergency request as ${statusDisplay[nextStatus]}?`,
      'warning',
      async () => {
        try {
          await staffApiClient.post(`/staff/emergency/requests/${id}/status`, {
            status: nextStatus,
            remarks: `Updated from the mobile ${role.toLowerCase()} desk.`,
          });
          await load();
          showAlert('Success', `Emergency request marked ${nextStatus} successfully.`, 'success');
        } catch (error: any) {
          showAlert('Error', error?.response?.data?.error || 'Emergency status could not be updated.', 'error');
        }
      },
      'Confirm',
      true
    );
  };

  const openReassignModal = (complaint: StaffComplaint) => {
    setSelectedComplaint(complaint);
    setReassignDepartmentId(complaint.departmentId ?? null);
    setReassignOfficer(complaint.assignedOfficer || '');
    setReassignOfficerMobile('');
    setReassignReason('');
    setReassignErrors({ department: '', reason: '' });
    setReassignVisible(true);
  };

  const validateReassignForm = () => {
    let isValid = true;
    const errors = { department: '', reason: '' };

    if (!reassignDepartmentId) {
      errors.department = 'Please select a department';
      isValid = false;
    }
    if (reassignReason.trim().length < 15) {
      errors.reason = 'Please provide a detailed reason (min 15 characters)';
      isValid = false;
    }

    setReassignErrors(errors);
    return isValid;
  };

  const submitReassignment = async () => {
    if (!selectedComplaint) return;
    if (!validateReassignForm()) return;

    showAlert(
      'Confirm Reassignment',
      'Are you sure you want to reassign this complaint to the selected department?',
      'warning',
      async () => {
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
          showAlert('Success', 'Complaint reassigned successfully.', 'success');
        } catch (error: any) {
          showAlert('Error', error?.response?.data?.error || 'Complaint could not be reassigned.', 'error');
        } finally {
          setSavingAction(false);
        }
      },
      'Reassign',
      true
    );
  };

  const statusColors: Record<string, string> = {
    New: '#0277BD', Waiting: '#FB7F33', InProgress: '#2E7D32',
    Escalated: '#7B1FA2', Resolved: '#138808', Rejected: '#C62828',
    Withdrawn: '#757575', Reopened: '#E65C00',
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

  const statTiles = useMemo(
    () => [
      {
        key: 'open',
        label: 'Open complaints',
        value: stats.openComplaints,
        icon: 'alert-circle-outline',
        accent: theme.primary,
      },
      {
        key: 'sla',
        label: 'SLA alerts',
        value: stats.slaAlerts,
        icon: 'timer-outline',
        accent: theme.danger || '#D32F2F',
      },
      {
        key: 'trips',
        label: 'Active trips',
        value: stats.activeTrips,
        icon: 'car-outline',
        accent: theme.secondary,
      },
      {
        key: 'whatsapp',
        label: 'WhatsApp queue',
        value: stats.whatsAppQueue,
        icon: 'chatbubble-ellipses-outline',
        accent: theme.primary,
      },
    ],
    [stats, theme.primary, theme.secondary, theme.danger],
  );

  const renderComplaints = () =>
    complaints.length === 0 ? (
      <Text style={styles.emptyState}>No complaint assignments are available for this role.</Text>
    ) : (
      complaints.map((item) => {
        const statusIcon = statusIconMap[item.status] || 'ellipse-outline';
        return (
          <View key={item.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.cardTitleRow}>
                <Ionicons
                  name={statusIcon}
                  size={16}
                  color={statusColors[item.status] || '#666'}
                  style={styles.cardTitleIcon}
                />
                <Text style={styles.cardTitle}>{item.complaintNumber} - {item.category}</Text>
              </View>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: (statusColors[item.status] || '#666') + '22' },
                ]}
              >
                <Ionicons name={statusIcon} size={13} color={statusColors[item.status] || '#666'} style={styles.statusBadgeIcon} />
                <Text style={[styles.statusBadgeText, { color: statusColors[item.status] || '#666' }]}>{item.status}</Text>
              </View>
            </View>
            <Text style={styles.cardBody}>{item.description}</Text>
            <Text style={styles.meta}>Status: {item.status} - Priority: {item.priority}</Text>
            <Text style={styles.meta}>
              Officer: {item.assignedOfficer || 'Unassigned'} - Dept: {item.department || 'Pending'}
            </Text>
            {item.escalationReason ? <Text style={styles.meta}>Escalation: {item.escalationReason}</Text> : null}
            <View style={styles.actionRow}>
              <TouchableOpacity style={[styles.actionButton, styles.actionPrimary]} onPress={() => updateComplaint(item, 'InProgress').catch(() => {})}>
                <View style={styles.actionButtonContent}>
                  <Ionicons name={actionIconMap.InProgress} size={14} color="#fff" />
                  <Text style={[styles.actionLabel, styles.actionLabelLight]}>Mark In Progress</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionButton, styles.actionSuccess]} onPress={() => updateComplaint(item, 'Resolved').catch(() => {})}>
                <View style={styles.actionButtonContent}>
                  <Ionicons name={actionIconMap.Resolved} size={14} color="#fff" />
                  <Text style={[styles.actionLabel, styles.actionLabelLight]}>Resolve</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionButton, styles.actionDanger]} onPress={() => updateComplaint(item, 'Escalated').catch(() => {})}>
                <View style={styles.actionButtonContent}>
                  <Ionicons name={actionIconMap.Escalated} size={14} color="#fff" />
                  <Text style={[styles.actionLabel, styles.actionLabelLight]}>Escalate</Text>
                </View>
              </TouchableOpacity>
              {role === 'Supervisor' ? (
                <TouchableOpacity style={[styles.actionButton, styles.actionMuted]} onPress={() => openReassignModal(item)}>
                  <Text style={[styles.actionLabel, styles.actionLabelPrimary]}>Reassign</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        );
      })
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
              <View style={styles.actionButtonContent}>
                <Ionicons name="checkmark-done-outline" size={14} color="#fff" />
                <Text style={[styles.actionLabel, styles.actionLabelLight]}>Accept</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionButton, styles.actionSuccess]} onPress={() => updateEmergencyStatus(item.id, 'InTransit').catch(() => {})}>
              <View style={styles.actionButtonContent}>
                <Ionicons name="car-sport-outline" size={14} color="#fff" />
                <Text style={[styles.actionLabel, styles.actionLabelLight]}>Start Trip</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionButton, styles.actionDanger]} onPress={() => updateEmergencyStatus(item.id, 'Completed').catch(() => {})}>
              <View style={styles.actionButtonContent}>
                <Ionicons name="flag-checkered-outline" size={14} color="#fff" />
                <Text style={[styles.actionLabel, styles.actionLabelLight]}>Complete</Text>
              </View>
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

  const renderSectionContent = () => {
    switch (section) {
      case 'complaints':
        return renderComplaints();
      case 'emergency':
        return renderEmergency();
      case 'whatsapp':
        return renderWhatsApp();
      case 'audit':
        return renderAudit();
      default:
        return null;
    }
  };

  const resolutionModal = () => (
    <Modal 
      visible={resolutionModalVisible} 
      transparent 
      animationType="slide"
      onRequestClose={() => setResolutionModalVisible(false)}
    >
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalBackdrop}
      >
        <View style={styles.modalContainer}>
          <ScrollView 
            contentContainerStyle={styles.modalScrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.modalCard}>
              <View style={styles.modalHeaderRow}>
                <View style={styles.modalHeaderIcon}>
                  <Ionicons name="checkmark-circle-outline" size={28} color={theme.primary} />
                </View>
                <View style={styles.modalHeaderText}>
                  <Text style={styles.modalTitle}>Resolve Complaint</Text>
                  <Text style={styles.modalSubtitle}>
                    {resolvingComplaint ? `${resolvingComplaint.complaintNumber} · ${resolvingComplaint.category}` : 'Add resolution details'}
                  </Text>
                </View>
                <TouchableOpacity 
                  style={styles.closeButton}
                  onPress={() => setResolutionModalVisible(false)}
                >
                  <Ionicons name="close" size={24} color={theme.textSecondary} />
                </TouchableOpacity>
              </View>

              <View style={styles.modalDivider} />

              <View style={styles.modalSection}>
                <View style={styles.modalSectionLabel}>
                  <Ionicons name="document-text-outline" size={18} color={theme.primary} />
                  <Text style={styles.modalLabel}>Resolution Notes</Text>
                  <Text style={styles.requiredStar}>*</Text>
                </View>
                <TextInput
                  style={[styles.modalInput, styles.modalInputLarge]}
                  placeholder="Describe how the complaint was resolved..."
                  placeholderTextColor={theme.textSecondary}
                  value={resolutionDescription}
                  onChangeText={(value) => {
                    setResolutionDescription(value);
                    setResolutionError('');
                  }}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
                {resolutionError ? (
                  <View style={styles.errorContainer}>
                    <Ionicons name="alert-circle-outline" size={14} color={theme.danger} />
                    <Text style={[styles.errorText, { color: theme.danger }]}>{resolutionError}</Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.evidenceCard}>
                <View style={styles.modalSectionLabel}>
                  <Ionicons name="camera-outline" size={18} color={theme.primary} />
                  <Text style={styles.modalLabel}>Evidence Media</Text>
                  <Text style={styles.optionalBadge}>Optional</Text>
                </View>
                
                <View style={styles.mediaButtonsContainer}>
                  <View style={styles.mediaRow}>
                    <TouchableOpacity 
                      style={[styles.mediaButton, { backgroundColor: theme.surface, borderColor: theme.border }]} 
                      onPress={() => pickResolutionMedia('photo')}
                    >
                      <Ionicons name="image-outline" size={20} color={theme.primary} />
                      <Text style={[styles.mediaButtonLabel, { color: theme.text }]}>Gallery</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={[styles.mediaButton, { backgroundColor: theme.surface, borderColor: theme.border }]} 
                      onPress={() => captureResolutionMedia('photo')}
                    >
                      <Ionicons name="camera-outline" size={20} color={theme.primary} />
                      <Text style={[styles.mediaButtonLabel, { color: theme.text }]}>Camera</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.mediaRow}>
                    <TouchableOpacity 
                      style={[styles.mediaButton, { backgroundColor: theme.surface, borderColor: theme.border }]} 
                      onPress={() => pickResolutionMedia('video')}
                    >
                      <Ionicons name="videocam-outline" size={20} color={theme.primary} />
                      <Text style={[styles.mediaButtonLabel, { color: theme.text }]}>Video Gallery</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={[styles.mediaButton, { backgroundColor: theme.surface, borderColor: theme.border }]} 
                      onPress={() => captureResolutionMedia('video')}
                    >
                      <Ionicons name="videocam-outline" size={20} color={theme.primary} />
                      <Text style={[styles.mediaButtonLabel, { color: theme.text }]}>Record Video</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.attachmentPreview}>
                  {resolutionAttachments.length > 0 ? (
                    resolutionAttachments.map((attachment, index) => (
                      <View key={`${attachment.uri}_${index}`} style={styles.attachmentChip}>
                        <Ionicons
                          name={attachment.kind === 'photo' ? 'image-outline' : 'videocam-outline'}
                          size={16}
                          color={theme.primary}
                        />
                        <Text style={[styles.attachmentName, { color: theme.text }]}>
                          {attachment.kind === 'photo' ? 'Photo' : 'Video'} {index + 1}
                        </Text>
                        <TouchableOpacity 
                          onPress={() => setResolutionAttachments((prev) => prev.filter((_, idx) => idx !== index))}
                          style={styles.removeAttachment}
                        >
                          <Ionicons name="close-circle" size={18} color={theme.danger} />
                        </TouchableOpacity>
                      </View>
                    ))
                  ) : (
                    <View style={styles.noAttachmentContainer}>
                      <Ionicons name="cloud-upload-outline" size={24} color={theme.textSecondary} />
                      <Text style={[styles.noAttachmentLabel, { color: theme.textSecondary }]}>
                        No media attached yet
                      </Text>
                      <Text style={[styles.noAttachmentSubLabel, { color: theme.textSecondary }]}>
                        Add photos or videos as evidence
                      </Text>
                    </View>
                  )}
                </View>
              </View>

              <View style={styles.modalFooter}>
                <TouchableOpacity 
                  onPress={() => setResolutionModalVisible(false)} 
                  style={[styles.modalFooterButton, styles.modalFooterButtonOutlined]}
                >
                  <Text style={[styles.modalFooterButtonText, styles.modalCancelText]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  onPress={submitResolution} 
                  style={[styles.modalFooterButton, styles.actionSuccess]} 
                  disabled={resolutionLoading}
                >
                  {resolutionLoading ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle-outline" size={18} color="#fff" />
                      <Text style={[styles.modalFooterButtonText, { color: '#fff', marginLeft: 6 }]}>Mark Resolved</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );

  const reassignModal = () => (
    <Modal 
      visible={reassignVisible} 
      transparent 
      animationType="slide"
      onRequestClose={() => setReassignVisible(false)}
    >
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalBackdrop}
      >
        <View style={styles.modalContainer}>
          <ScrollView 
            contentContainerStyle={styles.modalScrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.modalCard}>
              <View style={styles.modalHeaderRow}>
                <View style={[styles.modalHeaderIcon, { backgroundColor: `${theme.primary}15` }]}>
                  <Ionicons name="swap-horizontal-outline" size={28} color={theme.primary} />
                </View>
                <View style={styles.modalHeaderText}>
                  <Text style={styles.modalTitle}>Reassign Complaint</Text>
                  <Text style={styles.modalSubtitle}>
                    {selectedComplaint ? `${selectedComplaint.complaintNumber} · ${selectedComplaint.category}` : 'Select a complaint'}
                  </Text>
                </View>
                <TouchableOpacity 
                  style={styles.closeButton}
                  onPress={() => setReassignVisible(false)}
                >
                  <Ionicons name="close" size={24} color={theme.textSecondary} />
                </TouchableOpacity>
              </View>

              <View style={styles.modalDivider} />

              {/* Department Selection */}
              <View style={styles.modalSection}>
                <View style={styles.modalSectionLabel}>
                  <Ionicons name="business-outline" size={18} color={theme.primary} />
                  <Text style={styles.modalLabel}>Select Department</Text>
                  <Text style={styles.requiredStar}>*</Text>
                </View>
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false} 
                  style={styles.departmentScrollView}
                >
                  <View style={styles.departmentContainer}>
                    {departments.map((department) => {
                      const isActive = reassignDepartmentId === department.id;
                      return (
                        <TouchableOpacity
                          key={department.id}
                          style={[
                            styles.departmentCard,
                            isActive && styles.departmentCardActive,
                          ]}
                          onPress={() => {
                            setReassignDepartmentId(department.id);
                            setReassignErrors({ ...reassignErrors, department: '' });
                          }}
                        >
                          <Ionicons 
                            name="business-outline" 
                            size={18} 
                            color={isActive ? '#fff' : theme.primary} 
                          />
                          <Text style={[
                            styles.departmentCardLabel,
                            isActive && styles.departmentCardLabelActive
                          ]}>
                            {department.nameEn}
                          </Text>
                          {isActive && (
                            <Ionicons name="checkmark-circle" size={16} color="#fff" />
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </ScrollView>
                {reassignErrors.department ? (
                  <View style={styles.errorContainer}>
                    <Ionicons name="alert-circle-outline" size={14} color={theme.danger} />
                    <Text style={[styles.errorText, { color: theme.danger }]}>{reassignErrors.department}</Text>
                  </View>
                ) : null}
              </View>

              {/* Officer Details */}
              <View style={styles.modalSection}>
                <View style={styles.modalSectionLabel}>
                  <Ionicons name="person-outline" size={18} color={theme.primary} />
                  <Text style={styles.modalLabel}>Officer Details</Text>
                  <Text style={styles.optionalBadge}>Optional</Text>
                </View>
                
                <View style={styles.inputGroup}>
                  <View style={styles.inputWithIcon}>
                    <Ionicons name="person-outline" size={18} color={theme.textSecondary} />
                    <TextInput
                      style={styles.iconTextInput}
                      value={reassignOfficer}
                      onChangeText={setReassignOfficer}
                      placeholder="Officer name (optional)"
                      placeholderTextColor={theme.textSecondary}
                    />
                  </View>
                  
                  <View style={styles.inputWithIcon}>
                    <Ionicons name="call-outline" size={18} color={theme.textSecondary} />
                    <TextInput
                      style={styles.iconTextInput}
                      value={reassignOfficerMobile}
                      onChangeText={setReassignOfficerMobile}
                      placeholder="Officer mobile (optional)"
                      placeholderTextColor={theme.textSecondary}
                      keyboardType="phone-pad"
                      maxLength={10}
                    />
                  </View>
                </View>
              </View>

              {/* Reassignment Reason */}
              <View style={styles.modalSection}>
                <View style={styles.modalSectionLabel}>
                  <Ionicons name="document-text-outline" size={18} color={theme.primary} />
                  <Text style={styles.modalLabel}>Reassignment Reason</Text>
                  <Text style={styles.requiredStar}>*</Text>
                </View>
                <TextInput
                  style={[styles.modalInput, styles.reasonTextArea]}
                  placeholder="Explain why this complaint should be reassigned..."
                  placeholderTextColor={theme.textSecondary}
                  value={reassignReason}
                  onChangeText={(value) => {
                    setReassignReason(value);
                    setReassignErrors({ ...reassignErrors, reason: '' });
                  }}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
                {reassignErrors.reason ? (
                  <View style={styles.errorContainer}>
                    <Ionicons name="alert-circle-outline" size={14} color={theme.danger} />
                    <Text style={[styles.errorText, { color: theme.danger }]}>{reassignErrors.reason}</Text>
                  </View>
                ) : null}
                <View style={styles.hintContainer}>
                  <Ionicons name="information-circle-outline" size={14} color={theme.textSecondary} />
                  <Text style={styles.hintText}>
                    Provide at least 15 characters explaining the reassignment need
                  </Text>
                </View>
              </View>

              {/* Action Buttons */}
              <View style={styles.modalFooter}>
                <TouchableOpacity 
                  onPress={() => setReassignVisible(false)} 
                  style={[styles.modalFooterButton, styles.modalFooterButtonOutlined]}
                >
                  <Text style={[styles.modalFooterButtonText, styles.modalCancelText]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  onPress={submitReassignment} 
                  style={[styles.modalFooterButton, styles.actionPrimary]} 
                  disabled={savingAction}
                >
                  {savingAction ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <>
                      <Ionicons name="swap-horizontal-outline" size={18} color="#fff" />
                      <Text style={[styles.modalFooterButtonText, { color: '#fff', marginLeft: 6 }]}>Confirm Reassign</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    headerBackground: {
      backgroundColor: theme.primary,
      paddingTop: 40,
      paddingBottom: 24,
      paddingHorizontal: 20,
      borderBottomLeftRadius: 24,
      borderBottomRightRadius: 24,
    },
    headerContent: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    title: { color: '#fff', fontSize: fs(22), fontWeight: '800' },
    subtitle: { color: 'rgba(255,255,255,0.82)', fontSize: fs(13), marginTop: 4 },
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
    statCardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    statCardLabel: { color: theme.textSecondary, fontSize: fs(12), marginLeft: 6, fontWeight: '700' },
    segmentRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 18 },
    segment: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.surface,
      marginRight: 10,
      marginBottom: 10,
    },
    segmentActive: { backgroundColor: theme.primary, borderColor: theme.primary },
    segmentLabel: { color: theme.text, fontSize: fs(12), fontWeight: '700' },
    segmentLabelActive: { color: '#fff' },
    segmentIcon: { marginRight: 6 },
    profileCard: {
      backgroundColor: theme.surface,
      borderRadius: 18,
      padding: 18,
      marginTop: -32,
      marginHorizontal: 8,
      borderWidth: 1,
      borderColor: theme.border,
      elevation: 4,
    },
    profileTitle: { fontSize: fs(18), fontWeight: '800', color: theme.text },
    profileMeta: { fontSize: fs(12), color: theme.textSecondary, marginTop: 2 },
    summaryGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
      marginTop: 16,
      marginHorizontal: 8,
    },
    statusMessageCard: {
      marginTop: 12,
      backgroundColor: 'rgba(255,111,0,0.15)',
      borderColor: '#FF6F00',
      borderWidth: 1,
      borderRadius: 14,
      padding: 12,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    statusMessageIcon: { marginRight: 6 },
    statusMessageText: { color: '#5D2D00', fontSize: fs(12), flex: 1 },
    sectionBody: { marginTop: 16, marginHorizontal: 8 },
    sectionList: { gap: 12 },
    card: {
      backgroundColor: theme.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 16,
      marginTop: 14,
    },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    cardTitleRow: { flexDirection: 'row', alignItems: 'center' },
    cardTitleIcon: { marginRight: 6 },
    statusBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
    },
    statusBadgeIcon: { marginRight: 4 },
    statusBadgeText: { fontSize: fs(11), fontWeight: '700' },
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
    actionButtonContent: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    actionPrimary: { backgroundColor: theme.primary, borderColor: theme.primary },
    actionSuccess: { backgroundColor: theme.secondary, borderColor: theme.secondary },
    actionDanger: { backgroundColor: theme.danger, borderColor: theme.danger },
    actionMuted: { backgroundColor: `${theme.primary}18`, borderColor: theme.primary },
    actionLabel: { color: theme.text, fontSize: fs(12), fontWeight: '700' },
    actionLabelLight: { color: '#fff' },
    actionLabelPrimary: { color: theme.primary },
    emptyState: { color: theme.textSecondary, fontSize: fs(13), marginTop: 14, textAlign: 'center' },
    
    // Modal Styles
    modalBackdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.5)',
    },
    modalContainer: {
      flex: 1,
      justifyContent: 'center',
      padding: 16,
    },
    modalScrollContent: {
      flexGrow: 1,
      justifyContent: 'center',
    },
    modalCard: {
      backgroundColor: theme.surface,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 20,
      maxHeight: Dimensions.get('window').height * 0.85,
    },
    modalHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 16,
    },
    modalHeaderIcon: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: `${theme.primary}15`,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 12,
    },
    modalHeaderText: {
      flex: 1,
    },
    modalTitle: {
      color: theme.text,
      fontSize: fs(20),
      fontWeight: '800',
    },
    modalSubtitle: {
      color: theme.textSecondary,
      fontSize: fs(12),
      marginTop: 2,
    },
    closeButton: {
      padding: 4,
    },
    modalDivider: {
      borderBottomWidth: 1,
      borderColor: theme.border,
      marginBottom: 16,
    },
    modalSection: {
      marginBottom: 20,
    },
    modalSectionLabel: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 8,
    },
    modalLabel: {
      color: theme.text,
      fontSize: fs(14),
      fontWeight: '600',
      marginLeft: 6,
    },
    requiredStar: {
      color: theme.danger,
      fontSize: fs(14),
      marginLeft: 4,
    },
    optionalBadge: {
      color: theme.textSecondary,
      fontSize: fs(11),
      marginLeft: 8,
      paddingHorizontal: 6,
      paddingVertical: 2,
      backgroundColor: theme.inputBg,
      borderRadius: 4,
    },
    modalInput: {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.inputBg,
      color: theme.text,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: fs(13),
    },
    modalInputLarge: {
      minHeight: 100,
      paddingTop: 12,
    },
    reasonTextArea: {
      minHeight: 100,
      paddingTop: 12,
    },
    errorContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 6,
      gap: 4,
    },
    errorText: {
      fontSize: fs(12),
      flex: 1,
    },
    evidenceCard: {
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 16,
      backgroundColor: theme.surface,
      marginBottom: 20,
    },
    mediaButtonsContainer: {
      gap: 10,
      marginBottom: 16,
    },
    mediaRow: {
      flexDirection: 'row',
      gap: 10,
    },
    mediaButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 12,
      borderWidth: 1,
    },
    mediaButtonLabel: {
      fontSize: fs(13),
      fontWeight: '600',
    },
    attachmentPreview: {
      marginTop: 8,
    },
    attachmentChip: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.inputBg,
      marginBottom: 8,
    },
    attachmentName: {
      flex: 1,
      fontSize: fs(12),
      marginLeft: 8,
    },
    removeAttachment: {
      padding: 2,
    },
    noAttachmentContainer: {
      alignItems: 'center',
      paddingVertical: 24,
    },
    noAttachmentLabel: {
      fontSize: fs(13),
      marginTop: 8,
    },
    noAttachmentSubLabel: {
      fontSize: fs(11),
      marginTop: 4,
    },
    modalFooter: {
      flexDirection: 'row',
      gap: 12,
      marginTop: 8,
    },
    modalFooterButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 12,
      paddingVertical: 12,
      paddingHorizontal: 16,
    },
    modalFooterButtonOutlined: {
      borderWidth: 1,
      borderColor: '#FF6F00',
      backgroundColor: 'rgba(255,111,0,0.08)',
    },
    modalFooterButtonText: {
      fontSize: fs(14),
      fontWeight: '600',
      color: theme.text,
    },
    modalCancelText: {
      color: '#FF6F00',
    },
    // Reassign Modal Specific Styles
    departmentScrollView: {
      marginBottom: 4,
    },
    departmentContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
    departmentCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.surface,
    },
    departmentCardActive: { 
      backgroundColor: theme.primary, 
      borderColor: theme.primary,
    },
    departmentCardLabel: { 
      color: theme.text, 
      fontSize: fs(13), 
      fontWeight: '600' 
    },
    departmentCardLabelActive: { 
      color: '#fff' 
    },
    inputGroup: {
      gap: 12,
    },
    inputWithIcon: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.inputBg,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    iconTextInput: {
      flex: 1,
      borderWidth: 0,
      paddingVertical: 0,
      color: theme.text,
      fontSize: fs(13),
      backgroundColor: 'transparent',
    },
    hintContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 8,
    },
    hintText: { 
      color: theme.textSecondary, 
      fontSize: fs(11), 
      flex: 1 
    },
  });

  return (
    <View style={styles.container}>
      <View style={styles.headerBackground}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.title}>{profile?.displayName || 'Staff Desk'}</Text>
            <Text style={styles.subtitle}>{role} · {profile?.departmentName || 'All departments'}</Text>
          </View>
          <TouchableOpacity style={styles.logoutButton} onPress={confirmLogout}>
            <Text style={styles.logoutLabel}>Logout</Text>
          </TouchableOpacity>
        </View>
        <View style={[styles.summaryGrid, { marginTop: 16 }]}>
          {statTiles.map((tile) => (
            <View key={tile.key} style={styles.statCard}>
              <View style={styles.statCardHeader}>
                <Ionicons name={tile.icon} size={18} color={tile.accent} />
                <Text style={styles.statCardLabel}>{tile.label}</Text>
              </View>
              <Text style={styles.statValue}>{tile.value}</Text>
            </View>
          ))}
        </View>
        {statusMessage ? (
          <View style={styles.statusMessageCard}>
            <Ionicons name="alert-circle" size={16} color="#FF6F00" style={styles.statusMessageIcon} />
            <Text style={styles.statusMessageText}>{statusMessage}</Text>
          </View>
        ) : null}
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
            <View style={styles.segmentRow}>
              {availableSections.map(renderSectionButton)}
            </View>

            <View style={styles.sectionBody}>
              {renderSectionContent()}
            </View>
          </>
        )}
      </ScrollView>

      {resolutionModal()}
      {reassignModal()}
      
      <CustomAlert
        visible={customAlert.visible}
        title={customAlert.title}
        message={customAlert.message}
        type={customAlert.type}
        onClose={() => setCustomAlert({ ...customAlert, visible: false })}
        onConfirm={customAlert.onConfirm}
        confirmText={customAlert.confirmText}
        cancelText={customAlert.cancelText}
        showCancel={customAlert.showCancel}
      />
    </View>
  );
};

export default StaffDeskScreen;
