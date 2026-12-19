import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CupSoda,
  Droplets,
  Heart,
  Minus,
  Moon,
  Pill,
  Plus,
  Sparkles,
  TestTube2,
  Thermometer,
} from 'lucide-react';
import { CycleStore, createEmptyLog } from '../store/useCycleStore';
import {
  DISRUPTOR_OPTIONS,
  FLOW_OPTIONS,
  INTIMACY_OPTIONS,
  LH_TEST_OPTIONS,
  MEDICATION_OPTIONS,
  MOOD_OPTIONS,
  MUCUS_OPTIONS,
  PHYSICAL_SYMPTOMS,
  PREGNANCY_TEST_OPTIONS,
  SENSATION_OPTIONS,
} from '../data/catalogs';
import { addDays, formatFullDate } from '../utils/dateUtils';
import { getDaySummary } from '../engine/cycleEngine';
import { AbsolemButterflyIcon, PaintedRoseGlyph } from './BurtonOrnaments';

interface LogViewProps {
  store: CycleStore;
  initialDate: string;
  focusSection?: 'flow' | 'biomarkers';
  onOpenOvulationGuide: () => void;
  onSavedFeedback: (msg: string) => void;
}

export const LogView: React.FC<LogViewProps> = ({
  store,
  initialDate,
  focusSection,
  onOpenOvulationGuide,
  onSavedFeedback,
}) => {
  const { logs, cycles, prediction, todayISO, upsertLog } = store;
  const [selectedDate, setSelectedDate] = useState(initialDate || todayISO);
  const bioRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialDate) setSelectedDate(initialDate);
  }, [initialDate]);

  useEffect(() => {
    if (focusSection === 'biomarkers' && bioRef.current) {
      bioRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [focusSection]);

  const currentLog = logs[selectedDate] || createEmptyLog(selectedDate);
  const summary = getDaySummary(selectedDate, logs, cycles, prediction);

  const patch = (partial: Partial<typeof currentLog>) => {
    upsertLog(selectedDate, partial);
  };

  const toggleInArray = (field: 'symptoms' | 'moods' | 'medications' | 'disruptors', id: string) => {
    const arr = currentLog[field] || [];
    const next = arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id];
    patch({ [field]: next });
  };

  const adjustBbt = (delta: number) => {
    const base = typeof currentLog.bbt === 'number' ? currentLog.bbt : 36.45;
    const next = Math.round(Math.max(35.0, Math.min(39.0, base + delta)) * 100) / 100;
    patch({ bbt: next });
  };

  const selectedMucus = MUCUS_OPTIONS.find((m) => m.value === currentLog.cervicalMucus);
  const selectedSensation = SENSATION_OPTIONS.find(
    (s) => s.value === (currentLog.vaginalSensation || 'none')
  );

  // Check if BBT measurement time differs >90 min from usual wake time
  const bbtTimeWarning = (() => {
    if (!currentLog.bbt || !currentLog.bbtTime || !store.settings.typicalWakeTime) return false;
    const [h1, m1] = currentLog.bbtTime.split(':').map(Number);
    const [h2, m2] = store.settings.typicalWakeTime.split(':').map(Number);
    if (Number.isNaN(h1) || Number.isNaN(h2)) return false;
    const diffMin = Math.abs(h1 * 60 + m1 - (h2 * 60 + m2));
    return diffMin >= 90;
  })();

  return (
    <div className="screen-content">
      {/* Sticky-style Date Selector Card */}
      <div
        className="velvet-card brass-edge"
        style={{
          padding: '12px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <button
          className="icon-btn"
          onClick={() => setSelectedDate(addDays(selectedDate, -1))}
          aria-label="Día anterior"
        >
          <ChevronLeft size={18} />
        </button>

        <div style={{ textAlign: 'center', flex: 1 }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--brass-gold)', fontWeight: 600 }}>
            {selectedDate === todayISO
              ? 'HOY'
              : selectedDate === addDays(todayISO, -1)
              ? 'AYER'
              : selectedDate}
            {summary.cycleDay ? ` · Día ${summary.cycleDay} del ciclo` : ''}
          </div>
          <div
            className="font-editorial"
            style={{ fontSize: '1.14rem', fontWeight: 600 }}
          >
            {formatFullDate(selectedDate)}
          </div>
        </div>

        <button
          className="icon-btn"
          onClick={() => {
            const next = addDays(selectedDate, 1);
            if (next <= todayISO) setSelectedDate(next);
          }}
          disabled={selectedDate >= todayISO}
          style={selectedDate >= todayISO ? { opacity: 0.35 } : undefined}
          aria-label="Día siguiente"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {/* SECTION 1: Menstrual Flow (Painted Crimson Roses) */}
      <section className="velvet-card crimson-edge">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <PaintedRoseGlyph size={19} />
          <div>
            <h2 className="font-editorial" style={{ margin: 0, fontSize: '1.18rem', fontWeight: 600 }}>
              Flujo Menstrual
            </h2>
            <div style={{ fontSize: '0.73rem', color: 'var(--ash)' }}>
              El manchado se registra aparte y no rompe el cálculo del ciclo
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}>
          {FLOW_OPTIONS.map((opt) => {
            const active = currentLog.flow === opt.value;
            return (
              <button
                key={opt.value}
                className={`goth-chip ${active ? 'active-crimson' : ''}`}
                style={{
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  textAlign: 'left',
                  padding: '9px 10px',
                  gap: 2,
                }}
                onClick={() => patch({ flow: opt.value })}
              >
                <span style={{ fontWeight: 600, fontSize: '0.8rem' }}>{opt.label}</span>
                <span style={{ fontSize: '0.67rem', opacity: 0.78 }}>{opt.sub}</span>
              </button>
            );
          })}
        </div>

        {/* Irregular cycle special toggles */}
        {currentLog.flow !== 'none' && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 11 }}>
            <button
              className={`goth-chip ${currentLog.clots ? 'active-crimson' : ''}`}
              onClick={() => patch({ clots: !currentLog.clots })}
            >
              Coágulos
            </button>
            <button
              className={`goth-chip ${currentLog.forceCycleStart ? 'active' : ''}`}
              onClick={() => patch({ forceCycleStart: !currentLog.forceCycleStart })}
            >
              ✦ Marcar como Día 1 de nuevo ciclo
            </button>
          </div>
        )}
      </section>

      {/* SECTION 2: Ovulation Biomarkers (Gold standard for Irregular Cycles) */}
      <section ref={bioRef} className="velvet-card cheshire-edge">
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AbsolemButterflyIcon size={20} color="#5CC2C6" />
            <div>
              <h2 className="font-editorial" style={{ margin: 0, fontSize: '1.18rem', fontWeight: 600 }}>
                Señales de Ovulación
              </h2>
              <div style={{ fontSize: '0.73rem', color: 'var(--ash)' }}>
                La mejor forma de saber si estás ovulando en un ciclo irregular
              </div>
            </div>
          </div>
          <button
            className="icon-btn"
            style={{ fontSize: '0.72rem', height: 32, padding: '0 9px', borderColor: 'rgba(92,194,198,0.38)', color: '#9DE6E8' }}
            onClick={onOpenOvulationGuide}
            title="Cómo detectar ovulación en ciclos irregulares"
          >
            <BookOpen size={13} /> Guía
          </button>
        </div>

        {/* 2A. Cervical Mucus */}
        <div style={{ marginBottom: 14 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.8rem',
              fontWeight: 600,
              color: '#9DE6E8',
              marginBottom: 7,
            }}
          >
            <Droplets size={14} /> Moco Cervical
          </div>
          <div className="chip-grid">
            {MUCUS_OPTIONS.map((m) => {
              const active = currentLog.cervicalMucus === m.value;
              return (
                <button
                  key={m.value}
                  className={`goth-chip ${active ? 'active-cheshire' : ''}`}
                  onClick={() => patch({ cervicalMucus: m.value })}
                >
                  <span>{m.label}</span>
                  {m.fertile && (
                    <span
                      style={{
                        fontSize: '0.64rem',
                        padding: '1px 6px',
                        borderRadius: 99,
                        background: 'rgba(92,194,198,0.22)',
                        color: '#B6F5F7',
                      }}
                    >
                      {m.fertilityTag}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {selectedMucus && selectedMucus.value !== 'none' && (
            <div style={{ marginTop: 7, fontSize: '0.74rem', color: 'var(--ash)' }}>
              {selectedMucus.description}
            </div>
          )}
        </div>

        {/* 2A-bis. Vaginal Sensation (Billings / Sensiplan method) */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#9DE6E8', marginBottom: 7 }}>
            Sensación vaginal (detecta fertilidad incluso sin ver moco)
          </div>
          <div className="chip-grid">
            {SENSATION_OPTIONS.map((s) => {
              const active = (currentLog.vaginalSensation || 'none') === s.value;
              return (
                <button
                  key={s.value}
                  className={`goth-chip ${active ? (s.fertile ? 'active-cheshire' : 'active') : ''}`}
                  onClick={() => patch({ vaginalSensation: s.value })}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
          {selectedSensation && selectedSensation.value !== 'none' && (
            <div style={{ marginTop: 6, fontSize: '0.73rem', color: 'var(--ash)' }}>
              {selectedSensation.hint}
            </div>
          )}
        </div>

        {/* 2B. Ovulation Test (LH / OPK) */}
        <div style={{ marginBottom: 14 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.8rem',
              fontWeight: 600,
              color: 'var(--brass-gold)',
              marginBottom: 7,
            }}
          >
            <TestTube2 size={14} /> Test de Ovulación (Tira LH / OPK)
          </div>
          <div className="chip-grid">
            {LH_TEST_OPTIONS.map((lh) => {
              const active = currentLog.ovulationTest === lh.value;
              return (
                <button
                  key={lh.value}
                  className={`goth-chip ${active ? 'active' : ''}`}
                  onClick={() => patch({ ovulationTest: lh.value })}
                >
                  {lh.label}
                </button>
              );
            })}
          </div>
          <div style={{ marginTop: 6, fontSize: '0.72rem', color: 'var(--mist)' }}>
            Tip irregular/SOP: si detectas más de un pico LH en el mismo ciclo, la app toma en cuenta el último o lo confirma con temperatura basal.
          </div>
        </div>

        {/* 2C. Basal Body Temperature (BBT) */}
        <div
          style={{
            padding: '12px',
            borderRadius: 14,
            background: 'rgba(7,7,10,0.52)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 8,
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', fontWeight: 600, color: 'var(--brass-gold)' }}>
              <Thermometer size={15} /> Temperatura Basal (°C)
            </span>
            {currentLog.bbt !== undefined && currentLog.bbt !== null && (
              <button
                className="btn-ghost"
                style={{ padding: '3px 8px', fontSize: '0.7rem' }}
                onClick={() => patch({ bbt: null, bbtDisturbed: false })}
              >
                Borrar
              </button>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              className="icon-btn"
              onClick={() => adjustBbt(-0.05)}
              aria-label="Restar 0.05 grados"
            >
              <Minus size={16} />
            </button>
            <input
              type="number"
              step="0.01"
              min="35.0"
              max="39.0"
              placeholder="Ej. 36.45"
              className="goth-input"
              style={{ textAlign: 'center', fontWeight: 600, fontSize: '1.05rem' }}
              value={currentLog.bbt ?? ''}
              onChange={(e) => {
                const v = e.target.value;
                if (v === '') {
                  patch({ bbt: null });
                } else {
                  const num = parseFloat(v);
                  if (!Number.isNaN(num)) patch({ bbt: num });
                }
              }}
            />
            <button
              className="icon-btn"
              onClick={() => adjustBbt(0.05)}
              aria-label="Sumar 0.05 grados"
            >
              <Plus size={16} />
            </button>
          </div>

          <div style={{ marginTop: 9, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <button
              className={`goth-chip ${currentLog.bbtDisturbed ? 'active-crimson' : ''}`}
              style={{ fontSize: '0.74rem', padding: '6px 10px' }}
              onClick={() => patch({ bbtDisturbed: !currentLog.bbtDisturbed })}
            >
              {currentLog.bbtDisturbed ? '✓ ' : ''}Alterada (fiebre, mal sueño, alcohol)
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', color: 'var(--ash)' }}>
              <span>Hora:</span>
              <input
                type="time"
                className="goth-input"
                style={{ width: 96, padding: '5px 7px', fontSize: '0.76rem' }}
                value={currentLog.bbtTime || ''}
                onChange={(e) => patch({ bbtTime: e.target.value })}
              />
            </div>
          </div>
          {bbtTimeWarning && !currentLog.bbtDisturbed && (
            <div style={{ marginTop: 6, fontSize: '0.71rem', color: '#F6C094' }}>
              Esta medición difiere ≥90 min de tu hora habitual ({store.settings.typicalWakeTime}). Si varió mucho, puedes marcarla como «Alterada».
            </div>
          )}
          <div style={{ marginTop: 6, fontSize: '0.7rem', color: 'var(--mist)' }}>
            Mídela justo al despertar antes de levantarte. 3 días altos seguidos confirman la ovulación.
          </div>
        </div>

        {/* 2D. Pregnancy Test (Quick optional row) */}
        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: '0.76rem', color: 'var(--ash)', marginBottom: 6 }}>
            Test de embarazo (opcional)
          </div>
          <div className="chip-grid">
            {PREGNANCY_TEST_OPTIONS.map((pt) => (
              <button
                key={pt.value}
                className={`goth-chip ${
                  (currentLog.pregnancyTest || 'none') === pt.value ? 'active' : ''
                }`}
                style={{ fontSize: '0.75rem', padding: '6px 10px' }}
                onClick={() => patch({ pregnancyTest: pt.value })}
              >
                {pt.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3: Cramps & Physical Symptoms */}
      <section className="velvet-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <Sparkles size={16} color="#E33B57" />
          <h2 className="font-editorial" style={{ margin: 0, fontSize: '1.16rem', fontWeight: 600 }}>
            Cólicos y Síntomas Físicos
          </h2>
        </div>

        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: '0.76rem', color: 'var(--ash)', marginBottom: 6 }}>
            Intensidad de cólicos
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
            {[
              { val: 0 as const, label: 'Ninguno' },
              { val: 1 as const, label: 'Suave' },
              { val: 2 as const, label: 'Moderado' },
              { val: 3 as const, label: 'Fuerte' },
            ].map((c) => (
              <button
                key={c.val}
                className={`goth-chip ${(currentLog.cramps || 0) === c.val ? 'active-crimson' : ''}`}
                style={{ justifyContent: 'center', padding: '8px 4px', fontSize: '0.77rem' }}
                onClick={() => patch({ cramps: c.val })}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="chip-grid">
          {PHYSICAL_SYMPTOMS.map((item) => {
            const active = (currentLog.symptoms || []).includes(item.id);
            return (
              <button
                key={item.id}
                className={`goth-chip ${active ? 'active' : ''}`}
                title={item.hint}
                onClick={() => toggleInArray('symptoms', item.id)}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION 4: Moods & Stress (Critical for Irregularity) */}
      <section className="velvet-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <Moon size={16} color="#A678B5" />
          <div>
            <h2 className="font-editorial" style={{ margin: 0, fontSize: '1.16rem', fontWeight: 600 }}>
              Ánimo y Nivel de Estrés
            </h2>
            <div style={{ fontSize: '0.72rem', color: 'var(--ash)' }}>
              El estrés elevado puede retrasar la ovulación y alargar el ciclo
            </div>
          </div>
        </div>

        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: '0.76rem', color: 'var(--ash)', marginBottom: 6 }}>
            Estrés de hoy
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
            {[
              { val: 0 as const, label: 'Calma' },
              { val: 1 as const, label: 'Leve' },
              { val: 2 as const, label: 'Medio' },
              { val: 3 as const, label: 'Alto' },
            ].map((s) => (
              <button
                key={s.val}
                className={`goth-chip ${(currentLog.stressLevel || 0) === s.val ? 'active-plum' : ''}`}
                style={{ justifyContent: 'center', padding: '8px 4px', fontSize: '0.77rem' }}
                onClick={() => patch({ stressLevel: s.val })}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="chip-grid">
          {MOOD_OPTIONS.map((m) => {
            const active = (currentLog.moods || []).includes(m.id);
            return (
              <button
                key={m.id}
                className={`goth-chip ${active ? 'active-plum' : ''}`}
                onClick={() => toggleInArray('moods', m.id)}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {/* Factors that shift irregular cycles */}
        <div style={{ marginTop: 13, paddingTop: 11, borderTop: '1px solid var(--border-subtle)' }}>
          <div style={{ fontSize: '0.76rem', color: 'var(--brass-gold)', marginBottom: 6 }}>
            Factores que pueden retrasar la ovulación
          </div>
          <div className="chip-grid">
            {DISRUPTOR_OPTIONS.map((d) => {
              const active = (currentLog.disruptors || []).includes(d.id);
              return (
                <button
                  key={d.id}
                  className={`goth-chip ${active ? 'active' : ''}`}
                  style={{ fontSize: '0.76rem', padding: '6px 10px' }}
                  title={d.hint}
                  onClick={() => toggleInArray('disruptors', d.id)}
                >
                  {d.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 5: Intimacy, Hydration ("Bébeme"), Sleep & Supplements */}
      <section className="velvet-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <Heart size={16} color="#D9B26F" />
          <h2 className="font-editorial" style={{ margin: 0, fontSize: '1.16rem', fontWeight: 600 }}>
            Íntimo, Descanso y Cuidado
          </h2>
        </div>

        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: '0.76rem', color: 'var(--ash)', marginBottom: 6 }}>Vida íntima</div>
          <div className="chip-grid">
            {INTIMACY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                className={`goth-chip ${(currentLog.intimacy || 'none') === opt.value ? 'active' : ''}`}
                onClick={() => patch({ intimacy: opt.value })}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Sleep & Water ("Bébeme") */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
          <div
            style={{
              padding: 10,
              borderRadius: 13,
              background: 'rgba(7,7,10,0.45)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ fontSize: '0.72rem', color: 'var(--ash)', marginBottom: 6 }}>
              Sueño (horas)
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <button
                className="icon-btn"
                style={{ minWidth: 32, height: 32, padding: 0 }}
                onClick={() =>
                  patch({ sleepHours: Math.max(0, (currentLog.sleepHours ?? 7.5) - 0.5) })
                }
              >
                <Minus size={14} />
              </button>
              <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>
                {currentLog.sleepHours ?? '—'} h
              </span>
              <button
                className="icon-btn"
                style={{ minWidth: 32, height: 32, padding: 0 }}
                onClick={() =>
                  patch({ sleepHours: Math.min(16, (currentLog.sleepHours ?? 7) + 0.5) })
                }
              >
                <Plus size={14} />
              </button>
            </div>
          </div>

          <div
            style={{
              padding: 10,
              borderRadius: 13,
              background: 'rgba(7,7,10,0.45)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div
              style={{
                fontSize: '0.72rem',
                color: '#9DE6E8',
                marginBottom: 6,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <CupSoda size={12} /> «Bébeme» (vasos)
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <button
                className="icon-btn"
                style={{ minWidth: 32, height: 32, padding: 0 }}
                onClick={() =>
                  patch({ waterGlasses: Math.max(0, (currentLog.waterGlasses ?? 0) - 1) })
                }
              >
                <Minus size={14} />
              </button>
              <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>
                {currentLog.waterGlasses ?? 0}
              </span>
              <button
                className="icon-btn"
                style={{ minWidth: 32, height: 32, padding: 0 }}
                onClick={() =>
                  patch({ waterGlasses: Math.min(20, (currentLog.waterGlasses ?? 0) + 1) })
                }
              >
                <Plus size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Medications & Supplements */}
        <div>
          <div
            style={{
              fontSize: '0.76rem',
              color: 'var(--ash)',
              marginBottom: 6,
              display: 'flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <Pill size={13} /> Suplementos y medicación
          </div>
          <div className="chip-grid">
            {MEDICATION_OPTIONS.map((med) => {
              const active = (currentLog.medications || []).includes(med.id);
              return (
                <button
                  key={med.id}
                  className={`goth-chip ${active ? 'active' : ''}`}
                  title={med.hint}
                  onClick={() => toggleInArray('medications', med.id)}
                >
                  {med.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 6: Free Notes */}
      <section className="velvet-card">
        <label
          htmlFor="mirror-notes"
          className="font-editorial"
          style={{ display: 'block', fontSize: '1.14rem', fontWeight: 600, marginBottom: 8 }}
        >
          Notas del Espejo
        </label>
        <textarea
          id="mirror-notes"
          className="goth-textarea"
          rows={3}
          placeholder="¿Algo especial hoy? Cambios de rutina, viajes, estrés, medicamentos o sensaciones..."
          value={currentLog.notes || ''}
          onChange={(e) => patch({ notes: e.target.value })}
        />

        <button
          className="btn-crimson"
          style={{ width: '100%', marginTop: 12 }}
          onClick={() => onSavedFeedback(`Registro del ${selectedDate} guardado en tu dispositivo`)}
        >
          <CheckCircle2 size={17} />
          <span>Todo se guarda automáticamente · Confirmar</span>
        </button>
      </section>
    </div>
  );
};
