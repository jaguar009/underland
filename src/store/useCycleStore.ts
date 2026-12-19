import { useCallback, useEffect, useMemo, useState } from 'react';
import { analyzeCycles, isPeriodFlow } from '../engine/cycleEngine';
import {
  CyclePrediction,
  CycleRecord,
  DailyLog,
  ISODate,
  PersistedAppState,
  UserSettings,
} from '../types/cycle';
import { addDays, formatDateRange, formatShortDate, getTodayISO } from '../utils/dateUtils';
import { ALL_TAG_LABELS, PHASE_INFO } from '../data/catalogs';

const STORAGE_KEY = 'underland_cycle_pwa_v1';

export const DEFAULT_SETTINGS: UserSettings = {
  displayName: '',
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

function loadInitialState(): PersistedAppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        schemaVersion: 1,
        logs: {},
        settings: { ...DEFAULT_SETTINGS },
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    return {
      schemaVersion: 1,
      logs: parsed.logs && typeof parsed.logs === 'object' ? parsed.logs : {},
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
        excludedCycleStarts: Array.isArray(parsed.settings?.excludedCycleStarts)
          ? parsed.settings!.excludedCycleStarts
          : [],
        irregularCauses: Array.isArray(parsed.settings?.irregularCauses)
          ? parsed.settings!.irregularCauses
          : DEFAULT_SETTINGS.irregularCauses,
        personalOvulationSigns: Array.isArray(parsed.settings?.personalOvulationSigns)
          ? parsed.settings!.personalOvulationSigns
          : DEFAULT_SETTINGS.personalOvulationSigns,
        personalPmsSigns: Array.isArray(parsed.settings?.personalPmsSigns)
          ? parsed.settings!.personalPmsSigns
          : DEFAULT_SETTINGS.personalPmsSigns,
      },
    };
  } catch {
    return {
      schemaVersion: 1,
      logs: {},
      settings: { ...DEFAULT_SETTINGS },
    };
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

export interface CycleStore {
  logs: Record<ISODate, DailyLog>;
  settings: UserSettings;
  cycles: CycleRecord[];
  prediction: CyclePrediction;
  todayISO: ISODate;
  isLocked: boolean;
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
}

export function useCycleStore(): CycleStore {
  const [state, setState] = useState<PersistedAppState>(() => loadInitialState());
  const [todayISO, setTodayISO] = useState<ISODate>(() => getTodayISO());
  const [isLocked, setIsLocked] = useState<boolean>(() => Boolean(loadInitialState().settings.pinHash));

  // Refresh todayISO on visibility change (crucial for long-lived iOS standalone PWAs!)
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        const now = getTodayISO();
        setTodayISO((prev) => (prev !== now ? now : prev));
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  // Persist atomically to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [state]);

  const { cycles, prediction } = useMemo(
    () => analyzeCycles(state.logs, state.settings, todayISO),
    [state.logs, state.settings, todayISO]
  );

  const upsertLog = useCallback((date: ISODate, patch: Partial<DailyLog>) => {
    setState((prev) => {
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
  }, []);

  const togglePeriodDayQuick = useCallback((date: ISODate) => {
    setState((prev) => {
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
  }, []);

  const logPeriodRange = useCallback((startDate: ISODate, durationDays: number) => {
    const safeDays = Math.max(1, Math.min(14, Math.round(durationDays)));
    setState((prev) => {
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
  }, []);

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const toggleExcludeCycle = useCallback((startDate: ISODate) => {
    setState((prev) => {
      const exists = prev.settings.excludedCycleStarts.includes(startDate);
      const nextExcluded = exists
        ? prev.settings.excludedCycleStarts.filter((d) => d !== startDate)
        : [...prev.settings.excludedCycleStarts, startDate];
      return {
        ...prev,
        settings: { ...prev.settings, excludedCycleStarts: nextExcluded },
      };
    });
  }, []);

  const resetAllData = useCallback((keepOnboarding = true) => {
    setState((prev) => ({
      schemaVersion: 1,
      logs: {},
      settings: {
        ...DEFAULT_SETTINGS,
        onboardingDone: keepOnboarding,
        pinHash: prev.settings.pinHash,
        dismissedIosPrompt: prev.settings.dismissedIosPrompt,
      },
    }));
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
    if (state.settings.pinHash) {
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

  const importBackupJSON = useCallback((jsonText: string) => {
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
      setState((prev) => ({
        schemaVersion: 1,
        logs: validLogs,
        settings: {
          ...DEFAULT_SETTINGS,
          ...(parsed.settings || {}),
          pinHash: prev.settings.pinHash, // Keep current lock setting safe
          onboardingDone: true,
          isDemoData: false,
        },
      }));
      return { ok: true, count: Object.keys(validLogs).length };
    } catch {
      return { ok: false, error: 'No se pudo leer el archivo JSON. Verifica que esté completo.' };
    }
  }, []);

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
          lines.push(`• Periodo retrasado (+${np.lateDays} días sobre ventana estimada)`);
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
      lines.push('— Enviado desde Underland (privado y local)');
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
  };
}
