import React from 'react';
import { Droplets, ShieldAlert, TestTube2, Thermometer, X } from 'lucide-react';
import { AbsolemButterflyIcon, BurtonDivider, StorybookBanner } from './BurtonOrnaments';

interface OvulationGuideModalProps {
  onClose: () => void;
}

export const OvulationGuideModal: React.FC<OvulationGuideModalProps> = ({ onClose }) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
        <StorybookBanner
          art="phase-ovulation"
          height={100}
          edgeBleed="modal"
          eyebrow="Manual de Subtierra · Ciclos Irregulares"
          caption="Los Secretos de Absolem"
          rightSlot={
            <button
              className="icon-btn"
              style={{ minWidth: 32, height: 32, padding: 0, background: 'rgba(7,7,10,0.75)' }}
              onClick={onClose}
              aria-label="Cerrar guía"
            >
              <X size={15} />
            </button>
          }
        />

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <AbsolemButterflyIcon size={28} color="#5CC2C6" />
          <div>
            <h2 className="font-editorial" style={{ margin: 0, fontSize: '1.38rem', fontWeight: 600 }}>
              Cómo detectar ovulación cuando el ciclo es irregular
            </h2>
          </div>
        </div>

        <div
          style={{
            padding: 12,
            borderRadius: 14,
            background: 'rgba(92,194,198,0.1)',
            border: '1px solid rgba(92,194,198,0.3)',
            fontSize: '0.8rem',
            color: 'var(--ivory-soft)',
            lineHeight: 1.5,
            marginBottom: 12,
          }}
        >
          <strong style={{ color: '#9DE6E8' }}>¿Por qué fallan las apps tradicionales?</strong>
          <br />
          La mayoría asume que todas ovulan el día 14. En un ciclo irregular, lo que cambia es la{' '}
          <strong>primera mitad (fase folicular)</strong>: a veces tarda 12 días y otras 30+. En
          cambio, una vez que ovula, la <strong>fase lútea</strong> casi siempre dura entre{' '}
          <strong>12 y 15 días</strong> hasta el siguiente periodo.
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div
            style={{
              padding: 12,
              borderRadius: 14,
              background: 'rgba(7,7,10,0.52)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600, fontSize: '0.84rem', color: '#9DE6E8' }}>
              <Droplets size={15} /> 1. Moco cervical (avisa ANTES de ovular)
            </div>
            <p style={{ margin: '5px 0 0', fontSize: '0.78rem', color: 'var(--ivory-soft)', lineHeight: 1.48 }}>
              Es la señal gratuita más útil del día a día. Cuando pasa de seco/pegajoso a{' '}
              <strong>acuoso</strong> o <strong>clara de huevo</strong> (transparente y elástico),
              el estrógeno está alto y la ventana fértil se abre <strong>en ese instante</strong>,
              sin importar si va en el día 13 o en el día 34.
            </p>
          </div>

          <div
            style={{
              padding: 12,
              borderRadius: 14,
              background: 'rgba(7,7,10,0.52)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600, fontSize: '0.84rem', color: 'var(--brass-gold)' }}>
              <TestTube2 size={15} /> 2. Tiras de ovulación LH (avisa 12–36 h antes)
            </div>
            <p style={{ margin: '5px 0 0', fontSize: '0.78rem', color: 'var(--ivory-soft)', lineHeight: 1.48 }}>
              Hazla entre las 11:00 y 19:00 cuando notes moco fértil. Un resultado{' '}
              <strong>Positivo / Pico</strong> indica que la ovulación es inminente.{' '}
              <em>Nota en SOP/ciclos largos:</em> el cuerpo a veces intenta ovular y da un pico LH
              sin liberar óvulo, y lo vuelve a intentar días después; por eso conviene confirmar con
              temperatura basal.
            </p>
          </div>

          <div
            style={{
              padding: 12,
              borderRadius: 14,
              background: 'rgba(7,7,10,0.52)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600, fontSize: '0.84rem', color: '#F4D69C' }}>
              <Thermometer size={15} /> 3. Temperatura Basal · BBT (CONFIRMA que ovuló)
            </div>
            <p style={{ margin: '5px 0 0', fontSize: '0.78rem', color: 'var(--ivory-soft)', lineHeight: 1.48 }}>
              Con termómetro basal (2 decimales) justo al despertar. Tras ovular, la progesterona
              sube la temperatura ~0.2–0.4 °C por al menos 3 días seguidos. En cuanto Underland
              detecta esa subida, <strong>confirma la ovulación y predice con alta precisión</strong>{' '}
              cuándo bajará el periodo (~14 días después).
            </p>
          </div>

          <BurtonDivider variant="keyhole" />

          <div
            style={{
              padding: 11,
              borderRadius: 13,
              background: 'rgba(184,29,56,0.12)',
              border: '1px solid rgba(227,59,87,0.32)',
              fontSize: '0.76rem',
              color: 'var(--ivory-soft)',
              lineHeight: 1.45,
              display: 'flex',
              gap: 9,
            }}
          >
            <ShieldAlert size={18} color="#E33B57" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong style={{ color: '#FF9EB0' }}>Cuándo consultar con ginecología:</strong> si
              frecuentemente hay ciclos menores a 21 días o mayores a 35–40 días, pasan más de 90 días
              sin periodo, el sangrado supera los 7 días o hay dolor que impide hacer vida normal.
              Usa el <strong>Reporte Médico</strong> en Análisis para llevarle todo ordenado.
            </div>
          </div>
        </div>

        <button className="btn-crimson" style={{ width: '100%', marginTop: 14 }} onClick={onClose}>
          Entendido
        </button>
      </div>
    </div>
  );
};
