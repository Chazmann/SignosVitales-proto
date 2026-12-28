export type CareSubScreen =
  | 'mi_turno'
  | 'plan_vivo'
  | 'ronda_escucha'
  | 'dispositivos'
  | 'pase_turno'
  | 'nota_turno';

export type InterventionPointStatus = 'done' | 'now' | 'scheduled' | 'overdue';

export interface NicInterventionPoint {
  hour: string; // '07:00' .. '14:00'
  status: InterventionPointStatus;
  performedAt?: string;
  performedBy?: string;
  note?: string;
}

export interface NicIntervention {
  id: string;
  label: string;
  points: Record<string, NicInterventionPoint>;
}

export type HandoffEvalOption = 'Mejoró' | 'Igual' | 'Empeoró' | 'Resuelto';

export interface NandaProblem {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  nocOutcome: string;
  nocScore: number; // 1 to 5
  nocStatusLabel: string; // e.g. 'Estable'
  interventions: NicIntervention[];
  handoffEvaluation?: HandoffEvalOption;
}

export interface ClinicalDevice {
  id: string;
  name: string;
  spec: string; // e.g. '20 G · MSI · antebrazo'
  shortLocation: string; // e.g. 'MSI · antebrazo'
  dayCount: number;
  originTag?: string; // e.g. 'Colocado en Emergencias'
  placedAt: string;
  placedBy: string;
  placedAgoLabel: string;
  lastDressingAt: string;
  lastDressingBy: string;
  siteAssessment: string; // e.g. 'Maddox 0' or 'Sin valorar'
  usageLabel: string; // e.g. 'Medicación EV' or 'Control estricto de diuresis'
  twoIdentifiersVerified: boolean;
  lineTracedInShift: boolean;
  bundleCompletedInShift: boolean;
  bundleChecklist?: Record<string, boolean>;
  bundleScheduledHour: string;
}

export interface RetiredDevice {
  id: string;
  name: string;
  location: string;
  summary: string;
}

export interface SecurityEvent {
  id: string;
  time: string;
  deviceTitle: string;
  classification: 'Cuasi-falla' | 'Evento adverso' | 'Evento centinela';
  description: string;
  reportedBy: string;
}

export interface EmergentHandoffIssue {
  id: string;
  nandaCode: string;
  title: string;
  quote: string;
  author: string;
  nocOutcome: string;
  resolvedState?: 'pending' | 'added' | 'discarded';
}

export interface ShiftNoteEntry {
  id: string;
  time: string;
  category: 'Intervención' | 'Revaloración NOC' | 'Ronda con escucha' | 'Dispositivo' | 'Pase de turno' | 'Nota clínica';
  title: string;
  detail: string;
  author: string;
}

export interface TranscriptFragment {
  id: string;
  time: string;
  speaker: 'Enfermera' | 'Paciente';
  text: string;
}

export interface SuggestedRoundAction {
  id: string;
  label: string;
  category: 'intervencion' | 'dispositivo' | 'revaloracion';
  selected: boolean;
}

export interface AiRoundDraft {
  detectedTags: string[];
  clinicalSummary: string[];
  vitalFindings: string[];
  suggestedActions: SuggestedRoundAction[];
  confirmedToHC?: boolean;
}

export interface ShiftPatientPlan {
  id: string;
  turnOrderNumber: string; // e.g. 'T-01' for Waiting Room Screen
  waitingRoomState: 'En atención' | 'Llamando ahora' | 'Próximo turno' | 'En espera';
  bed: string; // '135'
  unit: string; // 'Clínica Médica'
  shortName: string; // 'Aramburu, M. F.'
  fullName: string; // 'ARAMBURU MARIA FLORENCIA'
  displayName: string; // 'Aramburu, María Florencia'
  initials: string;
  dni: string;
  hc: string;
  age: number;
  sex: string;
  admissionDays: number;
  diagnosis: string;
  cardBadge: {
    text: string;
    tone: 'critical' | 'warning' | 'ok' | 'info';
  };
  cardNextSummary: string;
  monitoringAlert?: {
    id: string;
    time: string;
    message: string;
    problemId: string;
    dismissed?: boolean;
  };
  problems: NandaProblem[];
  devices: ClinicalDevice[];
  retiredDevices: RetiredDevice[];
  securityEvents: SecurityEvent[];
  emergentIssue?: EmergentHandoffIssue;
  shiftNotes: ShiftNoteEntry[];
  handoffSignedOutgoing?: { nurse: string; time: string };
  handoffSignedIncoming?: { nurse: string; time: string };
}
