export type ISODate = string; // 'YYYY-MM-DD' local calendar date (never UTC-shifted)

export type FlowLevel =
  | 'none'
  | 'spotting'
  | 'light'
  | 'medium'
  | 'heavy'
  | 'very_heavy';

export type CervicalMucusType =
  | 'none'
  | 'dry'
  | 'sticky'
  | 'creamy'
  | 'watery'
  | 'egg_white';

export type VaginalSensation = 'none' | 'dry' | 'moist' | 'slippery';

export type OvulationTestResult =
  | 'none'
  | 'negative'
  | 'low'
  | 'high'
  | 'positive'
  | 'peak';

export type PregnancyTestResult =
  | 'none'
  | 'negative'
  | 'faint'
  | 'positive';

export type IntimacyType =
  | 'none'
  | 'protected'
  | 'unprotected'
  | 'high_libido';

export type CrampIntensity = 0 | 1 | 2 | 3;

export interface DailyLog {
  date: ISODate;
  flow: FlowLevel;
  clots?: boolean;
  /** Explicit user override to force Day 1 of a new cycle (even on spotting or short gap) */
  forceCycleStart?: boolean;
  cervicalMucus: CervicalMucusType;
  vaginalSensation?: VaginalSensation;
  ovulationTest: OvulationTestResult;
  /** Basal Body Temperature in Celsius (e.g. 36.45) */
  bbt?: number | null;
  /** Time BBT was measured (HH:MM) to check consistency */
  bbtTime?: string;
  /** Flag if BBT was disturbed by fever, poor sleep, alcohol, or late waking */
  bbtDisturbed?: boolean;
  pregnancyTest?: PregnancyTestResult;
  cramps?: CrampIntensity;
  symptoms: string[];
  moods: string[];
  intimacy?: IntimacyType;
  sleepHours?: number | null;
  waterGlasses?: number | null;
  stressLevel?: 0 | 1 | 2 | 3; // 0 none, 1 mild, 2 moderate, 3 high
  medications?: string[];
  disruptors?: string[]; // Factors that can delay ovulation (travel, illness, routine change, etc.)
  notes?: string;
  updatedAt?: string;
}

export type CyclePhase =
  | 'menstrual'
  | 'follicular'
  | 'fertile'
  | 'ovulation'
  | 'luteal'
  | 'late'
  | 'unknown';

export type OvulationSource =
  | 'confirmed_bbt'
  | 'detected_lh'
  | 'mucus_peak'
  | 'estimated'
  | 'none';

export type FertilityLevel = 'low' | 'medium' | 'high' | 'peak' | 'unknown';

export interface CycleRecord {
  id: string;
  startDate: ISODate;
  endDate?: ISODate; // Day before next cycle starts (undefined for ongoing current cycle)
  length?: number; // Total days of cycle (undefined for ongoing)
  periodLength: number; // Number of bleeding days (>= light)
  bleedingDates: ISODate[];
  spottingDates: ISODate[];
  excludedFromStats?: boolean;
  ovulationDate?: ISODate;
  ovulationSource: OvulationSource;
  bbtCoverline?: number;
  bbtShiftDate?: ISODate;
  lhPeakDate?: ISODate;
  mucusPeakDate?: ISODate;
  lutealLength?: number; // If completed and ovulation was confirmed/detected
}

export type IrregularityLevel =
  | 'insufficient_data'
  | 'regular'
  | 'moderate'
  | 'irregular';

export type PredictionConfidence = 'high' | 'medium' | 'low';

export interface IrregularityAlert {
  id: string;
  severity: 'info' | 'notice' | 'attention';
  title: string;
  description: string;
  clinicalNote: string;
}

export interface CyclePrediction {
  currentCycle: CycleRecord | null;
  cycleDay: number | null;
  currentPhase: CyclePhase;
  fertilityToday: FertilityLevel;
  ovulationStatus: {
    source: OvulationSource;
    date?: ISODate;
    windowStart?: ISODate;
    windowEnd?: ISODate;
    fertileStart?: ISODate;
    fertileEnd?: ISODate;
    label: string;
    detail: string;
  };
  nextPeriodWindow: {
    minDate: ISODate;
    centerDate: ISODate;
    maxDate: ISODate;
    daysUntilMin: number;
    daysUntilCenter: number;
    daysUntilMax: number;
    isLate: boolean;
    lateDays: number;
    isTruePostOvulationLate: boolean; // True ONLY when ovulation was confirmed & luteal exceeded
    confidence: PredictionConfidence;
    basis: string;
  } | null;
  stats: {
    totalCompletedCycles: number;
    includedCompletedCycles: number;
    averageLength: number;
    medianLength: number;
    weightedAverageLength: number;
    minLength: number | null;
    maxLength: number | null;
    variabilityRange: number; // max - min
    stdDev: number;
    averagePeriodLength: number;
    effectiveLutealLength: number;
    irregularityLevel: IrregularityLevel;
  };
  alerts: IrregularityAlert[];
  /** Detected when LH surged >5d ago without BBT shift (classic PCOS / irregular double attempt) */
  lhRetryNotice?: string | null;
  /** Real-time clues matching her personal declared ovulation/PMS body signature */
  personalSignatureClues: Array<{
    type: 'ovulation' | 'pms';
    label: string;
    message: string;
  }>;
  /** Live 0-100 precision meter showing how calibrated the clock is and the #1 way to improve today */
  precisionMeter: {
    score: number; // 0..100
    levelLabel: string;
    nextBestAction: string;
    factors: Array<{ label: string; done: boolean; boost: string }>;
  };
  symptomCorrelations: Array<{
    symptomId: string;
    count: number;
    topPhase: CyclePhase;
    percentageInTopPhase: number;
  }>;
}

export interface DaySummaryInfo {
  date: ISODate;
  cycleDay: number | null;
  phase: CyclePhase;
  isPeriodConfirmed: boolean;
  isSpotting: boolean;
  isPeriodPredicted: boolean;
  isPeriodPredictedCenter: boolean;
  isFertile: boolean;
  isOvulation: boolean;
  ovulationConfirmed: boolean;
  log?: DailyLog;
}

export type IrregularProfile = 'variable' | 'long_pcos' | 'unpredictable_bio';

export type ContraceptionMode = 'none_or_barrier' | 'copper_iud' | 'hormonal';

export type TrackingDepth = 'dates_only' | 'mucus_symptoms' | 'lh_strips' | 'symptothermal_bbt';

export type ThemeMood = 'underland' | 'red_queen' | 'cheshire';

export interface UserSettings {
  displayName: string;
  themeMood?: ThemeMood;
  irregularProfile: IrregularProfile;
  /** Known or suspected causes (pcos, thyroid, stress, post_pill, weight_exercise, unknown) */
  irregularCauses: string[];
  contraceptionMode: ContraceptionMode;
  trackingDepth: TrackingDepth;
  /** Typical waking time HH:MM for BBT consistency checks */
  typicalWakeTime: string;
  /** Personal symptoms she typically feels near ovulation */
  personalOvulationSigns: string[];
  /** Personal symptoms she typically feels in luteal / pre-menstrual phase */
  personalPmsSigns: string[];
  typicalMinDays: number; // Fallback minimum expected cycle length before 2+ cycles are logged
  typicalMaxDays: number; // Fallback maximum expected cycle length before 2+ cycles are logged
  lutealLengthOverride: number; // Default 14, auto-tuned if BBT/LH history exists
  autoTuneLuteal: boolean;
  showPartnerTips: boolean;
  showMoonPhases: boolean;
  discreetMode: boolean;
  pinHash: string | null; // Simple local SHA-like hash for 4-digit PIN lock
  onboardingDone: boolean;
  isDemoData: boolean;
  excludedCycleStarts: ISODate[]; // Cycle startDates excluded from averages
  dismissedIosPrompt?: boolean;
}

export interface PersistedAppState {
  schemaVersion: number;
  logs: Record<ISODate, DailyLog>;
  settings: UserSettings;
}

export type CloudRole = 'local' | 'owner' | 'partner';

export interface PartnerPrivacyConfig {
  shareFertility: boolean;
  shareSymptoms: boolean;
  shareMoods: boolean;
  shareNotes: boolean;
  shareIntimacy: boolean;
}

export interface PartnerSosSignal {
  kind: string;
  label: string;
  note?: string;
  createdAt: string;
}

export interface PartnerAckSignal {
  message: string;
  createdAt: string;
}

export interface CloudSyncConfig {
  role: CloudRole;
  vaultId: string | null;
  /** Active token used for API auth (ownerToken when role==='owner', partnerToken when role==='partner') */
  token: string | null;
  /** Stored only on Owner's phone so she can share or copy the Partner Code anytime */
  partnerToken: string | null;
  partnerPrivacy: PartnerPrivacyConfig;
  partnerSos: PartnerSosSignal | null;
  partnerAck: PartnerAckSignal | null;
  revision: number;
  lastSyncedAt: string | null;
}

