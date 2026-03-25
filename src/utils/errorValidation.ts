import { AxiosError } from 'axios';

type BackendErrorData = {
  message?: string;
  title?: string;
  error?: string;
  detail?: string;
  errors?:
    | string
    | string[]
    | Record<string, string | string[] | Record<string, any>>
    | Array<Record<string, any>>;
};

const getResponseData = (error: unknown): BackendErrorData | null => {
  const axiosError = error as AxiosError | undefined;
  const response = axiosError?.response;
  if (!response) return null;
  const data = response.data;
  if (!data || typeof data !== 'object') return null;
  return data as BackendErrorData;
};

export const getErrorMessage = (error: unknown, fallback = 'Something went wrong'): string => {
  if (!error) return fallback;
  const data = getResponseData(error);
  const candidate = data?.error || data?.message || data?.title || data?.detail;
  if (candidate) return String(candidate);
  if (typeof error === 'string' && error.length) return error;
  return fallback;
};

export const extractValidationErrors = (error: unknown): Record<string, string> => {
  const data = getResponseData(error);
  if (!data || !data.errors) return {};

  const result: Record<string, string> = {};
  const { errors } = data;

  if (Array.isArray(errors)) {
    errors.forEach((entry) => {
      if (!entry) return;
      if (typeof entry === 'string') {
        result.general = entry;
        return;
      }
      const field =
        (entry.field as string) || (entry.param as string) || (entry.key as string) || 'general';
      const message =
        (entry.message as string) || (entry.error as string) || (entry.msg as string) || JSON.stringify(entry);
      result[field] = message;
    });
    return result;
  }

  if (typeof errors === 'string') {
    result.general = errors;
    return result;
  }

  const entries = Object.entries(errors);
  entries.forEach(([key, value]) => {
    if (typeof value === 'string') {
      result[key] = value;
      return;
    }
    if (Array.isArray(value) && value.length > 0) {
      result[key] = String(value[0]);
      return;
    }
    if (value && typeof value === 'object') {
      const nested = (value as Record<string, any>).message;
      if (nested) {
        result[key] = String(nested);
        return;
      }
      result[key] = JSON.stringify(value);
    }
  });

  return result;
};
