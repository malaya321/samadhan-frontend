import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../contexts/ThemeContext';
import { useA11y } from '../contexts/AccessibilityContext';

export type CustomAlertType = 'success' | 'error' | 'warning' | 'info';

export interface CustomAlertProps {
  visible: boolean;
  title: string;
  message: string;
  type: CustomAlertType;
  onClose: () => void;
  onConfirm?: () => void;
  confirmText?: string;
  cancelText?: string;
  showCancel?: boolean;
}

const typeSpecs: Record<CustomAlertType, { icon: string; color: string }> = {
  success: { icon: 'checkmark-circle', color: '#2E7D32' },
  error: { icon: 'alert-circle', color: '#B00020' },
  warning: { icon: 'warning', color: '#FF6F00' },
  info: { icon: 'information-circle', color: '#2196F3' },
};

const CustomAlert: React.FC<CustomAlertProps> = ({
  visible,
  title,
  message,
  type,
  onClose,
  onConfirm,
  confirmText = 'OK',
  cancelText = 'Cancel',
  showCancel = false,
}) => {
  const { theme } = useTheme();
  const { fs } = useA11y();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const spec = typeSpecs[type];

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 7,
          tension: 50,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 160,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, fadeAnim, scaleAnim]);

  if (!visible) return null;

  const styles = StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.45)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 24,
    },
    container: {
      width: '100%',
      backgroundColor: theme.surface,
      borderRadius: 26,
      paddingBottom: 4,
      overflow: 'hidden',
      shadowColor: '#000',
      shadowOpacity: 0.2,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 8 },
      elevation: 12,
    },
    inner: {
      padding: 22,
      alignItems: 'center',
    },
    iconBadge: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: `${spec.color}20`,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 14,
    },
    title: {
      fontSize: fs(18),
      fontWeight: '700',
      color: theme.text,
      textAlign: 'center',
    },
    message: {
      fontSize: fs(14),
      color: theme.textSecondary,
      textAlign: 'center',
      marginTop: 8,
      lineHeight: fs(20),
    },
    actionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: showCancel ? 'space-between' : 'center',
      paddingHorizontal: 16,
      paddingVertical: 16,
      backgroundColor: theme.surface,
    },
    button: {
      flex: showCancel ? 0.48 : 0.7,
      borderRadius: 14,
      paddingVertical: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    confirm: {
      backgroundColor: spec.color,
    },
    confirmText: {
      color: '#fff',
      fontWeight: '700',
      fontSize: fs(14),
    },
    cancel: {
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.surface,
    },
    cancelText: {
      color: theme.text,
      fontWeight: '700',
      fontSize: fs(14),
    },
  });

  return (
    <Modal transparent visible={visible} animationType="none">
      <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
        <Animated.View style={[styles.container, { transform: [{ scale: scaleAnim }] }]}>
          <View style={styles.inner}>
            <View style={styles.iconBadge}>
              <Ionicons name={spec.icon} size={32} color={spec.color} />
            </View>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.message}>{message}</Text>
          </View>
          <View style={styles.actionRow}>
            {showCancel && (
              <TouchableOpacity style={[styles.button, styles.cancel]} onPress={onClose}>
                <Text style={styles.cancelText}>{cancelText}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[styles.button, styles.confirm]}
              onPress={() => {
                onConfirm?.();
                onClose();
              }}
            >
              <Text style={styles.confirmText}>{confirmText}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

export default CustomAlert;
