export const CATEGORIES = [
  { id: 'cardio', name: 'Cardiorrespiratorio y críticos', short: 'Cardio y críticos', color: '#b45649', icon: '/img/salvany-quiz/areas/cardio.svg', topics: ['Cardiología', 'Neumología', 'Angiología y Cirugía Vascular', 'Anestesia, Urgencias y Cuidados Críticos'] },
  { id: 'digestivo', name: 'Digestivo, metabolismo y renal', short: 'Digestivo y renal', color: '#b78128', icon: '/img/salvany-quiz/areas/digestivo.svg', topics: ['Digestivo y Cirugía General', 'Endocrinología y Nutrición', 'Nefrología', 'Urología'] },
  { id: 'neuro', name: 'Neuro, sentidos y movimiento', short: 'Neuro y movimiento', color: '#687eac', icon: '/img/salvany-quiz/areas/neuro.svg', topics: ['Neurología y Neurocirugía', 'Psiquiatría', 'Oftalmología', 'Otorrinolaringología', 'Traumatología y Ortopedia', 'Rehabilitación y Medicina Física', 'Cirugía Plástica y Maxilofacial'] },
  { id: 'infeccion', name: 'Infección, inmunidad y sangre', short: 'Infección y sangre', color: '#8a6c9e', icon: '/img/salvany-quiz/areas/infeccion.svg', topics: ['Infecciosas y Microbiología', 'Inmunología', 'Reumatología', 'Hematología', 'Oncología', 'Dermatología'] },
  { id: 'etapas', name: 'Mujer, infancia y envejecimiento', short: 'Etapas de la vida', color: '#538f78', icon: '/img/salvany-quiz/areas/etapas.svg', topics: ['Ginecología y Obstetricia', 'Pediatría', 'Geriatría'] },
  { id: 'fundamentos', name: 'Fundamentos y salud pública', short: 'Fundamentos y salud', color: '#43899c', icon: '/img/salvany-quiz/areas/fundamentos.svg', topics: ['Estadística y Epidemiología', 'Medicina Preventiva y Salud Pública', 'Farmacología', 'Fisiología y Bioquímica', 'Genética y Biología Molecular', 'Anatomía Patológica', 'Medicina Legal y Bioética', 'Medicina general', 'Sin clasificar'] },
] as const;

export type CategoryId = typeof CATEGORIES[number]['id'];
export const PLAYER_COLORS = ['#286c7b', '#c36450', '#a97d24', '#7664a0', '#4b8562', '#b85a8a'];
export const OPTION_KEYS = ['A', 'B', 'C', 'D', 'E'] as const;
export type OptionKey = typeof OPTION_KEYS[number];

export function normalizeTopic(topic: string) {
  return topic.replace(/·\s*de reserva/g, '').replace(/anulada$/i, '').trim();
}

export function categoryForTopic(topic: string): CategoryId | undefined {
  const normalized = normalizeTopic(topic);
  return CATEGORIES.find((category) => (category.topics as readonly string[]).includes(normalized))?.id;
}
