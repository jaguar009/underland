import React from 'react';
import { CyclePrediction, UserSettings } from '../types/cycle';
import { diffDays, formatDateRange } from '../utils/dateUtils';
import { PHASE_INFO } from '../data/catalogs';

interface PocketWatchDialProps {
  prediction: CyclePrediction;
  settings: UserSettings;
  onCenterAction: () => void;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  const safeEnd = Math.min(startAngle + 358, Math.max(startAngle + 1.5, endAngle));
  const start = polarToCartesian(cx, cy, r, safeEnd);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = safeEnd - startAngle <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}

export const PocketWatchDial: React.FC<PocketWatchDialProps> = ({
  prediction,
  settings,
  onCenterAction,
}) => {
  const cx = 160;
  const cy = 176;
  const ringR = 114;

  const { currentCycle, cycleDay, currentPhase, nextPeriodWindow, ovulationStatus, stats } = prediction;
  const phaseInfo = PHASE_INFO[currentPhase];

  // Dynamic adaptive dial span: expands seamlessly if an irregular cycle runs 40, 55, 70+ days!
  const estUpperLen =
    currentCycle && nextPeriodWindow
      ? Math.max(diffDays(currentCycle.startDate, nextPeriodWindow.maxDate), 24)
      : Math.max(Math.round(stats.weightedAverageLength || 30), 28);

  const dialTotalDays = Math.max(estUpperLen + 2, (cycleDay || 1) + 2, 28);

  const dayToDeg = (day1Based: number) => ((Math.max(1, day1Based) - 1) / dialTotalDays) * 360;

  // Compute segment arcs for current ongoing cycle
  const bleedDays = currentCycle ? Math.max(1, currentCycle.periodLength) : 0;
  const bleedEndDeg = dayToDeg(bleedDays + 1);

  let fertileStartDeg: number | null = null;
  let fertileEndDeg: number | null = null;
  let ovDeg: number | null = null;

  if (currentCycle && ovulationStatus.fertileStart && ovulationStatus.fertileEnd) {
    const fStartDay = Math.max(1, diffDays(currentCycle.startDate, ovulationStatus.fertileStart) + 1);
    const fEndDay = Math.max(fStartDay + 1, diffDays(currentCycle.startDate, ovulationStatus.fertileEnd) + 2);
    fertileStartDeg = dayToDeg(fStartDay);
    fertileEndDeg = dayToDeg(Math.min(fEndDay, dialTotalDays));
  }
  if (currentCycle && ovulationStatus.date) {
    const ovDay = diffDays(currentCycle.startDate, ovulationStatus.date) + 1;
    if (ovDay >= 1 && ovDay <= dialTotalDays) {
      ovDeg = dayToDeg(ovDay + 0.5);
    }
  }

  let predWinStartDeg: number | null = null;
  let predWinEndDeg: number | null = null;
  if (currentCycle && nextPeriodWindow && !nextPeriodWindow.isLate) {
    const pMinDay = diffDays(currentCycle.startDate, nextPeriodWindow.minDate) + 1;
    const pMaxDay = diffDays(currentCycle.startDate, nextPeriodWindow.maxDate) + 2;
    if (pMinDay > 1 && pMinDay < dialTotalDays) {
      predWinStartDeg = dayToDeg(pMinDay);
      predWinEndDeg = dayToDeg(Math.min(pMaxDay, dialTotalDays));
    }
  }

  const todayAngle = cycleDay ? dayToDeg(cycleDay + 0.35) : 0;
  const todayDot = polarToCartesian(cx, cy, ringR, todayAngle);
  const handTip = polarToCartesian(cx, cy, ringR - 20, todayAngle);

  const isOvConfirmed =
    ovulationStatus.source === 'confirmed_bbt' || ovulationStatus.source === 'detected_lh';

  // Primary countdown headline inside watch
  let subline = 'Registra tu último periodo para comenzar';
  if (nextPeriodWindow) {
    if (currentPhase === 'menstrual') {
      subline = `Día ${cycleDay} de sangrado · ${phaseInfo.wonderlandChapter}`;
    } else if (nextPeriodWindow.isLate) {
      subline = `+${nextPeriodWindow.lateDays}d sobre tu ventana · el reloj espera`;
    } else if (nextPeriodWindow.daysUntilMin <= 0 && nextPeriodWindow.daysUntilMax >= 0) {
      subline = `En ventana probable de periodo`;
    } else {
      subline = `Próximo: ${formatDateRange(nextPeriodWindow.minDate, nextPeriodWindow.maxDate)}`;
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
      <svg
        viewBox="0 0 320 332"
        style={{ width: '100%', maxWidth: 318, height: 'auto', overflow: 'visible' }}
        role="img"
        aria-label={cycleDay ? `Reloj del ciclo: Día ${cycleDay}, ${phaseInfo.name}` : 'Reloj del ciclo sin datos'}
      >
        <defs>
          <radialGradient id="watchFaceGrad" cx="50%" cy="46%" r="54%">
            <stop offset="0%" stopColor="#1A1727" />
            <stop offset="68%" stopColor="#0E0D15" />
            <stop offset="100%" stopColor="#08070C" />
          </radialGradient>
          <linearGradient id="brassRim" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F0D49B" />
            <stop offset="50%" stopColor="#C49A56" />
            <stop offset="100%" stopColor="#8A642E" />
          </linearGradient>
          <linearGradient id="crimsonArc" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E33B57" />
            <stop offset="100%" stopColor="#9E1630" />
          </linearGradient>
          <linearGradient id="cheshireArc" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7DE2E5" />
            <stop offset="100%" stopColor="#3B9398" />
          </linearGradient>
          <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* White Rabbit Pocket Watch Bow Loop & Antique Crown */}
        <circle cx={cx} cy="22" r="15" fill="none" stroke="url(#brassRim)" strokeWidth="4.2" />
        <circle cx={cx} cy="22" r="11" fill="none" stroke="#08070C" strokeWidth="1.2" />
        <rect x={cx - 11} y="32" width="22" height="14" rx="3.5" fill="url(#brassRim)" />
        <line x1={cx - 7} y1="35" x2={cx - 7} y2="43" stroke="#5A3F1B" strokeWidth="1.2" />
        <line x1={cx} y1="34" x2={cx} y2="44" stroke="#5A3F1B" strokeWidth="1.2" />
        <line x1={cx + 7} y1="35" x2={cx + 7} y2="43" stroke="#5A3F1B" strokeWidth="1.2" />

        {/* Subtle outer aura matching current phase */}
        <circle
          cx={cx}
          cy={cy}
          r="142"
          fill="none"
          stroke={
            currentPhase === 'menstrual'
              ? '#E33B57'
              : currentPhase === 'fertile'
              ? '#5CC2C6'
              : currentPhase === 'ovulation'
              ? '#D9B26F'
              : currentPhase === 'late'
              ? '#DF8E4F'
              : '#A678B5'
          }
          strokeOpacity="0.14"
          strokeWidth="12"
        />

        {/* Watch Case Outer Brass Bezel */}
        <circle cx={cx} cy={cy} r="136" fill="url(#watchFaceGrad)" stroke="url(#brassRim)" strokeWidth="2.8" />
        <circle cx={cx} cy={cy} r="129" fill="none" stroke="#F2EAD8" strokeOpacity="0.13" strokeWidth="1" />

        {/* 24 Antique Watch Ticks */}
        {Array.from({ length: 24 }).map((_, i) => {
          const deg = i * 15;
          const isMajor = i % 6 === 0;
          const p1 = polarToCartesian(cx, cy, isMajor ? 123 : 125.5, deg);
          const p2 = polarToCartesian(cx, cy, 129.5, deg);
          return (
            <line
              key={i}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={isMajor ? '#D9B26F' : '#F2EAD8'}
              strokeOpacity={isMajor ? 0.72 : 0.22}
              strokeWidth={isMajor ? 1.8 : 1}
            />
          );
        })}

        {/* Subtle Engraved Roman Cardinal Numerals (XII, III, VI, IX) */}
        {[
          { label: 'XII', x: cx, y: cy - 139.5 },
          { label: 'III', x: cx + 146, y: cy + 3 },
          { label: 'VI', x: cx, y: cy + 148 },
          { label: 'IX', x: cx - 146, y: cy + 3 },
        ].map((rn) => (
          <text
            key={rn.label}
            x={rn.x}
            y={rn.y}
            textAnchor="middle"
            fill="#D9B26F"
            fillOpacity="0.48"
            fontSize="8.5"
            fontFamily="Cinzel, Georgia, serif"
            letterSpacing="1"
          >
            {rn.label}
          </text>
        ))}

        {/* Base Track Ring */}
        <circle cx={cx} cy={cy} r={ringR} fill="none" stroke="rgba(242, 234, 216, 0.08)" strokeWidth="10" />

        {/* Cycle Arc 1: Confirmed Menstrual Bleeding (Crimson Painted Roses) */}
        {currentCycle && bleedDays > 0 && (
          <path
            d={describeArc(cx, cy, ringR, 0, bleedEndDeg)}
            fill="none"
            stroke="url(#crimsonArc)"
            strokeWidth="10"
            strokeLinecap="round"
            filter="url(#softGlow)"
          />
        )}

        {/* Cycle Arc 2: Fertile Window (Cheshire Teal Mist) */}
        {fertileStartDeg !== null && fertileEndDeg !== null && (
          <path
            d={describeArc(cx, cy, ringR, fertileStartDeg, fertileEndDeg)}
            fill="none"
            stroke="url(#cheshireArc)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeOpacity={ovulationStatus.source === 'estimated' ? 0.62 : 0.92}
            strokeDasharray={ovulationStatus.source === 'estimated' ? '5 4' : undefined}
          />
        )}

        {/* Cycle Arc 3: Predicted Next Period Window (Fuzzy Honest Range for Irregularity!) */}
        {predWinStartDeg !== null && predWinEndDeg !== null && (
          <path
            d={describeArc(cx, cy, ringR, predWinStartDeg, predWinEndDeg)}
            fill="none"
            stroke="#E33B57"
            strokeOpacity="0.65"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray="4 5"
          />
        )}

        {/* Ovulation Star / Absolem Halo Node on Ring */}
        {ovDeg !== null && (() => {
          const ovPt = polarToCartesian(cx, cy, ringR, ovDeg);
          return (
            <g filter="url(#softGlow)">
              <circle
                cx={ovPt.x}
                cy={ovPt.y}
                r={isOvConfirmed ? 8.5 : 7}
                fill="#0D0C13"
                stroke="#D9B26F"
                strokeWidth={isOvConfirmed ? 2.4 : 1.6}
                strokeDasharray={isOvConfirmed ? undefined : '2.5 2'}
              />
              <circle cx={ovPt.x} cy={ovPt.y} r="3.2" fill="#D9B26F" />
            </g>
          );
        })()}

        {/* Subtle Inner Keyhole Watermark */}
        <path
          d={`M ${cx} ${cy - 68} A 34 34 0 1 1 ${cx - 21} ${cy - 9} L ${cx - 34} ${cy + 72} L ${cx + 34} ${cy + 72} L ${cx + 21} ${cy - 9} A 34 34 0 0 1 ${cx} ${cy - 68} Z`}
          fill="rgba(217, 178, 111, 0.035)"
          stroke="rgba(217, 178, 111, 0.14)"
          strokeWidth="1"
        />

        {/* Delicate Clock Hand pointing to Today */}
        {cycleDay && (
          <g>
            <line
              x1={cx}
              y1={cy}
              x2={handTip.x}
              y2={handTip.y}
              stroke="#D9B26F"
              strokeOpacity="0.28"
              strokeWidth="1.4"
              strokeDasharray="2 3"
            />
            <circle
              cx={todayDot.x}
              cy={todayDot.y}
              r="7.5"
              fill="#F2EAD8"
              stroke="#07070A"
              strokeWidth="2.5"
              filter="url(#softGlow)"
            />
          </g>
        )}

        {/* Center Text Readout inside the Pocket Watch */}
        <g onClick={onCenterAction} style={{ cursor: 'pointer' }}>
          <text
            x={cx}
            y={cy - 40}
            textAnchor="middle"
            fill="#D9B26F"
            fontSize="9.5"
            fontFamily="Cinzel, Georgia, serif"
            letterSpacing="2"
          >
            {settings.discreetMode ? 'RELOJ LUNAR' : phaseInfo.name.toUpperCase()}
          </text>

          <text
            x={cx}
            y={cy + 8}
            textAnchor="middle"
            fill="#F2EAD8"
            fontSize={cycleDay ? '52' : '28'}
            fontWeight="600"
            fontFamily="Cormorant Garamond, Georgia, serif"
          >
            {cycleDay ? `Día ${cycleDay}` : 'Sin inicio'}
          </text>

          <text
            x={cx}
            y={cy + 31}
            textAnchor="middle"
            fill="#9E96A8"
            fontSize="10.5"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            {subline.length > 34 ? `${subline.slice(0, 33)}…` : subline}
          </text>

          {/* Ovulation Status Micro-Pill inside Watch */}
          {cycleDay && (
            <g transform={`translate(${cx}, ${cy + 56})`}>
              <rect
                x="-68"
                y="-11"
                width="136"
                height="22"
                rx="11"
                fill={
                  isOvConfirmed
                    ? 'rgba(217, 178, 111, 0.2)'
                    : ovulationStatus.source === 'mucus_peak'
                    ? 'rgba(92, 194, 198, 0.2)'
                    : 'rgba(242, 234, 216, 0.06)'
                }
                stroke={
                  isOvConfirmed
                    ? 'rgba(217, 178, 111, 0.55)'
                    : ovulationStatus.source === 'mucus_peak'
                    ? 'rgba(92, 194, 198, 0.5)'
                    : 'rgba(242, 234, 216, 0.14)'
                }
                strokeWidth="1"
              />
              <text
                x="0"
                y="3.5"
                textAnchor="middle"
                fill={
                  isOvConfirmed ? '#F4D69C' : ovulationStatus.source === 'mucus_peak' ? '#9DE6E8' : '#C8C0CE'
                }
                fontSize="9.5"
                fontWeight="600"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {ovulationStatus.source === 'confirmed_bbt'
                  ? '✦ Ovulación confirmada (BBT)'
                  : ovulationStatus.source === 'detected_lh'
                  ? '✦ Pico LH detectado'
                  : ovulationStatus.source === 'mucus_peak'
                  ? '✦ Señal fértil (Moco)'
                  : '◌ Ovulación estimada'}
              </text>
            </g>
          )}
        </g>
      </svg>
    </div>
  );
};
