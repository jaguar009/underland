import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Paintbrush,
  Thermometer,
  TestTube2,
} from 'lucide-react';
import { CycleStore } from '../store/useCycleStore';
import { getDaySummary } from '../engine/cycleEngine';
import {
  formatFullDate,
  formatMonthYear,
  getMonthGrid,
  parseISODate,
  WEEKDAYS_SHORT,
} from '../utils/dateUtils';
import { ALL_TAG_LABELS, FLOW_OPTIONS, LH_TEST_OPTIONS, MUCUS_OPTIONS, PHASE_INFO } from '../data/catalogs';
import { getMoonPhase } from '../utils/moonPhase';
import { MoonPhaseGlyph, PaintedRoseGlyph, StorybookBanner } from './BurtonOrnaments';

interface CalendarViewProps {
  store: CycleStore;
  onOpenLog: (date: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({ store, onOpenLog }) => {
  const { logs, cycles, prediction, todayISO, settings, isPartnerMode, togglePeriodDayQuick } = store;
  const todayDate = parseISODate(todayISO);

  const [viewYear, setViewYear] = useState(todayDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayDate.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [batchPeriodMode, setBatchPeriodMode] = useState(false);

  const grid = useMemo(() => getMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const jumpToday = () => {
    setViewYear(todayDate.getFullYear());
    setViewMonth(todayDate.getMonth());
    setSelectedDate(todayISO);
  };

  const selectedSummary = useMemo(
    () => getDaySummary(selectedDate, logs, cycles, prediction),
    [selectedDate, logs, cycles, prediction]
  );

  const selectedMoon = useMemo(() => getMoonPhase(selectedDate), [selectedDate]);
  const selectedPhaseInfo = PHASE_INFO[selectedSummary.phase];

  const handleCellClick = (date: string) => {
    if (batchPeriodMode) {
      if (date <= todayISO) {
        togglePeriodDayQuick(date);
      }
      setSelectedDate(date);
      return;
    }
    setSelectedDate(date);
  };

  return (
    <div className="screen-content">
      {/* Header Controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div>
          <h1
            className="font-editorial"
            style={{ margin: 0, fontSize: '1.55rem', fontWeight: 600, color: 'var(--ivory)' }}
          >
            Calendario de Subtierra
          </h1>
          <div style={{ fontSize: '0.75rem', color: 'var(--ash)' }}>
            Periodo confirmado vs. ventana probable adaptable
          </div>
        </div>
        <button className="btn-ghost" style={{ padding: '7px 11px', fontSize: '0.78rem' }} onClick={jumpToday}>
          Hoy
        </button>
      </div>

      {/* Quick Batch Period Painting Toggle (Owner only) */}
      {!isPartnerMode && (
        <div
          className={`velvet-card ${batchPeriodMode ? 'crimson-edge' : ''}`}
          style={{
            padding: '11px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 600, color: batchPeriodMode ? '#FF9EB0' : 'var(--ivory)' }}>
              {batchPeriodMode ? 'Modo Pintar Rosas activo' : 'Editar días de periodo en lote'}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--ash)' }}>
              {batchPeriodMode
                ? 'Toca cualquier fecha pasada o de hoy para marcar o quitar sangrado.'
                : 'Registra varios días de periodos anteriores con toques rápidos.'}
            </div>
          </div>
          <button
            className={batchPeriodMode ? 'btn-crimson' : 'btn-brass'}
            style={{ padding: '8px 12px', fontSize: '0.78rem' }}
            onClick={() => setBatchPeriodMode((v) => !v)}
          >
            {batchPeriodMode ? (
              <>
                <Check size={14} /> Listo
              </>
            ) : (
              <>
                <Paintbrush size={14} /> Marcar
              </>
            )}
          </button>
        </div>
      )}

      {/* Month Card */}
      <section className="velvet-card brass-edge" style={{ padding: '14px 12px 16px' }}>
        <StorybookBanner
          art="keyhole-portal"
          height={92}
          showSuits
          eyebrow="El Tiempo de Subtierra"
          caption={formatMonthYear(viewYear, viewMonth)}
        />
        {/* Month Nav */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 12,
          }}
        >
          <button className="icon-btn" onClick={goPrevMonth} aria-label="Mes anterior">
            <ChevronLeft size={18} />
          </button>
          <span
            className="font-caps"
            style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--brass-gold)' }}
          >
            {formatMonthYear(viewYear, viewMonth)}
          </span>
          <button className="icon-btn" onClick={goNextMonth} aria-label="Mes siguiente">
            <ChevronRight size={18} />
          </button>
        </div>

        {/* Weekday Headers */}
        <div className="cal-grid" style={{ marginBottom: 6 }}>
          {WEEKDAYS_SHORT.map((wd) => (
            <div
              key={wd}
              style={{
                textAlign: 'center',
                fontSize: '0.68rem',
                fontWeight: 600,
                color: 'var(--mist)',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
              }}
            >
              {wd}
            </div>
          ))}
        </div>

        {/* Day Cells */}
        <div className="cal-grid">
          {grid.map(({ date, inCurrentMonth }) => {
            const info = getDaySummary(date, logs, cycles, prediction);
            const dayNum = Number(date.split('-')[2]);
            const isToday = date === todayISO;
            const isSelected = date === selectedDate;
            const hasLogExtras =
              Boolean(info.log?.bbt) ||
              (info.log?.ovulationTest && info.log.ovulationTest !== 'none') ||
              (info.log?.cervicalMucus && info.log.cervicalMucus !== 'none') ||
              (info.log?.symptoms?.length || 0) > 0 ||
              (info.log?.moods?.length || 0) > 0 ||
              Boolean(info.log?.notes);

            const classes = ['cal-day-cell'];
            if (!inCurrentMonth) classes.push('out-month');
            if (isToday) classes.push('is-today');
            if (isSelected) classes.push('is-selected');

            if (info.isPeriodConfirmed) {
              classes.push('period-confirmed');
            } else if (info.isSpotting) {
              classes.push('period-spotting');
            } else if (info.isPeriodPredictedCenter) {
              classes.push('period-predicted-center');
            } else if (info.isPeriodPredicted) {
              classes.push('period-predicted');
            } else if (info.isOvulation) {
              classes.push(info.ovulationConfirmed ? 'ovulation-day' : 'ovulation-estimated');
            } else if (info.isFertile) {
              classes.push('fertile-day');
            }

            return (
              <button
                key={date}
                className={classes.join(' ')}
                onClick={() => handleCellClick(date)}
                disabled={batchPeriodMode && date > todayISO}
                style={batchPeriodMode && date > todayISO ? { opacity: 0.25 } : undefined}
              >
                <span style={{ fontSize: '0.84rem', fontWeight: isToday || info.isPeriodConfirmed ? 700 : 500 }}>
                  {dayNum}
                </span>

                {/* Micro indicator row */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 2.5, height: 6, marginTop: 2 }}>
                  {info.isOvulation && (
                    <span
                      style={{
                        width: 4.5,
                        height: 4.5,
                        borderRadius: '50%',
                        background: '#D9B26F',
                      }}
                    />
                  )}
                  {info.isSpotting && (
                    <span
                      style={{
                        width: 4,
                        height: 4,
                        borderRadius: '50%',
                        background: '#E33B57',
                      }}
                    />
                  )}
                  {info.log?.bbt && (
                    <span
                      style={{
                        width: 4,
                        height: 4,
                        borderRadius: '50%',
                        background: '#F2EAD8',
                      }}
                    />
                  )}
                  {!info.log?.bbt && hasLogExtras && (
                    <span
                      style={{
                        width: 4,
                        height: 4,
                        borderRadius: '50%',
                        background: '#5CC2C6',
                      }}
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Crisp Visual Legend */}
        <div
          style={{
            marginTop: 14,
            paddingTop: 10,
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px 12px',
            justifyContent: 'center',
            fontSize: '0.7rem',
            color: 'var(--ash)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 9, height: 9, borderRadius: 3, background: '#C4213F' }} />
            Periodo
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: 3,
                border: '1px dashed #E33B57',
                background: 'rgba(184,29,56,0.18)',
              }}
            />
            Ventana probable
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: 3,
                background: 'rgba(92,194,198,0.28)',
                border: '1px solid #5CC2C6',
              }}
            />
            Fértil
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: '50%',
                border: '1.5px solid #D9B26F',
                background: 'rgba(217,178,111,0.28)',
              }}
            />
            Ovulación
          </span>
        </div>
      </section>

      {/* Selected Day Inspection Card */}
      <section className="velvet-card">
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
          <div>
            <div style={{ fontSize: '0.76rem', color: 'var(--brass-gold)' }}>
              {formatFullDate(selectedDate)}
            </div>
            <h3
              className="font-editorial"
              style={{ margin: '2px 0 0', fontSize: '1.22rem', fontWeight: 600, color: 'var(--ivory)' }}
            >
              {selectedSummary.cycleDay ? `Día ${selectedSummary.cycleDay} · ` : ''}
              {settings.discreetMode ? selectedPhaseInfo.discreetName : selectedPhaseInfo.name}
            </h3>
          </div>
          {settings.showMoonPhases && (
            <span className="phase-pill" style={{ fontSize: '0.68rem' }}>
              <MoonPhaseGlyph symbol={selectedMoon.symbol} size={13} />
              {selectedMoon.name}
            </span>
          )}
        </div>

        {/* Status tags for selected day */}
        <div className="chip-grid" style={{ marginTop: 10 }}>
          {selectedSummary.isPeriodConfirmed && (
            <span className="phase-pill crimson">
              <PaintedRoseGlyph size={13} />
              {FLOW_OPTIONS.find((f) => f.value === selectedSummary.log?.flow)?.label || 'Periodo'}
            </span>
          )}
          {selectedSummary.isSpotting && (
            <span className="phase-pill crimson">Manchado (no reinicia ciclo)</span>
          )}
          {selectedSummary.isPeriodPredicted && (
            <span className="phase-pill crimson">Ventana probable de periodo</span>
          )}
          {selectedSummary.isOvulation && (
            <span className="phase-pill gold">
              {selectedSummary.ovulationConfirmed ? '✦ Ovulación confirmada' : '◌ Ovulación estimada'}
            </span>
          )}
          {selectedSummary.isFertile && !selectedSummary.isOvulation && (
            <span className="phase-pill cheshire">Ventana fértil</span>
          )}
          {selectedSummary.log?.bbt && (
            <span className="phase-pill gold">
              <Thermometer size={12} />
              {selectedSummary.log.bbt.toFixed(2)} °C
              {selectedSummary.log.bbtDisturbed ? ' (alterada)' : ''}
            </span>
          )}
          {selectedSummary.log?.ovulationTest && selectedSummary.log.ovulationTest !== 'none' && (
            <span className="phase-pill cheshire">
              <TestTube2 size={12} />
              LH: {LH_TEST_OPTIONS.find((l) => l.value === selectedSummary.log?.ovulationTest)?.label}
            </span>
          )}
          {selectedSummary.log?.cervicalMucus && selectedSummary.log.cervicalMucus !== 'none' && (
            <span className="phase-pill cheshire">
              Moco: {MUCUS_OPTIONS.find((m) => m.value === selectedSummary.log?.cervicalMucus)?.label}
            </span>
          )}
        </div>

        {/* Symptoms & Moods of selected day */}
        {selectedSummary.log &&
          ((selectedSummary.log.symptoms?.length || 0) > 0 || (selectedSummary.log.moods?.length || 0) > 0) && (
            <div style={{ marginTop: 10, fontSize: '0.78rem', color: 'var(--ivory-soft)' }}>
              {[...(selectedSummary.log.symptoms || []), ...(selectedSummary.log.moods || [])]
                .map((id) => ALL_TAG_LABELS[id] || id)
                .join(' · ')}
            </div>
          )}

        {selectedSummary.log?.notes && (
          <p
            className="font-editorial"
            style={{
              margin: '9px 0 0',
              fontSize: '0.96rem',
              fontStyle: 'italic',
              color: 'var(--ivory-soft)',
              borderLeft: '2px solid var(--border-brass)',
              paddingLeft: 10,
            }}
          >
            “{selectedSummary.log.notes}”
          </p>
        )}

        {!isPartnerMode && (
          <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
            <button
              className="btn-brass"
              style={{ flex: 1 }}
              onClick={() => onOpenLog(selectedDate)}
            >
              <Edit3 size={15} />
              <span>{selectedSummary.log ? 'Editar este día' : 'Registrar este día'}</span>
            </button>
            {selectedDate <= todayISO && (
              <button
                className={selectedSummary.isPeriodConfirmed ? 'btn-ghost' : 'btn-crimson'}
                onClick={() => togglePeriodDayQuick(selectedDate)}
              >
                {selectedSummary.isPeriodConfirmed ? 'Quitar periodo' : 'Marcar periodo'}
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
