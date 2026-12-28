import { ClinicalProfile } from '../types/clinical';

export const PREDEFINED_PROFILES: ClinicalProfile[] = [
  {
    id: 'enfermeria',
    name: 'Enfermería',
    description: 'Control habitual de guardia: signos cardinales, fuentes/sensores, frecuencia respiratoria, escala de dolor y glucemia capilar.',
    isPredefined: true,
    selectedVitalIds: ['temp', 'temp_source', 'hr', 'hr_source', 'resp', 'bp', 'spo2', 'pain', 'glucose'],
  },
  {
    id: 'medico_clinico',
    name: 'Médico Clínico',
    description: 'Evaluación médica hemodinámica y respiratoria: incluye PAM (Presión Arterial Media) y mecánica respiratoria.',
    isPredefined: true,
    selectedVitalIds: ['temp', 'hr', 'resp', 'bp', 'map', 'spo2', 'pain'],
  },
  {
    id: 'minimo_basico',
    name: 'Mínimo / Básico',
    description: 'Conjunto mínimo obligatorio de signos vitales (Temperatura, Presión Arterial, SpO2 y Frecuencia Cardíaca).',
    isPredefined: true,
    selectedVitalIds: ['temp', 'bp', 'spo2', 'hr'],
  },
  {
    id: 'terapia_intensiva',
    name: 'Terapia Intensiva (UTI)',
    description: 'Monitoreo crítico exhaustivo: todas las variables hemodinámicas, ventilatorias, metabólicas y sensores.',
    isPredefined: true,
    selectedVitalIds: ['temp', 'temp_source', 'hr', 'hr_source', 'resp', 'bp', 'map', 'spo2', 'pain', 'glucose'],
  },
  {
    id: 'personalizado',
    name: 'Perfil Personalizado',
    description: 'Configuración personalizada guardada por el usuario.',
    isPredefined: false,
    selectedVitalIds: ['temp', 'temp_source', 'hr', 'resp', 'bp', 'spo2', 'pain'],
  },
];

export const DEFAULT_PROFILE_ID = 'enfermeria';
