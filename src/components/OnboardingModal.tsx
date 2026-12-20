import React, { useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { CycleStore } from '../store/useCycleStore';
import { ContraceptionMode, IrregularProfile, TrackingDepth } from '../types/cycle';
import { addDays } from '../utils/dateUtils';
import {
  CONTRACEPTION_OPTIONS,
  IRREGULAR_CAUSE_OPTIONS,
  PERSONAL_OVULATION_SIGN_OPTIONS,
  PERSONAL_PMS_SIGN_OPTIONS,
  TRACKING_DEPTH_OPTIONS,
} from '../data/catalogs';
import { KeyholeCrest, StorybookBanner } from './BurtonOrnaments';

interface OnboardingModalProps {
  store: CycleStore;
  isRecalibration?: boolean;
  onClose?: () => void;
  onFinish: (msg?: string) => void;
}

const PROFILE_PRESETS: Array<{
  id: IrregularProfile;
  title: string;
  desc: string;
  min: number;
  max: number;
}> = [
  {
    id: 'variable',
    title: 'Irregular variable',
    desc: 'Cambia bastante cada mes (ej. 25–42 días)',
    min: 25,
    max: 42,
  },
  {
    id: 'long_pcos',
    title: 'Ciclos largos / SOP',
    desc: 'Suele tardar mucho en llegar (ej. 32–60 días)',
    min: 32,
    max: 58,
  },
  {
    id: 'unpredictable_bio',
    title: 'Muy impredecible / salta meses',
    desc: 'Sin patrón fijo · priorizar señales corporales y ovulación',
    min: 24,
    max: 65,
  },
];

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  store,
  isRecalibration = false,
  onClose,
  onFinish,
}) => {
  const { settings, todayISO, updateSettings, logPeriodRange } = store;

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Personal profile & irregular causes
  const [name, setName] = useState(settings.displayName || '');
  const [profile, setProfile] = useState<IrregularProfile>(settings.irregularProfile || 'variable');
  const [minDays, setMinDays] = useState(settings.typicalMinDays || 25);
  const [maxDays, setMaxDays] = useState(settings.typicalMaxDays || 42);
  const [causes, setCauses] = useState<string[]>(
    settings.irregularCauses?.length ? settings.irregularCauses : ['unknown_exploring']
  );

  // Step 2: Contraception & Tracking depth
  const [contraception, setContraception] = useState<ContraceptionMode>(
    settings.contraceptionMode || 'none_or_barrier'
  );
  const [trackingDepth, setTrackingDepth] = useState<TrackingDepth>(
    settings.trackingDepth || 'mucus_symptoms'
  );
  const [wakeTime, setWakeTime] = useState(settings.typicalWakeTime || '07:00');

  // Step 3: Historical periods (the more dates she enters, the smarter it starts!)
  const [includeHistory, setIncludeHistory] = useState(!isRecalibration);
  const [periodDuration, setPeriodDuration] = useState(5);
  const [pastStarts, setPastStarts] = useState<string[]>([addDays(todayISO, -14)]);

  // Step 4: Personal Body Signature
  const [ovSigns, setOvSigns] = useState<string[]>(settings.personalOvulationSigns || ['ovulation_pain']);
  const [pmsSigns, setPmsSigns] = useState<string[]>(
    settings.personalPmsSigns || ['tender_breasts', 'bloating']
  );

  // Quick Cloud Connect mode (for Partner entering LUNA-... or Owner restoring OWN-...)
  const [showCodeConnect, setShowCodeConnect] = useState(false);
  const [codeDraft, setCodeDraft] = useState('');
  const [codeBusy, setCodeBusy] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);

  const handleConnectExistingCode = async () => {
    setCodeError(null);
    setCodeBusy(true);
    const res = await store.connectWithCode(codeDraft);
    setCodeBusy(false);
    if (!res.ok) {
      setCodeError(res.error || 'Código no válido');
      return;
    }
    onFinish(
      res.role === 'partner'
        ? 'Conectado en tiempo real · Vista de Pareja activa'
        : 'Tu diario y respaldo en la nube fueron restaurados'
    );
  };

  const selectProfilePreset = (preset: (typeof PROFILE_PRESETS)[number]) => {
    setProfile(preset.id);
    setMinDays(preset.min);
    setMaxDays(preset.max);
  };

  const toggleItem = (list: string[], setList: (v: string[]) => void, id: string) => {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const addAnotherPastPeriod = () => {
    const earliest = [...pastStarts].sort()[0] || todayISO;
    const avgGap = Math.round((minDays + maxDays) / 2) || 35;
    setPastStarts((prev) => [...prev, addDays(earliest, -avgGap)]);
  };

  const updatePastDate = (idx: number, val: string) => {
    setPastStarts((prev) => prev.map((d, i) => (i === idx ? val : d)));
  };

  const removePastDate = (idx: number) => {
    setPastStarts((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleComplete = () => {
    const safeMin = Math.max(18, Math.min(45, minDays));
    const safeMax = Math.max(safeMin + 4, Math.min(90, maxDays));

    updateSettings({
      displayName: name.trim(),
      irregularProfile: profile,
      irregularCauses: causes,
      contraceptionMode: contraception,
      trackingDepth,
      typicalWakeTime: wakeTime,
      personalOvulationSigns: ovSigns,
      personalPmsSigns: pmsSigns,
      typicalMinDays: safeMin,
      typicalMaxDays: safeMax,
      onboardingDone: true,
      isDemoData: false,
    });

    if (includeHistory) {
      const validDates = Array.from(
        new Set(pastStarts.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= todayISO))
      ).sort();
      for (const start of validDates) {
        logPeriodRange(start, periodDuration);
      }
    }

    onFinish(
      isRecalibration
        ? 'Calibración personal actualizada'
        : 'Reloj lunar calibrado para tu ciclo irregular'
    );
  };

  const stepTitles: Record<1 | 2 | 3 | 4, { k: string; title: string; sub: string }> = {
    1: {
      k: 'Paso 1 de 4 · Tu Ritmo',
      title: 'Calibremos tu ciclo irregular',
      sub: 'Todos estos datos se guardan solo en tu iPhone y nunca salen a internet.',
    },
    2: {
      k: 'Paso 2 de 4 · Precisión',
      title: '¿Cómo quieres detectar ovulación?',
      sub: 'En ciclos irregulares el calendario solo no basta: las señales reales suben la precisión hasta ~95%.',
    },
    3: {
      k: 'Paso 3 de 4 · Historial',
      title: 'Tus últimos periodos',
      sub: 'Si recuerdas 2 o más fechas pasadas (de notas o chats), el reloj calcula tu variabilidad real desde hoy.',
    },
    4: {
      k: 'Paso 4 de 4 · Firma Corporal',
      title: 'Las pistas propias de tu cuerpo',
      sub: 'Cuando estas señales aparezcan en un ciclo largo, Underland te avisará en vivo.',
    },
  };

  const currentMeta = stepTitles[step];

  return (
    <div
      className="modal-backdrop"
      style={{ alignItems: 'center', background: 'rgba(5, 5, 8, 0.97)', animation: 'none' }}
    >
      <div className="modal-sheet gothic-frame" style={{ maxWidth: 440 }}>
        <StorybookBanner
          art={step === 1 ? 'keyhole-portal' : step === 2 ? 'phase-fertile' : step === 3 ? 'phase-menstrual' : 'phase-ovulation'}
          height={102}
          edgeBleed="modal"
          showSuits
          eyebrow={currentMeta.k}
          caption="Underland · El Reloj Lunar de Alicia"
          rightSlot={
            isRecalibration && onClose ? (
              <button
                className="icon-btn"
                style={{ minWidth: 30, height: 30, padding: 0, background: 'rgba(7,7,10,0.75)' }}
                onClick={onClose}
              >
                <X size={14} />
              </button>
            ) : (
              <KeyholeCrest size={30} />
            )
          }
        />

        {/* 4-Step Progress Segments */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, marginBottom: 14 }}>
          {[1, 2, 3, 4].map((s) => (
            <div
              key={s}
              style={{
                height: 4,
                borderRadius: 99,
                background: s <= step ? 'linear-gradient(90deg, #5CC2C6, #D9B26F)' : 'rgba(242,234,216,0.1)',
                transition: 'all 0.2s ease',
              }}
            />
          ))}
        </div>

        <h1 className="font-editorial" style={{ margin: '0 0 4px', fontSize: '1.45rem', fontWeight: 600 }}>
          {currentMeta.title}
        </h1>
        <p style={{ margin: '0 0 14px', fontSize: '0.78rem', color: 'var(--ash)', lineHeight: 1.45 }}>
          {currentMeta.sub}
        </p>

        {/* ================= STEP 1: Profile & Causes ================= */}
        {step === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.74rem', color: 'var(--ash)', marginBottom: 4 }}>
                ¿Cómo te gustaría llamarte aquí? (opcional)
              </label>
              <input
                type="text"
                className="goth-input"
                style={{ padding: '9px 12px' }}
                placeholder="Ej. Alicia"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--ash)', marginBottom: 6 }}>
                ¿Qué describe mejor tu irregularidad?
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {PROFILE_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    className={`goth-chip ${profile === p.id ? 'active-cheshire' : ''}`}
                    style={{
                      width: '100%',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      textAlign: 'left',
                      gap: 1,
                      padding: '8px 11px',
                    }}
                    onClick={() => selectProfilePreset(p)}
                  >
                    <span style={{ fontWeight: 600, fontSize: '0.82rem' }}>{p.title}</span>
                    <span style={{ fontSize: '0.71rem', opacity: 0.82 }}>{p.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.71rem', color: 'var(--ash)', marginBottom: 4 }}>
                  Ciclo más corto habitual (días)
                </label>
                <input
                  type="number"
                  min={18}
                  max={45}
                  className="goth-input"
                  style={{ padding: '8px', textAlign: 'center' }}
                  value={minDays}
                  onChange={(e) => setMinDays(parseInt(e.target.value, 10) || 25)}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.71rem', color: 'var(--ash)', marginBottom: 4 }}>
                  Ciclo más largo habitual (días)
                </label>
                <input
                  type="number"
                  min={25}
                  max={90}
                  className="goth-input"
                  style={{ padding: '8px', textAlign: 'center' }}
                  value={maxDays}
                  onChange={(e) => setMaxDays(parseInt(e.target.value, 10) || 45)}
                />
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--ash)', marginBottom: 6 }}>
                ¿Conoces alguna posible causa? (puedes elegir varias)
              </div>
              <div className="chip-grid">
                {IRREGULAR_CAUSE_OPTIONS.map((c) => {
                  const active = causes.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      className={`goth-chip ${active ? 'active' : ''}`}
                      style={{ fontSize: '0.75rem', padding: '7px 10px' }}
                      title={c.note}
                      onClick={() => toggleItem(causes, setCauses, c.id)}
                    >
                      {active ? '✓ ' : ''}
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ================= STEP 2: Contraception & Tracking Depth ================= */}
        {step === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
            <div>
              <div style={{ fontSize: '0.76rem', color: 'var(--ash)', marginBottom: 6 }}>
                ¿Usas actualmente algún método anticonceptivo?
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {CONTRACEPTION_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    className={`goth-chip ${contraception === opt.value ? 'active-crimson' : ''}`}
                    style={{
                      width: '100%',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      textAlign: 'left',
                      gap: 2,
                      padding: '9px 11px',
                    }}
                    onClick={() => setContraception(opt.value)}
                  >
                    <span style={{ fontWeight: 600, fontSize: '0.8rem' }}>{opt.label}</span>
                    <span style={{ fontSize: '0.7rem', opacity: 0.82 }}>{opt.sub}</span>
                  </button>
                ))}
              </div>
            </div>

            {contraception !== 'hormonal' && (
              <div>
                <div style={{ fontSize: '0.76rem', color: 'var(--ash)', marginBottom: 6 }}>
                  Nivel de seguimiento para detectar ovulación
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {TRACKING_DEPTH_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      className={`goth-chip ${trackingDepth === opt.value ? 'active-cheshire' : ''}`}
                      style={{
                        width: '100%',
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                        textAlign: 'left',
                        gap: 2,
                        padding: '9px 11px',
                      }}
                      onClick={() => setTrackingDepth(opt.value)}
                    >
                      <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                        <span style={{ fontWeight: 600, fontSize: '0.8rem' }}>{opt.label}</span>
                        <span style={{ fontSize: '0.68rem', color: 'var(--brass-gold)', whiteSpace: 'nowrap' }}>
                          {opt.accuracy}
                        </span>
                      </div>
                      <span style={{ fontSize: '0.7rem', opacity: 0.82 }}>{opt.desc}</span>
                    </button>
                  ))}
                </div>

                {trackingDepth === 'symptothermal_bbt' && (
                  <div
                    style={{
                      marginTop: 8,
                      padding: 10,
                      borderRadius: 12,
                      background: 'rgba(7,7,10,0.52)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <div style={{ fontSize: '0.74rem', color: 'var(--ivory-soft)' }}>
                      Hora habitual al despertar (para BBT)
                    </div>
                    <input
                      type="time"
                      className="goth-input"
                      style={{ width: 112, padding: '6px 8px', fontSize: '0.82rem' }}
                      value={wakeTime}
                      onChange={(e) => setWakeTime(e.target.value)}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ================= STEP 3: Past Periods History ================= */}
        {step === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                {isRecalibration ? '¿Agregar fechas pasadas adicionales?' : '¿Recuerdas fechas de tus últimos periodos?'}
              </span>
              <button
                className={`goth-chip ${includeHistory ? 'active-crimson' : ''}`}
                style={{ padding: '5px 10px', fontSize: '0.73rem' }}
                onClick={() => setIncludeHistory((v) => !v)}
              >
                {includeHistory ? 'Sí, anotarlas' : 'Omitir por ahora'}
              </button>
            </div>

            {includeHistory ? (
              <div
                style={{
                  padding: 12,
                  borderRadius: 14,
                  background: 'rgba(7,7,10,0.55)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ fontSize: '0.73rem', color: '#9DE6E8', lineHeight: 1.4 }}>
                  {pastStarts.length >= 3
                    ? `✦ ¡Genial! Con ${pastStarts.length} fechas podremos calcular tu mediana real y rango de variabilidad desde el primer minuto.`
                    : 'Anota el primer día de cada periodo que recuerdes (aunque sea aproximado). Puedes añadir hasta 10.'}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 205, overflowY: 'auto' }}>
                  {pastStarts.map((dt, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: '0.72rem', color: 'var(--mist)', width: 22 }}>#{idx + 1}</span>
                      <input
                        type="date"
                        max={todayISO}
                        className="goth-input"
                        style={{ padding: '7px 10px', fontSize: '0.84rem', flex: 1 }}
                        value={dt}
                        onChange={(e) => updatePastDate(idx, e.target.value)}
                      />
                      {pastStarts.length > 1 && (
                        <button
                          className="icon-btn"
                          style={{ minWidth: 34, height: 34, padding: 0 }}
                          onClick={() => removePastDate(idx)}
                          aria-label="Quitar fecha"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 4 }}>
                  {pastStarts.length < 10 ? (
                    <button
                      className="btn-brass"
                      style={{ padding: '7px 11px', fontSize: '0.75rem' }}
                      onClick={addAnotherPastPeriod}
                    >
                      <Plus size={14} /> Añadir periodo anterior
                    </button>
                  ) : (
                    <span />
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.73rem', color: 'var(--ash)' }}>
                    <span>Días de sangrado:</span>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      className="goth-input"
                      style={{ width: 52, padding: '6px 5px', fontSize: '0.82rem', textAlign: 'center' }}
                      value={periodDuration}
                      onChange={(e) =>
                        setPeriodDuration(Math.max(1, Math.min(12, parseInt(e.target.value, 10) || 5)))
                      }
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div
                style={{
                  padding: 13,
                  borderRadius: 14,
                  background: 'rgba(7,7,10,0.45)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '0.78rem',
                  color: 'var(--ash)',
                  lineHeight: 1.5,
                }}
              >
                No hay problema. Podrás marcar el inicio de tu próximo periodo con un toque en{' '}
                <strong style={{ color: 'var(--ivory)' }}>«Me bajó hoy»</strong> o añadir fechas pasadas después en el Calendario.
              </div>
            )}
          </div>
        )}

        {/* ================= STEP 4: Personal Body Signature ================= */}
        {step === 4 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
            <div>
              <div style={{ fontSize: '0.77rem', fontWeight: 600, color: '#9DE6E8', marginBottom: 6 }}>
                ¿Qué señales notas a veces cerca de ovular?
              </div>
              <div className="chip-grid">
                {PERSONAL_OVULATION_SIGN_OPTIONS.map((opt) => {
                  const active = ovSigns.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      className={`goth-chip ${active ? 'active-cheshire' : ''}`}
                      style={{ fontSize: '0.76rem' }}
                      onClick={() => toggleItem(ovSigns, setOvSigns, opt.id)}
                    >
                      {active ? '✓ ' : ''}
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.77rem', fontWeight: 600, color: '#FF9EB0', marginBottom: 6 }}>
                ¿Qué síntomas te avisan días antes de que baje?
              </div>
              <div className="chip-grid">
                {PERSONAL_PMS_SIGN_OPTIONS.map((opt) => {
                  const active = pmsSigns.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      className={`goth-chip ${active ? 'active-crimson' : ''}`}
                      style={{ fontSize: '0.76rem' }}
                      onClick={() => toggleItem(pmsSigns, setPmsSigns, opt.id)}
                    >
                      {active ? '✓ ' : ''}
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                padding: 11,
                borderRadius: 13,
                background: 'rgba(217,178,111,0.1)',
                border: '1px solid rgba(217,178,111,0.32)',
                fontSize: '0.75rem',
                color: 'var(--ivory-soft)',
                lineHeight: 1.45,
                display: 'flex',
                gap: 8,
              }}
            >
              <Sparkles size={16} color="#D9B26F" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                Todo está listo. Cada día solo tomará <strong>10 segundos</strong> marcar tu sensación o moco para que el reloj aprenda tu cuerpo con exactitud.
              </div>
            </div>
          </div>
        )}

        {/* Navigation Footer */}
        <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
          {step > 1 && (
            <button
              className="btn-ghost"
              onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : 1))}
            >
              <ChevronLeft size={16} /> Atrás
            </button>
          )}
          {step < 4 ? (
            <button
              className="btn-crimson"
              style={{ flex: 1 }}
              onClick={() => setStep((s) => (s < 4 ? ((s + 1) as 1 | 2 | 3 | 4) : 4))}
            >
              <span>Continuar</span>
              <ChevronRight size={16} />
            </button>
          ) : (
            <button className="btn-crimson" style={{ flex: 1 }} onClick={handleComplete}>
              <Check size={16} />
              <span>{isRecalibration ? 'Guardar calibración' : 'Entrar a Underland'}</span>
            </button>
          )}
        </div>

        {/* Partner or Existing Cloud Vault Entry on Step 1 */}
        {step === 1 && !isRecalibration && (
          <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
            {!showCodeConnect ? (
              <button
                className="btn-ghost"
                style={{ width: '100%', fontSize: '0.78rem', color: '#9DE6E8', borderColor: 'rgba(92,194,198,0.28)' }}
                onClick={() => setShowCodeConnect(true)}
              >
                ¿Eres su pareja o ya tienes una llave de nube? Conectar con código →
              </button>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <div style={{ fontSize: '0.74rem', color: 'var(--ivory-soft)' }}>
                  Pega el <strong>Código de Pareja</strong> (<code>LUNA-...</code>) o tu{' '}
                  <strong>Llave de Recuperación</strong> (<code>OWN-...</code>):
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    type="text"
                    className="goth-input"
                    style={{ padding: '8px 10px', fontSize: '0.84rem', textTransform: 'uppercase' }}
                    placeholder="LUNA-XXXX-XXXX-XXXX"
                    value={codeDraft}
                    onChange={(e) => setCodeDraft(e.target.value)}
                  />
                  <button
                    className="btn-brass"
                    disabled={codeBusy}
                    onClick={handleConnectExistingCode}
                  >
                    {codeBusy ? '...' : 'Conectar'}
                  </button>
                </div>
                {codeError && <div style={{ fontSize: '0.73rem', color: '#FF9EB0' }}>{codeError}</div>}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
