import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  EyeOff,
  FileText,
  Sparkles,
  Thermometer,
} from 'lucide-react';
import { CycleStore } from '../store/useCycleStore';
import { CycleRecord } from '../types/cycle';
import { diffDays, formatShortDate } from '../utils/dateUtils';
import { ALL_TAG_LABELS, PHASE_INFO } from '../data/catalogs';
import { AbsolemButterflyIcon } from './BurtonOrnaments';

interface AnalyticsViewProps {
  store: CycleStore;
  onOpenDoctorReport: () => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ store, onOpenDoctorReport }) => {
  const { cycles, prediction, logs, todayISO, toggleExcludeCycle } = store;
  const { stats, alerts, symptomCorrelations } = prediction;

  // Cycle selector for the Symptothermal BBT Chart
  const cyclesWithBbt = useMemo(() => {
    return cycles.filter((c) => {
      const end = c.endDate || todayISO;
      return Object.values(logs).some(
        (l) => l.date >= c.startDate && l.date <= end && typeof l.bbt === 'number'
      );
    });
  }, [cycles, logs, todayISO]);

  const [selectedBbtCycleId, setSelectedBbtCycleId] = useState<string>(
    cyclesWithBbt[cyclesWithBbt.length - 1]?.id || ''
  );

  const activeBbtCycle: CycleRecord | undefined =
    cyclesWithBbt.find((c) => c.id === selectedBbtCycleId) ||
    cyclesWithBbt[cyclesWithBbt.length - 1];

  const irregularityBadge = {
    insufficient_data: { label: 'Recopilando datos', cls: 'plum' },
    regular: { label: 'Ritmo Regular', cls: 'cheshire' },
    moderate: { label: 'Moderadamente Variable', cls: 'gold' },
    irregular: { label: 'Ciclo Irregular', cls: 'amber' },
  }[stats.irregularityLevel];

  // Prepare last 8 cycles for length bar chart (completed + ongoing)
  const chartCycles = useMemo(() => cycles.slice(-8), [cycles]);

  // Prepare BBT chart points for activeBbtCycle
  const bbtChartData = useMemo(() => {
    if (!activeBbtCycle) return null;
    const end = activeBbtCycle.endDate || todayISO;
    const totalDays = Math.max(diffDays(activeBbtCycle.startDate, end) + 1, 14);
    const points = Object.values(logs)
      .filter((l) => l.date >= activeBbtCycle.startDate && l.date <= end && typeof l.bbt === 'number')
      .sort((a, b) => (a.date < b.date ? -1 : 1))
      .map((l) => ({
        date: l.date,
        day: diffDays(activeBbtCycle.startDate, l.date) + 1,
        temp: l.bbt!,
        disturbed: Boolean(l.bbtDisturbed),
      }));

    if (points.length === 0) return null;
    const temps = points.map((p) => p.temp);
    if (activeBbtCycle.bbtCoverline) temps.push(activeBbtCycle.bbtCoverline);
    const minT = Math.floor((Math.min(...temps) - 0.15) * 10) / 10;
    const maxT = Math.ceil((Math.max(...temps) + 0.15) * 10) / 10;

    return {
      totalDays,
      points,
      minT,
      maxT: Math.max(maxT, minT + 0.6),
      ovDay: activeBbtCycle.ovulationDate
        ? diffDays(activeBbtCycle.startDate, activeBbtCycle.ovulationDate) + 1
        : null,
      lhDay: activeBbtCycle.lhPeakDate
        ? diffDays(activeBbtCycle.startDate, activeBbtCycle.lhPeakDate) + 1
        : null,
      coverline: activeBbtCycle.bbtCoverline,
    };
  }, [activeBbtCycle, logs, todayISO]);

  return (
    <div className="screen-content">
      {/* Header + Doctor Report CTA */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
        <div>
          <h1
            className="font-editorial"
            style={{ margin: 0, fontSize: '1.55rem', fontWeight: 600, color: 'var(--ivory)' }}
          >
            Espejo de Patrones
          </h1>
          <div style={{ fontSize: '0.75rem', color: 'var(--ash)' }}>
            Estadísticas adaptadas a irregularidad y biomarcadores
          </div>
        </div>
        <span className={`phase-pill ${irregularityBadge.cls}`}>{irregularityBadge.label}</span>
      </div>

      {/* Doctor-Ready Medical Report Action */}
      <button
        className="velvet-card brass-edge"
        onClick={onOpenDoctorReport}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          cursor: 'pointer',
          textAlign: 'left',
          padding: '13px 15px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: 'rgba(217, 178, 111, 0.16)',
              border: '1px solid rgba(217, 178, 111, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <FileText size={18} color="#D9B26F" />
          </div>
          <div>
            <div style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--ivory)' }}>
              Reporte para Consulta Ginecológica
            </div>
            <div style={{ fontSize: '0.73rem', color: 'var(--ash)' }}>
              Exporta o guarda en PDF los últimos ciclos, variabilidad y alertas
            </div>
          </div>
        </div>
        <span style={{ color: 'var(--brass-gold)', fontSize: '0.78rem', fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0 }}>
          Abrir →
        </span>
      </button>

      {/* Key Metrics Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
        <div className="velvet-card" style={{ padding: '13px 14px' }}>
          <div style={{ fontSize: '0.71rem', color: 'var(--ash)' }}>Duración típica (mediana)</div>
          <div className="font-editorial" style={{ fontSize: '1.75rem', fontWeight: 600, color: 'var(--ivory)' }}>
            {stats.includedCompletedCycles > 0 ? `${stats.medianLength} días` : '—'}
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--mist)' }}>
            {stats.minLength !== null && stats.maxLength !== null
              ? `Rango real: ${stats.minLength} – ${stats.maxLength} d`
              : 'Necesita 1+ ciclo completo'}
          </div>
        </div>

        <div className="velvet-card" style={{ padding: '13px 14px' }}>
          <div style={{ fontSize: '0.71rem', color: 'var(--ash)' }}>Variabilidad del ciclo</div>
          <div
            className="font-editorial"
            style={{
              fontSize: '1.75rem',
              fontWeight: 600,
              color: stats.variabilityRange >= 10 ? 'var(--ember-amber)' : 'var(--cheshire-teal)',
            }}
          >
            {stats.includedCompletedCycles >= 2 ? `±${stats.stdDev} d` : '—'}
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--mist)' }}>
            {stats.includedCompletedCycles >= 2
              ? `Amplitud: ${stats.variabilityRange} días (normal ≤ 9d)`
              : 'Necesita 2+ ciclos completos'}
          </div>
        </div>

        <div className="velvet-card" style={{ padding: '13px 14px' }}>
          <div style={{ fontSize: '0.71rem', color: 'var(--ash)' }}>Duración de sangrado</div>
          <div className="font-editorial" style={{ fontSize: '1.6rem', fontWeight: 600, color: '#FF9EB0' }}>
            {cycles.length > 0 ? `${stats.averagePeriodLength} días` : '—'}
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--mist)' }}>Mediana sin contar manchado</div>
        </div>

        <div className="velvet-card" style={{ padding: '13px 14px' }}>
          <div style={{ fontSize: '0.71rem', color: 'var(--ash)' }}>Fase lútea efectiva</div>
          <div className="font-editorial" style={{ fontSize: '1.6rem', fontWeight: 600, color: 'var(--brass-gold)' }}>
            {stats.effectiveLutealLength} días
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--mist)' }}>
            Ovulación → próximo periodo
          </div>
        </div>
      </div>

      {/* CHART 1: Cycle Length History with Medical Normal Band (21–35d) */}
      <section className="velvet-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Activity size={17} color="#E33B57" />
            <div>
              <h2 className="font-editorial" style={{ margin: 0, fontSize: '1.18rem', fontWeight: 600 }}>
                Historial de Duración de Ciclos
              </h2>
              <div style={{ fontSize: '0.72rem', color: 'var(--ash)' }}>
                Franja punteada = referencia médica 21–35 días
              </div>
            </div>
          </div>
        </div>

        {chartCycles.length === 0 ? (
          <div style={{ padding: '20px 8px', textAlign: 'center', color: 'var(--mist)', fontSize: '0.82rem' }}>
            Registra tus periodos en el calendario para visualizar la evolución de tus ciclos.
          </div>
        ) : (
          <>
            <svg viewBox="0 0 340 165" style={{ width: '100%', height: 'auto', overflow: 'visible' }}>
              {(() => {
                const padL = 28;
                const padR = 12;
                const padT = 14;
                const padB = 30;
                const w = 340 - padL - padR;
                const h = 165 - padT - padB;

                const vals = chartCycles.map((c) =>
                  typeof c.length === 'number' ? c.length : diffDays(c.startDate, todayISO) + 1
                );
                const maxVal = Math.max(45, ...vals) + 4;
                const yOf = (days: number) => padT + h - (Math.min(days, maxVal) / maxVal) * h;

                const y35 = yOf(35);
                const y21 = yOf(21);
                const barSlot = w / Math.max(chartCycles.length, 1);
                const barW = Math.min(28, barSlot * 0.56);

                return (
                  <>
                    {/* Normal Reference Band 21–35 days */}
                    <rect
                      x={padL}
                      y={y35}
                      width={w}
                      height={Math.max(2, y21 - y35)}
                      fill="rgba(92, 194, 198, 0.09)"
                    />
                    <line x1={padL} y1={y35} x2={padL + w} y2={y35} stroke="#5CC2C6" strokeOpacity="0.4" strokeDasharray="3 3" />
                    <line x1={padL} y1={y21} x2={padL + w} y2={y21} stroke="#5CC2C6" strokeOpacity="0.4" strokeDasharray="3 3" />
                    <text x={padL - 4} y={y35 + 3} textAnchor="end" fill="#5CC2C6" fontSize="8.5">35d</text>
                    <text x={padL - 4} y={y21 + 3} textAnchor="end" fill="#5CC2C6" fontSize="8.5">21d</text>

                    {/* Baseline */}
                    <line x1={padL} y1={padT + h} x2={padL + w} y2={padT + h} stroke="rgba(242,234,216,0.16)" />

                    {chartCycles.map((c, idx) => {
                      const isOngoing = typeof c.length !== 'number';
                      const len = isOngoing ? diffDays(c.startDate, todayISO) + 1 : c.length!;
                      const x = padL + idx * barSlot + (barSlot - barW) / 2;
                      const barTop = yOf(len);
                      const barH = Math.max(4, padT + h - barTop);
                      const bleedH = Math.min(barH, (c.periodLength / maxVal) * h);
                      const outOfRange = !isOngoing && (len > 35 || len < 21);

                      return (
                        <g key={c.id} opacity={c.excludedFromStats ? 0.35 : 1}>
                          {/* Total Cycle Bar */}
                          <rect
                            x={x}
                            y={barTop}
                            width={barW}
                            height={barH}
                            rx="5"
                            fill={
                              isOngoing
                                ? 'rgba(217, 178, 111, 0.22)'
                                : outOfRange
                                ? 'rgba(223, 142, 79, 0.34)'
                                : 'rgba(166, 120, 181, 0.32)'
                            }
                            stroke={
                              isOngoing
                                ? '#D9B26F'
                                : outOfRange
                                ? '#DF8E4F'
                                : 'rgba(242, 234, 216, 0.25)'
                            }
                            strokeDasharray={isOngoing ? '3 2' : undefined}
                            strokeWidth="1"
                          />
                          {/* Menstrual bleeding portion at bottom */}
                          <rect
                            x={x}
                            y={padT + h - bleedH}
                            width={barW}
                            height={bleedH}
                            rx="3"
                            fill="rgba(227, 59, 87, 0.72)"
                          />
                          {/* Length Value Label */}
                          <text
                            x={x + barW / 2}
                            y={barTop - 4}
                            textAnchor="middle"
                            fill={outOfRange ? '#F6C094' : '#F2EAD8'}
                            fontSize="9"
                            fontWeight="600"
                          >
                            {isOngoing ? `${len}d*` : `${len}d`}
                          </text>
                          {/* Ovulation Confirmation Star */}
                          {(c.ovulationSource === 'confirmed_bbt' || c.ovulationSource === 'detected_lh') && (
                            <text
                              x={x + barW / 2}
                              y={barTop + 11}
                              textAnchor="middle"
                              fill="#D9B26F"
                              fontSize="8.5"
                            >
                              ✦
                            </text>
                          )}
                          {/* Start Date Axis */}
                          <text
                            x={x + barW / 2}
                            y={padT + h + 13}
                            textAnchor="middle"
                            fill="#9E96A8"
                            fontSize="8"
                          >
                            {formatShortDate(c.startDate)}
                          </text>
                        </g>
                      );
                    })}
                  </>
                );
              })()}
            </svg>

            {/* Interactive Cycle List with Exclude Anomaly Toggle */}
            <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 7 }}>
              {[...cycles].reverse().slice(0, 6).map((c) => {
                const isOngoing = typeof c.length !== 'number';
                const len = isOngoing ? diffDays(c.startDate, todayISO) + 1 : c.length!;
                return (
                  <div
                    key={c.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      padding: '8px 10px',
                      borderRadius: 12,
                      background: 'rgba(7,7,10,0.46)',
                      border: '1px solid var(--border-subtle)',
                      opacity: c.excludedFromStats ? 0.55 : 1,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--ivory)' }}>
                        Inicio {formatShortDate(c.startDate)}{' '}
                        <span style={{ color: 'var(--brass-gold)' }}>
                          · {isOngoing ? `En curso (Día ${len})` : `${len} días`}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--ash)' }}>
                        Sangrado: {c.periodLength}d
                        {c.ovulationDate ? ` · Ovul. Día ${diffDays(c.startDate, c.ovulationDate) + 1}` : ''}
                        {c.lutealLength ? ` · Lútea ${c.lutealLength}d` : ''}
                      </div>
                    </div>
                    {!isOngoing && !store.isPartnerMode && (
                      <button
                        className="btn-ghost"
                        style={{ padding: '5px 9px', fontSize: '0.7rem' }}
                        onClick={() => toggleExcludeCycle(c.startDate)}
                        title="Excluir ciclo atípico (estrés extremo, enfermedad, pastilla de emergencia) de los promedios"
                      >
                        <EyeOff size={12} />
                        {c.excludedFromStats ? 'Incluir' : 'Excluir'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* CHART 2: Symptothermal BBT + Coverline Chart */}
      <section className="velvet-card cheshire-edge">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Thermometer size={17} color="#D9B26F" />
            <div>
              <h2 className="font-editorial" style={{ margin: 0, fontSize: '1.18rem', fontWeight: 600 }}>
                Curva de Temperatura Basal (BBT)
              </h2>
              <div style={{ fontSize: '0.72rem', color: 'var(--ash)' }}>
                Confirma que realmente hubo ovulación con línea base (coverline)
              </div>
            </div>
          </div>
          {cyclesWithBbt.length > 1 && (
            <select
              className="goth-select"
              style={{ width: 'auto', padding: '5px 8px', fontSize: '0.74rem' }}
              value={activeBbtCycle?.id || ''}
              onChange={(e) => setSelectedBbtCycleId(e.target.value)}
            >
              {cyclesWithBbt.map((c) => (
                <option key={c.id} value={c.id}>
                  Ciclo {formatShortDate(c.startDate)}
                </option>
              ))}
            </select>
          )}
        </div>

        {!bbtChartData ? (
          <div style={{ padding: '16px 8px', textAlign: 'center', fontSize: '0.8rem', color: 'var(--ash)' }}>
            Aún no hay temperaturas basales registradas. Anota tu temperatura al despertar en la pestaña{' '}
            <strong style={{ color: 'var(--brass-gold)' }}>Registrar</strong> para ver tu curva térmica y coverline.
          </div>
        ) : (
          <>
            <svg viewBox="0 0 340 165" style={{ width: '100%', height: 'auto', overflow: 'visible' }}>
              {(() => {
                const padL = 34;
                const padR = 12;
                const padT = 16;
                const padB = 24;
                const w = 340 - padL - padR;
                const h = 165 - padT - padB;
                const { totalDays, points, minT, maxT, coverline, ovDay } = bbtChartData;

                const xOf = (day: number) =>
                  padL + ((day - 1) / Math.max(totalDays - 1, 1)) * w;
                const yOf = (t: number) => padT + h - ((t - minT) / (maxT - minT)) * h;

                const validPts = points.filter((p) => !p.disturbed);
                const poly = validPts.map((p) => `${xOf(p.day)},${yOf(p.temp)}`).join(' ');

                const yTicks = [minT, Math.round(((minT + maxT) / 2) * 10) / 10, maxT];

                return (
                  <>
                    {/* Horizontal grid */}
                    {yTicks.map((tv) => (
                      <g key={tv}>
                        <line
                          x1={padL}
                          y1={yOf(tv)}
                          x2={padL + w}
                          y2={yOf(tv)}
                          stroke="rgba(242,234,216,0.08)"
                        />
                        <text x={padL - 4} y={yOf(tv) + 3} textAnchor="end" fill="#9E96A8" fontSize="8">
                          {tv.toFixed(1)}°
                        </text>
                      </g>
                    ))}

                    {/* Bleeding days strip at bottom */}
                    {activeBbtCycle && (
                      <rect
                        x={padL}
                        y={padT + h - 4}
                        width={Math.max(8, xOf(activeBbtCycle.periodLength) - padL)}
                        height="4"
                        rx="2"
                        fill="rgba(227,59,87,0.7)"
                      />
                    )}

                    {/* Confirmed Ovulation vertical beacon */}
                    {ovDay && (
                      <g>
                        <line
                          x1={xOf(ovDay)}
                          y1={padT}
                          x2={xOf(ovDay)}
                          y2={padT + h}
                          stroke="#5CC2C6"
                          strokeOpacity="0.55"
                          strokeDasharray="3 3"
                        />
                        <text
                          x={xOf(ovDay)}
                          y={padT - 4}
                          textAnchor="middle"
                          fill="#9DE6E8"
                          fontSize="8"
                          fontWeight="600"
                        >
                          Ovul D{ovDay}
                        </text>
                      </g>
                    )}

                    {/* Coverline */}
                    {coverline && (
                      <g>
                        <line
                          x1={padL}
                          y1={yOf(coverline)}
                          x2={padL + w}
                          y2={yOf(coverline)}
                          stroke="#D9B26F"
                          strokeWidth="1.3"
                          strokeDasharray="5 3"
                        />
                        <text
                          x={padL + w}
                          y={yOf(coverline) - 4}
                          textAnchor="end"
                          fill="#D9B26F"
                          fontSize="8"
                        >
                          Base {coverline.toFixed(2)}°C
                        </text>
                      </g>
                    )}

                    {/* Valid BBT Curve */}
                    {validPts.length > 1 && (
                      <polyline
                        fill="none"
                        stroke="#F2EAD8"
                        strokeOpacity="0.82"
                        strokeWidth="1.8"
                        points={poly}
                      />
                    )}

                    {/* Individual dots */}
                    {points.map((pt) => {
                      const aboveCoverline = coverline && !pt.disturbed && pt.temp >= coverline;
                      return (
                        <circle
                          key={pt.date}
                          cx={xOf(pt.day)}
                          cy={yOf(pt.temp)}
                          r={pt.disturbed ? 3.8 : 3.4}
                          fill={pt.disturbed ? '#0D0C13' : aboveCoverline ? '#D9B26F' : '#5CC2C6'}
                          stroke={pt.disturbed ? '#DF8E4F' : '#07070A'}
                          strokeWidth={pt.disturbed ? 1.5 : 1}
                        />
                      );
                    })}

                    {/* Day markers */}
                    {[1, Math.round(totalDays / 2), totalDays].map((d) => (
                      <text
                        key={d}
                        x={xOf(d)}
                        y={padT + h + 14}
                        textAnchor="middle"
                        fill="#9E96A8"
                        fontSize="8"
                      >
                        D{d}
                      </text>
                    ))}
                  </>
                );
              })()}
            </svg>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: '0.7rem', color: 'var(--ash)', marginTop: 4 }}>
              <span>● Turquesa: pre-ovulación</span>
              <span style={{ color: '#D9B26F' }}>● Dorado: subida lútea</span>
              <span style={{ color: '#DF8E4F' }}>○ Aro ámbar: alterada (excluida)</span>
            </div>
          </>
        )}
      </section>

      {/* Clinical Irregularity Radar */}
      <section className="velvet-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <AlertTriangle size={17} color="#DF8E4F" />
          <h2 className="font-editorial" style={{ margin: 0, fontSize: '1.18rem', fontWeight: 600 }}>
            Observaciones de Irregularidad
          </h2>
        </div>

        {alerts.length === 0 ? (
          <div style={{ fontSize: '0.8rem', color: 'var(--ash)' }}>
            {stats.includedCompletedCycles < 2
              ? 'Cuando completes 2 o más ciclos, la app analizará automáticamente variaciones, ciclos largos/cortos, manchados y fase lútea.'
              : 'No se detectaron alertas de irregularidad marcadas en los ciclos incluidos.'}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {alerts.map((al) => (
              <div
                key={al.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: 13,
                  background: 'rgba(7,7,10,0.5)',
                  borderLeft: `3px solid ${
                    al.severity === 'attention'
                      ? '#E33B57'
                      : al.severity === 'notice'
                      ? '#DF8E4F'
                      : '#5CC2C6'
                  }`,
                }}
              >
                <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--ivory)' }}>
                  {al.title}
                </div>
                <div style={{ fontSize: '0.77rem', color: 'var(--ivory-soft)', marginTop: 3 }}>
                  {al.description}
                </div>
                <div style={{ fontSize: '0.71rem', color: 'var(--mist)', marginTop: 4 }}>
                  Nota clínica: {al.clinicalNote}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Symptom-to-Phase Correlations */}
      <section className="velvet-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <Sparkles size={16} color="#A678B5" />
          <div>
            <h2 className="font-editorial" style={{ margin: 0, fontSize: '1.18rem', fontWeight: 600 }}>
              Síntomas Frecuentes por Fase
            </h2>
            <div style={{ fontSize: '0.72rem', color: 'var(--ash)' }}>
              Ayuda a reconocer señales propias de ovulación o pre-periodo
            </div>
          </div>
        </div>

        {symptomCorrelations.length === 0 ? (
          <div style={{ fontSize: '0.8rem', color: 'var(--ash)' }}>
            Registra síntomas y estados de ánimo varios días para descubrir en qué fase aparecen más.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {symptomCorrelations.map((item) => (
              <div
                key={item.symptomId}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  padding: '8px 10px',
                  borderRadius: 12,
                  background: 'rgba(7,7,10,0.45)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--ivory)' }}>
                    {ALL_TAG_LABELS[item.symptomId] || item.symptomId}
                  </div>
                  <div style={{ fontSize: '0.71rem', color: 'var(--ash)' }}>
                    {item.percentageInTopPhase}% suele aparecer en{' '}
                    <strong style={{ color: 'var(--brass-gold)' }}>
                      {PHASE_INFO[item.topPhase].name}
                    </strong>
                  </div>
                </div>
                <span className="phase-pill" style={{ fontSize: '0.72rem' }}>
                  {item.count}×
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <div style={{ display: 'flex', justifyContent: 'center', opacity: 0.65 }}>
        <AbsolemButterflyIcon size={24} color="#D9B26F" />
      </div>
    </div>
  );
};
