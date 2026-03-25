import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import ReactNativeBiometrics, { BiometryTypes } from 'react-native-biometrics';
import apiClient from '../services/api';
import { getPendingCount, syncOfflineComplaints } from '../services/OfflineQueue';
import { useAuthStore } from '../store/authStore';

export interface Complaint {
  id: string;
  complaintNumber: string;
  description: string;
  status: string;
  priority: string;
  categoryEn: string;
  categoryOr: string;
  categoryIcon: string;
  deptEn?: string;
  issueType?: string;
  wardNameEn: string;
  localityNameEn?: string;
  slaBreached: boolean;
  dueDate?: string;
  resolutionNotes?: string;
  escalationReason?: string;
  citizenRating?: number;
  reopenCount?: number;
  createdAt: string;
  resolvedAt?: string;
  history?: ComplaintHistoryItem[];
  attachments?: ComplaintAttachmentItem[];
  evidenceAttachments?: ComplaintAttachmentItem[];
  resolutionMedia?: ComplaintAttachmentItem[];
}

export interface ComplaintAttachmentItem {
  id: number;
  originalName: string;
  url: string;
  mimeType: string;
  purpose?: string;
  sizeKb?: number;
}

export interface ComplaintHistoryItem {
  id: number;
  previousStatus?: string;
  newStatus: string;
  actionTaken: string;
  changedByName?: string;
  remarks?: string;
  changedByType: string;
  createdAt: string;
}

interface UseComplaintsReturn {
  complaints: Complaint[];
  loading: boolean;
  error: string | null;
  hasMore: boolean;
  total: number;
  load: (reset?: boolean) => Promise<void>;
  loadDetail: (id: string) => Promise<Complaint | null>;
  withdraw: (id: string, reason: string) => Promise<boolean>;
  reopen: (id: string, reason: string) => Promise<boolean>;
  submitFeedback: (id: string, rating: number, feedback: string) => Promise<boolean>;
}

export const useComplaints = (
  statusFilter?: string,
  pageSize = 10,
): UseComplaintsReturn => {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [total, setTotal] = useState(0);

  const load = useCallback(async (reset = false) => {
    if (loading) {
      return;
    }

    const currentPage = reset ? 1 : page;
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        page: String(currentPage),
        pageSize: String(pageSize),
        ...(statusFilter ? { status: statusFilter } : {}),
      });

      const { data } = await apiClient.get(`/complaints?${params}`);
      const items = data.data?.items || [];
      setTotal(data.data?.total || 0);
      setComplaints((previous) => (reset ? items : [...previous, ...items]));
      setHasMore(items.length === pageSize);
      setPage(currentPage + 1);
    } catch (err: any) {
      setError(err?.response?.data?.title || 'Failed to load complaints');
    } finally {
      setLoading(false);
    }
  }, [loading, page, pageSize, statusFilter]);

  const loadDetail = useCallback(async (id: string): Promise<Complaint | null> => {
    try {
      const { data } = await apiClient.get(`/complaints/${id}`);
      return data.data;
    } catch {
      return null;
    }
  }, []);

  const withdraw = useCallback(async (id: string, reason: string): Promise<boolean> => {
    try {
      await apiClient.delete(`/complaints/${id}`, { data: { reason } });
      setComplaints((previous) =>
        previous.map((complaint) =>
          complaint.id === id ? { ...complaint, status: 'Withdrawn' } : complaint,
        ),
      );
      return true;
    } catch {
      return false;
    }
  }, []);

  const reopen = useCallback(async (id: string, reason: string): Promise<boolean> => {
    try {
      await apiClient.post(`/complaints/${id}/reopen`, { reason });
      setComplaints((previous) =>
        previous.map((complaint) =>
          complaint.id === id ? { ...complaint, status: 'Reopened' } : complaint,
        ),
      );
      return true;
    } catch {
      return false;
    }
  }, []);

  const submitFeedback = useCallback(
    async (id: string, rating: number, feedback: string): Promise<boolean> => {
      try {
        await apiClient.post(`/complaints/${id}/feedback`, { rating, feedback });
        return true;
      } catch {
        return false;
      }
    },
    [],
  );

  return {
    complaints,
    loading,
    error,
    hasMore,
    total,
    load,
    loadDetail,
    withdraw,
    reopen,
    submitFeedback,
  };
};

const CACHE_TTL = 24 * 60 * 60 * 1000;

const cachedFetch = async <T>(key: string, url: string): Promise<T[]> => {
  try {
    const cached = await AsyncStorage.getItem(`cache_${key}`);
    if (cached) {
      const { data, ts } = JSON.parse(cached);
      if (Date.now() - ts < CACHE_TTL) {
        return data;
      }
    }
  } catch {
  }

  const { data } = await apiClient.get(url);
  const result = data.data || [];
  await AsyncStorage.setItem(
    `cache_${key}`,
    JSON.stringify({ data: result, ts: Date.now() }),
  );
  return result;
};

export interface Ward {
  id: number;
  wardNumber: string;
  wardNameEn: string;
  wardNameOr: string;
  zone: string;
}

export interface Locality {
  id: number;
  localityNameEn: string;
  localityNameOr: string;
  wardId: number;
  pincode: string;
}

export interface Category {
  id: number;
  nameEn: string;
  nameOr: string;
  iconEmoji: string;
  colorHex: string;
  defaultSlaDays: number;
  issueTypes?: string[];
}

export interface Department {
  id: number;
  nameEn: string;
  nameOr: string;
  shortCode: string;
  phone: string;
}

export const useMasters = () => {
  const [wards, setWards] = useState<Ward[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLocalities = useCallback(
    async (wardId: number): Promise<Locality[]> =>
      cachedFetch<Locality>(`localities_${wardId}`, `/masters/localities?wardId=${wardId}`),
    [],
  );

  useEffect(() => {
    Promise.all([
      cachedFetch<Ward>('wards', '/masters/wards'),
      cachedFetch<Category>('categories', '/masters/categories'),
      cachedFetch<Department>('departments', '/masters/departments'),
    ])
      .then(([loadedWards, loadedCategories, loadedDepartments]) => {
        setWards(loadedWards);
        setCategories(loadedCategories);
        setDepartments(loadedDepartments);
      })
      .catch((err) => {
        setError(err?.message || 'Failed to load master data');
      })
      .finally(() => setLoading(false));
  }, []);

  const clearCache = async () => {
    const keys = ['wards', 'categories', 'departments'].map((key) => `cache_${key}`);
    await AsyncStorage.multiRemove(keys);
  };

  return { wards, categories, departments, loading, error, loadLocalities, clearCache };
};

interface UseNetInfoReturn {
  isConnected: boolean;
  isOnline: boolean;
  pendingCount: number;
  syncNow: () => Promise<{ synced: number; failed: number }>;
}

export const useNetInfo = (): UseNetInfoReturn => {
  const [isConnected, setIsConnected] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const { accessToken } = useAuthStore();
  const previousConnected = useRef(true);

  useEffect(() => {
    getPendingCount().then(setPendingCount).catch(() => {});
  }, []);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state: NetInfoState) => {
      const connected = state.isConnected === true && state.isInternetReachable !== false;
      setIsConnected(connected);

      if (connected && !previousConnected.current && accessToken) {
        syncOfflineComplaints(accessToken)
          .then(({ synced }) => {
            if (synced > 0) {
              getPendingCount().then(setPendingCount);
            }
          })
          .catch(() => {});
      }

      previousConnected.current = connected;
    });

    return () => unsubscribe();
  }, [accessToken]);

  const syncNow = async () => {
    if (!accessToken) {
      return { synced: 0, failed: 0 };
    }

    const result = await syncOfflineComplaints(accessToken);
    getPendingCount().then(setPendingCount);
    return result;
  };

  return { isConnected, isOnline: isConnected, pendingCount, syncNow };
};

interface UseBiometricReturn {
  isAvailable: boolean;
  biometricType: string;
  authenticate: (promptMessage?: string) => Promise<boolean>;
  checkSupport: () => Promise<boolean>;
}

const rnBiometrics = new ReactNativeBiometrics({ allowDeviceCredentials: true });

export const useBiometric = (): UseBiometricReturn => {
  const [isAvailable, setIsAvailable] = useState(false);
  const [biometricType, setBiometricType] = useState('');

  const checkSupport = useCallback(async (): Promise<boolean> => {
    try {
      const { available, biometryType } = await rnBiometrics.isSensorAvailable();
      if (!available || !biometryType) {
        setIsAvailable(false);
        setBiometricType('');
        return false;
      }

      setIsAvailable(true);
      if (biometryType === BiometryTypes.FaceID) {
        setBiometricType('Face ID');
      } else if (biometryType === BiometryTypes.TouchID || biometryType === BiometryTypes.Biometrics) {
        setBiometricType('Fingerprint');
      } else {
        setBiometricType('Biometrics');
      }
      return true;
    } catch {
      setIsAvailable(false);
      setBiometricType('');
      return false;
    }
  }, []);

  useEffect(() => {
    checkSupport().catch(() => {});
  }, [checkSupport]);

  const authenticate = useCallback(async (promptMessage = 'Verify your identity') => {
    try {
      const { success } = await rnBiometrics.simplePrompt({
        promptMessage,
      });
      return success;
    } catch {
      return false;
    }
  }, []);

  return { isAvailable, biometricType, authenticate, checkSupport };
};

export interface CitizenService {
  id: number;
  serviceCode: string;
  nameEn: string;
  nameOr: string;
  iconEmoji: string;
  colorHex: string;
  serviceCategory: string;
  descriptionEn: string;
  descriptionOr: string;
  feeAmount: number;
  processingDays: number;
  requiredDocs?: string[];
  externalUrl?: string;
}

export interface ServiceApplication {
  id: string;
  applicationNumber: string;
  serviceName: string;
  serviceNameEn: string;
  serviceNameOr?: string;
  serviceIcon: string;
  status: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export const useServices = () => {
  const [services, setServices] = useState<CitizenService[]>([]);
  const [applications, setApplications] = useState<ServiceApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [appLoading, setAppLoading] = useState(false);

  useEffect(() => {
    apiClient
      .get('/citizen-services')
      .then((response) => setServices(response.data?.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const loadApplications = async () => {
    setAppLoading(true);
    try {
      const { data } = await apiClient.get('/citizen-services/applications');
      setApplications(data.data?.items || []);
    } catch {
    } finally {
      setAppLoading(false);
    }
  };

  return { services, applications, loading, appLoading, loadApplications };
};
