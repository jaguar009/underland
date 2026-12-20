import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { analyzeCycles, isPeriodFlow } from '../engine/cycleEngine';
import {
  CloudSyncConfig,
  CyclePrediction,
  CycleRecord,
  DailyLog,
  ISODate,
  PartnerPrivacyConfig,
  PersistedAppState,
  UserSettings,
} from '../types/cycle';
import { addDays, formatDateRange, formatShortDate, getTodayISO } from '../utils/dateUtils';
import { ALL_TAG_LABELS, PHASE_INFO } from '../data/catalogs';
import {
  createCloudVault,
  deleteCloudVaultApi,
  fetchCloudVault,
  pushCloudVault,
  rotatePartnerTokenApi,
  sendPartnerAck,
  sendPartnerSos,
} from '../services/cloudSync';

const STORAGE_KEY = 'underland_cycle_pwa_v1';
const CLOUD_STORAGE_KEY = 'underland_cloud_v1';

export const DEFAULT_PARTNER_PRIVACY: PartnerPrivacyConfig = {
  shareFertility: true,
  shareSymptoms: true,
  shareMoods: true,
  shareNotes: false,
  shareIntimacy: false,
};

export const DEFAULT_CLOUD_CONFIG: CloudSyncConfig = {
  role: 'local',
  vaultId: null,
  token: null,
  partnerToken: null,
  partnerPrivacy: { ...DEFAULT_PARTNER_PRIVACY },
  partnerSos: null,
  partnerAck: null,
  revision: 0,
  lastSyncedAt: null,
};

export const DEFAULT_SETTINGS: UserSettings = {
  displayName: '',
  themeMood: 'underland',
  irregularProfile: 'variable',
  irregularCauses: ['unknown_exploring'],
  contraceptionMode: 'none_or_barrier',
  trackingDepth: 'mucus_symptoms',
  typicalWakeTime: '07:00',
  personalOvulationSigns: ['ovulation_pain'],
  personalPmsSigns: ['tender_breasts', 'bloating'],
  typicalMinDays: 26,
  typicalMaxDays: 42,
  lutealLengthOverride: 14,
  autoTuneLuteal: true,
  showPartnerTips: true,
  showMoonPhases: true,
  discreetMode: false,
  pinHash: null,
  onboardingDone: false,
  isDemoData: false,
  excludedCycleStarts: [],
  dismissedIosPrompt: false,
};

/** Lightweight deterministic local hash for 4-digit privacy PIN (never leaves device) */
export function hashPin(pin: string): string {
  let h = 2166136261;
  const salted = `underland_keyhole_${pin}_burton`;
  for (let i = 0; i < salted.length; i++) {
    h ^= salted.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `pin_${(h >>> 0).toString(16)}`;
}

function sanitizePersistedState(raw: Partial<PersistedAppState> | null | undefined): PersistedAppState {
  if (!raw || typeof raw !== 'object') {
    return { schemaVersion: 1, logs: {}, settings: { ...DEFAULT_SETTINGS } };
  }
  return {
    schemaVersion: 1,
    logs: raw.logs && typeof raw.logs === 'object' ? raw.logs : {},
    settings: {
      ...DEFAULT_SETTINGS,
      ...(raw.settings || {}),
      excludedCycleStarts: Array.isArray(raw.settings?.excludedCycleStarts)
        ? raw.settings!.excludedCycleStarts
        : [],
      irregularCauses: Array.isArray(raw.settings?.irregularCauses)
        ? raw.settings!.irregularCauses
        : DEFAULT_SETTINGS.irregularCauses,
      personalOvulationSigns: Array.isArray(raw.settings?.personalOvulationSigns)
        ? raw.settings!.personalOvulationSigns
        : DEFAULT_SETTINGS.personalOvulationSigns,
      personalPmsSigns: Array.isArray(raw.settings?.personalPmsSigns)
        ? raw.settings!.personalPmsSigns
        : DEFAULT_SETTINGS.personalPmsSigns,
    },
  };
}

function loadInitialState(): PersistedAppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return sanitizePersistedState(null);
    return sanitizePersistedState(JSON.parse(raw) as Partial<PersistedAppState>);
  } catch {
    return sanitizePersistedState(null);
  }
}

function loadInitialCloud(): CloudSyncConfig {
  try {
    const raw = window.localStorage.getItem(CLOUD_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CLOUD_CONFIG };
    const parsed = JSON.parse(raw) as Partial<CloudSyncConfig>;
    return {
      ...DEFAULT_CLOUD_CONFIG,
      ...parsed,
      partnerPrivacy: {
        ...DEFAULT_PARTNER_PRIVACY,
        ...(parsed.partnerPrivacy || {}),
      },
    };
  } catch {
    return { ...DEFAULT_CLOUD_CONFIG };
  }
}

function isEmptyLog(log: DailyLog): boolean {
  return (
    log.flow === 'none' &&
    !log.clots &&
    !log.forceCycleStart &&
    log.cervicalMucus === 'none' &&
    (!log.vaginalSensation || log.vaginalSensation === 'none') &&
    log.ovulationTest === 'none' &&
    (log.bbt === undefined || log.bbt === null) &&
    (!log.pregnancyTest || log.pregnancyTest === 'none') &&
    !log.cramps &&
    (!log.symptoms || log.symptoms.length === 0) &&
    (!log.moods || log.moods.length === 0) &&
    (!log.intimacy || log.intimacy === 'none') &&
    (log.sleepHours === undefined || log.sleepHours === null) &&
    (log.waterGlasses === undefined || log.waterGlasses === null) &&
    !log.stressLevel &&
    (!log.medications || log.medications.length === 0) &&
    (!log.disruptors || log.disruptors.length === 0) &&
    (!log.notes || log.notes.trim() === '')
  );
}

export function createEmptyLog(date: ISODate): DailyLog {
  return {
    date,
    flow: 'none',
    cervicalMucus: 'none',
    vaginalSensation: 'none',
    ovulationTest: 'none',
    symptoms: [],
    moods: [],
    medications: [],
    disruptors: [],
    cramps: 0,
    stressLevel: 0,
    intimacy: 'none',
    pregnancyTest: 'none',
  };
}

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

export interface CycleStore {
  logs: Record<ISODate, DailyLog>;
  settings: UserSettings;
  cycles: CycleRecord[];
  prediction: CyclePrediction;
  todayISO: ISODate;
  isLocked: boolean;
  cloud: CloudSyncConfig;
  syncStatus: SyncStatus;
  isPartnerMode: boolean;
  unlockWithPin: (pin: string) => boolean;
  lockApp: () => void;
  upsertLog: (date: ISODate, patch: Partial<DailyLog>) => void;
  togglePeriodDayQuick: (date: ISODate) => void;
  logPeriodRange: (startDate: ISODate, durationDays: number) => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  toggleExcludeCycle: (startDate: ISODate) => void;
  resetAllData: (keepOnboarding?: boolean) => void;
  exportBackupJSON: () => string;
  importBackupJSON: (jsonText: string) => { ok: boolean; error?: string; count?: number };
  buildPartnerShareText: (options: {
    includeSymptoms: boolean;
    includeFertility: boolean;
    includePartnerTip: boolean;
  }) => string;
  // Cloud & Real-Time Partner Sync
  enableCloudSync: () => Promise<{ ok: boolean; ownerToken?: string; partnerToken?: string; error?: string }>;
  connectWithCode: (code: string) => Promise<{ ok: boolean; role?: 'owner' | 'partner'; error?: string }>;
  refreshFromCloud: () => Promise<boolean>;
  updatePartnerPrivacy: (patch: Partial<PartnerPrivacyConfig>) => Promise<void>;
  triggerSos: (kind: string, label: string, note?: string) => Promise<boolean>;
  clearSos: () => Promise<boolean>;
  acknowledgeSos: (message: string) => Promise<boolean>;
  rotatePartnerCode: () => Promise<{ ok: boolean; partnerToken?: string; error?: string }>;
  disconnectCloud: (deleteRemote?: boolean) => Promise<void>;
}

export function useCycleStore(): CycleStore {
  const [state, setState] = useState<PersistedAppState>(() => loadInitialState());
  const [cloud, setCloud] = useState<CloudSyncConfig>(() => loadInitialCloud());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [todayISO, setTodayISO] = useState<ISODate>(() => getTodayISO());
  const [isLocked, setIsLocked] = useState<boolean>(() => {
    const c = loadInitialCloud();
    if (c.role === 'partner') return false;
    return Boolean(loadInitialState().settings.pinHash);
  });

  const isPartnerMode = cloud.role === 'partner';
  const stateRef = useRef(state);
  stateRef.current = state;
  const cloudRef = useRef(cloud);
  cloudRef.current = cloud;
  const dirtyRef = useRef(false);
  const pushTimerRef = useRef<number | null>(null);

  // Persist local state
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  // Persist cloud metadata
  useEffect(() => {
    try {
      window.localStorage.setItem(CLOUD_STORAGE_KEY, JSON.stringify(cloud));
    } catch {
      // Ignore storage quota errors
    }
  }, [cloud]);

  // Refresh from cloud helper (works for both Owner & Partner)
  const refreshFromCloud = useCallback(async (): Promise<boolean> => {
    const currentCloud = cloudRef.current;
    if (currentCloud.role === 'local' || !currentCloud.token) return false;
    try {
      setSyncStatus('syncing');
      const res = await fetchCloudVault(currentCloud.token);
      setCloud((prev) => ({
        ...prev,
        vaultId: res.vaultId,
        role: res.role,
        partnerPrivacy: res.partnerPrivacy,
        partnerSos: res.partnerSos,
        partnerAck: res.partnerAck,
        revision: res.revision,
        lastSyncedAt: res.updatedAt,
      }));
      // Apply remote state if partner, OR if owner has no local unpushed edits & remote is newer
      if (res.role === 'partner' || (!dirtyRef.current && res.revision >= currentCloud.revision)) {
        setState(sanitizePersistedState(res.state));
      }
      setSyncStatus('synced');
      return true;
    } catch {
      setSyncStatus(navigator.onLine ? 'error' : 'offline');
      return false;
    }
  }, []);

  // Debounced Owner push to Cloudflare D1
  const scheduleOwnerPush = useCallback((nextState: PersistedAppState, nextPrivacy?: PartnerPrivacyConfig) => {
    const currentCloud = cloudRef.current;
    if (currentCloud.role !== 'owner' || !currentCloud.token) return;
    dirtyRef.current = true;

    if (pushTimerRef.current) {
      window.clearTimeout(pushTimerRef.current);
    }

    pushTimerRef.current = window.setTimeout(async () => {
      const c = cloudRef.current;
      if (c.role !== 'owner' || !c.token) return;
      try {
        setSyncStatus('syncing');
        const privacyToSend = nextPrivacy || c.partnerPrivacy;
        const res = await pushCloudVault(c.token, nextState, privacyToSend, c.revision);
        if (res.conflict && res.state) {
          // Server had a newer revision from another owner session -> merge gently & adopt revision
          setCloud((prev) => ({
            ...prev,
            revision: res.revision,
            lastSyncedAt: res.updatedAt,
            partnerSos: res.partnerSos ?? prev.partnerSos,
            partnerAck: res.partnerAck ?? prev.partnerAck,
          }));
          // Retry push with latest revision so current local edit wins safely
          const retry = await pushCloudVault(c.token, nextState, privacyToSend, res.revision);
          if (retry.ok) {
            dirtyRef.current = false;
            setCloud((prev) => ({
              ...prev,
              revision: retry.revision,
              lastSyncedAt: retry.updatedAt,
            }));
            setSyncStatus('synced');
          }
          return;
        }
        if (res.ok) {
          dirtyRef.current = false;
          setCloud((prev) => ({
            ...prev,
            revision: res.revision,
            lastSyncedAt: res.updatedAt,
            partnerPrivacy: res.partnerPrivacy || prev.partnerPrivacy,
          }));
          setSyncStatus('synced');
        }
      } catch {
        setSyncStatus(navigator.onLine ? 'error' : 'offline');
      }
    }, 750);
  }, []);

  // Auto-pair via URL query parameter (`?pair=LUNA-...` or `?code=OWN-...`)
  const connectWithCode = useCallback(
    async (rawCode: string): Promise<{ ok: boolean; role?: 'owner' | 'partner'; error?: string }> => {
      const clean = rawCode.trim().toUpperCase();
      if (clean.length < 8) {
        return { ok: false, error: 'Ingresa un código completo (ej. LUNA-XXXX-XXXX-XXXX).' };
      }
      try {
        setSyncStatus('syncing');
        const res = await fetchCloudVault(clean);
        dirtyRef.current = false;
        setState(sanitizePersistedState(res.state));
        setCloud((prev) => ({
          role: res.role,
          vaultId: res.vaultId,
          token: clean,
          partnerToken: res.role === 'owner' ? prev.partnerToken : clean,
          partnerPrivacy: res.partnerPrivacy,
          partnerSos: res.partnerSos,
          partnerAck: res.partnerAck,
          revision: res.revision,
          lastSyncedAt: res.updatedAt,
        }));
        if (res.role === 'partner') {
          setIsLocked(false);
        }
        setSyncStatus('synced');
        return { ok: true, role: res.role };
      } catch (e) {
        setSyncStatus('error');
        return { ok: false, error: e instanceof Error ? e.message : 'No se pudo conectar con ese código.' };
      }
    },
    []
  );

  // Check URL `?pair=` or `?code=` once on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const pairCode = params.get('pair') || params.get('code');
    if (pairCode) {
      // Immediately strip token from visible browser URL bar for privacy
      params.delete('pair');
      params.delete('code');
      const cleanUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', cleanUrl);
      void connectWithCode(pairCode);
    } else if (cloudRef.current.role !== 'local' && cloudRef.current.token) {
      void refreshFromCloud();
    }
  }, [connectWithCode, refreshFromCloud]);

  // Real-time background sync polling (every 15s while tab visible + on visibilitychange)
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        const now = getTodayISO();
        setTodayISO((prev) => (prev !== now ? now : prev));
        if (cloudRef.current.role !== 'local' && cloudRef.current.token && !dirtyRef.current) {
          void refreshFromCloud();
        }
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    const interval = window.setInterval(() => {
      if (
        document.visibilityState === 'visible' &&
        cloudRef.current.role !== 'local' &&
        cloudRef.current.token &&
        !dirtyRef.current
      ) {
        void refreshFromCloud();
      }
    }, 15_000);

    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(interval);
    };
  }, [refreshFromCloud]);

  const { cycles, prediction } = useMemo(
    () => analyzeCycles(state.logs, state.settings, todayISO),
    [state.logs, state.settings, todayISO]
  );

  const mutateState = useCallback(
    (updater: (prev: PersistedAppState) => PersistedAppState) => {
      if (cloudRef.current.role === 'partner') return; // Partner view is strictly read-only
      setState((prev) => {
        const next = updater(prev);
        scheduleOwnerPush(next);
        return next;
      });
    },
    [scheduleOwnerPush]
  );

  const upsertLog = useCallback(
    (date: ISODate, patch: Partial<DailyLog>) => {
      mutateState((prev) => {
        const base = prev.logs[date] || createEmptyLog(date);
        const merged: DailyLog = {
          ...base,
          ...patch,
          date,
          updatedAt: new Date().toISOString(),
        };
        const nextLogs = { ...prev.logs };
        if (isEmptyLog(merged)) {
          delete nextLogs[date];
        } else {
          nextLogs[date] = merged;
        }
        return { ...prev, logs: nextLogs };
      });
    },
    [mutateState]
  );

  const togglePeriodDayQuick = useCallback(
    (date: ISODate) => {
      mutateState((prev) => {
        const existing = prev.logs[date] || createEmptyLog(date);
        const alreadyBleeding = isPeriodFlow(existing.flow);
        const merged: DailyLog = {
          ...existing,
          flow: alreadyBleeding ? 'none' : 'medium',
          forceCycleStart: alreadyBleeding ? false : existing.forceCycleStart,
          updatedAt: new Date().toISOString(),
        };
        const nextLogs = { ...prev.logs };
        if (isEmptyLog(merged)) {
          delete nextLogs[date];
        } else {
          nextLogs[date] = merged;
        }
        return { ...prev, logs: nextLogs };
      });
    },
    [mutateState]
  );

  const logPeriodRange = useCallback(
    (startDate: ISODate, durationDays: number) => {
      const safeDays = Math.max(1, Math.min(14, Math.round(durationDays)));
      mutateState((prev) => {
        const nextLogs = { ...prev.logs };
        const today = getTodayISO();
        for (let i = 0; i < safeDays; i++) {
          const d = addDays(startDate, i);
          if (d > today) break;
          const base = nextLogs[d] || createEmptyLog(d);
          nextLogs[d] = {
            ...base,
            flow: i === 0 || i === 1 ? 'medium' : i === safeDays - 1 ? 'light' : 'medium',
            updatedAt: new Date().toISOString(),
          };
        }
        return { ...prev, logs: nextLogs };
      });
    },
    [mutateState]
  );

  const updateSettings = useCallback(
    (patch: Partial<UserSettings>) => {
      mutateState((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
    },
    [mutateState]
  );

  const toggleExcludeCycle = useCallback(
    (startDate: ISODate) => {
      mutateState((prev) => {
        const exists = prev.settings.excludedCycleStarts.includes(startDate);
        const nextExcluded = exists
          ? prev.settings.excludedCycleStarts.filter((d) => d !== startDate)
          : [...prev.settings.excludedCycleStarts, startDate];
        return {
          ...prev,
          settings: { ...prev.settings, excludedCycleStarts: nextExcluded },
        };
      });
    },
    [mutateState]
  );

  const resetAllData = useCallback(
    (keepOnboarding = true) => {
      mutateState((prev) => ({
        schemaVersion: 1,
        logs: {},
        settings: {
          ...DEFAULT_SETTINGS,
          onboardingDone: keepOnboarding,
          pinHash: prev.settings.pinHash,
          dismissedIosPrompt: prev.settings.dismissedIosPrompt,
        },
      }));
    },
    [mutateState]
  );

  const enableCloudSync = useCallback(async () => {
    try {
      setSyncStatus('syncing');
      const res = await createCloudVault(stateRef.current, cloudRef.current.partnerPrivacy);
      dirtyRef.current = false;
      setCloud({
        role: 'owner',
        vaultId: res.vaultId,
        token: res.ownerToken,
        partnerToken: res.partnerToken,
        partnerPrivacy: res.partnerPrivacy,
        partnerSos: null,
        partnerAck: null,
        revision: res.revision,
        lastSyncedAt: res.updatedAt,
      });
      setSyncStatus('synced');
      return { ok: true, ownerToken: res.ownerToken, partnerToken: res.partnerToken };
    } catch (e) {
      setSyncStatus('error');
      return { ok: false, error: e instanceof Error ? e.message : 'Error al activar la nube.' };
    }
  }, []);

  const updatePartnerPrivacy = useCallback(
    async (patch: Partial<PartnerPrivacyConfig>) => {
      const nextPrivacy: PartnerPrivacyConfig = {
        ...cloudRef.current.partnerPrivacy,
        ...patch,
      };
      setCloud((prev) => ({ ...prev, partnerPrivacy: nextPrivacy }));
      if (cloudRef.current.role === 'owner' && cloudRef.current.token) {
        scheduleOwnerPush(stateRef.current, nextPrivacy);
      }
    },
    [scheduleOwnerPush]
  );

  const triggerSos = useCallback(async (kind: string, label: string, note?: string): Promise<boolean> => {
    const c = cloudRef.current;
    if (c.role !== 'owner' || !c.token) return false;
    try {
      setSyncStatus('syncing');
      const res = await sendPartnerSos(c.token, { kind, label, note });
      setCloud((prev) => ({
        ...prev,
        partnerSos: res.partnerSos,
        partnerAck: res.partnerAck,
        revision: res.revision,
        lastSyncedAt: res.updatedAt,
      }));
      setSyncStatus('synced');
      return true;
    } catch {
      setSyncStatus('error');
      return false;
    }
  }, []);

  const clearSos = useCallback(async (): Promise<boolean> => {
    const c = cloudRef.current;
    if (c.role !== 'owner' || !c.token) return false;
    try {
      const res = await sendPartnerSos(c.token, { clear: true });
      setCloud((prev) => ({
        ...prev,
        partnerSos: null,
        partnerAck: null,
        revision: res.revision,
        lastSyncedAt: res.updatedAt,
      }));
      return true;
    } catch {
      return false;
    }
  }, []);

  const acknowledgeSos = useCallback(async (message: string): Promise<boolean> => {
    const c = cloudRef.current;
    if (c.role === 'local' || !c.token) return false;
    try {
      const res = await sendPartnerAck(c.token, message);
      setCloud((prev) => ({
        ...prev,
        partnerAck: res.partnerAck,
        revision: res.revision,
        lastSyncedAt: res.updatedAt,
      }));
      return true;
    } catch {
      return false;
    }
  }, []);

  const rotatePartnerCode = useCallback(async () => {
    const c = cloudRef.current;
    if (c.role !== 'owner' || !c.token) return { ok: false, error: 'Solo disponible para la propietaria.' };
    try {
      const res = await rotatePartnerTokenApi(c.token);
      setCloud((prev) => ({
        ...prev,
        partnerToken: res.partnerToken,
        lastSyncedAt: res.updatedAt,
      }));
      return { ok: true, partnerToken: res.partnerToken };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'Error al rotar el código.' };
    }
  }, []);

  const disconnectCloud = useCallback(async (deleteRemote = false) => {
    const c = cloudRef.current;
    if (deleteRemote && c.role === 'owner' && c.token) {
      try {
        await deleteCloudVaultApi(c.token);
      } catch {
        // Proceed with local disconnect even if already removed
      }
    }
    const wasPartner = c.role === 'partner';
    dirtyRef.current = false;
    setCloud({ ...DEFAULT_CLOUD_CONFIG });
    setSyncStatus('idle');
    if (wasPartner) {
      setState(sanitizePersistedState(null));
    }
  }, []);

  const unlockWithPin = useCallback(
    (pin: string) => {
      if (!state.settings.pinHash) {
        setIsLocked(false);
        return true;
      }
      if (hashPin(pin) === state.settings.pinHash) {
        setIsLocked(false);
        return true;
      }
      return false;
    },
    [state.settings.pinHash]
  );

  const lockApp = useCallback(() => {
    if (state.settings.pinHash && cloudRef.current.role !== 'partner') {
      setIsLocked(true);
    }
  }, [state.settings.pinHash]);

  const exportBackupJSON = useCallback(() => {
    const payload = {
      app: 'Underland',
      exportedAt: new Date().toISOString(),
      ...state,
    };
    return JSON.stringify(payload, null, 2);
  }, [state]);

  const importBackupJSON = useCallback(
    (jsonText: string) => {
      try {
        const parsed = JSON.parse(jsonText);
        if (!parsed || typeof parsed !== 'object' || typeof parsed.logs !== 'object') {
          return { ok: false, error: 'El archivo no contiene un respaldo válido de Underland.' };
        }
        const validLogs: Record<ISODate, DailyLog> = {};
        for (const [k, v] of Object.entries(parsed.logs)) {
          if (/^\d{4}-\d{2}-\d{2}$/.test(k) && v && typeof v === 'object') {
            validLogs[k] = {
              ...createEmptyLog(k),
              ...(v as Partial<DailyLog>),
              date: k,
            };
          }
        }
        mutateState((prev) => ({
          schemaVersion: 1,
          logs: validLogs,
          settings: {
            ...DEFAULT_SETTINGS,
            ...(parsed.settings || {}),
            pinHash: prev.settings.pinHash,
            onboardingDone: true,
            isDemoData: false,
          },
        }));
        return { ok: true, count: Object.keys(validLogs).length };
      } catch {
        return { ok: false, error: 'No se pudo leer el archivo JSON. Verifica que esté completo.' };
      }
    },
    [mutateState]
  );

  const buildPartnerShareText = useCallback(
    (options: { includeSymptoms: boolean; includeFertility: boolean; includePartnerTip: boolean }) => {
      const phaseInfo = PHASE_INFO[prediction.currentPhase];
      const namePrefix = state.settings.displayName ? ` de ${state.settings.displayName}` : '';
      const lines: string[] = [
        `🕯️ Resumen del Reloj Lunar${namePrefix} (${formatShortDate(todayISO)})`,
        '',
      ];

      if (prediction.cycleDay) {
        lines.push(`• Día ${prediction.cycleDay} del ciclo · ${phaseInfo.name}`);
      } else {
        lines.push(`• Estado: ${phaseInfo.name}`);
      }

      if (prediction.nextPeriodWindow) {
        const np = prediction.nextPeriodWindow;
        if (np.isLate) {
          lines.push(
            np.isTruePostOvulationLate
              ? `• Periodo retrasado tras ovulación confirmada (+${np.lateDays} días)`
              : `• Fase folicular extendida (+${np.lateDays} días sobre ventana estimada)`
          );
        } else {
          lines.push(
            `• Próximo periodo estimado: ${formatDateRange(np.minDate, np.maxDate)} (confianza ${
              np.confidence === 'high' ? 'alta' : np.confidence === 'medium' ? 'media' : 'variable'
            })`
          );
        }
      }

      if (options.includeFertility) {
        const fertLabel: Record<string, string> = {
          peak: 'Pico fértil / Ovulación',
          high: 'Alta fertilidad',
          medium: 'Fertilidad moderada (ventana variable)',
          low: 'Baja fertilidad hoy',
          unknown: 'Sin estimación aún',
        };
        lines.push(`• Fertilidad hoy: ${fertLabel[prediction.fertilityToday]}`);
        lines.push(`• Ovulación: ${prediction.ovulationStatus.label}`);
      }

      if (options.includeSymptoms) {
        const todayLog = state.logs[todayISO];
        if (todayLog) {
          const tags = [...(todayLog.symptoms || []), ...(todayLog.moods || [])]
            .map((id) => ALL_TAG_LABELS[id] || id)
            .slice(0, 6);
          if (tags.length > 0) {
            lines.push(`• Cómo se siente hoy: ${tags.join(', ')}`);
          }
          if (todayLog.cramps && todayLog.cramps > 0) {
            lines.push(
              `• Cólicos: ${todayLog.cramps === 1 ? 'suaves' : todayLog.cramps === 2 ? 'moderados' : 'fuertes'}`
            );
          }
        }
      }

      if (options.includePartnerTip && phaseInfo.partnerTips.length > 0) {
        lines.push('');
        lines.push(`🎩 Tip para cuidarla hoy: ${phaseInfo.partnerTips[0]}`);
      }

      lines.push('');
      lines.push('— Enviado desde Underland');
      return lines.join('\n');
    },
    [prediction, state.logs, state.settings.displayName, todayISO]
  );

  return {
    logs: state.logs,
    settings: state.settings,
    cycles,
    prediction,
    todayISO,
    isLocked,
    cloud,
    syncStatus,
    isPartnerMode,
    unlockWithPin,
    lockApp,
    upsertLog,
    togglePeriodDayQuick,
    logPeriodRange,
    updateSettings,
    toggleExcludeCycle,
    resetAllData,
    exportBackupJSON,
    importBackupJSON,
    buildPartnerShareText,
    enableCloudSync,
    connectWithCode,
    refreshFromCloud,
    updatePartnerPrivacy,
    triggerSos,
    clearSos,
    acknowledgeSos,
    rotatePartnerCode,
    disconnectCloud,
  };
}
