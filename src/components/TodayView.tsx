import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  ChevronRight,
  Droplets,
  HeartHandshake,
  Plus,
  Share2,
  Sparkles,
  Thermometer,
  TestTube2,
  X,
} from 'lucide-react';
import { CycleStore } from '../store/useCycleStore';
import { PocketWatchDial } from './PocketWatchDial';
import {
  AbsolemButterflyIcon,
  BurtonDivider,
  CheshireSmileGlyph,
  MoonPhaseGlyph,
  PaintedRoseGlyph,
} from './BurtonOrnaments';
import { ALL_TAG_LABELS, LH_TEST_OPTIONS, MUCUS_OPTIONS, PHASE_INFO, SENSATION_OPTIONS } from '../data/catalogs';
import { formatDateRange, formatFullDate } from '../utils/dateUtils';
import { getMoonPhase } from '../utils/moonPhase';
import { isPeriodFlow } from '../engine/cycleEngine';

interface TodayViewProps {
  store: CycleStore;
  onOpenLog: (date?: string, focusSection?: 'flow' | 'biomarkers') => void;
  onNavigateTab: (tab: 'today' | 'calendar' | 'log' | 'analytics' | 'settings') => void;
  onOpenIosGuide: () => void;
  onOpenOvulationGuide: () => void;
  onQuickSharePartner: () => void;
  showIosInstallHint: boolean;
}

export const TodayView: React.FC<TodayViewProps> = ({
  store,
  onOpenLog,
  onNavigateTab,
  onOpenIosGuide,
  onOpenOvulationGuide,
  onQuickSharePartner,
  showIosInstallHint,
}) => {
  const { prediction, logs, settings, todayISO, togglePeriodDayQuick, upsertLog, updateSettings } = store;
  const todayLog = logs[todayISO];
  const isBleedingToday = isPeriodFlow(todayLog?.flow);
  const phaseInfo = PHASE_INFO[prediction.currentPhase];
  const moon = getMoonPhase(todayISO);

  const [partnerExpanded, setPartnerExpanded] = useState(true);
  const [precisionExpanded, setPrecisionExpanded] = useState(false);

  const mucusMeta = MUCUS_OPTIONS.find((m) => m.value === (todayLog?.cervicalMucus || 'none'));
  const lhMeta = LH_TEST_OPTIONS.find((l) => l.value === (todayLog?.ovulationTest || 'none'));
  const { precisionMeter, lhRetryNotice, personalSignatureClues } = prediction;

  const fertilityCopy: Record<
    string,
    { label: string; pillClass: string; desc: string }
  > = {
    peak: {
      label: 'Pico Fértil · Ovulación',
      pillClass: 'gold',
      desc: 'Probabilidad máxima hoy. Si evitan embarazo, extremar protección; si buscan, es el momento ideal.',
    },
    high: {
      label: 'Alta Fertilidad',
      pillClass: 'cheshire',
      desc: 'Ventana fértil abierta. El cuerpo se prepara para liberar el óvulo pronto.',
    },
    medium: {
      label: 'Fertilidad Variable',
      pillClass: 'cheshire',
      desc: 'Posible ventana fértil en ciclo irregular. Confirma observando moco cervical o test LH.',
    },
    low: {
      label: 'Fertilidad Baja',
      pillClass: 'plum',
      desc:
        prediction.ovulationStatus.source === 'confirmed_bbt'
          ? 'Ovulación ya confirmada por subida térmica sostenida.'
          : 'Fuera de la ventana fértil estimada (en ciclos irregulares, revisa siempre el moco cervical).',
    },
    unknown: {
      label: 'Calibrando reloj',
      pillClass: 'plum',
      desc: 'Registra tu último periodo y señales diarias para estimar tu fertilidad.',
    },
  };

  const fert = fertilityCopy[prediction.fertilityToday] || fertilityCopy.unknown;
  const topAlert = prediction.alerts[0];

  return (
    <div className="screen-content">
      {/* Date & Moon Subtle Strip */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ fontSize: '0.82rem', color: 'var(--ash)' }}>
          {formatFullDate(todayISO)}
        </div>
        {settings.showMoonPhases && (
          <div
            className="phase-pill"
            title={moon.wonderlandSubtitle}
            style={{ fontSize: '0.7rem', padding: '3px 9px' }}
          >
            <MoonPhaseGlyph symbol={moon.symbol} size={14} />
            <span>{moon.name}</span>
          </div>
        )}
      </div>

      {/* iOS Safari Add-to-Home-Screen Subtle Banner */}
      {showIosInstallHint && !settings.dismissedIosPrompt && (
        <div
          className="velvet-card brass-edge"
          style={{
            padding: '12px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div style={{ flex: 1, cursor: 'pointer' }} onClick={onOpenIosGuide}>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--brass-gold)' }}>
              Instala Underland en tu iPhone
            </div>
            <div style={{ fontSize: '0.74rem', color: 'var(--ash)' }}>
              Úsala a pantalla completa y sin internet como app nativa. Ver pasos →
            </div>
          </div>
          <button
            className="icon-btn"
            style={{ minWidth: 30, height: 30, padding: 0 }}
            onClick={() => updateSettings({ dismissedIosPrompt: true })}
            aria-label="Ocultar aviso de instalación"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* HERO CARD: White Rabbit's Pocket Watch Cycle Dial */}
      <section className="velvet-card brass-edge gothic-frame" style={{ padding: '16px 14px 18px' }}>
        <div className="harlequin-strip" style={{ marginBottom: 10 }} />

        <div style={{ textAlign: 'center', marginBottom: 2 }}>
          <span
            className="font-editorial"
            style={{
              fontStyle: 'italic',
              fontSize: '0.98rem',
              color: 'var(--brass-gold)',
              letterSpacing: '0.02em',
            }}
          >
            «{settings.discreetMode ? 'Bajo el espejo nocturno' : phaseInfo.wonderlandChapter}»
          </span>
        </div>

        <PocketWatchDial
          prediction={prediction}
          settings={settings}
          onCenterAction={() => onOpenLog(todayISO, 'flow')}
        />

        {/* Adaptive Next Period Honest Summary Strip */}
        {prediction.nextPeriodWindow && (
          <div
            style={{
              marginTop: 6,
              padding: '10px 12px',
              borderRadius: 14,
              background: 'rgba(7, 7, 10, 0.56)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--ash)' }}>
                {prediction.nextPeriodWindow.isLate
                  ? 'Estado de la ventana'
                  : 'Ventana probable próximo periodo'}
              </span>
              <span
                className={`phase-pill ${
                  prediction.nextPeriodWindow.confidence === 'high'
                    ? 'gold'
                    : prediction.nextPeriodWindow.confidence === 'medium'
                    ? 'cheshire'
                    : 'amber'
                }`}
                style={{ fontSize: '0.67rem', padding: '2px 8px' }}
              >
                Confianza{' '}
                {prediction.nextPeriodWindow.confidence === 'high'
                  ? 'Alta'
                  : prediction.nextPeriodWindow.confidence === 'medium'
                  ? 'Media'
                  : 'Variable'}
              </span>
            </div>
            <div style={{ fontSize: '0.94rem', fontWeight: 600, color: 'var(--ivory)' }}>
              {prediction.nextPeriodWindow.isLate
                ? prediction.nextPeriodWindow.isTruePostOvulationLate
                  ? `Retraso tras ovulación confirmada (+${prediction.nextPeriodWindow.lateDays} d)`
                  : `Fase folicular extendida (+${prediction.nextPeriodWindow.lateDays} d sobre ventana)`
                : formatDateRange(
                    prediction.nextPeriodWindow.minDate,
                    prediction.nextPeriodWindow.maxDate
                  )}
            </div>
            <div style={{ fontSize: '0.73rem', color: 'var(--mist)', lineHeight: 1.4 }}>
              {prediction.nextPeriodWindow.isLate && !prediction.nextPeriodWindow.isTruePostOvulationLate
                ? 'Sin señal de ovulación confirmada aún: en ciclos irregulares el cuerpo puede ovular más tarde. Sigue observando moco cervical o test LH sin angustiarte.'
                : prediction.nextPeriodWindow.basis}
            </div>
          </div>
        )}

        {/* Primary Action Row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 14 }}>
          <button
            className={isBleedingToday ? 'btn-brass' : 'btn-crimson'}
            onClick={() => togglePeriodDayQuick(todayISO)}
          >
            <PaintedRoseGlyph size={17} />
            <span>{isBleedingToday ? 'Quitar periodo hoy' : 'Me bajó hoy'}</span>
          </button>
          <button className="btn-brass" onClick={() => onOpenLog(todayISO, 'biomarkers')}>
            <Plus size={16} />
            <span>Registrar hoy</span>
          </button>
        </div>
      </section>

      {/* IRREGULAR CYCLE SUPERPOWER: Ovulation & Biomarker Radar */}
      <section className="velvet-card cheshire-edge">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AbsolemButterflyIcon size={20} color="#5CC2C6" />
            <div>
              <h2
                className="font-editorial"
                style={{ margin: 0, fontSize: '1.15rem', fontWeight: 600, color: 'var(--ivory)' }}
              >
                Radar de Ovulación
              </h2>
              <div style={{ fontSize: '0.73rem', color: 'var(--ash)' }}>
                Clave para ciclos irregulares · señales reales de hoy
              </div>
            </div>
          </div>
          <span className={`phase-pill ${fert.pillClass}`}>{fert.label}</span>
        </div>

        <p style={{ margin: '0 0 11px', fontSize: '0.8rem', color: 'var(--ivory-soft)', lineHeight: 1.45 }}>
          {prediction.ovulationStatus.detail}
        </p>

        {/* PCOS / Irregular Double-LH Attempt Warning */}
        {lhRetryNotice && (
          <div
            style={{
              marginBottom: 11,
              padding: '9px 11px',
              borderRadius: 12,
              background: 'rgba(223, 142, 79, 0.14)',
              border: '1px solid rgba(223, 142, 79, 0.42)',
              fontSize: '0.76rem',
              color: '#F6C094',
              lineHeight: 1.45,
            }}
          >
            <strong>Aviso de ciclo irregular:</strong> {lhRetryNotice}
          </div>
        )}

        {/* Personal Body Signature Live Clues */}
        {personalSignatureClues.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 11 }}>
            {personalSignatureClues.map((clue, i) => (
              <div
                key={i}
                style={{
                  padding: '8px 10px',
                  borderRadius: 11,
                  background:
                    clue.type === 'ovulation'
                      ? 'rgba(92,194,198,0.13)'
                      : 'rgba(184,29,56,0.14)',
                  border: `1px solid ${
                    clue.type === 'ovulation'
                      ? 'rgba(92,194,198,0.38)'
                      : 'rgba(227,59,87,0.34)'
                  }`,
                  fontSize: '0.75rem',
                  color: 'var(--ivory-soft)',
                }}
              >
                <strong style={{ color: clue.type === 'ovulation' ? '#9DE6E8' : '#FF9EB0' }}>
                  ✦ Pista de tu firma corporal:
                </strong>{' '}
                {clue.message}
              </div>
            ))}
          </div>
        )}

        {/* 15-Second One-Tap Daily Check-in (Sensation + Quick Mucus) */}
        {settings.contraceptionMode !== 'hormonal' && (
          <div
            style={{
              marginBottom: 12,
              padding: '10px 11px',
              borderRadius: 14,
              background: 'rgba(7,7,10,0.52)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#9DE6E8', marginBottom: 6 }}>
              Check-in rápido de hoy (1 toque · aumenta tu precisión)
            </div>
            <div style={{ fontSize: '0.68rem', color: 'var(--ash)', marginBottom: 5 }}>
              Sensación al limpiarse:
            </div>
            <div className="chip-grid" style={{ marginBottom: 8 }}>
              {SENSATION_OPTIONS.filter((s) => s.value !== 'none').map((s) => {
                const active = todayLog?.vaginalSensation === s.value;
                return (
                  <button
                    key={s.value}
                    className={`goth-chip ${active ? 'active-cheshire' : ''}`}
                    style={{ padding: '5px 9px', fontSize: '0.73rem' }}
                    onClick={() =>
                      upsertLog(todayISO, {
                        vaginalSensation: active ? 'none' : s.value,
                      })
                    }
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>

            <div style={{ fontSize: '0.68rem', color: 'var(--ash)', marginBottom: 5 }}>
              Moco cervical observado:
            </div>
            <div className="chip-grid">
              {MUCUS_OPTIONS.filter((m) => ['dry', 'creamy', 'watery', 'egg_white'].includes(m.value)).map(
                (m) => {
                  const active = todayLog?.cervicalMucus === m.value;
                  return (
                    <button
                      key={m.value}
                      className={`goth-chip ${active ? (m.fertile ? 'active-cheshire' : 'active') : ''}`}
                      style={{ padding: '5px 9px', fontSize: '0.73rem' }}
                      onClick={() =>
                        upsertLog(todayISO, {
                          cervicalMucus: active ? 'none' : m.value,
                        })
                      }
                    >
                      {m.label}
                    </button>
                  );
                }
              )}
            </div>
          </div>
        )}

        {/* 3 Tap Biomarker Tiles */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          <button
            onClick={() => onOpenLog(todayISO, 'biomarkers')}
            style={{
              textAlign: 'left',
              padding: '10px 9px',
              borderRadius: 14,
              border: `1px solid ${
                mucusMeta?.fertile ? 'rgba(92,194,198,0.55)' : 'var(--border-subtle)'
              }`,
              background: mucusMeta?.fertile
                ? 'rgba(92,194,198,0.14)'
                : 'rgba(7,7,10,0.48)',
              color: 'var(--ivory)',
              cursor: 'pointer',
            }}
          >
            <Droplets
              size={16}
              color={mucusMeta?.fertile ? '#5CC2C6' : '#9E96A8'}
              style={{ marginBottom: 5 }}
            />
            <div style={{ fontSize: '0.68rem', color: 'var(--ash)' }}>Moco cervical</div>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, marginTop: 2 }}>
              {todayLog?.cervicalMucus && todayLog.cervicalMucus !== 'none'
                ? mucusMeta?.label
                : 'Añadir'}
            </div>
          </button>

          <button
            onClick={() => onOpenLog(todayISO, 'biomarkers')}
            style={{
              textAlign: 'left',
              padding: '10px 9px',
              borderRadius: 14,
              border: `1px solid ${
                todayLog?.ovulationTest === 'peak' || todayLog?.ovulationTest === 'positive'
                  ? 'rgba(217,178,111,0.65)'
                  : 'var(--border-subtle)'
              }`,
              background:
                todayLog?.ovulationTest === 'peak' || todayLog?.ovulationTest === 'positive'
                  ? 'rgba(217,178,111,0.16)'
                  : 'rgba(7,7,10,0.48)',
              color: 'var(--ivory)',
              cursor: 'pointer',
            }}
          >
            <TestTube2
              size={16}
              color={
                todayLog?.ovulationTest === 'peak' || todayLog?.ovulationTest === 'positive'
                  ? '#D9B26F'
                  : '#9E96A8'
              }
              style={{ marginBottom: 5 }}
            />
            <div style={{ fontSize: '0.68rem', color: 'var(--ash)' }}>Test LH (OPK)</div>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, marginTop: 2 }}>
              {todayLog?.ovulationTest && todayLog.ovulationTest !== 'none'
                ? lhMeta?.label
                : 'Añadir'}
            </div>
          </button>

          <button
            onClick={() => onOpenLog(todayISO, 'biomarkers')}
            style={{
              textAlign: 'left',
              padding: '10px 9px',
              borderRadius: 14,
              border: `1px solid ${
                todayLog?.bbt ? 'rgba(217,178,111,0.42)' : 'var(--border-subtle)'
              }`,
              background: todayLog?.bbt ? 'rgba(217,178,111,0.1)' : 'rgba(7,7,10,0.48)',
              color: 'var(--ivory)',
              cursor: 'pointer',
            }}
          >
            <Thermometer
              size={16}
              color={todayLog?.bbt ? '#D9B26F' : '#9E96A8'}
              style={{ marginBottom: 5 }}
            />
            <div style={{ fontSize: '0.68rem', color: 'var(--ash)' }}>Temp. Basal</div>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, marginTop: 2 }}>
              {todayLog?.bbt ? `${todayLog.bbt.toFixed(2)} °C` : 'Añadir'}
            </div>
          </button>
        </div>

        <div
          style={{
            marginTop: 10,
            fontSize: '0.71rem',
            color: 'var(--mist)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <span>{fert.desc}</span>
          <button
            className="btn-ghost"
            style={{ width: '100%', padding: '7px 11px', fontSize: '0.75rem', borderColor: 'rgba(92,194,198,0.32)', color: '#9DE6E8' }}
            onClick={onOpenOvulationGuide}
          >
            <BookOpen size={14} />
            <span>Guía rápida: cómo detectar ovulación en ciclos irregulares</span>
          </button>
        </div>
      </section>

      {/* LIVE PRECISION METER CARD */}
      <section className="velvet-card" style={{ padding: '13px 15px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            cursor: 'pointer',
          }}
          onClick={() => setPrecisionExpanded((v) => !v)}
        >
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--ivory)' }}>
              Precisión del Reloj Lunar:{' '}
              <span style={{ color: 'var(--brass-gold)' }}>{precisionMeter.score}%</span>
            </div>
            <div style={{ fontSize: '0.71rem', color: 'var(--ash)' }}>
              {precisionMeter.levelLabel} · toca para ver cómo mejorarla
            </div>
          </div>
          <span className="phase-pill gold" style={{ fontSize: '0.68rem' }}>
            {precisionExpanded ? 'Ocultar' : 'Detalles'}
          </span>
        </div>

        {/* Progress Bar */}
        <div
          style={{
            marginTop: 9,
            height: 6,
            borderRadius: 99,
            background: 'rgba(242,234,216,0.08)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${Math.max(8, precisionMeter.score)}%`,
              borderRadius: 99,
              background: 'linear-gradient(90deg, #E33B57 0%, #5CC2C6 55%, #D9B26F 100%)',
              transition: 'width 0.35s ease',
            }}
          />
        </div>

        <div style={{ marginTop: 8, fontSize: '0.75rem', color: '#9DE6E8', lineHeight: 1.4 }}>
          <strong>Siguiente paso ideal:</strong> {precisionMeter.nextBestAction}
        </div>

        {precisionExpanded && (
          <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {precisionMeter.factors.map((f, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '0.74rem',
                  color: f.done ? 'var(--ivory)' : 'var(--mist)',
                  padding: '5px 8px',
                  borderRadius: 9,
                  background: 'rgba(7,7,10,0.45)',
                }}
              >
                <span>
                  {f.done ? '✦ ' : '○ '}
                  {f.label}
                </span>
                <span style={{ color: f.done ? '#5CC2C6' : 'var(--brass-gold)', fontWeight: 600 }}>
                  {f.done ? 'Activo' : f.boost}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Clinical Irregularity Alert Teaser (if detected) */}
      {topAlert && (
        <section
          className="velvet-card amber-edge"
          style={{ cursor: 'pointer' }}
          onClick={() => onNavigateTab('analytics')}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <AlertTriangle size={18} color="#DF8E4F" style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 600, color: '#F6C094' }}>
                {topAlert.title}
              </div>
              <div style={{ fontSize: '0.77rem', color: 'var(--ivory-soft)', marginTop: 3 }}>
                {topAlert.description}
              </div>
              <div
                style={{
                  fontSize: '0.74rem',
                  color: 'var(--brass-gold)',
                  marginTop: 6,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontWeight: 600,
                }}
              >
                Ver análisis completo ({prediction.alerts.length}{' '}
                {prediction.alerts.length === 1 ? 'observación' : 'observaciones'}) y reporte médico
                <ChevronRight size={14} />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Today's Logged Symptoms Summary Pill Bar (if anything logged today) */}
      {todayLog &&
        ((todayLog.symptoms?.length || 0) > 0 || (todayLog.moods?.length || 0) > 0 || todayLog.notes) && (
          <section className="velvet-card" style={{ padding: '13px 15px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 8,
              }}
            >
              <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--brass-gold)' }}>
                Registrado hoy
              </span>
              <button
                className="btn-ghost"
                style={{ padding: '4px 9px', fontSize: '0.74rem' }}
                onClick={() => onOpenLog(todayISO)}
              >
                Editar
              </button>
            </div>
            <div className="chip-grid">
              {[...(todayLog.symptoms || []), ...(todayLog.moods || [])].map((id) => (
                <span key={id} className="phase-pill" style={{ fontSize: '0.73rem' }}>
                  {ALL_TAG_LABELS[id] || id}
                </span>
              ))}
            </div>
            {todayLog.notes && (
              <p
                className="font-editorial"
                style={{
                  margin: '10px 0 0',
                  fontSize: '0.95rem',
                  fontStyle: 'italic',
                  color: 'var(--ivory-soft)',
                  borderLeft: '2px solid var(--border-brass)',
                  paddingLeft: 10,
                }}
              >
                “{todayLog.notes}”
              </p>
            )}
          </section>
        )}

      {/* Hormonal Insight + Partner Care Guide ("Hora del Té") */}
      <section className="velvet-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <Sparkles size={16} color="#D9B26F" />
          <h3
            className="font-editorial"
            style={{ margin: 0, fontSize: '1.12rem', fontWeight: 600, color: 'var(--ivory)' }}
          >
            Qué ocurre en su cuerpo hoy
          </h3>
        </div>
        <p style={{ margin: '0 0 8px', fontSize: '0.82rem', color: 'var(--ivory-soft)' }}>
          <strong style={{ color: 'var(--brass-gold)' }}>Hormonas:</strong> {phaseInfo.hormoneSummary}
        </p>
        <p style={{ margin: '0 0 8px', fontSize: '0.81rem', color: 'var(--ash)' }}>
          {phaseInfo.whatToExpect}
        </p>
        <p style={{ margin: 0, fontSize: '0.81rem', color: '#9DE6E8' }}>
          <strong>Autocuidado:</strong> {phaseInfo.selfCareTip}
        </p>

        {settings.showPartnerTips && (
          <>
            <BurtonDivider variant="rose" />
            <div style={{ marginTop: 6 }}>
              <button
                onClick={() => setPartnerExpanded((v) => !v)}
                style={{
                  width: '100%',
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                  color: 'var(--ivory)',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.86rem', fontWeight: 600 }}>
                  <HeartHandshake size={16} color="#E33B57" />
                  {phaseInfo.partnerTitle}
                </span>
                <CheshireSmileGlyph size={22} />
              </button>

              {partnerExpanded && (
                <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {phaseInfo.partnerTips.map((tip, idx) => (
                    <div
                      key={idx}
                      style={{
                        fontSize: '0.8rem',
                        color: 'var(--ivory-soft)',
                        padding: '8px 10px',
                        borderRadius: 11,
                        background: 'rgba(7,7,10,0.42)',
                        borderLeft: '2px solid var(--crimson-bright)',
                      }}
                    >
                      {tip}
                    </div>
                  ))}
                  <button
                    className="btn-ghost"
                    style={{ marginTop: 4, width: '100%', fontSize: '0.8rem' }}
                    onClick={onQuickSharePartner}
                  >
                    <Share2 size={15} />
                    <span>Compartir resumen de hoy con mi pareja</span>
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </section>

      {/* Quick Calendar Shortcut */}
      <button
        className="velvet-card"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'pointer',
          textAlign: 'left',
          padding: '13px 16px',
        }}
        onClick={() => onNavigateTab('calendar')}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Calendar size={18} color="#D9B26F" />
          <div>
            <div style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--ivory)' }}>
              Ver calendario lunar y ventana fértil
            </div>
            <div style={{ fontSize: '0.74rem', color: 'var(--ash)' }}>
              Marca días pasados rápidamente o revisa tus próximos meses
            </div>
          </div>
        </div>
        <ChevronRight size={17} color="#9E96A8" />
      </button>

      {/* Responsible Medical Disclaimer */}
      <p
        style={{
          fontSize: '0.7rem',
          color: 'var(--mist)',
          textAlign: 'center',
          margin: '4px 8px 0',
          lineHeight: 1.45,
        }}
      >
        Underland es una herramienta informativa de bienestar y registro personal. En ciclos
        irregulares las fechas estimadas son orientativas y no sustituyen anticoncepción ni
        orientación ginecológica profesional.
      </p>
    </div>
  );
};
