import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { apiClient } from '../services/api';
import { useA11y } from '../contexts/AccessibilityContext';
import { useTheme } from '../contexts/ThemeContext';

interface ContentItem {
  id: number;
  labelEn: string;
  bodyEn?: string;
  linkUrl?: string;
  tag?: string;
}

interface TransparencySummary {
  totalComplaints: number;
  resolvedComplaints: number;
  escalatedComplaints: number;
  resolutionPct: number;
  averageResolutionHours: number;
}

export const PublicUpdatesScreen = ({ navigation }: { navigation: any }) => {
  const { theme } = useTheme();
  const { fs } = useA11y();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [announcements, setAnnouncements] = useState<ContentItem[]>([]);
  const [stories, setStories] = useState<ContentItem[]>([]);
  const [socialLinks, setSocialLinks] = useState<ContentItem[]>([]);
  const [transparency, setTransparency] = useState<TransparencySummary | null>(null);

  const load = useCallback(async () => {
    try {
      const [announcementRes, storyRes, socialRes, transparencyRes] = await Promise.all([
        apiClient.get('/public/announcements'),
        apiClient.get('/public/stories'),
        apiClient.get('/public/social-links'),
        apiClient.get('/public/transparency'),
      ]);

      setAnnouncements(announcementRes.data?.items ?? []);
      setStories(storyRes.data?.items ?? []);
      setSocialLinks(socialRes.data?.items ?? []);
      setTransparency(transparencyRes.data ?? null);
    } catch {
      setAnnouncements([]);
      setStories([]);
      setSocialLinks([]);
      setTransparency(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    content: { padding: 16, paddingBottom: 32 },
    header: {
      backgroundColor: theme.primary,
      paddingTop: 52,
      paddingBottom: 20,
      paddingHorizontal: 20,
    },
    headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    backButton: {
      backgroundColor: 'rgba(255,255,255,0.2)',
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    backLabel: { color: '#fff', fontSize: fs(13), fontWeight: '700' },
    title: { color: '#fff', fontSize: fs(22), fontWeight: '800', marginTop: 14 },
    subtitle: { color: 'rgba(255,255,255,0.82)', fontSize: fs(13), marginTop: 4 },
    section: { marginTop: 18 },
    sectionTitle: { color: theme.text, fontSize: fs(16), fontWeight: '700', marginBottom: 10 },
    card: {
      backgroundColor: theme.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 16,
      marginBottom: 10,
    },
    tag: {
      alignSelf: 'flex-start',
      borderRadius: 999,
      backgroundColor: `${theme.primary}1F`,
      paddingHorizontal: 10,
      paddingVertical: 4,
      marginBottom: 8,
    },
    tagLabel: { color: theme.primary, fontSize: fs(11), fontWeight: '700' },
    cardTitle: { color: theme.text, fontSize: fs(14), fontWeight: '700' },
    cardBody: { color: theme.textSecondary, fontSize: fs(12), marginTop: 6, lineHeight: fs(18) },
    linkLabel: { color: theme.primary, fontSize: fs(12), fontWeight: '700', marginTop: 10 },
    statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    statCard: {
      flexBasis: '48%',
      backgroundColor: theme.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 14,
    },
    statValue: { color: theme.text, fontSize: fs(24), fontWeight: '800' },
    statLabel: { color: theme.textSecondary, fontSize: fs(12), marginTop: 4 },
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Text style={styles.backLabel}>Back</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.title}>Public Updates</Text>
        <Text style={styles.subtitle}>Announcements, stories, social links, and transparency in the same Samadhan mobile theme.</Text>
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
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Transparency Snapshot</Text>
              <View style={styles.statsRow}>
                <View style={styles.statCard}>
                  <Text style={styles.statValue}>{transparency?.totalComplaints ?? 0}</Text>
                  <Text style={styles.statLabel}>Total complaints</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statValue}>{transparency?.resolvedComplaints ?? 0}</Text>
                  <Text style={styles.statLabel}>Resolved</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statValue}>{transparency?.escalatedComplaints ?? 0}</Text>
                  <Text style={styles.statLabel}>Escalated</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statValue}>{Math.round(transparency?.resolutionPct ?? 0)}%</Text>
                  <Text style={styles.statLabel}>Resolution rate</Text>
                </View>
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Announcements</Text>
              {announcements.map((item) => (
                <View key={item.id} style={styles.card}>
                  {!!item.tag && (
                    <View style={styles.tag}>
                      <Text style={styles.tagLabel}>{item.tag}</Text>
                    </View>
                  )}
                  <Text style={styles.cardTitle}>{item.labelEn}</Text>
                  {!!item.bodyEn && <Text style={styles.cardBody}>{item.bodyEn}</Text>}
                </View>
              ))}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Success Stories</Text>
              {stories.map((item) => (
                <View key={item.id} style={styles.card}>
                  <Text style={styles.cardTitle}>{item.labelEn}</Text>
                  {!!item.bodyEn && <Text style={styles.cardBody}>{item.bodyEn}</Text>}
                </View>
              ))}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Social Links</Text>
              {socialLinks.map((item) => (
                <View key={item.id} style={styles.card}>
                  <Text style={styles.cardTitle}>{item.labelEn}</Text>
                  {!!item.bodyEn && <Text style={styles.cardBody}>{item.bodyEn}</Text>}
                  {!!item.linkUrl && <Text style={styles.linkLabel}>{item.linkUrl}</Text>}
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
};

export default PublicUpdatesScreen;
