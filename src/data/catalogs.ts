import {
  CervicalMucusType,
  ContraceptionMode,
  CyclePhase,
  FlowLevel,
  IntimacyType,
  OvulationTestResult,
  PregnancyTestResult,
  TrackingDepth,
  VaginalSensation,
} from '../types/cycle';

export interface CatalogItem {
  id: string;
  label: string;
  shortLabel?: string;
  category: 'pain' | 'body' | 'mood' | 'med' | 'disruptor';
  hint?: string;
}

export const FLOW_OPTIONS: Array<{
  value: FlowLevel;
  label: string;
  sub: string;
  drops: number;
}> = [
  { value: 'none', label: 'Sin sangrado', sub: 'Día despejado', drops: 0 },
  { value: 'spotting', label: 'Manchado', sub: 'No reinicia ciclo', drops: 0.5 },
  { value: 'light', label: 'Ligero', sub: 'Pocas gotas', drops: 1 },
  { value: 'medium', label: 'Moderado', sub: 'Flujo normal', drops: 2 },
  { value: 'heavy', label: 'Abundante', sub: 'Cambio frecuente', drops: 3 },
  { value: 'very_heavy', label: 'Muy abundante', sub: 'Vigilar hierro', drops: 4 },
];

export const MUCUS_OPTIONS: Array<{
  value: CervicalMucusType;
  label: string;
  fertilityTag: string;
  description: string;
  fertile: boolean;
}> = [
  { value: 'none', label: 'Sin registro', fertilityTag: '', description: 'No observado hoy', fertile: false },
  { value: 'dry', label: 'Seco / Ausente', fertilityTag: 'Baja', description: 'Sensación seca, típico post-periodo o lútea', fertile: false },
  { value: 'sticky', label: 'Pegajoso', fertilityTag: 'Baja', description: 'Espeso, grumoso o se rompe fácil', fertile: false },
  { value: 'creamy', label: 'Cremoso', fertilityTag: 'Transición', description: 'Blanquecino tipo loción; estrógeno subiendo', fertile: false },
  { value: 'watery', label: 'Acuoso', fertilityTag: 'Fértil', description: 'Líquido, transparente y húmedo · ventana fértil', fertile: true },
  { value: 'egg_white', label: 'Clara de huevo', fertilityTag: 'Pico Fértil', description: 'Elástico, brillante y resbaloso · ovulación inminente', fertile: true },
];

export const SENSATION_OPTIONS: Array<{
  value: VaginalSensation;
  label: string;
  hint: string;
  fertile: boolean;
}> = [
  { value: 'none', label: 'Sin registro', hint: '', fertile: false },
  { value: 'dry', label: 'Seca / Áspera', hint: 'Sensación seca al limpiarse · baja fertilidad', fertile: false },
  { value: 'moist', label: 'Húmeda', hint: 'Humedad ligera · estrógeno subiendo', fertile: true },
  { value: 'slippery', label: 'Resbalosa / Lubricada', hint: 'El papel desliza suave · pico fértil aunque no veas moco', fertile: true },
];

export const IRREGULAR_CAUSE_OPTIONS: Array<{
  id: string;
  label: string;
  note: string;
}> = [
  { id: 'pcos', label: 'SOP (Ovario Poliquístico)', note: 'Activa alerta de dobles picos LH y prioridad BBT/moco' },
  { id: 'stress_sleep', label: 'Estrés alto / Desvelos', note: 'Destaca el impacto del estrés en retrasos ovulatorios' },
  { id: 'thyroid_hormonal', label: 'Tiroides / Prolactina / Hormonal', note: 'Seguimiento detallado para consulta endocrina/ginecológica' },
  { id: 'post_pill', label: 'Dejó anticonceptivos hace poco', note: 'Readaptación natural (puede variar 3–6 meses)' },
  { id: 'weight_exercise', label: 'Cambios de peso o ejercicio intenso', note: 'Registra energía y fase lútea' },
  { id: 'unknown_exploring', label: 'Aún no sé la causa (en observación)', note: 'Recopila evidencia clara para llevar al médico' },
];

export const CONTRACEPTION_OPTIONS: Array<{
  value: ContraceptionMode;
  label: string;
  sub: string;
}> = [
  { value: 'none_or_barrier', label: 'Sin hormonas / Preservativo', sub: 'Ovulación natural: moco, LH y BBT aplican al 100%' },
  { value: 'copper_iud', label: 'DIU de Cobre', sub: 'Ciclo y ovulación naturales intactos' },
  { value: 'hormonal', label: 'Método hormonal (píldora, implante, inyección, DIU hormonal)', sub: 'Puede suprimir la ovulación; enfocado en sangrados y síntomas' },
];

export const TRACKING_DEPTH_OPTIONS: Array<{
  value: TrackingDepth;
  label: string;
  accuracy: string;
  desc: string;
}> = [
  { value: 'dates_only', label: 'Básico · Fechas y síntomas', accuracy: '~45% ovulación', desc: 'Rápido, pero en ciclos irregulares la ventana fértil será amplia.' },
  { value: 'mucus_symptoms', label: 'Recomendado · + Moco y sensación diaria', accuracy: '~75–80%', desc: 'Gratis y toma 10 segundos al día. Detecta cuándo se abre tu ventana fértil en vivo.' },
  { value: 'lh_strips', label: 'Alto · + Tiras de ovulación (LH)', accuracy: '~88–90%', desc: 'Avisa 12–36 h antes de ovular cuando notas moco fértil.' },
  { value: 'symptothermal_bbt', label: 'Máxima precisión · + Temperatura Basal (BBT)', accuracy: '~95%+ confirmación', desc: 'Confirma que realmente ovulaste y predice el próximo periodo con ±1–2 días.' },
];

export const PERSONAL_OVULATION_SIGN_OPTIONS = [
  { id: 'ovulation_pain', label: 'Pinchazo en un costado (ovario)' },
  { id: 'high_libido', label: 'Subida notable de libido / energía' },
  { id: 'spotting_ov', label: 'Leve manchado rosado pasajero' },
  { id: 'tender_breasts', label: 'Sensibilidad en pechos al ovular' },
  { id: 'bloating', label: 'Hinchazón leve a mitad de ciclo' },
];

export const PERSONAL_PMS_SIGN_OPTIONS = [
  { id: 'tender_breasts', label: 'Sensibilidad o pesadez en pechos' },
  { id: 'acne', label: 'Brotes de acné / piel grasa' },
  { id: 'cravings', label: 'Antojos fuertes (dulce/salado)' },
  { id: 'bloating', label: 'Hinchazón / retención' },
  { id: 'headache', label: 'Dolor de cabeza / migraña' },
  { id: 'sensitive', label: 'Sensibilidad emocional / irritabilidad' },
  { id: 'lower_back', label: 'Dolor lumbar previo' },
  { id: 'fatigue', label: 'Cansancio repentino / insomnio' },
];

export const LH_TEST_OPTIONS: Array<{
  value: OvulationTestResult;
  label: string;
  hint: string;
}> = [
  { value: 'none', label: 'No realizado', hint: '' },
  { value: 'negative', label: 'Negativo', hint: 'Sin línea o muy pálida' },
  { value: 'low', label: 'Bajo', hint: 'Línea visible pero más clara' },
  { value: 'high', label: 'Alto', hint: 'Casi igual de oscura · repetir mañana' },
  { value: 'positive', label: 'Positivo', hint: 'Igual de oscura · ovulación en 12–36 h' },
  { value: 'peak', label: 'Pico LH', hint: 'Más oscura que control · máxima ovulación' },
];

export const PREGNANCY_TEST_OPTIONS: Array<{
  value: PregnancyTestResult;
  label: string;
}> = [
  { value: 'none', label: 'Sin test' },
  { value: 'negative', label: 'Negativo' },
  { value: 'faint', label: 'Línea tenue' },
  { value: 'positive', label: 'Positivo' },
];

export const INTIMACY_OPTIONS: Array<{
  value: IntimacyType;
  label: string;
}> = [
  { value: 'none', label: 'Sin registro' },
  { value: 'protected', label: 'Con protección' },
  { value: 'unprotected', label: 'Sin protección' },
  { value: 'high_libido', label: 'Libido alta' },
];

export const PHYSICAL_SYMPTOMS: CatalogItem[] = [
  { id: 'ovulation_pain', label: 'Dolor ovulatorio', category: 'pain', hint: 'Pinchazo en un lado (Mittelschmerz)' },
  { id: 'lower_back', label: 'Dolor lumbar', category: 'pain' },
  { id: 'headache', label: 'Dolor de cabeza / Migraña', category: 'pain' },
  { id: 'tender_breasts', label: 'Sensibilidad mamaria', category: 'body' },
  { id: 'bloating', label: 'Hinchazón abdominal', category: 'body' },
  { id: 'fatigue', label: 'Fatiga / Sueño', category: 'body' },
  { id: 'acne', label: 'Acné / Piel grasa', category: 'body' },
  { id: 'nausea', label: 'Náuseas', category: 'body' },
  { id: 'cravings', label: 'Antojos dulces / salados', category: 'body' },
  { id: 'dizziness', label: 'Mareos', category: 'body' },
  { id: 'insomnia', label: 'Insomnio', category: 'body' },
  { id: 'hot_flashes', label: 'Sofocos / Escalofríos', category: 'body' },
  { id: 'digestive', label: 'Malestar digestivo', category: 'body' },
  { id: 'joint_ache', label: 'Cuerpo cortado', category: 'pain' },
];

export const MOOD_OPTIONS: CatalogItem[] = [
  { id: 'calm', label: 'Tranquila', category: 'mood' },
  { id: 'happy', label: 'Feliz / Luminosa', category: 'mood' },
  { id: 'energetic', label: 'Con energía', category: 'mood' },
  { id: 'sensitive', label: 'Sensible', category: 'mood' },
  { id: 'anxious', label: 'Ansiosa', category: 'mood' },
  { id: 'irritable', label: 'Irritable', category: 'mood' },
  { id: 'sad', label: 'Melancólica', category: 'mood' },
  { id: 'overwhelmed', label: 'Abrumada', category: 'mood' },
  { id: 'drained', label: 'Sin batería', category: 'mood' },
  { id: 'focused', label: 'Enfocada', category: 'mood' },
];

export const MEDICATION_OPTIONS: CatalogItem[] = [
  { id: 'painkiller', label: 'Analgésico / Ibuprofeno', category: 'med' },
  { id: 'inositol', label: 'Inositol / Suplemento', category: 'med' },
  { id: 'iron', label: 'Hierro / Magnesio', category: 'med' },
  { id: 'heating_pad', label: 'Bolsa de calor / Té', category: 'med' },
  { id: 'emergency_pill', label: 'Antic. emergencia', category: 'med', hint: 'Puede alterar la fecha del ciclo' },
  { id: 'hormonal_med', label: 'Tratamiento hormonal', category: 'med' },
];

export const DISRUPTOR_OPTIONS: CatalogItem[] = [
  { id: 'high_stress_week', label: 'Estrés sostenido', category: 'disruptor', hint: 'Puede retrasar la ovulación varios días o semanas' },
  { id: 'travel_schedule', label: 'Viaje / Cambio de horario', category: 'disruptor' },
  { id: 'illness_fever', label: 'Enfermedad / Fiebre', category: 'disruptor' },
  { id: 'sleep_deprivation', label: 'Desvelo / Mal sueño', category: 'disruptor' },
  { id: 'intense_exercise', label: 'Ejercicio muy intenso', category: 'disruptor' },
  { id: 'diet_weight_shift', label: 'Cambio brusco de alimentación', category: 'disruptor' },
];

export const ALL_TAG_LABELS: Record<string, string> = Object.fromEntries(
  [...PHYSICAL_SYMPTOMS, ...MOOD_OPTIONS, ...MEDICATION_OPTIONS, ...DISRUPTOR_OPTIONS].map((i) => [
    i.id,
    i.label,
  ])
);

export interface PhaseEditorialInfo {
  name: string;
  wonderlandChapter: string;
  discreetName: string;
  colorVar: string;
  hormoneSummary: string;
  whatToExpect: string;
  selfCareTip: string;
  partnerTitle: string;
  partnerTips: string[];
}

export const PHASE_INFO: Record<CyclePhase, PhaseEditorialInfo> = {
  menstrual: {
    name: 'Menstruación',
    wonderlandChapter: 'Jardín de las Rosas Carmesí',
    discreetName: 'Fase Carmesí',
    colorVar: 'var(--crimson-bright)',
    hormoneSummary: 'Estrógeno y progesterona en su punto más bajo; el cuerpo renueva el endometrio.',
    whatToExpect: 'Menor energía física, necesidad de abrigo, silencio y descanso real. Posibles cólicos o dolor lumbar.',
    selfCareTip: 'Infusiones calientes, compresa tibia en el vientre, hierro y cero culpa por bajar el ritmo.',
    partnerTitle: 'Guía del Sombrerero para apoyarla hoy',
    partnerTips: [
      'Prepara una taza caliente (té de manzanilla, jengibre o chocolate) y una bolsa térmica sin que tenga que pedirlo.',
      'Mantén planes tranquilos: película oscura bajo mantas antes que salidas agotadoras.',
      'Pregunta cómo se siente físicamente y valida su cansancio sin minimizar el dolor.',
    ],
  },
  follicular: {
    name: 'Fase Folicular',
    wonderlandChapter: 'Despertar tras el Espejo',
    discreetName: 'Fase Creciente',
    colorVar: 'var(--cheshire-soft)',
    hormoneSummary: 'La FSH y el estrógeno suben gradualmente mientras maduran los folículos. En ciclos irregulares, esta es la fase cuya duración cambia.',
    whatToExpect: 'Aumento gradual de claridad mental, creatividad y energía. Si el ciclo suele alargarse, observa el cambio de moco cervical.',
    selfCareTip: 'Buen momento para retomar actividad física, proyectos y comenzar a observar el moco cervical y temperatura basal.',
    partnerTitle: 'Cómo acompañarla en esta etapa',
    partnerTips: [
      'Suele ser una etapa de energía ascendente: ideal para citas creativas, paseos nocturnos o planes nuevos.',
      'Recuérdale con cariño que si esta fase se alarga, no hay nada malo en que su reloj vaya a su propio ritmo.',
    ],
  },
  fertile: {
    name: 'Ventana Fértil',
    wonderlandChapter: 'Niebla de Cheshire',
    discreetName: 'Fase Luminosa',
    colorVar: 'var(--cheshire-teal)',
    hormoneSummary: 'Estrógeno alto y moco cervical más húmedo/acuoso preparando el camino hacia el pico de LH.',
    whatToExpect: 'Mayor sensibilidad sensorial, energía social o deseo elevado. El moco cervical suele volverse acuoso o elástico.',
    selfCareTip: 'Registra moco cervical cada día y, si usas tiras de ovulación (LH), haz la prueba a media tarde para cazar el pico.',
    partnerTitle: 'Atención en ventana fértil',
    partnerTips: [
      'Los días fértiles están abiertos: tengan claridad mutua sobre anticoncepción o búsqueda según su objetivo.',
      'Suele sentirse más expresiva o cercana; disfruta la conexión y comunicación abierta.',
    ],
  },
  ovulation: {
    name: 'Ovulación',
    wonderlandChapter: 'Vuelo de Absolem · Pico',
    discreetName: 'Fase Dorada',
    colorVar: 'var(--brass-gold)',
    hormoneSummary: 'Pico de hormona LH y liberación del óvulo (vive ~12–24 h). Luego la progesterona elevará la temperatura basal.',
    whatToExpect: 'Posible moco tipo clara de huevo, leve pinchazo en un costado (dolor ovulatorio) y alta receptividad.',
    selfCareTip: 'Mide tu temperatura basal los próximos 3 días al despertar: una subida sostenida confirmará la ovulación y afinará la fecha exacta de tu próximo periodo.',
    partnerTitle: 'Día clave del reloj lunar',
    partnerTips: [
      'Máxima fertilidad del ciclo (estimada o detectada por señales). Tomen decisiones conscientes si hay intimidad.',
      'Si siente un pinchazo lateral o sensibilidad, un abrazo tranquilo y agua fresca ayudan mucho.',
    ],
  },
  luteal: {
    name: 'Fase Lútea',
    wonderlandChapter: 'Crepúsculo del País de las Maravillas',
    discreetName: 'Fase Crepuscular',
    colorVar: 'var(--plum-mist)',
    hormoneSummary: 'Domina la progesterona; la temperatura basal se mantiene elevada. Es la fase más constante (~12–15 días).',
    whatToExpect: 'Más introspección, sensibilidad emocional, hinchazón, sensibilidad en el pecho o antojos conforme se acerca el periodo.',
    selfCareTip: 'Prioriza dormir bien, magnesio/hidratación y reduce el estrés. Cuando baje la temperatura basal, el periodo suele estar muy cerca.',
    partnerTitle: 'Cómo cuidar su paz en fase lútea',
    partnerTips: [
      'Los síntomas premenstruales son reales y hormonales: ofrece paciencia extra, escucha sin juzgar y evita discusiones innecesarias.',
      'Un detalle pequeño (su snack favorito, ayudarla con pendientes o un masaje de hombros) vale oro esta semana.',
    ],
  },
  late: {
    name: 'Ciclo Prolongado',
    wonderlandChapter: 'Cuando el Reloj se Detiene',
    discreetName: 'Fase Extendida',
    colorVar: 'var(--ember-amber)',
    hormoneSummary: 'El periodo aún no llega tras la ventana estimada. En ciclos irregulares esto suele deberse a una ovulación tardía o estrés.',
    whatToExpect: 'Incertidumbre natural. El cuerpo aún puede ovular tarde, así que el moco cervical y los tests siguen siendo útiles.',
    selfCareTip: 'Sin pánico: registra si hay estrés alto, cambios de sueño o señales de moco fértil. Si hubo relaciones sin protección, considera un test de embarazo.',
    partnerTitle: 'Acompañamiento ante el retraso',
    partnerTips: [
      'Un retraso puede generar mucha ansiedad; transmítele calma y evita presionarla con preguntas repetitivas de "¿ya te bajó?".',
      'Si quieren descartar embarazo o agendar consulta médica, ofrécete a acompañarla o conseguir el test.',
    ],
  },
  unknown: {
    name: 'Esperando tu Registro',
    wonderlandChapter: 'La Puerta de la Cerradura',
    discreetName: 'Inicio',
    colorVar: 'var(--ivory)',
    hormoneSummary: 'Aún no hay suficientes días registrados para mapear las fases de su ciclo.',
    whatToExpect: 'En cuanto registres el primer día del último periodo, el reloj calculará su ventana adaptable.',
    selfCareTip: 'Empieza marcando el último periodo que recuerdes (aunque sea aproximado) y sus señales de hoy.',
    partnerTitle: 'Primer paso juntos',
    partnerTips: [
      'Ayúdala solo si ella lo desea a anotar las fechas aproximadas de sus últimos 2 o 3 periodos para calibrar la irregularidad.',
    ],
  },
};

export function getPhaseLabel(phase: CyclePhase, discreet = false): string {
  return discreet ? PHASE_INFO[phase].discreetName : PHASE_INFO[phase].name;
}
