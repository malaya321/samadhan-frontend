// ============================================================
// src/components/index.ts — Shared UI Components
// StatusBadge · ComplaintCard · EmptyState · LoadingOverlay
// StepBar · SectionHeader · WardPicker · InputField
// ============================================================
import React from 'react';
import {
  View, Text, TouchableOpacity, TextInput, Modal,
  ActivityIndicator, StyleSheet, ScrollView, Platform,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useA11y }  from '../contexts/AccessibilityContext';
import { useI18n }  from '../i18n';

// ── STATUS BADGE ─────────────────────────────────────────
const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  New:        { bg:'#FFF3E0', text:'#E67300' },
  Waiting:    { bg:'#E3F2FD', text:'#1565C0' },
  InProgress: { bg:'#E8F5E9', text:'#2E7D32' },
  Resolved:   { bg:'#E8F5E9', text:'#1B5E20' },
  Escalated:  { bg:'#FFEBEE', text:'#C62828' },
  Rejected:   { bg:'#F3E5F5', text:'#6A1B9A' },
  Withdrawn:  { bg:'#F5F5F5', text:'#757575' },
  Reopened:   { bg:'#FFF3E0', text:'#E65C00' },
};

export const StatusBadge = ({ status, small }: { status: string; small?: boolean }) => {
  const { fs }  = useA11y();
  const { t }   = useI18n();
  const colors  = STATUS_COLORS[status] || { bg: '#F5F5F5', text: '#666' };
  return (
    <View style={{
      backgroundColor: colors.bg,
      paddingHorizontal: small ? 6 : 10,
      paddingVertical:   small ? 2 : 4,
      borderRadius:      10,
      alignSelf:         'flex-start',
    }}>
      <Text style={{
        color:      colors.text,
        fontSize:   fs(small ? 9 : 11),
        fontWeight: '700',
      }}>
        {(t.status as any)[status] || status}
      </Text>
    </View>
  );
};

// ── COMPLAINT CARD ────────────────────────────────────────
interface ComplaintCardProps {
  complaint:  any;
  onPress:    () => void;
  compact?:   boolean;
}

export const ComplaintCard = ({ complaint, onPress, compact }: ComplaintCardProps) => {
  const { theme }  = useTheme();
  const { fs }     = useA11y();

  return (
    <TouchableOpacity
      style={{
        backgroundColor: theme.surface,
        borderRadius:    12,
        padding:         compact ? 12 : 16,
        marginBottom:    10,
        elevation:       1,
        shadowColor:     '#000',
        shadowOffset:    { width:0, height:1 },
        shadowOpacity:   0.06,
        shadowRadius:    4,
        borderLeftWidth: 3,
        borderLeftColor: complaint.slaBreached ? '#C62828' : '#FF9933',
      }}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Complaint ${complaint.complaintNumber}`}
    >
      <View style={{ flexDirection:'row', justifyContent:'space-between', alignItems:'center' }}>
        <Text style={{ fontSize:fs(12), fontWeight:'700', color:theme.primary,
          fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' }}>
          {complaint.complaintNumber}
        </Text>
        <StatusBadge status={complaint.status} small/>
      </View>

      <Text style={{ fontSize:fs(14), fontWeight:'700', color:theme.text, marginTop:6 }}>
        {complaint.categoryIcon} {complaint.categoryEn}
      </Text>

      <Text style={{ fontSize:fs(12), color:theme.textSecondary, marginTop:3,
        lineHeight:17 }} numberOfLines={compact ? 1 : 2}>
        {complaint.description}
      </Text>

      <View style={{ flexDirection:'row', justifyContent:'space-between', marginTop:8 }}>
        <Text style={{ fontSize:fs(11), color:theme.textSecondary }}>
          📍 {complaint.wardNameEn}
        </Text>
        <Text style={{ fontSize:fs(11), color:theme.textSecondary }}>
          {new Date(complaint.createdAt).toLocaleDateString('en-IN')}
        </Text>
      </View>

      {complaint.slaBreached && (
        <View style={{ backgroundColor:'#FFEBEE', borderRadius:6, padding:5, marginTop:6 }}>
          <Text style={{ fontSize:fs(10), color:'#C62828', fontWeight:'700' }}>
            ⚠️ SLA Breached
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

// ── EMPTY STATE ───────────────────────────────────────────
interface EmptyStateProps {
  icon:     string;
  title:    string;
  subtitle?: string;
  action?:  { label: string; onPress: () => void };
}

export const EmptyState = ({ icon, title, subtitle, action }: EmptyStateProps) => {
  const { theme } = useTheme();
  const { fs }    = useA11y();
  return (
    <View style={{ alignItems:'center', paddingVertical:48, paddingHorizontal:24 }}>
      <Text style={{ fontSize:52, marginBottom:12 }}>{icon}</Text>
      <Text style={{ fontSize:fs(17), fontWeight:'700', color:theme.text, textAlign:'center' }}>
        {title}
      </Text>
      {subtitle && (
        <Text style={{ fontSize:fs(13), color:theme.textSecondary, textAlign:'center',
          marginTop:6, lineHeight:20 }}>{subtitle}</Text>
      )}
      {action && (
        <TouchableOpacity
          style={{ marginTop:16, backgroundColor:theme.primary, borderRadius:10,
            paddingHorizontal:20, paddingVertical:11 }}
          onPress={action.onPress}>
          <Text style={{ color:'#fff', fontWeight:'700', fontSize:fs(14) }}>
            {action.label}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

// ── LOADING OVERLAY ───────────────────────────────────────
export const LoadingOverlay = ({ visible, message }: { visible: boolean; message?: string }) => {
  const { theme } = useTheme();
  const { fs }    = useA11y();
  if (!visible) return null;
  return (
    <Modal transparent animationType="fade" visible={visible}>
      <View style={{ flex:1, backgroundColor:'rgba(0,0,0,0.45)',
        justifyContent:'center', alignItems:'center' }}>
        <View style={{ backgroundColor:theme.surface, borderRadius:16, padding:28,
          alignItems:'center', minWidth:140 }}>
          <ActivityIndicator color={theme.primary} size="large"/>
          {message && (
            <Text style={{ color:theme.text, fontSize:fs(13), marginTop:12, textAlign:'center' }}>
              {message}
            </Text>
          )}
        </View>
      </View>
    </Modal>
  );
};

// ── STEP BAR (for multi-step submit form) ─────────────────
interface StepBarProps {
  currentStep: number;
  totalSteps:  number;
  labels:      string[];
}

export const StepBar = ({ currentStep, totalSteps, labels }: StepBarProps) => {
  const { theme } = useTheme();
  const { fs }    = useA11y();
  return (
    <View style={{ flexDirection:'row', paddingHorizontal:16, paddingVertical:12,
      backgroundColor:theme.surface, borderBottomWidth:1, borderBottomColor:theme.border }}>
      {Array.from({ length: totalSteps }).map((_, i) => (
        <React.Fragment key={i}>
          <View style={{ alignItems:'center', flex:1 }}>
            <View style={{
              width:28, height:28, borderRadius:14, alignItems:'center', justifyContent:'center',
              backgroundColor: i < currentStep ? theme.secondary
                : i === currentStep ? theme.primary : theme.border,
            }}>
              {i < currentStep ? (
                <Text style={{ color:'#fff', fontSize:12, fontWeight:'800' }}>✓</Text>
              ) : (
                <Text style={{ color: i === currentStep ? '#fff' : theme.textSecondary,
                  fontSize:fs(11), fontWeight:'700' }}>{i + 1}</Text>
              )}
            </View>
            <Text style={{ fontSize:fs(9), marginTop:3,
              color: i === currentStep ? theme.primary : theme.textSecondary,
              fontWeight: i === currentStep ? '700' : '400' }}
              numberOfLines={1}>{labels[i]}</Text>
          </View>
          {i < totalSteps - 1 && (
            <View style={{ flex:1, height:2, marginTop:14,
              backgroundColor: i < currentStep ? theme.secondary : theme.border }}/>
          )}
        </React.Fragment>
      ))}
    </View>
  );
};

// ── SECTION HEADER ────────────────────────────────────────
export const SectionHeader = ({
  title, action,
}: { title: string; action?: { label: string; onPress: () => void } }) => {
  const { theme } = useTheme();
  const { fs }    = useA11y();
  return (
    <View style={{ flexDirection:'row', justifyContent:'space-between', alignItems:'center',
      paddingHorizontal:16, paddingVertical:8 }}>
      <Text style={{ fontSize:fs(15), fontWeight:'800', color:theme.text }}>{title}</Text>
      {action && (
        <TouchableOpacity onPress={action.onPress}>
          <Text style={{ fontSize:fs(12), color:theme.primary, fontWeight:'600' }}>
            {action.label}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

// ── INPUT FIELD ───────────────────────────────────────────
interface InputFieldProps {
  label:        string;
  value:        string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  error?:       string;
  multiline?:   boolean;
  maxLength?:   number;
  keyboardType?: any;
  autoCapitalize?: any;
  secureTextEntry?: boolean;
  required?:    boolean;
}

export const InputField = ({
  label, value, onChangeText, placeholder, error,
  multiline, maxLength, keyboardType, autoCapitalize,
  secureTextEntry, required,
}: InputFieldProps) => {
  const { theme } = useTheme();
  const { fs }    = useA11y();

  return (
    <View style={{ marginBottom:12 }}>
      <Text style={{ fontSize:fs(13), fontWeight:'600', color:theme.text, marginBottom:6 }}>
        {label}{required && <Text style={{ color:theme.danger }}> *</Text>}
      </Text>
      <TextInput
        style={{
          backgroundColor:  theme.inputBg,
          borderWidth:      1.5,
          borderColor:      error ? theme.danger : theme.border,
          borderRadius:     10,
          paddingHorizontal:12,
          paddingVertical:  11,
          fontSize:         fs(15),
          color:            theme.text,
          minHeight:        multiline ? 80 : undefined,
          textAlignVertical:multiline ? 'top' : undefined,
        }}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.textSecondary}
        multiline={multiline}
        maxLength={maxLength}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        secureTextEntry={secureTextEntry}
        accessibilityLabel={label}
      />
      {error && (
        <Text style={{ fontSize:fs(11), color:theme.danger, marginTop:3 }}>{error}</Text>
      )}
      {maxLength && value && (
        <Text style={{ fontSize:fs(10), color:theme.textSecondary,
          textAlign:'right', marginTop:2 }}>{value.length}/{maxLength}</Text>
      )}
    </View>
  );
};
