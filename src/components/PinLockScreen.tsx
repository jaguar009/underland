import React, { useState } from 'react';
import { Delete } from 'lucide-react';
import { KeyholeCrest } from './BurtonOrnaments';

interface PinLockScreenProps {
  onUnlock: (pin: string) => boolean;
}

export const PinLockScreen: React.FC<PinLockScreenProps> = ({ onUnlock }) => {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState(false);

  const handlePress = (num: string) => {
    if (digits.length >= 4) return;
    setError(false);
    const next = digits + num;
    setDigits(next);

    if (next.length === 4) {
      const ok = onUnlock(next);
      if (!ok) {
        setError(true);
        window.setTimeout(() => {
          setDigits('');
        }, 420);
      }
    }
  };

  const handleDelete = () => {
    setError(false);
    setDigits((d) => d.slice(0, -1));
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        backgroundImage:
          "linear-gradient(180deg, rgba(7,7,10,0.68) 0%, rgba(7,7,10,0.92) 60%, #07070A 100%), url('./art/keyhole-portal.webp')",
        backgroundSize: 'cover',
        backgroundPosition: 'center top',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <KeyholeCrest size={64} />
      <h1 className="font-display" style={{ margin: '14px 0 4px', fontSize: '1.5rem' }}>
        Underland
      </h1>
      <p
        className="font-editorial"
        style={{
          margin: '0 0 22px',
          fontStyle: 'italic',
          fontSize: '1rem',
          color: error ? '#E33B57' : 'var(--brass-gold)',
        }}
      >
        {error ? 'Llave incorrecta · intenta de nuevo' : 'Ingresa tu llave de 4 dígitos'}
      </p>

      {/* PIN Dots */}
      <div style={{ display: 'flex', gap: 14, marginBottom: 28 }}>
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            style={{
              width: 14,
              height: 14,
              borderRadius: '50%',
              border: `1.5px solid ${error ? '#E33B57' : '#D9B26F'}`,
              background: digits.length > i ? (error ? '#E33B57' : '#D9B26F') : 'transparent',
              transition: 'all 0.15s ease',
            }}
          />
        ))}
      </div>

      {/* Gothic Keypad */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 72px)',
          gap: 14,
        }}
      >
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
          <button
            key={n}
            onClick={() => handlePress(n)}
            style={{
              height: 64,
              borderRadius: '50%',
              border: '1px solid rgba(217,178,111,0.25)',
              background: 'rgba(21,20,31,0.85)',
              color: 'var(--ivory)',
              fontFamily: 'var(--font-editorial)',
              fontSize: '1.6rem',
              cursor: 'pointer',
            }}
          >
            {n}
          </button>
        ))}
        <div />
        <button
          onClick={() => handlePress('0')}
          style={{
            height: 64,
            borderRadius: '50%',
            border: '1px solid rgba(217,178,111,0.25)',
            background: 'rgba(21,20,31,0.85)',
            color: 'var(--ivory)',
            fontFamily: 'var(--font-editorial)',
            fontSize: '1.6rem',
            cursor: 'pointer',
          }}
        >
          0
        </button>
        <button
          onClick={handleDelete}
          aria-label="Borrar dígito"
          style={{
            height: 64,
            borderRadius: '50%',
            border: '1px solid var(--border-subtle)',
            background: 'transparent',
            color: 'var(--ash)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <Delete size={22} />
        </button>
      </div>
    </div>
  );
};
