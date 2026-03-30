import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Dimensions,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../contexts/ThemeContext';
import { useI18n } from '../i18n';
import { useA11y } from '../contexts/AccessibilityContext';
import { useAuthStore } from '../store/authStore';
import { apiClient } from '../services/api';
import { getPendingComplaints, syncOfflineComplaints } from '../services/OfflineQueue';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');
type IoniconName = keyof typeof Ionicons.glyphMap;

interface ComplaintItem {
  id: string;
  complaintNumber: string;
  description: string;
  status: string;
  categoryEn: string;
  categoryIcon?: string;
}

export const HomeScreen = ({ navigation }: { navigation: any }) => {
  const { theme } = useTheme();
  const { t, lang } = useI18n();
  const { fs } = useA11y();
  const { profile, accessToken } = useAuthStore();
  const insets = useSafeAreaInsets();

  const [stats, setStats] = useState<{ total: number; open: number } | null>(null);
  const [recent, setRecent] = useState<ComplaintItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pendingSync, setPendingSync] = useState(0);

  const statusColors: Record<string, string> = {
    New: '#0277BD',
    Waiting: '#F57F17',
    InProgress: '#2E7D32',
    Escalated: '#7B1FA2',
    Resolved: '#138808',
    Rejected: '#C62828',
    Withdrawn: '#757575',
    Reopened: '#E65C00',
  };

  const load = useCallback(async () => {
    try {
      const complaintResponse = await apiClient.get('/complaints?pageSize=5');
      const payload = (complaintResponse.data as any)?.data ?? complaintResponse.data;
      const itemsRaw = payload?.items;
      const itemsArray = Array.isArray(itemsRaw) ? itemsRaw : [];
      const items: ComplaintItem[] = itemsArray.map((item: any) => ({
        id: String(item?.id ?? item?._id ?? item?.complaintId ?? ''),
        complaintNumber: String(item?.complaintNumber ?? item?.number ?? ''),
        description: String(item?.description ?? ''),
        status: String(item?.status ?? ''),
        categoryEn: String(item?.categoryEn ?? item?.category ?? item?.categoryName ?? ''),
        categoryIcon: typeof item?.categoryIcon === 'string' ? item.categoryIcon : undefined,
      }));
      setRecent(items);

      const total = typeof payload?.total === 'number' ? payload.total : items.length;
      const open = items.filter((item) => !['Resolved', 'Rejected', 'Withdrawn'].includes(item.status)).length;
      setStats({ total, open });

      const pending = await getPendingComplaints();
      setPendingSync(pending.length);
    } catch {
      setRecent([]);
      setStats({ total: 0, open: 0 });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  const accentLight = theme.primary + '20';
  const secondaryLight = '#fff5e8';

  const navigateRoot = (screen: string) => {
    const parentNav = navigation.getParent();
    if (parentNav) {
      parentNav.navigate(screen);
    } else {
      navigation.navigate(screen);
    }
  };

  const quickActions: Array<{ label: string; icon: IoniconName; color: string; onPress: () => void }> = [
    { label: t.nav.submit, icon: 'pencil-outline', color: '#FF9933', onPress: () => navigation.navigate('Submit') },
    { label: t.nav.myCases, icon: 'clipboard-outline', color: '#1681FF', onPress: () => navigation.navigate('MyCases') },
    { label: t.nav.services, icon: 'construct-outline', color: '#01A66D', onPress: () => navigation.navigate('Services') },
    { label: t.nav.emergency, icon: 'alert-circle-outline', color: '#C62828', onPress: () => navigateRoot('Emergency') },
    { label: t.nav.updates, icon: 'megaphone-outline', color: '#7B1FA2', onPress: () => navigateRoot('PublicUpdates') },
    { label: t.nav.scanQr, icon: 'qr-code-outline', color: '#FF9933', onPress: () => navigateRoot('QRScan') },
  ];

  const getStatusStyle = (status: string) => ({
    backgroundColor: `${statusColors[status] || '#666'}15`,
    color: statusColors[status] || '#666',
  });

  const styles = StyleSheet.create({
    container: { 
      flex: 1, 
      backgroundColor: theme.background 
    },
    header: {
      backgroundColor: theme.primary,
      paddingBottom: 16,
      paddingHorizontal: 20,
      borderBottomLeftRadius: 24,
      borderBottomRightRadius: 24,
      elevation: 8,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 12,
      position: 'relative',
    },
    triBar: { 
      flexDirection: 'row', 
      height: 4,
      borderRadius: 2,
      overflow: 'hidden',
      marginBottom: 20,
      width: '30%',
    },
    triSaffron: { flex: 1, backgroundColor: '#FF9933' },
    triWhite: { flex: 1, backgroundColor: '#FFFFFF' },
    triGreen: { flex: 1, backgroundColor: '#138808' },
    headerIcon: {
      position: 'absolute',
      top: 10,
      right: 20,
      padding: 8,
      borderRadius: 999,
      backgroundColor: 'rgba(255,255,255,0.15)',
    },
    greetingContainer: {
      marginBottom: 12,
    },
    greeting: { 
      fontSize: fs(14), 
      color: 'rgba(255,255,255,0.9)', 
      marginBottom: 4,
    },
    name: { 
      fontSize: fs(28), 
      fontWeight: '900', 
      color: '#fff', 
      letterSpacing: 0.7,
    },
    subtext: { 
      fontSize: fs(12), 
      color: 'rgba(255,255,255,0.95)', 
      marginTop: 8,
      fontWeight: '600',
    },
    heroCard: {
      marginTop: 16,
      backgroundColor: theme.surface,
      borderRadius: 16,
      padding: 18,
      borderWidth: 1,
      borderColor: accentLight,
    },
    heroTitle: {
      fontSize: fs(16),
      color: theme.textSecondary,
      fontWeight: '600',
    },
    heroStats: {
      flexDirection: 'row',
      marginTop: 14,
      justifyContent: 'space-between',
    },
    heroStatCard: {
      flex: 1,
      marginHorizontal: 4,
      padding: 12,
      alignItems: 'center',
    },
    heroStatValue: {
      fontSize: fs(20),
      fontWeight: '700',
      color: theme.primary,
    },
    heroStatLabel: {
      fontSize: fs(11),
      color: theme.textSecondary,
      marginTop: 4,
    },
    statsRow: { 
      flexDirection: 'row', 
      paddingHorizontal: 16, 
      marginTop: 24,
      marginBottom: 8,
      gap: 12,
    },
    statCard: {
      flex: 1,
      backgroundColor: theme.surface,
      borderRadius: 16,
      padding: 18,
      elevation: 4,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
      alignItems: 'center',
    },
    statNum: { 
      fontSize: fs(32), 
      fontWeight: '800', 
      color: theme.primary,
      lineHeight: 40,
    },
    statLabel: { 
      fontSize: fs(12), 
      color: theme.textSecondary, 
      marginTop: 6, 
      textAlign: 'center',
      fontWeight: '600',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    section: { 
      paddingHorizontal: 16, 
      marginTop: 24,
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 16,
    },
    sectionHdr: { 
      fontSize: fs(18), 
      fontWeight: '700', 
      color: theme.text,
      letterSpacing: 0.3,
    },
    sectionLink: {
      fontSize: fs(14),
      color: theme.primary,
      fontWeight: '600',
    },
    qaGrid: { 
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
    },
    qaCard: {
      width: (width - 48) / 3,
      backgroundColor: theme.surface,
      borderRadius: 20,
      paddingVertical: 14,
      alignItems: 'center',
      marginBottom: 14,
      borderWidth: 1,
      borderColor: theme.border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius: 12,
      elevation: 3,
    },
    qaIcon: {
      marginBottom: 6,
      borderRadius: 999,
      padding: 10,
    },
    qaLabel: { 
      fontSize: fs(11), 
      color: theme.text, 
      fontWeight: '600', 
      textAlign: 'center',
      lineHeight: 16,
    },
    qaSub: {
      fontSize: fs(9),
      color: theme.textSecondary,
      marginTop: 2,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    caseCard: { 
      backgroundColor: theme.surface,
      borderRadius: 20,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: theme.border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.05,
      shadowRadius: 12,
      elevation: 3,
    },
    caseTag: {
      borderRadius: 999,
      paddingVertical: 4,
      paddingHorizontal: 12,
      backgroundColor: accentLight,
      alignSelf: 'flex-start',
      marginBottom: 6,
    },
    caseTagText: {
      fontSize: fs(9),
      fontWeight: '700',
      color: theme.primary,
      letterSpacing: 0.6,
      textTransform: 'uppercase',
    },
    caseHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    caseNum: { 
      fontSize: fs(15), 
      fontWeight: '700', 
      color: theme.primary,
    },
    caseCat: { 
      fontSize: fs(15), 
      fontWeight: '700', 
      color: theme.text, 
      marginBottom: 6,
    },
    caseDesc: { 
      fontSize: fs(13), 
      color: theme.textSecondary, 
      lineHeight: 20,
    },
    badge: { 
      paddingHorizontal: 10, 
      paddingVertical: 4, 
      borderRadius: 12,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: theme.primary + '15',
    },
    badgeText: { 
      fontSize: fs(10), 
      fontWeight: '700',
      color: theme.primary,
    },
    syncBanner: {
      backgroundColor: theme.surface,
      borderRadius: 12,
      padding: 14,
      marginHorizontal: 16,
      marginTop: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderWidth: 1,
      borderColor: theme.border,
    },
    syncText: { 
      fontSize: fs(13), 
      color: theme.text,
      flex: 1,
      fontWeight: '500',
    },
    syncBtn: { 
      backgroundColor: theme.primary, 
      borderRadius: 20, 
      paddingHorizontal: 16, 
      paddingVertical: 8,
      elevation: 2,
    },
    syncBtnLabel: { 
      color: '#fff', 
      fontSize: fs(12), 
      fontWeight: '700',
    },
    emptyContainer: {
      alignItems: 'center',
      paddingVertical: 32,
      paddingHorizontal: 24,
      backgroundColor: theme.surface,
      borderRadius: 16,
      marginTop: 8,
    },
    emptyEmoji: {
      fontSize: fs(48),
      marginBottom: 16,
    },
    emptyText: {
      fontSize: fs(15),
      color: theme.textSecondary,
      textAlign: 'center',
      marginBottom: 16,
      lineHeight: 22,
    },
    emptyButton: {
      backgroundColor: theme.primary,
      borderRadius: 12,
      paddingHorizontal: 24,
      paddingVertical: 12,
      elevation: 2,
    },
    emptyButtonText: {
      color: '#fff',
      fontWeight: '700',
      fontSize: fs(14),
    },
    loadingContainer: {
      paddingVertical: 40,
      alignItems: 'center',
    },
  });

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: 18 + insets.top }]}>
        <View style={styles.triBar}>
          <View style={styles.triSaffron} />
          <View style={styles.triWhite} />
          <View style={styles.triGreen} />
        </View>
        <TouchableOpacity
          style={styles.headerIcon}
          onPress={() => navigation.navigate('Notifications')}
        >
          <Ionicons name="notifications-outline" size={20} color="#fff" />
        </TouchableOpacity>
        <View style={styles.greetingContainer}>
          <Text style={styles.greeting}>
            {lang === 'or' ? 'ନମସ୍କାର,' : 'Namaste,'}
          </Text>
          <Text style={styles.name}>{profile?.fullName || 'Citizen'}</Text>
        </View>
        <Text style={styles.subtext} numberOfLines={1}>
          {lang === 'or' ? 'ପୋଲୋସର ନିର୍ବାଚନମଣ୍ଡଳୀ' : 'Polasara Constituency'}
        </Text>
        {/* <View style={styles.heroCard}>
          <Text style={styles.heroTitle}>
            {lang === 'or' ? 'ଆପଣଙ୍କ ଡାଶବୋର୍ଡ' : 'Your Community Snapshot'}
          </Text>
          <View style={styles.heroStats}>
            <View style={styles.heroStatCard}>
              <Text style={styles.heroStatValue}>{stats?.open || 0}</Text>
              <Text style={styles.heroStatLabel}>{lang === 'or' ? 'ଖୋଲା ମାମଲା' : 'Open cases'}</Text>
            </View>
            <View style={styles.heroStatCard}>
              <Text style={styles.heroStatValue}>{pendingSync}</Text>
              <Text style={styles.heroStatLabel}>{lang === 'or' ? 'ଅଫ୍ଲାଇନ୍ ସିଙ୍କ' : 'Pending sync'}</Text>
            </View>
          </View>
        </View> */}
      </View>

      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load().catch(() => {});
            }}
            colors={[theme.primary]}
            tintColor={theme.primary}
          />
        }
        contentContainerStyle={{ paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {pendingSync > 0 && (
          <View style={styles.syncBanner}>
            <Text style={styles.syncText}>
              {pendingSync} complaint{pendingSync > 1 ? 's' : ''} pending sync
            </Text>
            <TouchableOpacity
              style={styles.syncBtn}
              onPress={async () => {
                const result = await syncOfflineComplaints(accessToken || '');
                Alert.alert('Sync Complete', `Synced: ${result.synced} | Failed: ${result.failed}`);
                load().catch(() => {});
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.syncBtnLabel}>Sync Now</Text>
            </TouchableOpacity>
          </View>
        )}

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator color={theme.primary} size="large" />
          </View>
        ) : (
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statNum}>{stats?.total || 0}</Text>
              <Text style={styles.statLabel}>{t.profile.complaints}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statNum, { color: theme.secondary || '#F57F17' }]}>
                {stats?.open || 0}
              </Text>
              <Text style={styles.statLabel}>{t.stats.openCases}</Text>
            </View>
          </View>
        )}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionHdr}>
              {lang === 'or' ? 'ଶୀଘ୍ର କାର୍ଯ୍ୟ' : 'Quick Actions'}
            </Text>
          </View>
          <View style={styles.qaGrid}>
            {quickActions.map((item) => (
              <TouchableOpacity
                key={item.label}
                style={styles.qaCard}
                onPress={item.onPress}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                activeOpacity={0.8}
              >
                <View style={[styles.qaIcon, { backgroundColor: item.color + '20' }]}>
                  <Ionicons name={item.icon} size={24} color={item.color} />
                </View>
                <Text style={styles.qaLabel} numberOfLines={2}>
                  {item.label}
                </Text>
                <Text style={styles.qaSub}>{lang === 'or' ? 'ପ୍ରସ୍ତୁତ କରନ୍ତୁ' : 'Start now'}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionHdr}>
              {lang === 'or' ? 'ସାମ୍ପ୍ରତିକ ଅଭିଯୋଗ' : 'Recent Complaints'}
            </Text>
            {recent.length > 0 && (
              <TouchableOpacity onPress={() => navigation.navigate('MyCases')}>
                <Text style={styles.sectionLink}>View All</Text>
              </TouchableOpacity>
            )}
          </View>
          
          {recent.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyEmoji}>📭</Text>
              <Text style={styles.emptyText}>
                {lang === 'or' 
                  ? 'ଆପଣଙ୍କର କୌଣସି ଅଭିଯୋଗ ନାହିଁ। ନୂତନ ଅଭିଯୋଗ ଦାଖଲ କରନ୍ତୁ।' 
                  : t.cases.empty || 'No complaints yet. File your first complaint.'}
              </Text>
              <TouchableOpacity
                style={styles.emptyButton}
                onPress={() => navigation.navigate('Submit')}
                activeOpacity={0.8}
              >
                <Text style={styles.emptyButtonText}>
                  {lang === 'or' ? 'ଅଭିଯୋଗ ଦାଖଲ କରନ୍ତୁ' : 'File a Complaint'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            recent.map((item) => {
              const statusStyle = getStatusStyle(item.status);
              return (
                <TouchableOpacity
                  key={item.id || item.complaintNumber}
                  style={styles.caseCard}
                  onPress={() => navigation.navigate('ComplaintDetail', { complaint: item })}
                  activeOpacity={0.7}
                >
                  <View style={styles.caseHeader}>
                    <Text style={styles.caseNum}>#{item.complaintNumber}</Text>
                    <View style={[styles.badge, { backgroundColor: statusStyle.backgroundColor }]}>
                      <Text style={[styles.badgeText, { color: statusStyle.color }]}>
                        {(t.status as Record<string, string>)[item.status] || item.status}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.caseCat}>{item.categoryEn}</Text>
                  <Text style={styles.caseDesc} numberOfLines={2}>
                    {item.description}
                  </Text>
                </TouchableOpacity>
              );
            })
          )}
        </View>
      </ScrollView>
    </View>
  );
};

export default HomeScreen;
