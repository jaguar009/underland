import React from 'react';
import { MoonPhaseInfo } from '../utils/moonPhase';

/**
 * Tim Burton Alice in Wonderland inspired bespoke gothic SVG motifs.
 * Subtle, editorial, hairline precision — never cartoon clip-art.
 */

export const BurtonDivider: React.FC<{ variant?: 'rose' | 'keyhole' | 'spade' }> = ({
  variant = 'keyhole',
}) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      opacity: 0.72,
      margin: '4px 0',
    }}
    aria-hidden="true"
  >
    <svg width="86" height="14" viewBox="0 0 86 14" fill="none">
      <path
        d="M2 7 C22 7, 36 7, 56 7 C68 7, 74 2, 80 4 C84 5.5, 83 10.5, 78 10 C75 9.6, 75 6.8, 78 6.8"
        stroke="#D9B26F"
        strokeOpacity="0.45"
        strokeWidth="1"
        strokeLinecap="round"
      />
    </svg>
    {variant === 'rose' && (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <path
          d="M12 3 C14 6, 18 7, 17 11 C16.3 13.8, 13.8 15, 12 15 C10.2 15, 7.7 13.8, 7 11 C6 7, 10 6, 12 3 Z"
          fill="#B81D38"
          stroke="#E33B57"
          strokeWidth="1"
        />
        <path d="M12 15 L12 21 M12 18 L9 16.5 M12 18 L15 16.5" stroke="#D9B26F" strokeWidth="1" strokeLinecap="round" />
      </svg>
    )}
    {variant === 'keyhole' && (
      <svg width="14" height="16" viewBox="0 0 18 22" fill="none">
        <path
          d="M9 2 A4.5 4.5 0 1 1 6.2 10.2 L4.5 19.5 L13.5 19.5 L11.8 10.2 A4.5 4.5 0 0 1 9 2 Z"
          stroke="#D9B26F"
          strokeWidth="1.2"
          fill="rgba(217,178,111,0.12)"
        />
      </svg>
    )}
    {variant === 'spade' && (
      <svg width="14" height="14" viewBox="0 0 20 20" fill="none">
        <path
          d="M10 2 L16 10 L10 18 L4 10 Z"
          stroke="#5CC2C6"
          strokeWidth="1.2"
          fill="rgba(92,194,198,0.16)"
        />
      </svg>
    )}
    <svg width="86" height="14" viewBox="0 0 86 14" fill="none" style={{ transform: 'scaleX(-1)' }}>
      <path
        d="M2 7 C22 7, 36 7, 56 7 C68 7, 74 2, 80 4 C84 5.5, 83 10.5, 78 10 C75 9.6, 75 6.8, 78 6.8"
        stroke="#D9B26F"
        strokeOpacity="0.45"
        strokeWidth="1"
        strokeLinecap="round"
      />
    </svg>
  </div>
);

export const KeyholeCrest: React.FC<{ size?: number }> = ({ size = 34 }) => (
  <svg width={size} height={size} viewBox="0 0 44 44" fill="none" aria-hidden="true">
    <circle cx="22" cy="24" r="17" fill="#0B0A11" stroke="#D9B26F" strokeWidth="1.5" />
    <circle cx="22" cy="24" r="14" stroke="#F2EAD8" strokeOpacity="0.2" strokeWidth="0.9" strokeDasharray="2 3" />
    {/* Pocket watch crown */}
    <circle cx="22" cy="4.8" r="2.7" stroke="#D9B26F" strokeWidth="1.3" />
    <rect x="20" y="6.8" width="4" height="2.4" rx="0.8" fill="#D9B26F" />
    {/* Keyhole */}
    <path
      d="M22 15.5 A4.8 4.8 0 1 1 19.2 24.1 L17.6 33 L26.4 33 L24.8 24.1 A4.8 4.8 0 0 1 22 15.5 Z"
      fill="#181526"
      stroke="#D9B26F"
      strokeWidth="1.1"
    />
    {/* Cheshire crescent */}
    <path d="M18.8 19.8 A3.5 3.5 0 0 0 25.2 19.8 A4.2 4.2 0 0 1 18.8 19.8 Z" fill="#5CC2C6" />
    {/* Rose blood drop */}
    <path d="M22 25.5 C22 25.5 24 28 24 29.4 A2 2 0 1 1 20 29.4 C20 28 22 25.5 22 25.5 Z" fill="#E33B57" />
  </svg>
);

export const AbsolemButterflyIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 18,
  color = '#5CC2C6',
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 10 C9.5 4.5, 3 4, 3.2 9.5 C3.4 13, 8.2 13.4, 11.2 12.2 C8 13.6, 5.2 16.4, 7.2 19 C9.2 21.4, 11.5 17.5, 12 14.5 C12.5 17.5, 14.8 21.4, 16.8 19 C18.8 16.4, 16 13.6, 12.8 12.2 C15.8 13.4, 20.6 13, 20.8 9.5 C21 4, 14.5 4.5, 12 10 Z"
      fill={color}
      fillOpacity="0.22"
      stroke={color}
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M12 6.5 L12 17.5" stroke="#D9B26F" strokeWidth="1.3" strokeLinecap="round" />
    <path d="M12 7 L10.2 4.5 M12 7 L13.8 4.5" stroke="#D9B26F" strokeWidth="1" strokeLinecap="round" />
  </svg>
);

export const CheshireSmileGlyph: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size * 0.65} viewBox="0 0 32 20" fill="none" aria-hidden="true">
    {/* Glowing twin cat eyes */}
    <path d="M7 5.5 Q10 3.2 13 5.5 Q10 7.6 7 5.5 Z" fill="#5CC2C6" />
    <line x1="10" y1="4.1" x2="10" y2="6.9" stroke="#07070A" strokeWidth="1.1" />
    <path d="M19 5.5 Q22 3.2 25 5.5 Q22 7.6 19 5.5 Z" fill="#5CC2C6" />
    <line x1="22" y1="4.1" x2="22" y2="6.9" stroke="#07070A" strokeWidth="1.1" />
    {/* Iconic eerie crescent grin */}
    <path
      d="M5 11.5 C9 17.8, 23 17.8, 27 11.5 C22.5 14.6, 9.5 14.6, 5 11.5 Z"
      fill="#8CE6E8"
      fillOpacity="0.88"
    />
  </svg>
);

export const PaintedRoseGlyph: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 3.5 C15.2 3.5, 18.5 6.4, 18 10.6 C17.5 14.5, 14.5 16.5, 12 16.5 C9.5 16.5, 6.5 14.5, 6 10.6 C5.5 6.4, 8.8 3.5, 12 3.5 Z"
      fill="rgba(227,59,87,0.24)"
      stroke="#E33B57"
      strokeWidth="1.5"
    />
    <path
      d="M9.6 9.5 C10.4 7.8, 13.6 7.8, 14.4 9.5 C15 11, 13.6 12.8, 12 12.8 C10.8 12.8, 10 11.7, 10.5 10.6 C11 9.6, 12.6 9.7, 12.5 10.9"
      stroke="#FF9EB0"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <path d="M12 16.5 L12 21.5 M12 19 L9.2 17.5 M12 19.6 L14.8 18" stroke="#D9B26F" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

export const MoonPhaseGlyph: React.FC<{ symbol: MoonPhaseInfo['symbol']; size?: number }> = ({
  symbol,
  size = 18,
}) => {
  const r = 7.5;
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r={r} fill="#14131D" stroke="#D9B26F" strokeOpacity="0.6" strokeWidth="1.1" />
      {symbol === 'full' && <circle cx="10" cy="10" r={r - 0.6} fill="#F2EAD8" />}
      {symbol === 'waxing_crescent' && (
        <path d="M10 2.6 A7.4 7.4 0 0 1 10 17.4 A4.5 7.4 0 0 0 10 2.6 Z" fill="#F2EAD8" />
      )}
      {symbol === 'first_quarter' && (
        <path d="M10 2.6 A7.4 7.4 0 0 1 10 17.4 Z" fill="#F2EAD8" />
      )}
      {symbol === 'waxing_gibbous' && (
        <path d="M10 2.6 A7.4 7.4 0 1 1 10 17.4 A3.8 7.4 0 0 1 10 2.6 Z" fill="#F2EAD8" />
      )}
      {symbol === 'waning_gibbous' && (
        <path d="M10 2.6 A7.4 7.4 0 1 0 10 17.4 A3.8 7.4 0 0 0 10 2.6 Z" fill="#F2EAD8" />
      )}
      {symbol === 'last_quarter' && (
        <path d="M10 2.6 A7.4 7.4 0 0 0 10 17.4 Z" fill="#F2EAD8" />
      )}
      {symbol === 'waning_crescent' && (
        <path d="M10 2.6 A7.4 7.4 0 0 0 10 17.4 A4.5 7.4 0 0 1 10 2.6 Z" fill="#F2EAD8" />
      )}
    </svg>
  );
};

/** Signature Tim Burton curling wrought-iron spiral filigree corners */
export const BurtonCornerFiligree: React.FC = () => (
  <>
    <svg
      width="42"
      height="42"
      viewBox="0 0 42 42"
      fill="none"
      aria-hidden="true"
      style={{ position: 'absolute', top: 6, left: 6, zIndex: 3, pointerEvents: 'none', opacity: 0.72 }}
    >
      <path
        d="M2 30 C2 14, 6 4, 24 3 C31 2.8, 35 6, 33 10 C31.5 13, 27 12.5, 27.5 9.5 C27.8 7.5, 30 7.5, 30.2 9"
        stroke="#D9B26F"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <path
        d="M7 18 C7 11, 11 7, 19 7"
        stroke="#F2EAD8"
        strokeOpacity="0.35"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
      <circle cx="8" cy="8" r="1.5" fill="#D9B26F" />
    </svg>
    <svg
      width="42"
      height="42"
      viewBox="0 0 42 42"
      fill="none"
      aria-hidden="true"
      style={{
        position: 'absolute',
        top: 6,
        right: 6,
        zIndex: 3,
        pointerEvents: 'none',
        opacity: 0.72,
        transform: 'scaleX(-1)',
      }}
    >
      <path
        d="M2 30 C2 14, 6 4, 24 3 C31 2.8, 35 6, 33 10 C31.5 13, 27 12.5, 27.5 9.5 C27.8 7.5, 30 7.5, 30.2 9"
        stroke="#D9B26F"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <path
        d="M7 18 C7 11, 11 7, 19 7"
        stroke="#F2EAD8"
        strokeOpacity="0.35"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
      <circle cx="8" cy="8" r="1.5" fill="#D9B26F" />
    </svg>
  </>
);

export type WonderlandArtKey =
  | 'hero-underland'
  | 'phase-menstrual'
  | 'phase-fertile'
  | 'phase-ovulation'
  | 'phase-luteal'
  | 'keyhole-portal';

/** Art-directed Tim Burton Alice in Wonderland card header illustration */
export const StorybookBanner: React.FC<{
  art: WonderlandArtKey;
  height?: number;
  eyebrow?: string;
  caption?: string;
  rightSlot?: React.ReactNode;
  showSuits?: boolean;
  edgeBleed?: 'card' | 'modal';
}> = ({
  art,
  height = 112,
  eyebrow,
  caption,
  rightSlot,
  showSuits = false,
  edgeBleed = 'card',
}) => {
  const bleedStyle: React.CSSProperties =
    edgeBleed === 'modal'
      ? { margin: '-20px -18px 14px -18px', height, borderRadius: '22px 22px 0 0' }
      : { height };

  return (
    <div className="storybook-banner" style={bleedStyle}>
      <img src={`./art/${art}.webp`} alt="" aria-hidden="true" loading="eager" />
      <div className="storybook-banner-fade" />
      <BurtonCornerFiligree />
      {showSuits && (
        <div
          className="suit-watermark"
          style={{
            position: 'absolute',
            top: 9,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 3,
          }}
        >
          ♠ ♥ ♣ ♦
        </div>
      )}
      {(eyebrow || caption || rightSlot) && (
        <div className="storybook-banner-caption">
          <div>
            {eyebrow && (
              <div
                className="font-caps"
                style={{ fontSize: '0.65rem', color: 'var(--brass-gold)', marginBottom: 2 }}
              >
                {eyebrow}
              </div>
            )}
            {caption && (
              <div
                className="font-editorial"
                style={{
                  fontStyle: 'italic',
                  fontSize: '1.08rem',
                  fontWeight: 500,
                  color: 'var(--ivory)',
                  lineHeight: 1.15,
                  textShadow: '0 2px 10px rgba(0,0,0,0.9)',
                }}
              >
                {caption}
              </div>
            )}
          </div>
          {rightSlot}
        </div>
      )}
    </div>
  );
};

/** Floating bioluminescent Underland fireflies / dust motes */
export const WonderlandMotes: React.FC = () => {
  const motes = [
    { left: '10%', top: '28%', size: 3, color: '#5CC2C6', dur: '11s', delay: '0s' },
    { left: '84%', top: '22%', size: 3.5, color: '#D9B26F', dur: '13s', delay: '2s' },
    { left: '22%', top: '62%', size: 2.5, color: '#F2EAD8', dur: '9.5s', delay: '4s' },
    { left: '74%', top: '54%', size: 3, color: '#5CC2C6', dur: '12s', delay: '1.5s' },
    { left: '48%', top: '36%', size: 2.5, color: '#E33B57', dur: '14s', delay: '3.2s' },
    { left: '90%', top: '76%', size: 3, color: '#D9B26F', dur: '10.5s', delay: '5s' },
    { left: '14%', top: '82%', size: 2.5, color: '#5CC2C6', dur: '12.5s', delay: '6.5s' },
  ];
  return (
    <div className="wonderland-motes no-print" aria-hidden="true">
      {motes.map((m, i) => (
        <span
          key={i}
          className="mote"
          style={
            {
              left: m.left,
              top: m.top,
              width: m.size,
              height: m.size,
              background: m.color,
              boxShadow: `0 0 ${m.size * 3.5}px ${m.color}`,
              '--dur': m.dur,
              '--delay': m.delay,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};

