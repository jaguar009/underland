import React from 'react';
import { PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { KeyholeCrest } from './BurtonOrnaments';

interface IosInstallModalProps {
  onClose: () => void;
}

export const IosInstallModal: React.FC<IosInstallModalProps> = ({ onClose }) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <span className="font-caps" style={{ fontSize: '0.78rem', color: 'var(--brass-gold)' }}>
            Instalación en iPhone (iOS)
          </span>
          <button className="icon-btn" onClick={onClose} aria-label="Cerrar guía">
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <KeyholeCrest size={48} />
          <div>
            <h2 className="font-editorial" style={{ margin: 0, fontSize: '1.35rem', fontWeight: 600 }}>
              Añadir Underland a Inicio
            </h2>
            <div style={{ fontSize: '0.76rem', color: 'var(--ash)' }}>
              Se instala como app nativa, con su ícono gótico y funciona sin internet.
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
          <div
            style={{
              display: 'flex',
              gap: 11,
              padding: 12,
              borderRadius: 14,
              background: 'rgba(7,7,10,0.52)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <Smartphone size={20} color="#5CC2C6" style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ fontSize: '0.82rem', color: 'var(--ivory-soft)' }}>
              <strong style={{ color: 'var(--ivory)' }}>1. Abre el enlace en Safari</strong>
              <br />
              En iPhone, la instalación en pantalla de inicio funciona mejor abriendo la web directamente en{' '}
              <strong>Safari</strong> (no dentro de WhatsApp ni Instagram).
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              gap: 11,
              padding: 12,
              borderRadius: 14,
              background: 'rgba(7,7,10,0.52)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <Share size={20} color="#D9B26F" style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ fontSize: '0.82rem', color: 'var(--ivory-soft)' }}>
              <strong style={{ color: 'var(--ivory)' }}>2. Toca el botón Compartir</strong>
              <br />
              Es el ícono del cuadrado con una flecha hacia arriba en la barra inferior de Safari.
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              gap: 11,
              padding: 12,
              borderRadius: 14,
              background: 'rgba(7,7,10,0.52)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <PlusSquare size={20} color="#E33B57" style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ fontSize: '0.82rem', color: 'var(--ivory-soft)' }}>
              <strong style={{ color: 'var(--ivory)' }}>3. Elige “Añadir a pantalla de inicio”</strong>
              <br />
              Desliza hacia abajo en el menú, toca <strong>Añadir a pantalla de inicio</strong> y luego pulsa{' '}
              <strong>Añadir</strong> arriba a la derecha.
            </div>
          </div>
        </div>

        <button className="btn-crimson" style={{ width: '100%' }} onClick={onClose}>
          Entendido
        </button>
      </div>
    </div>
  );
};
