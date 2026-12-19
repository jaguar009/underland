import { ISODate } from '../types/cycle';
import { parseISODate } from './dateUtils';

export interface MoonPhaseInfo {
  phaseIndex: number; // 0..7
  fraction: number; // 0..1 of synodic month
  illumination: number; // 0..100%
  name: string;
  wonderlandSubtitle: string;
  symbol: 'new' | 'waxing_crescent' | 'first_quarter' | 'waxing_gibbous' | 'full' | 'waning_gibbous' | 'last_quarter' | 'waning_crescent';
}

const SYNODIC_MONTH = 29.53058867;
// Known Astronomical New Moon reference: 2000-01-06 18:14 UTC
const REF_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0);

export function getMoonPhase(iso: ISODate): MoonPhaseInfo {
  const dt = parseISODate(iso);
  const daysSince = (dt.getTime() - REF_NEW_MOON_MS) / 86_400_000;
  let fraction = (daysSince % SYNODIC_MONTH) / SYNODIC_MONTH;
  if (fraction < 0) fraction += 1;

  const illumination = Math.round(((1 - Math.cos(2 * Math.PI * fraction)) / 2) * 100);
  const idx = Math.floor(((fraction * 8) + 0.5) % 8);

  const phases: Array<{
    name: string;
    wonderlandSubtitle: string;
    symbol: MoonPhaseInfo['symbol'];
  }> = [
    {
      name: 'Luna Nueva',
      wonderlandSubtitle: 'Noche sin espejo · introspección profunda',
      symbol: 'new',
    },
    {
      name: 'Creciente Cóncava',
      wonderlandSubtitle: 'Sonrisa de Cheshire · chispa inicial',
      symbol: 'waxing_crescent',
    },
    {
      name: 'Cuarto Creciente',
      wonderlandSubtitle: 'El reloj avanza · impulso y claridad',
      symbol: 'first_quarter',
    },
    {
      name: 'Gibosa Creciente',
      wonderlandSubtitle: 'Antes del jardín · energía ascendente',
      symbol: 'waxing_gibbous',
    },
    {
      name: 'Luna Llena',
      wonderlandSubtitle: 'Espejo en plenitud · luz y magnetismo',
      symbol: 'full',
    },
    {
      name: 'Gibosa Menguante',
      wonderlandSubtitle: 'Hora del té · pausa y cosecha',
      symbol: 'waning_gibbous',
    },
    {
      name: 'Cuarto Menguante',
      wonderlandSubtitle: 'Niebla de Subtierra · soltar peso',
      symbol: 'last_quarter',
    },
    {
      name: 'Menguante Cóncava',
      wonderlandSubtitle: 'Umbral del sueño · descanso sagrado',
      symbol: 'waning_crescent',
    },
  ];

  const picked = phases[idx] || phases[0];
  return {
    phaseIndex: idx,
    fraction,
    illumination,
    name: picked.name,
    wonderlandSubtitle: picked.wonderlandSubtitle,
    symbol: picked.symbol,
  };
}
