import {
  PartnerAckSignal,
  PartnerPrivacyConfig,
  PartnerSosSignal,
  PersistedAppState,
} from '../types/cycle';

const WORKERS_FALLBACK_ORIGIN = 'https://underland.jaguar009.workers.dev';

/**
 * Resolves the API base cleanly:
 * - Same-origin `/api` when running on Cloudflare Workers (or local Vite proxy)
 * - Falls back to `https://underland.jaguar009.workers.dev/api` when opened from GitHub Pages
 */
export function getApiBase(): string {
  if (typeof window === 'undefined') return '/api';
  const host = window.location.hostname;
  if (host.endsWith('.workers.dev') || host === 'localhost' || host === '127.0.0.1') {
    return '/api';
  }
  return `${WORKERS_FALLBACK_ORIGIN}/api`;
}

export function getShareOrigin(): string {
  if (typeof window === 'undefined') return WORKERS_FALLBACK_ORIGIN;
  if (window.location.hostname.endsWith('.workers.dev')) {
    return window.location.origin;
  }
  return WORKERS_FALLBACK_ORIGIN;
}

export interface VaultCreateResponse {
  ok: true;
  vaultId: string;
  role: 'owner';
  ownerToken: string;
  partnerToken: string;
  partnerPrivacy: PartnerPrivacyConfig;
  revision: number;
  updatedAt: string;
}

export interface VaultFetchResponse {
  ok: true;
  vaultId: string;
  role: 'owner' | 'partner';
  state: PersistedAppState;
  partnerPrivacy: PartnerPrivacyConfig;
  partnerSos: PartnerSosSignal | null;
  partnerAck: PartnerAckSignal | null;
  revision: number;
  updatedAt: string;
}

export interface VaultSyncResponse {
  ok: boolean;
  conflict?: boolean;
  revision: number;
  updatedAt: string;
  state?: PersistedAppState;
  partnerPrivacy?: PartnerPrivacyConfig;
  partnerSos?: PartnerSosSignal | null;
  partnerAck?: PartnerAckSignal | null;
}

async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {}
): Promise<T> {
  const { token, headers, ...rest } = options;
  const reqHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((headers as Record<string, string>) || {}),
  };
  if (token) {
    reqHeaders['X-Underland-Token'] = token.trim().toUpperCase();
  }

  const res = await fetch(`${getApiBase()}${path}`, {
    ...rest,
    headers: reqHeaders,
  });

  const data = await res.json().catch(() => ({}));
  if (res.status === 409) {
    return { ...data, ok: false, conflict: true } as T;
  }
  if (!res.ok) {
    throw new Error(data.error || `Error de conexión (${res.status})`);
  }
  return data as T;
}

export async function createCloudVault(
  state: PersistedAppState,
  partnerPrivacy: PartnerPrivacyConfig
): Promise<VaultCreateResponse> {
  return apiFetch<VaultCreateResponse>('/vault/create', {
    method: 'POST',
    body: JSON.stringify({ state, partnerPrivacy }),
  });
}

export async function fetchCloudVault(token: string): Promise<VaultFetchResponse> {
  return apiFetch<VaultFetchResponse>('/vault', {
    method: 'GET',
    token,
  });
}

export async function pushCloudVault(
  token: string,
  state: PersistedAppState,
  partnerPrivacy: PartnerPrivacyConfig,
  expectedRevision?: number
): Promise<VaultSyncResponse> {
  return apiFetch<VaultSyncResponse>('/vault/sync', {
    method: 'PUT',
    token,
    body: JSON.stringify({ state, partnerPrivacy, expectedRevision }),
  });
}

export async function sendPartnerSos(
  token: string,
  payload: { clear?: boolean; kind?: string; label?: string; note?: string }
): Promise<{
  ok: true;
  partnerSos: PartnerSosSignal | null;
  partnerAck: PartnerAckSignal | null;
  revision: number;
  updatedAt: string;
}> {
  return apiFetch('/vault/sos', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export async function sendPartnerAck(
  token: string,
  message: string
): Promise<{
  ok: true;
  partnerAck: PartnerAckSignal;
  revision: number;
  updatedAt: string;
}> {
  return apiFetch('/vault/ack', {
    method: 'POST',
    token,
    body: JSON.stringify({ message }),
  });
}

export async function rotatePartnerTokenApi(
  token: string
): Promise<{ ok: true; partnerToken: string; updatedAt: string }> {
  return apiFetch('/vault/rotate-partner', {
    method: 'POST',
    token,
    body: JSON.stringify({}),
  });
}

export async function deleteCloudVaultApi(token: string): Promise<{ ok: true }> {
  return apiFetch('/vault', {
    method: 'DELETE',
    token,
  });
}
