export type ValidationStatus = 'normal' | 'warning' | 'critical';

export interface ValidationRanges {
  minCritical: number;
  minWarn: number;
  normalMin: number;
  normalMax: number;
  maxWarn: number;
  maxCritical: number;
  step?: number;
  unit: string;
}

export interface VitalSignDefinition {
  id: string;
  label: string;
  fullName: string;
  unit?: string;
  isNumeric: boolean;
  isSourceSelector?: boolean;
  linkedVitalId?: string; // e.g. 'temp_source' links to 'temp'
  linkedSourceId?: string; // e.g. 'temp' links to 'temp_source'
  ranges?: ValidationRanges;
  category: string;
  description?: string;
}

export interface SensorSourceOption {
  id: string;
  name: string;
  category: 'temp' | 'hr' | 'bp' | 'spo2';
  description?: string;
  isCustom?: boolean;
  isActive: boolean;
}

export interface TimeColumn {
  id: string;
  label: string; // e.g. "2320", "0125", "0245", "0330"
  fullTime: string; // e.g. "23:20", "01:25", "02:45", "03:30"
  timeHsStr?: string; // e.g. "23:20hs", "03:30hs"
  dateStr: string; // e.g. "12/10/2026", "13/10/2026"
  isCurrent?: boolean;
  isLocked?: boolean;
  filedBy: string;
}

export interface VitalRecordValue {
  id: string;
  columnId: string;
  vitalId: string;
  value: string | number;
  systolic?: number;
  diastolic?: number;
  status: ValidationStatus;
  sourceUsed?: string;
  recordedBy: string;
  recordedAt: string;
  notes?: string;
}

export interface PatientData {
  name: string;
  initials: string;
  dni: string;
  hc: string;
  age: number;
  sex: 'Masculino' | 'Femenino' | 'Otro';
  bed: string;
  service: string;
  admissionDate: string;
  weightKg: number;
  heightCm: number;
  bmi: number;
  allergies: string[];
  diagnosis: string;
  attendingPhysician: string;
}

export const MANDATORY_VITAL_IDS = ['temp', 'bp', 'spo2', 'hr'] as const;

export interface ClinicalProfile {
  id: string;
  name: string;
  description: string;
  isPredefined?: boolean;
  selectedVitalIds: string[];
}
