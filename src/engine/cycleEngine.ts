import {
  CyclePhase,
  CyclePrediction,
  CycleRecord,
  DailyLog,
  DaySummaryInfo,
  FertilityLevel,
  FlowLevel,
  IrregularityAlert,
  IrregularityLevel,
  ISODate,
  OvulationSource,
  PredictionConfidence,
  UserSettings,
} from '../types/cycle';
import { addDays, diffDays, getTodayISO, isBetweenISO } from '../utils/dateUtils';

const PERIOD_FLOWS: Set<FlowLevel> = new Set(['light', 'medium', 'heavy', 'very_heavy']);

export function isPeriodFlow(flow?: FlowLevel): boolean {
  return !!flow && PERIOD_FLOWS.has(flow);
}

export function isFertileMucus(mucus?: DailyLog['cervicalMucus']): boolean {
  return mucus === 'egg_white' || mucus === 'watery';
}

export function isFertileSensation(sensation?: DailyLog['vaginalSensation']): boolean {
  return sensation === 'slippery' || sensation === 'moist';
}

export function hasFertileCervicalSign(log?: DailyLog): boolean {
  return Boolean(log && (isFertileMucus(log.cervicalMucus) || isFertileSensation(log.vaginalSensation)));
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const sq = values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(sq);
}

function weightedAverage(valuesChronological: number[]): number {
  if (valuesChronological.length === 0) return 0;
  let sum = 0;
  let weightSum = 0;
  // More recent cycles carry gently higher weight (exponential decay 0.85)
  const n = valuesChronological.length;
  for (let i = 0; i < n; i++) {
    const recencyWeight = Math.pow(0.85, n - 1 - i);
    sum += valuesChronological[i] * recencyWeight;
    weightSum += recencyWeight;
  }
  return sum / weightSum;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Step 1: Extract chronological cycles from daily logs.
 * Spotting NEVER triggers a new cycle unless `forceCycleStart` is explicitly toggled on.
 */
export function extractCycles(
  logs: Record<ISODate, DailyLog>,
  excludedStarts: ISODate[] = []
): CycleRecord[] {
  const excludedSet = new Set(excludedStarts);
  const allDates = Object.keys(logs).sort();

  const bleedingOrForced = allDates.filter((d) => {
    const log = logs[d];
    return isPeriodFlow(log.flow) || log.forceCycleStart === true;
  });

  if (bleedingOrForced.length === 0) return [];

  const cycleStarts: ISODate[] = [];
  let lastBleedDate: ISODate | null = null;
  let currentStart: ISODate | null = null;

  for (const date of bleedingOrForced) {
    const log = logs[date];
    if (!currentStart || !lastBleedDate) {
      cycleStarts.push(date);
      currentStart = date;
      lastBleedDate = date;
      continue;
    }

    const gapFromLastBleed = diffDays(lastBleedDate, date);
    const gapFromCycleStart = diffDays(currentStart, date);

    const shouldStartNewCycle =
      log.forceCycleStart === true ||
      (gapFromLastBleed >= 8 && gapFromCycleStart >= 12);

    if (shouldStartNewCycle) {
      cycleStarts.push(date);
      currentStart = date;
    }

    lastBleedDate = date;
  }

  // Build cycle records and run per-cycle biomarker ovulation analysis
  const cycles: CycleRecord[] = cycleStarts.map((startDate, idx) => {
    const nextStart = cycleStarts[idx + 1];
    const endDate = nextStart ? addDays(nextStart, -1) : undefined;
    const length = nextStart ? diffDays(startDate, nextStart) : undefined;

    // Gather all logs belonging to this cycle
    const cycleLogs = allDates
      .filter((d) => d >= startDate && (!endDate || d <= endDate))
      .map((d) => logs[d]);

    // Identify initial menstrual bleeding block (within first 14 days or contiguous bleeding)
    const bleedingDates: ISODate[] = [];
    const spottingDates: ISODate[] = [];

    for (const l of cycleLogs) {
      if (isPeriodFlow(l.flow)) {
        bleedingDates.push(l.date);
      } else if (l.flow === 'spotting') {
        spottingDates.push(l.date);
      }
    }

    // Period length = contiguous initial bleeding span (up to first 14 days)
    let periodLength = 0;
    if (bleedingDates.length > 0) {
      let lastPeriodDay = bleedingDates[0];
      for (const bd of bleedingDates) {
        if (diffDays(lastPeriodDay, bd) <= 2 && diffDays(startDate, bd) <= 15) {
          lastPeriodDay = bd;
        } else {
          break;
        }
      }
      periodLength = diffDays(startDate, lastPeriodDay) + 1;
    }

    // Analyze biomarkers (BBT, LH, Cervical Mucus) inside this cycle
    const bio = detectCycleOvulation(startDate, cycleLogs);

    let lutealLength: number | undefined;
    if (nextStart && bio.ovulationDate && (bio.ovulationSource === 'confirmed_bbt' || bio.ovulationSource === 'detected_lh')) {
      const candidateLuteal = diffDays(bio.ovulationDate, nextStart);
      if (candidateLuteal >= 6 && candidateLuteal <= 22) {
        lutealLength = candidateLuteal;
      }
    }

    return {
      id: `cycle_${startDate}`,
      startDate,
      endDate,
      length,
      periodLength: Math.max(1, periodLength),
      bleedingDates,
      spottingDates,
      excludedFromStats: excludedSet.has(startDate),
      ovulationDate: bio.ovulationDate,
      ovulationSource: bio.ovulationSource,
      bbtCoverline: bio.bbtCoverline,
      bbtShiftDate: bio.bbtShiftDate,
      lhPeakDate: bio.lhPeakDate,
      mucusPeakDate: bio.mucusPeakDate,
      lutealLength,
    };
  });

  return cycles;
}

interface BiomarkerResult {
  ovulationDate?: ISODate;
  ovulationSource: OvulationSource;
  bbtCoverline?: number;
  bbtShiftDate?: ISODate;
  lhPeakDate?: ISODate;
  mucusPeakDate?: ISODate;
}

/**
 * Symptothermal & multi-biomarker ovulation engine designed for irregular cycles.
 * Priority: BBT thermal shift (3-over-6 Sensiplan rule) > LH Peak (latest surge handles PCOS double surges) > Mucus Peak.
 */
function detectCycleOvulation(startDate: ISODate, cycleLogs: DailyLog[]): BiomarkerResult {
  // 1. LH Peak / Positive tests (take latest valid surge after cycle day 6 to handle PCOS false early surges)
  const lhSurges = cycleLogs.filter(
    (l) =>
      diffDays(startDate, l.date) >= 6 &&
      (l.ovulationTest === 'peak' || l.ovulationTest === 'positive')
  );
  // Prefer 'peak' if present in latest surge cluster
  let lhPeakDate: ISODate | undefined;
  if (lhSurges.length > 0) {
    const peaks = lhSurges.filter((l) => l.ovulationTest === 'peak');
    const latestOverall = lhSurges[lhSurges.length - 1];
    const latestPeak = peaks[peaks.length - 1];
    if (latestPeak && diffDays(latestPeak.date, latestOverall.date) <= 2) {
      lhPeakDate = latestPeak.date;
    } else {
      lhPeakDate = latestOverall.date;
    }
  }

  // 2. Cervical Mucus / Vaginal Sensation Peak (last fertile day followed by at least 2 drier days)
  const fertileMucusLogs = cycleLogs.filter(
    (l) => diffDays(startDate, l.date) >= 5 && hasFertileCervicalSign(l)
  );
  let mucusPeakDate: ISODate | undefined;
  if (fertileMucusLogs.length > 0) {
    const lastFertile = fertileMucusLogs[fertileMucusLogs.length - 1];
    const drierAfter = cycleLogs.filter(
      (l) =>
        l.date > lastFertile.date &&
        diffDays(lastFertile.date, l.date) <= 4 &&
        (l.cervicalMucus === 'dry' ||
          l.cervicalMucus === 'sticky' ||
          l.cervicalMucus === 'creamy' ||
          l.vaginalSensation === 'dry')
    );
    if (drierAfter.length >= 2) {
      mucusPeakDate = lastFertile.date;
    }
  }

  // 3. BBT Thermal Shift (Sensiplan-inspired 3-over-6 rule, graceful with 4+ baseline temps)
  const validBbtLogs = cycleLogs.filter(
    (l) =>
      typeof l.bbt === 'number' &&
      l.bbt >= 35.0 &&
      l.bbt <= 39.0 &&
      !l.bbtDisturbed &&
      diffDays(startDate, l.date) >= 4
  );

  let bbtShiftDate: ISODate | undefined;
  let bbtCoverline: number | undefined;

  if (validBbtLogs.length >= 7) {
    for (let i = 4; i <= validBbtLogs.length - 3; i++) {
      // Take up to 6 prior valid temperatures before candidate shift index i
      const baselineSlice = validBbtLogs.slice(Math.max(0, i - 6), i);
      if (baselineSlice.length < 4) continue;

      const maxBaseline = Math.max(...baselineSlice.map((b) => b.bbt!));
      const t1 = validBbtLogs[i];
      const t2 = validBbtLogs[i + 1];
      const t3 = validBbtLogs[i + 2];

      // Ensure readings are reasonably consecutive (within 6 calendar days total)
      if (diffDays(t1.date, t3.date) > 5) continue;

      const allAbove = t1.bbt! > maxBaseline && t2.bbt! > maxBaseline && t3.bbt! > maxBaseline;
      const strongRise =
        t3.bbt! >= maxBaseline + 0.18 ||
        (t2.bbt! >= maxBaseline + 0.20 && t3.bbt! >= maxBaseline + 0.12);

      if (allAbove && strongRise) {
        bbtShiftDate = t1.date;
        bbtCoverline = round2(maxBaseline + 0.05);
        break;
      }
    }
  }

  // Synthesize best ovulation estimate with strict clinical priority
  if (bbtShiftDate) {
    // If LH peak occurred 1-3 days before BBT rise, anchor ovulation to LH peak + 1
    let ovDate = addDays(bbtShiftDate, -1);
    if (lhPeakDate) {
      const d = diffDays(lhPeakDate, bbtShiftDate);
      if (d >= 1 && d <= 4) {
        ovDate = addDays(lhPeakDate, 1);
      }
    }
    return {
      ovulationDate: ovDate,
      ovulationSource: 'confirmed_bbt',
      bbtCoverline,
      bbtShiftDate,
      lhPeakDate,
      mucusPeakDate,
    };
  }

  if (lhPeakDate) {
    return {
      ovulationDate: addDays(lhPeakDate, 1),
      ovulationSource: 'detected_lh',
      lhPeakDate,
      mucusPeakDate,
    };
  }

  if (mucusPeakDate) {
    return {
      ovulationDate: mucusPeakDate,
      ovulationSource: 'mucus_peak',
      mucusPeakDate,
    };
  }

  return { ovulationSource: 'none' };
}

/**
 * Step 2: Full irregular-cycle intelligence analysis & adaptive prediction.
 */
export function analyzeCycles(
  logs: Record<ISODate, DailyLog>,
  settings: UserSettings,
  todayISO: ISODate = getTodayISO()
): { cycles: CycleRecord[]; prediction: CyclePrediction } {
  const cycles = extractCycles(logs, settings.excludedCycleStarts);
  const completedCycles = cycles.filter((c) => typeof c.length === 'number');
  const includedCompleted = completedCycles
    .filter((c) => !c.excludedFromStats && (c.length ?? 0) >= 12 && (c.length ?? 0) <= 120)
    .slice(-12);

  const lengths = includedCompleted.map((c) => c.length!);
  const periodLengths = cycles
    .filter((c) => !c.excludedFromStats)
    .slice(-12)
    .map((c) => c.periodLength);

  // Determine effective luteal length (auto-tuned from confirmed past ovulations if enabled)
  const observedLuteals = completedCycles
    .filter((c) => !c.excludedFromStats && typeof c.lutealLength === 'number' && c.lutealLength >= 9 && c.lutealLength <= 18)
    .map((c) => c.lutealLength!);

  const effectiveLutealLength =
    settings.autoTuneLuteal && observedLuteals.length >= 1
      ? Math.round(median(observedLuteals))
      : clamp(settings.lutealLengthOverride || 14, 10, 17);

  const averageLength =
    lengths.length > 0 ? Math.round((lengths.reduce((a, b) => a + b, 0) / lengths.length) * 10) / 10 : 30;
  const medianLength = lengths.length > 0 ? Math.round(median(lengths) * 10) / 10 : 30;
  const weightedAvg = lengths.length > 0 ? Math.round(weightedAverage(lengths) * 10) / 10 : 30;
  const minLength = lengths.length > 0 ? Math.min(...lengths) : null;
  const maxLength = lengths.length > 0 ? Math.max(...lengths) : null;
  const variabilityRange = minLength !== null && maxLength !== null ? maxLength - minLength : 0;
  const sd = Math.round(stdDev(lengths) * 10) / 10;
  const averagePeriodLength =
    periodLengths.length > 0 ? Math.round(median(periodLengths)) : 5;

  // Classify irregularity using FIGO / ACOG clinical criteria
  let irregularityLevel: IrregularityLevel = 'insufficient_data';
  if (lengths.length >= 2) {
    const hasOutOfRange = lengths.some((l) => l < 21 || l > 35);
    if (variabilityRange >= 12 || sd >= 5.5 || (hasOutOfRange && variabilityRange >= 8)) {
      irregularityLevel = 'irregular';
    } else if (variabilityRange >= 8 || hasOutOfRange || sd >= 3.5) {
      irregularityLevel = 'moderate';
    } else {
      irregularityLevel = 'regular';
    }
  }

  const currentCycle = cycles.length > 0 ? cycles[cycles.length - 1] : null;
  const cycleDay = currentCycle ? diffDays(currentCycle.startDate, todayISO) + 1 : null;

  // Build Adaptive Next Period & Ovulation Prediction
  let nextPeriodWindow: CyclePrediction['nextPeriodWindow'] = null;
  let ovulationStatus: CyclePrediction['ovulationStatus'] = {
    source: 'none',
    label: 'Sin datos suficientes',
    detail: 'Registra tu último periodo o señales de ovulación para activar el reloj de Subtierra.',
  };

  let currentPhase: CyclePhase = 'unknown';
  let fertilityToday: FertilityLevel = 'unknown';

  if (currentCycle && cycleDay !== null && cycleDay >= 1) {
    // Check recent fertile mucus in current cycle (even if not yet peaked/dried up)
    const currentLogs = Object.values(logs)
      .filter((l) => l.date >= currentCycle.startDate && l.date <= todayISO)
      .sort((a, b) => (a.date < b.date ? -1 : 1));

    const activeFertileMucus = currentLogs.filter((l) => hasFertileCervicalSign(l));
    const latestFertileMucus = activeFertileMucus[activeFertileMucus.length - 1];
    const hasRecentFertileMucus =
      !!latestFertileMucus && diffDays(latestFertileMucus.date, todayISO) <= 2;

    const todayLog = logs[todayISO];

    // Calculate predicted next period window
    let minDate: ISODate;
    let centerDate: ISODate;
    let maxDate: ISODate;
    let confidence: PredictionConfidence = 'low';
    let basis = '';

    if (currentCycle.ovulationSource === 'confirmed_bbt' && currentCycle.ovulationDate) {
      // Gold standard: ovulation already confirmed! Next period = Ovulation + Luteal (±1-2d)
      centerDate = addDays(currentCycle.ovulationDate, effectiveLutealLength);
      minDate = addDays(centerDate, -1);
      maxDate = addDays(centerDate, 2);
      confidence = 'high';
      basis = `Basado en ovulación confirmada por temperatura basal + fase lútea (${effectiveLutealLength} días)`;
    } else if (currentCycle.ovulationSource === 'detected_lh' && currentCycle.ovulationDate) {
      centerDate = addDays(currentCycle.ovulationDate, effectiveLutealLength);
      minDate = addDays(centerDate, -2);
      maxDate = addDays(centerDate, 2);
      confidence = 'high';
      basis = `Basado en tu pico de LH + fase lútea (${effectiveLutealLength} días)`;
    } else if (currentCycle.ovulationSource === 'mucus_peak' && currentCycle.ovulationDate) {
      centerDate = addDays(currentCycle.ovulationDate, effectiveLutealLength);
      minDate = addDays(centerDate, -2);
      maxDate = addDays(centerDate, 3);
      confidence = 'medium';
      basis = `Basado en el día pico de moco cervical + fase lútea (${effectiveLutealLength} días)`;
    } else if (lengths.length >= 2) {
      // Adaptive statistical band reflecting real irregularity
      const blendedCenter = Math.round(0.6 * weightedAvg + 0.4 * medianLength);
      const spread = clamp(Math.round(Math.max(sd, variabilityRange / 3.2)), 2, 7);
      centerDate = addDays(currentCycle.startDate, blendedCenter);
      minDate = addDays(centerDate, -spread);
      maxDate = addDays(centerDate, spread);

      // If fertile mucus is active RIGHT NOW, ovulation hasn't finished yet -> push period window forward!
      if (hasRecentFertileMucus && latestFertileMucus) {
        const mucusFloor = addDays(latestFertileMucus.date, Math.max(effectiveLutealLength - 1, 11));
        if (mucusFloor > minDate) {
          minDate = mucusFloor;
          centerDate = addDays(latestFertileMucus.date, effectiveLutealLength + 1);
          maxDate = addDays(centerDate, 3);
          basis = 'Ajustada en vivo por tu moco cervical fértil activo (ovulación en curso)';
          confidence = 'medium';
        }
      }

      if (!basis) {
        confidence =
          irregularityLevel === 'regular' && lengths.length >= 3
            ? 'high'
            : irregularityLevel === 'moderate' || lengths.length >= 3
            ? 'medium'
            : 'low';
        basis =
          irregularityLevel === 'irregular'
            ? `Ventana amplia adaptada a tu historial variable (${minLength}–${maxLength} días). Confirma ovulación con moco, LH o BBT.`
            : `Promedio ponderado de tus últimos ${lengths.length} ciclos (${minLength}–${maxLength} días).`;
      }
    } else if (lengths.length === 1) {
      const baseLen = clamp(lengths[0], 21, 55);
      const halfSpan = settings.irregularProfile === 'long_pcos' || settings.irregularProfile === 'unpredictable_bio' ? 7 : 5;
      centerDate = addDays(currentCycle.startDate, baseLen);
      minDate = addDays(currentCycle.startDate, Math.max(21, Math.min(baseLen - halfSpan, settings.typicalMinDays || 26)));
      maxDate = addDays(currentCycle.startDate, Math.max(baseLen + halfSpan, settings.typicalMaxDays || 40));
      confidence = 'low';
      basis = 'Calibración inicial con 1 ciclo completo + tu rango irregular habitual. Confirma ovulación con moco, LH o BBT.';
    } else {
      // Only 1 ongoing cycle so far -> honor her selected irregular profile & typical min/max!
      const minD = clamp(settings.typicalMinDays || 26, 20, 50);
      const maxD = clamp(Math.max(settings.typicalMaxDays || 42, minD + 6), minD + 4, 75);
      const midD = Math.round((minD + maxD) / 2);
      centerDate = addDays(currentCycle.startDate, midD);
      minDate = addDays(currentCycle.startDate, minD);
      maxDate = addDays(currentCycle.startDate, maxD);
      confidence = 'low';
      basis =
        settings.irregularProfile === 'unpredictable_bio'
          ? `Modo ciclos muy irregulares (${minD}–${maxD}d). Prioriza moco cervical, tiras LH y temperatura basal para detectar cuándo ovulas.`
          : `Ventana inicial basada en tu rango irregular (${minD}–${maxD}d). Añade ciclos pasados o señales de ovulación para afinarla.`;
    }

    const daysUntilMin = diffDays(todayISO, minDate);
    const daysUntilCenter = diffDays(todayISO, centerDate);
    const daysUntilMax = diffDays(todayISO, maxDate);
    const isLate = todayISO > maxDate;
    const lateDays = isLate ? diffDays(maxDate, todayISO) : 0;
    const isTruePostOvulationLate =
      isLate &&
      (currentCycle.ovulationSource === 'confirmed_bbt' ||
        currentCycle.ovulationSource === 'detected_lh');

    nextPeriodWindow = {
      minDate,
      centerDate,
      maxDate,
      daysUntilMin,
      daysUntilCenter,
      daysUntilMax,
      isLate,
      lateDays,
      isTruePostOvulationLate,
      confidence,
      basis,
    };

    // Determine Ovulation & Fertile Window Status (respecting hormonal contraception if active)
    if (settings.contraceptionMode === 'hormonal') {
      ovulationStatus = {
        source: 'none',
        label: 'Método hormonal activo',
        detail:
          'Los anticonceptivos hormonales suelen suprimir o modificar la ovulación natural. Usa la app para registrar sangrados, síntomas y control médico.',
      };
    } else if (currentCycle.ovulationSource === 'confirmed_bbt' && currentCycle.ovulationDate) {
      const ov = currentCycle.ovulationDate;
      ovulationStatus = {
        source: 'confirmed_bbt',
        date: ov,
        windowStart: addDays(ov, -1),
        windowEnd: ov,
        fertileStart: addDays(ov, -5),
        fertileEnd: addDays(ov, 1),
        label: 'Ovulación confirmada (BBT)',
        detail: `Subida térmica sostenida sobre ${currentCycle.bbtCoverline?.toFixed(2)} °C. Ovulación estimada el día ${diffDays(currentCycle.startDate, ov) + 1}.`,
      };
    } else if (currentCycle.ovulationSource === 'detected_lh' && currentCycle.ovulationDate) {
      const ov = currentCycle.ovulationDate;
      ovulationStatus = {
        source: 'detected_lh',
        date: ov,
        windowStart: currentCycle.lhPeakDate || addDays(ov, -1),
        windowEnd: addDays(ov, 1),
        fertileStart: addDays(ov, -4),
        fertileEnd: addDays(ov, 1),
        label: 'Pico de LH detectado',
        detail: `Tu test de ovulación marcó pico; la ovulación suele ocurrir en las 12–36 h siguientes. Continúa midiendo BBT 3 días para confirmarla.`,
      };
    } else if (currentCycle.ovulationSource === 'mucus_peak' && currentCycle.ovulationDate) {
      const ov = currentCycle.ovulationDate;
      ovulationStatus = {
        source: 'mucus_peak',
        date: ov,
        windowStart: addDays(ov, -1),
        windowEnd: addDays(ov, 1),
        fertileStart: addDays(ov, -5),
        fertileEnd: addDays(ov, 2),
        label: 'Pico de moco cervical detectado',
        detail: `Se registró moco fértil seguido de días más secos. Posible ovulación reciente.`,
      };
    } else if (hasRecentFertileMucus && latestFertileMucus) {
      // Live fertile window detected by mucus or slippery/moist sensation!
      const estOv = addDays(latestFertileMucus.date, 1);
      const isPeakSign =
        latestFertileMucus.cervicalMucus === 'egg_white' ||
        latestFertileMucus.vaginalSensation === 'slippery';
      ovulationStatus = {
        source: 'mucus_peak',
        date: estOv,
        windowStart: latestFertileMucus.date,
        windowEnd: addDays(latestFertileMucus.date, 2),
        fertileStart: addDays(latestFertileMucus.date, -3),
        fertileEnd: addDays(latestFertileMucus.date, 3),
        label: isPeakSign
          ? 'Pico fértil activo (Moco / Sensación)'
          : 'Ventana fértil activa (Moco / Sensación)',
        detail: isPeakSign
          ? 'Moco clara de huevo o sensación resbalosa: máxima fertilidad ahora. Si usas tiras LH, es el mejor momento para detectar el pico.'
          : 'Moco acuoso o sensación húmeda registrada: el estrógeno sube y la ventana fértil está abierta.',
      };
    } else {
      // Statistical estimate (wider window for irregular cycles)
      const ovMin = addDays(minDate, -effectiveLutealLength);
      const ovCenter = addDays(centerDate, -effectiveLutealLength);
      const ovMax = addDays(maxDate, -effectiveLutealLength);
      const wideIrregular =
        irregularityLevel === 'irregular' ||
        settings.irregularProfile === 'long_pcos' ||
        settings.irregularProfile === 'unpredictable_bio' ||
        diffDays(ovMin, ovMax) >= 8;

      ovulationStatus = {
        source: 'estimated',
        date: ovCenter,
        windowStart: ovMin,
        windowEnd: ovMax,
        fertileStart: addDays(ovMin, -4),
        fertileEnd: addDays(ovMax, 1),
        label: wideIrregular
          ? 'Zona de observación fértil (ciclo irregular)'
          : 'Ovulación estimada por historial',
        detail: wideIrregular
          ? 'En ciclos irregulares la ovulación puede adelantarse o retrasarse semanas. No te fíes solo del calendario: observa moco cervical, tiras LH o temperatura basal.'
          : 'En ciclos irregulares la fase antes de ovular cambia mucho. Registra moco cervical, test LH o temperatura basal para confirmar el día exacto.',
      };
    }

    // Determine Current Phase & Today's Fertility
    const isBleedingToday =
      isPeriodFlow(todayLog?.flow) ||
      (cycleDay <= averagePeriodLength &&
        currentCycle.bleedingDates.some((bd) => diffDays(bd, todayISO) >= 0 && diffDays(bd, todayISO) <= 1));

    if (isBleedingToday) {
      currentPhase = 'menstrual';
      fertilityToday = 'low';
    } else if (settings.contraceptionMode === 'hormonal') {
      currentPhase = isLate ? 'late' : 'follicular';
      fertilityToday = 'low';
    } else if (todayLog?.ovulationTest === 'peak' || todayLog?.ovulationTest === 'positive') {
      currentPhase = 'ovulation';
      fertilityToday = 'peak';
    } else if (todayLog?.cervicalMucus === 'egg_white' || todayLog?.vaginalSensation === 'slippery') {
      currentPhase = 'ovulation';
      fertilityToday = 'peak';
    } else if (todayLog?.cervicalMucus === 'watery' || todayLog?.vaginalSensation === 'moist') {
      currentPhase = 'fertile';
      fertilityToday = 'high';
    } else if (
      ovulationStatus.windowStart &&
      ovulationStatus.windowEnd &&
      isBetweenISO(todayISO, ovulationStatus.windowStart, ovulationStatus.windowEnd) &&
      ovulationStatus.source !== 'confirmed_bbt'
    ) {
      currentPhase = 'ovulation';
      fertilityToday = ovulationStatus.source === 'detected_lh' ? 'peak' : 'high';
    } else if (
      ovulationStatus.fertileStart &&
      ovulationStatus.fertileEnd &&
      isBetweenISO(todayISO, ovulationStatus.fertileStart, ovulationStatus.fertileEnd) &&
      !(ovulationStatus.source === 'confirmed_bbt' && ovulationStatus.date && todayISO > addDays(ovulationStatus.date, 1))
    ) {
      currentPhase = 'fertile';
      fertilityToday = ovulationStatus.source === 'estimated' ? 'medium' : 'high';
    } else if (isLate) {
      currentPhase = 'late';
      // In irregular cycles, a "late" cycle without confirmed ovulation could still ovulate late!
      fertilityToday = currentCycle.ovulationSource === 'confirmed_bbt' ? 'low' : 'medium';
    } else if (ovulationStatus.date && todayISO > addDays(ovulationStatus.date, 1)) {
      currentPhase = 'luteal';
      fertilityToday =
        currentCycle.ovulationSource === 'confirmed_bbt' || currentCycle.ovulationSource === 'detected_lh'
          ? 'low'
          : 'low';
    } else {
      currentPhase = 'follicular';
      fertilityToday = 'low';
    }
  }

  // Build Clinical Irregularity Alerts (Apple Health / Clue inspired)
  const alerts = buildIrregularityAlerts(
    cycles,
    includedCompleted,
    currentCycle,
    cycleDay,
    variabilityRange,
    effectiveLutealLength
  );

  // Build Symptom-to-Phase correlations
  const symptomCorrelations = buildSymptomCorrelations(logs, cycles, effectiveLutealLength);

  // Detect PCOS / Irregular double-LH attempt (LH surge without subsequent BBT shift)
  let lhRetryNotice: string | null = null;
  if (
    currentCycle &&
    settings.contraceptionMode !== 'hormonal' &&
    currentCycle.lhPeakDate &&
    currentCycle.ovulationSource !== 'confirmed_bbt'
  ) {
    const daysSinceLh = diffDays(currentCycle.lhPeakDate, todayISO);
    const bbtAfterLh = Object.values(logs).filter(
      (l) =>
        l.date > currentCycle.lhPeakDate! &&
        l.date <= todayISO &&
        typeof l.bbt === 'number' &&
        !l.bbtDisturbed
    );
    const hasPcos = (settings.irregularCauses || []).includes('pcos');

    if (daysSinceLh >= 5 && bbtAfterLh.length >= 3) {
      lhRetryNotice = `Detectamos un pico LH hace ${daysSinceLh} días sin subida sostenida de temperatura basal posterior. En ciclos irregulares o SOP el cuerpo a veces intenta ovular y vuelve a intentarlo días después: sigue observando moco/sensación fértil.`;
    } else if (hasPcos && daysSinceLh >= 18) {
      lhRetryNotice = `Pasaron ${daysSinceLh} días desde tu pico LH sin inicio de periodo. En SOP pueden ocurrir picos de LH sin ovulación efectiva; considera descartar embarazo o seguir vigilando señales fértiles.`;
    }
  }

  // Match Personal Body Signature clues (last 3 days)
  const personalSignatureClues = detectPersonalSignatureClues(logs, settings, todayISO);

  // Compute Live 0–100 Precision Meter & Single Best Action Today
  const precisionMeter = computePrecisionMeter(
    logs,
    settings,
    currentCycle,
    includedCompleted.length,
    ovulationStatus.source,
    todayISO
  );

  return {
    cycles,
    prediction: {
      currentCycle,
      cycleDay,
      currentPhase,
      fertilityToday,
      ovulationStatus,
      nextPeriodWindow,
      stats: {
        totalCompletedCycles: completedCycles.length,
        includedCompletedCycles: includedCompleted.length,
        averageLength,
        medianLength,
        weightedAverageLength: weightedAvg,
        minLength,
        maxLength,
        variabilityRange,
        stdDev: sd,
        averagePeriodLength,
        effectiveLutealLength,
        irregularityLevel,
      },
      alerts,
      lhRetryNotice,
      personalSignatureClues,
      precisionMeter,
      symptomCorrelations,
    },
  };
}

function detectPersonalSignatureClues(
  logs: Record<ISODate, DailyLog>,
  settings: UserSettings,
  todayISO: ISODate
): CyclePrediction['personalSignatureClues'] {
  const clues: CyclePrediction['personalSignatureClues'] = [];
  const recentLogs = [todayISO, addDays(todayISO, -1), addDays(todayISO, -2)]
    .map((d) => logs[d])
    .filter(Boolean) as DailyLog[];

  if (recentLogs.length === 0) return clues;

  const recentTags = new Set<string>();
  let hasHighLibido = false;
  let hasSpotting = false;
  for (const l of recentLogs) {
    (l.symptoms || []).forEach((s) => recentTags.add(s));
    (l.moods || []).forEach((m) => recentTags.add(m));
    if (l.intimacy === 'high_libido') hasHighLibido = true;
    if (l.flow === 'spotting') hasSpotting = true;
  }

  const ovMap: Record<string, string> = {
    ovulation_pain: 'Dolor ovulatorio lateral',
    high_libido: 'Subida de libido',
    spotting_ov: 'Manchado leve',
    tender_breasts: 'Sensibilidad mamaria',
    bloating: 'Hinchazón leve',
  };

  for (const sign of settings.personalOvulationSigns || []) {
    const matched =
      (sign === 'high_libido' && hasHighLibido) ||
      (sign === 'spotting_ov' && hasSpotting) ||
      recentTags.has(sign);
    if (matched) {
      clues.push({
        type: 'ovulation',
        label: ovMap[sign] || sign,
        message: `Coincide con tu firma personal pre-ovulatoria (${ovMap[sign] || sign}). Observa moco o realiza tira LH.`,
      });
      break;
    }
  }

  const pmsMap: Record<string, string> = {
    tender_breasts: 'Sensibilidad mamaria',
    acne: 'Acné / piel grasa',
    cravings: 'Antojos',
    bloating: 'Hinchazón',
    headache: 'Dolor de cabeza / migraña',
    sensitive: 'Sensibilidad emocional',
    lower_back: 'Dolor lumbar',
    fatigue: 'Fatiga',
  };

  const matchedPms = (settings.personalPmsSigns || []).filter((s) => recentTags.has(s));
  if (matchedPms.length > 0) {
    const names = matchedPms.slice(0, 2).map((s) => pmsMap[s] || s).join(' y ');
    clues.push({
      type: 'pms',
      label: names,
      message: `Coincide con tu firma personal de fase lútea (${names}): señal de progesterona o cercanía del periodo.`,
    });
  }

  return clues;
}

function computePrecisionMeter(
  logs: Record<ISODate, DailyLog>,
  settings: UserSettings,
  currentCycle: CycleRecord | null,
  completedCount: number,
  ovSource: OvulationSource,
  todayISO: ISODate
): CyclePrediction['precisionMeter'] {
  const hasHistory = completedCount >= 3;
  const historyPts = Math.min(30, completedCount * 10);

  const hasProfile =
    settings.onboardingDone &&
    ((settings.personalOvulationSigns?.length || 0) > 0 ||
      (settings.personalPmsSigns?.length || 0) > 0);
  const profilePts = hasProfile ? 15 : 5;

  // Check if cervical mucus or vaginal sensation was logged in the last 3 days
  const recentCervicalLogged = [0, -1, -2].some((off) => {
    const l = logs[addDays(todayISO, off)];
    return (
      l &&
      ((l.cervicalMucus && l.cervicalMucus !== 'none') ||
        (l.vaginalSensation && l.vaginalSensation !== 'none'))
    );
  });
  const cervicalPts = recentCervicalLogged ? 20 : 0;

  const hasLhOrMucusPeak =
    ovSource === 'detected_lh' || ovSource === 'mucus_peak' || ovSource === 'confirmed_bbt';
  const lhPts = hasLhOrMucusPeak ? 15 : 0;

  const hasBbtConfirmed = ovSource === 'confirmed_bbt';
  const bbtPts = hasBbtConfirmed ? 20 : 0;

  const score = Math.min(100, historyPts + profilePts + cervicalPts + lhPts + bbtPts);

  let levelLabel = 'Inicial';
  if (score >= 85) levelLabel = 'Máxima precisión';
  else if (score >= 65) levelLabel = 'Alta precisión';
  else if (score >= 45) levelLabel = 'Precisión media';

  let nextBestAction = 'Registra tu último periodo y fechas pasadas en Ajustes para calibrar tu historial.';
  if (!currentCycle) {
    nextBestAction = 'Registra la fecha de tu último periodo para encender el reloj lunar.';
  } else if (settings.contraceptionMode === 'hormonal') {
    nextBestAction = 'Continúa registrando sangrados y síntomas para llevar un control completo.';
  } else if (hasBbtConfirmed) {
    nextBestAction = '¡Ovulación confirmada este ciclo! Tu ventana del próximo periodo está en máxima precisión.';
  } else if (!recentCervicalLogged) {
    nextBestAction = 'Haz el check-in rápido de sensación y moco cervical hoy (10 seg · +20% precisión).';
  } else if (ovSource === 'detected_lh') {
    nextBestAction = 'Pico LH registrado: mide tu temperatura basal los próximos 3 días al despertar para confirmar ovulación.';
  } else if (completedCount < 3) {
    nextBestAction = 'Añade 2 o 3 periodos pasados en Ajustes → Calibración para afinar tu rango irregular (+20%).';
  } else if (settings.trackingDepth === 'symptothermal_bbt') {
    nextBestAction = 'Continúa midiendo tu temperatura basal al despertar para detectar la subida térmica y coverline.';
  } else {
    nextBestAction = 'Si notas moco acuoso o sensación resbalosa, una tira LH confirmará el pico 12–36 h antes de ovular.';
  }

  return {
    score,
    levelLabel,
    nextBestAction,
    factors: [
      { label: `Historial (${completedCount}/3+ ciclos)`, done: hasHistory, boost: '+30%' },
      { label: 'Perfil y firma corporal', done: hasProfile, boost: '+15%' },
      { label: 'Moco / sensación reciente', done: recentCervicalLogged, boost: '+20%' },
      { label: 'Señal ovulatoria (LH/Moco)', done: hasLhOrMucusPeak, boost: '+15%' },
      { label: 'Confirmación térmica (BBT)', done: hasBbtConfirmed, boost: '+20%' },
    ],
  };
}

function buildIrregularityAlerts(
  allCycles: CycleRecord[],
  includedCompleted: CycleRecord[],
  currentCycle: CycleRecord | null,
  cycleDay: number | null,
  variabilityRange: number,
  effectiveLutealLength: number
): IrregularityAlert[] {
  const alerts: IrregularityAlert[] = [];

  if (includedCompleted.length >= 2 && variabilityRange >= 9) {
    alerts.push({
      id: 'high_variability',
      severity: variabilityRange >= 15 ? 'attention' : 'notice',
      title: `Alta variabilidad entre ciclos (${variabilityRange} días)`,
      description: `Tus ciclos han variado ${variabilityRange} días entre el más corto y el más largo. Por eso la app muestra ventanas probables en lugar de una fecha rígida.`,
      clinicalNote: 'Variación > 7–9 días según guías FIGO; útil comentar en revisión ginecológica si es persistente.',
    });
  }

  const longCycles = includedCompleted.filter((c) => (c.length ?? 0) > 35);
  if (longCycles.length >= 2 || (cycleDay !== null && cycleDay > 38)) {
    alerts.push({
      id: 'long_cycles',
      severity: (cycleDay !== null && cycleDay >= 60) || longCycles.length >= 3 ? 'attention' : 'notice',
      title: 'Ciclos prolongados (> 35 días)',
      description:
        cycleDay !== null && cycleDay > 38
          ? `El ciclo actual lleva ${cycleDay} días. Los ciclos largos suelen ocurrir por ovulación tardía (estrés, SOP, cambios hormonales o tiroides).`
          : `Se han registrado ${longCycles.length} ciclos de más de 35 días. Registrar moco cervical o test LH ayuda a detectar cuándo ovulas realmente.`,
      clinicalNote: 'Oligomenorrea / ciclos > 35 días. Lleva el reporte de esta app a tu ginecóloga/o para evaluación.',
    });
  }

  const shortCycles = includedCompleted.filter((c) => (c.length ?? 0) < 21);
  if (shortCycles.length >= 1) {
    alerts.push({
      id: 'short_cycles',
      severity: shortCycles.length >= 2 ? 'attention' : 'notice',
      title: 'Ciclos cortos (< 21 días)',
      description: `Se detectó ${shortCycles.length === 1 ? '1 ciclo' : `${shortCycles.length} ciclos`} de menos de 21 días.`,
      clinicalNote: 'Ciclos menores a 21 días (polimenorrea) ameritan comentario médico si se repiten.',
    });
  }

  const prolongedBleeding = allCycles.filter((c) => c.periodLength > 7);
  if (prolongedBleeding.length >= 1) {
    alerts.push({
      id: 'prolonged_bleeding',
      severity: 'attention',
      title: 'Sangrado menstrual prolongado (> 7 días)',
      description: `Se registró sangrado continuo por más de 7 días en ${prolongedBleeding.length} ciclo(s). Vigila cansancio o niveles de hierro.`,
      clinicalNote: 'Sangrado > 7 días (menorragia/sangrado prolongado).',
    });
  }

  const recentSpottingCycles = allCycles.slice(-4).filter((c) => c.spottingDates.length >= 2);
  if (recentSpottingCycles.length >= 2) {
    alerts.push({
      id: 'intermenstrual_spotting',
      severity: 'info',
      title: 'Manchado intermenstrual recurrente',
      description: 'Se ha registrado manchado fuera del periodo en varios ciclos recientes. La app NO lo cuenta como nuevo ciclo para proteger tus métricas.',
      clinicalNote: 'Manchado entre periodos: puede ser ovulatorio o requerir chequeo hormonal/cervical.',
    });
  }

  const shortLuteal = allCycles.filter((c) => typeof c.lutealLength === 'number' && c.lutealLength < 10);
  if (shortLuteal.length >= 1) {
    alerts.push({
      id: 'short_luteal',
      severity: 'notice',
      title: `Fase lútea corta detectada (< 10 días)`,
      description: `En ${shortLuteal.length} ciclo(s) con ovulación registrada, el periodo llegó antes de 10 días tras ovular (promedio actual: ${effectiveLutealLength}d).`,
      clinicalNote: 'Dato de alto valor para consulta ginecológica (evaluación de progesterona en fase lútea).',
    });
  }

  if (currentCycle && cycleDay !== null && cycleDay >= 90) {
    alerts.push({
      id: 'amenorrhea_watch',
      severity: 'attention',
      title: 'Ausencia prolongada de periodo (90+ días)',
      description: 'Han pasado 90 días o más desde el último sangrado registrado. Es muy recomendable consultar con un profesional de salud.',
      clinicalNote: 'Ausencia menstrual >= 90 días (amenorrea secundaria) o descartar embarazo.',
    });
  }

  return alerts;
}

function buildSymptomCorrelations(
  logs: Record<ISODate, DailyLog>,
  cycles: CycleRecord[],
  effectiveLutealLength: number
): CyclePrediction['symptomCorrelations'] {
  if (cycles.length === 0) return [];

  const counts: Record<string, Record<CyclePhase, number>> = {};

  for (const log of Object.values(logs)) {
    const items = [...(log.symptoms || []), ...(log.moods || [])];
    if (items.length === 0) continue;

    // Locate which cycle this log falls into
    let owner: CycleRecord | undefined;
    for (let i = cycles.length - 1; i >= 0; i--) {
      if (log.date >= cycles[i].startDate && (!cycles[i].endDate || log.date <= cycles[i].endDate!)) {
        owner = cycles[i];
        break;
      }
    }
    if (!owner) continue;

    const phase = classifyHistoricalDayPhase(log.date, owner, log, effectiveLutealLength);
    for (const id of items) {
      if (!counts[id]) {
        counts[id] = {
          menstrual: 0,
          follicular: 0,
          fertile: 0,
          ovulation: 0,
          luteal: 0,
          late: 0,
          unknown: 0,
        };
      }
      counts[id][phase] = (counts[id][phase] || 0) + 1;
    }
  }

  return Object.entries(counts)
    .map(([symptomId, phaseMap]) => {
      const total = Object.values(phaseMap).reduce((a, b) => a + b, 0);
      let topPhase: CyclePhase = 'unknown';
      let topCount = 0;
      (Object.entries(phaseMap) as Array<[CyclePhase, number]>).forEach(([ph, c]) => {
        if (c > topCount && ph !== 'unknown') {
          topCount = c;
          topPhase = ph;
        }
      });
      return {
        symptomId,
        count: total,
        topPhase,
        percentageInTopPhase: total > 0 ? Math.round((topCount / total) * 100) : 0,
      };
    })
    .filter((item) => item.count >= 2)
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
}

function classifyHistoricalDayPhase(
  date: ISODate,
  cycle: CycleRecord,
  log: DailyLog | undefined,
  effectiveLutealLength: number
): CyclePhase {
  if (isPeriodFlow(log?.flow)) return 'menstrual';
  const dayNum = diffDays(cycle.startDate, date) + 1;
  if (dayNum <= cycle.periodLength && cycle.bleedingDates.includes(date)) return 'menstrual';

  const ovDate =
    cycle.ovulationDate ||
    (cycle.endDate ? addDays(cycle.endDate, -(effectiveLutealLength - 1)) : undefined);

  if (ovDate) {
    if (date === ovDate) return 'ovulation';
    if (isBetweenISO(date, addDays(ovDate, -5), addDays(ovDate, 1))) return 'fertile';
    if (date > addDays(ovDate, 1)) return 'luteal';
  }
  return 'follicular';
}

/**
 * Step 3: Get complete visual & clinical status for ANY calendar date (past, present, or projected future).
 */
export function getDaySummary(
  date: ISODate,
  logs: Record<ISODate, DailyLog>,
  cycles: CycleRecord[],
  prediction: CyclePrediction
): DaySummaryInfo {
  const log = logs[date];
  const isPeriodConfirmed = isPeriodFlow(log?.flow);
  const isSpotting = log?.flow === 'spotting';

  // Find historical or current cycle covering this date
  let owner: CycleRecord | undefined;
  for (let i = cycles.length - 1; i >= 0; i--) {
    const c = cycles[i];
    if (date >= c.startDate && (!c.endDate || date <= c.endDate)) {
      owner = c;
      break;
    }
  }

  let cycleDay: number | null = owner ? diffDays(owner.startDate, date) + 1 : null;
  let phase: CyclePhase = 'unknown';
  let isPeriodPredicted = false;
  let isPeriodPredictedCenter = false;
  let isFertile = false;
  let isOvulation = false;
  let ovulationConfirmed = false;

  const luteal = prediction.stats.effectiveLutealLength;
  const avgPeriod = prediction.stats.averagePeriodLength;
  const estCycleLen = Math.round(prediction.stats.weightedAverageLength || 30);

  if (owner) {
    const isCurrent = owner.id === prediction.currentCycle?.id;

    if (!isCurrent) {
      // Past completed cycle
      phase = classifyHistoricalDayPhase(date, owner, log, luteal);
      const ovDate = owner.ovulationDate || (owner.endDate ? addDays(owner.endDate, -(luteal - 1)) : undefined);
      if (ovDate) {
        isOvulation = date === ovDate;
        ovulationConfirmed = owner.ovulationSource === 'confirmed_bbt' || owner.ovulationSource === 'detected_lh';
        isFertile = !isPeriodConfirmed && isBetweenISO(date, addDays(ovDate, -5), addDays(ovDate, 1));
      }
    } else {
      // Ongoing cycle + Future projection beyond next predicted start
      const np = prediction.nextPeriodWindow;
      const ov = prediction.ovulationStatus;

      if (np && date >= np.minDate) {
        // Check if inside the upcoming predicted window (cycle +1) or future projected cycle (+2)
        const periodBandEnd = addDays(np.maxDate, Math.max(avgPeriod - 1, 2));
        const centerBandEnd = addDays(np.centerDate, avgPeriod - 1);

        if (isBetweenISO(date, np.minDate, periodBandEnd) && !isPeriodConfirmed) {
          isPeriodPredicted = true;
          isPeriodPredictedCenter = isBetweenISO(date, np.centerDate, centerBandEnd);
          phase = 'menstrual';
          if (date >= np.centerDate) {
            cycleDay = diffDays(np.centerDate, date) + 1;
          }
        } else if (date > periodBandEnd) {
          // Project up to 3 future cycles ahead softly on calendar
          const daysAfterCenter = diffDays(np.centerDate, date);
          const futureCycleIdx = Math.floor(daysAfterCenter / Math.max(21, estCycleLen));
          const futureStart = addDays(np.centerDate, futureCycleIdx * Math.max(21, estCycleLen));
          const dayInFuture = diffDays(futureStart, date) + 1;
          cycleDay = dayInFuture;

          const spread = prediction.stats.irregularityLevel === 'irregular' ? 3 : 1;
          if (dayInFuture <= avgPeriod + spread) {
            isPeriodPredicted = true;
            isPeriodPredictedCenter = dayInFuture <= avgPeriod;
            phase = 'menstrual';
          } else {
            const futOvDay = Math.max(avgPeriod + 3, Math.max(21, estCycleLen) - luteal);
            if (dayInFuture === futOvDay) {
              isOvulation = true;
              isFertile = true;
              phase = 'ovulation';
            } else if (dayInFuture >= futOvDay - 4 && dayInFuture <= futOvDay + 1) {
              isFertile = true;
              phase = 'fertile';
            } else if (dayInFuture > futOvDay + 1) {
              phase = 'luteal';
            } else {
              phase = 'follicular';
            }
          }
        }
      }

      // If still in current ongoing cycle (before next predicted window)
      if (!isPeriodPredicted && phase === 'unknown') {
        if (isPeriodConfirmed) {
          phase = 'menstrual';
        } else if (ov.date && date === ov.date) {
          isOvulation = true;
          isFertile = true;
          ovulationConfirmed = ov.source === 'confirmed_bbt' || ov.source === 'detected_lh';
          phase = 'ovulation';
        } else if (ov.windowStart && ov.windowEnd && isBetweenISO(date, ov.windowStart, ov.windowEnd)) {
          isOvulation = ov.source !== 'estimated' || date === ov.date;
          isFertile = true;
          ovulationConfirmed = ov.source === 'confirmed_bbt' || ov.source === 'detected_lh';
          phase = isOvulation ? 'ovulation' : 'fertile';
        } else if (ov.fertileStart && ov.fertileEnd && isBetweenISO(date, ov.fertileStart, ov.fertileEnd)) {
          isFertile = true;
          phase = 'fertile';
        } else if (ov.date && date > addDays(ov.date, 1)) {
          phase = 'luteal';
        } else {
          phase = 'follicular';
        }
      }

      // Live biomarker override on any specific logged day
      if (
        !isPeriodConfirmed &&
        (log?.cervicalMucus === 'egg_white' ||
          log?.vaginalSensation === 'slippery' ||
          log?.ovulationTest === 'peak' ||
          log?.ovulationTest === 'positive')
      ) {
        isFertile = true;
        isOvulation = true;
        ovulationConfirmed = log.ovulationTest === 'peak' || log.ovulationTest === 'positive' || ovulationConfirmed;
        phase = 'ovulation';
      } else if (
        !isPeriodConfirmed &&
        (log?.cervicalMucus === 'watery' || log?.vaginalSensation === 'moist')
      ) {
        isFertile = true;
        if (phase === 'follicular') phase = 'fertile';
      }
    }
  }

  return {
    date,
    cycleDay,
    phase,
    isPeriodConfirmed,
    isSpotting,
    isPeriodPredicted,
    isPeriodPredictedCenter,
    isFertile,
    isOvulation,
    ovulationConfirmed,
    log,
  };
}
