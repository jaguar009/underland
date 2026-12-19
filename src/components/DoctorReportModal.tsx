import React from 'react';
import { Copy, Printer, X } from 'lucide-react';
import { CycleStore } from '../store/useCycleStore';
import { diffDays, formatFullDate, formatShortDate } from '../utils/dateUtils';
import { ALL_TAG_LABELS, PHASE_INFO } from '../data/catalogs';

interface DoctorReportModalProps {
  store: CycleStore;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export const DoctorReportModal: React.FC<DoctorReportModalProps> = ({
  store,
  onClose,
  onToast,
}) => {
  const { cycles, prediction, settings, todayISO } = store;
  const { stats, alerts, symptomCorrelations } = prediction;

  const copyPlainSummary = async () => {
    const lines = [
      `REPORTE DE SEGUIMIENTO MENSTRUAL (${formatFullDate(todayISO)})`,
      settings.displayName ? `Paciente: ${settings.displayName}` : '',
      `Ciclos completos analizados: ${stats.includedCompletedCycles}`,
      `Duración mediana: ${stats.medianLength} días | Rango: ${stats.minLength ?? '—'}–${stats.maxLength ?? '—'} días | Variabilidad: ${stats.variabilityRange} días`,
      `Duración media del sangrado: ${stats.averagePeriodLength} días | Fase lútea estimada: ${stats.effectiveLutealLength} días`,
      '',
      'HISTORIAL DE CICLOS:',
      ...cycles.slice(-12).map((c) => {
        const len = typeof c.length === 'number' ? `${c.length} días` : `En curso (Día ${diffDays(c.startDate, todayISO) + 1})`;
        return `- Inicio ${c.startDate}: ${len}, sangrado ${c.periodLength}d, manchado ${c.spottingDates.length}d${
          c.ovulationDate ? `, ovulación estimada/confirmada ${c.ovulationDate} (${c.ovulationSource})` : ''
        }${c.excludedFromStats ? ' [Excluido de promedio]' : ''}`;
      }),
      '',
      'OBSERVACIONES DE IRREGULARIDAD:',
      ...(alerts.length > 0 ? alerts.map((a) => `- ${a.title}: ${a.clinicalNote}`) : ['- Ninguna alerta destacada.']),
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      onToast('Resumen clínico copiado al portapapeles');
    } catch {
      onToast('No se pudo copiar automáticamente; usa Imprimir / Guardar PDF');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-sheet print-only-report"
        style={{ maxWidth: 520 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="no-print"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 14,
          }}
        >
          <span className="font-caps" style={{ fontSize: '0.8rem', color: 'var(--brass-gold)' }}>
            Reporte Clínico · Ginecología
          </span>
          <button className="icon-btn" onClick={onClose} aria-label="Cerrar reporte">
            <X size={16} />
          </button>
        </div>

        <h2
          className="font-editorial"
          style={{ margin: '0 0 4px', fontSize: '1.5rem', fontWeight: 600 }}
        >
          Resumen de Ciclo Menstrual
        </h2>
        <div style={{ fontSize: '0.78rem', color: 'var(--ash)', marginBottom: 14 }}>
          Generado el {formatFullDate(todayISO)}
          {settings.displayName ? ` · ${settings.displayName}` : ''}
        </div>

        {/* Summary KPI Strip */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: 8,
            marginBottom: 14,
            fontSize: '0.8rem',
          }}
        >
          <div style={{ padding: 10, borderRadius: 12, border: '1px solid var(--border-subtle)' }}>
            <div style={{ color: 'var(--ash)', fontSize: '0.72rem' }}>Mediana / Rango de ciclos</div>
            <strong>
              {stats.includedCompletedCycles > 0
                ? `${stats.medianLength} d (${stats.minLength}–${stats.maxLength} d)`
                : 'Datos insuficientes'}
            </strong>
          </div>
          <div style={{ padding: 10, borderRadius: 12, border: '1px solid var(--border-subtle)' }}>
            <div style={{ color: 'var(--ash)', fontSize: '0.72rem' }}>Variabilidad / Sangrado</div>
            <strong>
              {stats.variabilityRange}d amplitud · {stats.averagePeriodLength}d flujo
            </strong>
          </div>
        </div>

        {/* Cycles Table */}
        <h3 style={{ fontSize: '0.84rem', margin: '0 0 8px', color: 'var(--brass-gold)' }}>
          Últimos ciclos registrados
        </h3>
        <div style={{ overflowX: 'auto', marginBottom: 14 }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '0.76rem',
              textAlign: 'left',
            }}
          >
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-brass)', color: 'var(--ash)' }}>
                <th style={{ padding: '6px 4px' }}>Inicio</th>
                <th style={{ padding: '6px 4px' }}>Duración</th>
                <th style={{ padding: '6px 4px' }}>Sangrado</th>
                <th style={{ padding: '6px 4px' }}>Ovulación</th>
              </tr>
            </thead>
            <tbody>
              {[...cycles].reverse().slice(0, 12).map((c) => {
                const len =
                  typeof c.length === 'number'
                    ? `${c.length}d`
                    : `Día ${diffDays(c.startDate, todayISO) + 1}*`;
                return (
                  <tr
                    key={c.id}
                    style={{ borderBottom: '1px solid var(--border-subtle)' }}
                  >
                    <td style={{ padding: '6px 4px' }}>{c.startDate}</td>
                    <td style={{ padding: '6px 4px' }}>
                      {len}
                      {c.excludedFromStats ? ' (excl.)' : ''}
                    </td>
                    <td style={{ padding: '6px 4px' }}>
                      {c.periodLength}d{c.spottingDates.length > 0 ? ` +${c.spottingDates.length}m` : ''}
                    </td>
                    <td style={{ padding: '6px 4px' }}>
                      {c.ovulationDate
                        ? `${formatShortDate(c.ovulationDate)} (${
                            c.ovulationSource === 'confirmed_bbt'
                              ? 'BBT'
                              : c.ovulationSource === 'detected_lh'
                              ? 'LH'
                              : 'Moco'
                          })`
                        : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Alerts */}
        {alerts.length > 0 && (
          <div style={{ marginBottom: 14 }}>
            <h3 style={{ fontSize: '0.84rem', margin: '0 0 6px', color: 'var(--brass-gold)' }}>
              Patrones observados
            </h3>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.78rem', color: 'var(--ivory-soft)' }}>
              {alerts.map((a) => (
                <li key={a.id} style={{ marginBottom: 4 }}>
                  <strong>{a.title}:</strong> {a.clinicalNote}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Top Symptoms */}
        {symptomCorrelations.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <h3 style={{ fontSize: '0.84rem', margin: '0 0 6px', color: 'var(--brass-gold)' }}>
              Síntomas recurrentes
            </h3>
            <div style={{ fontSize: '0.78rem', color: 'var(--ivory-soft)' }}>
              {symptomCorrelations
                .slice(0, 6)
                .map(
                  (s) =>
                    `${ALL_TAG_LABELS[s.symptomId] || s.symptomId} (${s.count}× · ${
                      PHASE_INFO[s.topPhase].name
                    })`
                )
                .join(', ')}
            </div>
          </div>
        )}

        <div style={{ fontSize: '0.7rem', color: 'var(--mist)', marginBottom: 14 }}>
          * Reporte autogenerado desde datos personales registrados en dispositivo local. Para uso de apoyo en consulta médica.
        </div>

        <div className="no-print" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button className="btn-crimson" onClick={() => window.print()}>
            <Printer size={15} /> Imprimir / PDF
          </button>
          <button className="btn-brass" onClick={copyPlainSummary}>
            <Copy size={15} /> Copiar texto
          </button>
        </div>
      </div>
    </div>
  );
};
