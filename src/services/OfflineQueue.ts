import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient from './api';

const QUEUE_KEY = 'samadhan_offline_complaints_v1';

export type OfflineAttachment = string | {
  uri: string;
  type?: string;
  name?: string;
};

export interface OfflineComplaintRecord {
  local_id: string;
  payload: object;
  attachments: OfflineAttachment[];
  status: 'pending' | 'synced' | 'failed';
  error_msg?: string;
  retry_count: number;
  created_at: string;
  updated_at: string;
}

const readQueue = async (): Promise<OfflineComplaintRecord[]> => {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw) as OfflineComplaintRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeQueue = async (items: OfflineComplaintRecord[]): Promise<void> => {
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(items));
};

const inferMimeType = (attachment: OfflineAttachment): string => {
  const uri = typeof attachment === 'string' ? attachment : attachment.uri;
  const explicitType = typeof attachment === 'string' ? '' : attachment.type || '';
  if (explicitType.startsWith('image/') || explicitType.startsWith('video/')) {
    return explicitType;
  }

  const lower = uri.toLowerCase();
  if (lower.endsWith('.webm')) return 'video/webm';
  if (lower.endsWith('.mov')) return 'video/quicktime';
  if (lower.endsWith('.avi')) return 'video/x-msvideo';
  if (lower.endsWith('.mp4')) return 'video/mp4';
  if (lower.endsWith('.heic')) return 'image/heic';
  if (lower.endsWith('.heif')) return 'image/heif';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
};

const inferName = (attachment: OfflineAttachment): string => {
  const uri = typeof attachment === 'string' ? attachment : attachment.uri;
  const name = typeof attachment === 'string' ? '' : attachment.name || '';
  return name || uri.split('/').pop() || `evidence_${Date.now()}`;
};

const markStatus = async (
  localId: string,
  status: OfflineComplaintRecord['status'],
  errorMsg?: string,
): Promise<void> => {
  const queue = await readQueue();
  const next = queue.map((item) =>
    item.local_id === localId
      ? {
          ...item,
          status,
          error_msg: errorMsg,
          retry_count: status === 'failed' ? item.retry_count + 1 : item.retry_count,
          updated_at: new Date().toISOString(),
        }
      : item,
  );
  await writeQueue(next);
};

export const initOfflineDb = async (): Promise<void> => {
  const queue = await readQueue();
  await writeQueue(queue);
};

export const saveOfflineComplaint = async (
  localId: string,
  payload: object,
  attachments: OfflineAttachment[] = [],
): Promise<void> => {
  const queue = await readQueue();
  const now = new Date().toISOString();
  const next: OfflineComplaintRecord = {
    local_id: localId,
    payload,
    attachments,
    status: 'pending',
    retry_count: 0,
    created_at: now,
    updated_at: now,
  };

  const filtered = queue.filter((item) => item.local_id !== localId);
  filtered.push(next);
  await writeQueue(filtered);
};

export const getPendingComplaints = async (): Promise<OfflineComplaintRecord[]> => {
  const queue = await readQueue();
  return queue
    .filter((item) => item.status === 'pending')
    .sort((left, right) => left.created_at.localeCompare(right.created_at));
};

export const markSynced = async (localId: string): Promise<void> => {
  await markStatus(localId, 'synced');
};

export const markFailed = async (localId: string, error: string): Promise<void> => {
  await markStatus(localId, 'failed', error);
};

export const syncOfflineComplaints = async (
  _token: string,
): Promise<{ synced: number; failed: number }> => {
  const pending = await getPendingComplaints();
  let synced = 0;
  let failed = 0;

  for (const item of pending) {
    try {
      const { data: compRes } = await apiClient.post('/complaints', item.payload);
      const complaintId = compRes.data?.id || compRes.complaintId;

      if (complaintId && item.attachments.length > 0) {
        for (const attachment of item.attachments) {
          const uri = typeof attachment === 'string' ? attachment : attachment.uri;
          const type = inferMimeType(attachment);
          if (!/^(image|video)\//i.test(type)) {
            continue;
          }

          const formData = new FormData();
          formData.append('file', {
            uri,
            type,
            name: inferName(attachment),
          } as never);

          await apiClient.post(`/complaints/${complaintId}/attachments`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
        }
      }

      await markSynced(item.local_id);
      synced += 1;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { title?: string; error?: string } }; message?: string };
      const message =
        error.response?.data?.title ||
        error.response?.data?.error ||
        error.message ||
        'Unknown error';
      await markFailed(item.local_id, message);
      failed += 1;
    }
  }

  return { synced, failed };
};

export const getPendingCount = async (): Promise<number> => {
  const pending = await getPendingComplaints();
  return pending.length;
};

export const clearSynced = async (): Promise<void> => {
  const queue = await readQueue();
  await writeQueue(queue.filter((item) => item.status !== 'synced'));
};
