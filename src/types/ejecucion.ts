export type ExecutionStatus = 'administered' | 'suspended' | 'pending' | 'to_start' | 'empty';

export type MarCategory =
  | 'all'
  | 'scheduled'
  | 'prn'
  | 'continuous'
  | 'respiratory'
  | 'due_overdue'
  | 'blood_draw'
  | 'chemo'
  | 'care_plan';

export type MarGroup = 'active' | 'completed' | 'discontinued';

export interface ExecutionEvent {
  id: string;
  datetimeStr: string; // e.g. "16/10 10:00"
  type: 'Aplicado' | 'NoAplicado' | 'Comentario' | 'Inicio' | 'Incidencia';
  observation: string;
  user: string;
}

export interface ExecutionSlot {
  hour: string; // e.g. "08:00", "10:00"
  status: ExecutionStatus;
  timeStr?: string; // e.g. "10:00"
  administeredBy?: string;
  hasChatNote?: boolean;
  note?: string;
  colorVariant?: 'blue' | 'yellow' | 'green' | 'red' | 'clock';
  badgeText?: string; // e.g. "11:30 Dado 15 U", "12:30 Pendiente", "09:31 Pausado"
  events?: ExecutionEvent[];
}

export interface ResultComponent {
  name: string;
  value: string;
  collectedAt: string;
}

export interface ActionBadge {
  time: string;
  status: string;
  variant: 'given' | 'due' | 'stopped' | 'scheduled';
}

export interface MedicationOrder {
  id: string;
  datetimeStr: string; // e.g. "16/10 08:00"
  name: string; // e.g. "DEXTROSA 25% 350 ml (21ml/hr)"
  isUrgent?: boolean;
  status: 'Vigente' | 'Urgente' | 'Suspendido' | 'Finalizado';
  childDrug?: {
    name: string; // e.g. "AMIODARONA 25 mg"
    direction?: 'up' | 'down';
  };
  details: string; // e.g. "Goteo Continuo - Respiratoria -" or "Cada 2 Hrs - Bucal -"
  prescribedBy: string; // e.g. "GUGLIERI GERMAN"
  frequency: string; // e.g. "Goteo continuo", "Cada 2 Hrs"
  slots: Record<string, ExecutionSlot>; // mapped by "00:00", "01:00", etc.

  // MAR Extended Attributes (Image 1, 2, 3)
  group?: MarGroup; // 'active' | 'completed' | 'discontinued'
  category?: MarCategory; // 'scheduled' | 'prn' | 'continuous' | 'respiratory' | 'chemo' | 'blood_draw'
  dose?: string; // e.g. "15 Unidades", "5 mL"
  route?: string; // e.g. "Subcutánea", "Oral", "Intravenosa", "Inhalatoria"
  indicationReason?: string; // e.g. "Dolor moderado (EVA 4-6)"
  adminInstructions?: string; // e.g. "Administrar 1 hora antes de cirugía"
  orderedAdminAmount?: string; // e.g. "15 Unidades", "900 mg = 22.5 mL"
  dispenseLocation?: string; // e.g. "EMH Central Pharmacy", "Carro de Paro ADS Piso 3"
  adminWindow?: string; // e.g. "60 minutos respecto al horario programado"
  priority?: 'Rutina' | 'Urgente' | 'STAT' | 'Prequirúrgico';
  orderId?: string; // e.g. "ORD-2270104"
  orderStartTime?: string; // e.g. "Ayer 15/10/26 a las 17:30"
  orderEndTime?: string; // e.g. "Hoy 16/10/26 a las 12:00"
  discontinueReason?: string; // e.g. "Rotación a analgesia oral por adecuada tolerancia"
  recentResultComponents?: ResultComponent[];
  hazards?: string[];
  recentActions?: ActionBadge[];
  nextActions?: ActionBadge[];
}

export interface CarePlanIntervention {
  id: string;
  datetimeStr: string; // e.g. "16/10 15:31"
  title: string; // e.g. "Administrar líquidos intravenosos según indicación."
  status: 'Indicada' | 'En curso' | 'Realizada';
  frequency: string; // e.g. "2 Veces al día"
  observation?: string;
  prescribedBy?: string;
  isInitiated?: boolean;
  startHour?: string;
  slots: Record<string, ExecutionSlot>; // mapped by "00:00", "01:00", etc.
  executions?: Record<string, any>;

  // MAR Extended Attributes
  group?: MarGroup;
  category?: MarCategory;
  dose?: string;
  route?: string;
  indicationReason?: string;
  adminInstructions?: string;
  orderedAdminAmount?: string;
  dispenseLocation?: string;
  adminWindow?: string;
  priority?: 'Rutina' | 'Urgente' | 'STAT' | 'Prequirúrgico';
  orderId?: string;
  orderStartTime?: string;
  orderEndTime?: string;
  discontinueReason?: string;
  recentResultComponents?: ResultComponent[];
  hazards?: string[];
  recentActions?: ActionBadge[];
  nextActions?: ActionBadge[];
}
