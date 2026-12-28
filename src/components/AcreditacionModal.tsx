import React, { useState, useEffect } from 'react';
import { X, Check, ShieldCheck, Clock, AlertTriangle, User, FileText, Ban } from 'lucide-react';

interface AcreditacionModalProps {
  isOpen: boolean;
  onClose: () => void;
  itemType: 'farmaco' | 'cuidado';
  title: string;
  subtitle?: string;
  details?: string;
  frequency: string;
  prescribedBy?: string;
  hour: string;
  currentNote?: string;
  onConfirmAcreditar: (data: {
    hour: string;
    effectiveTime: string;
    actionType: 'administer' | 'suspend';
    nurseName: string;
    suspendReason?: string;
    note?: string;
  }) => void;
}

const COMMON_SUSPEND_REASONS = [
  'Paciente ausente / en estudio diagnóstico',
  'Rechazo por parte del paciente o familiar',
  'Contraindicación clínica médica transitoria',
  'Vía venosa / acceso disfuncional',
  'Paciente en reposo nocturno / dormido',
  'Orden médica verbal de suspensión',
  'Intolerancia clínica / náuseas / vómitos',
  'Parámetros vitales fuera de rango seguro',
  'Otro motivo justificado',
];

export const AcreditacionModal: React.FC<AcreditacionModalProps> = ({
  isOpen,
  onClose,
  itemType,
  title,
  subtitle,
  details,
  frequency,
  prescribedBy,
  hour,
  currentNote = '',
  onConfirmAcreditar,
}) => {
  const [actionType, setActionType] = useState<'administer' | 'suspend'>('administer');
  const [effectiveTime, setEffectiveTime] = useState<string>(hour);
  const [nurseName, setNurseName] = useState<string>('Sidney Pecorino, RN');
  const [nurseMatricula, setNurseMatricula] = useState<string>('M.N. 48.912');
  const [suspendReason, setSuspendReason] = useState<string>(COMMON_SUSPEND_REASONS[0]);
  const [customReason, setCustomReason] = useState<string>('');
  const [clinicalNote, setClinicalNote] = useState<string>(currentNote);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setEffectiveTime(hour);
      setActionType('administer');
      setClinicalNote(currentNote || '');
      setSuspendReason(COMMON_SUSPEND_REASONS[0]);
      setCustomReason('');
      setValidationError(null);
    }
  }, [isOpen, hour, currentNote]);

  if (!isOpen) return null;

  const handleSetCurrentTime = () => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    setEffectiveTime(`${hh}:${mm}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveTime.trim()) {
      setValidationError('Por favor indique el horario efectivo de aplicación.');
      return;
    }
    if (actionType === 'suspend') {
      const finalReason = suspendReason === 'Otro motivo justificado' ? customReason.trim() : suspendReason;
      if (!finalReason) {
        setValidationError('Debe detallar el motivo de suspensión o no aplicación.');
        return;
      }
    }

    const finalSuspendReason =
      actionType === 'suspend'
        ? suspendReason === 'Otro motivo justificado'
          ? customReason.trim()
          : suspendReason
        : undefined;

    onConfirmAcreditar({
      hour,
      effectiveTime: effectiveTime.trim(),
      actionType,
      nurseName: `${nurseName} (${nurseMatricula})`,
      suspendReason: finalSuspendReason,
      note: clinicalNote.trim() || undefined,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs flex items-center justify-center z-60 p-3 animate-fadeIn">
      <div
        className="bg-white rounded-lg shadow-2xl border border-slate-300 w-full max-w-lg overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-[#1e3a8a] text-white px-2 py-1.5 flex items-center justify-between border-b border-blue-900 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="flex items-center gap-2">
              <h5 className="font-bold text-sm uppercase m-0 text-white tracking-wide">
                Acreditación
              </h5>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                itemType === 'farmaco' ? 'bg-blue-400/30 text-blue-100 border border-blue-300/40' : 'bg-emerald-400/30 text-emerald-100 border border-emerald-300/40'
              }`}>
                {itemType === 'farmaco' ? 'Fármaco' : 'Plan de Cuidados'}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-close btn-close-white"
            title="Cerrar modal"
            aria-label="Cerrar modal"
          />
        </div>

        {/* Modal Scrollable Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs text-slate-800">
          {validationError && (
            <div className="p-2.5 bg-red-50 border border-red-300 text-red-700 rounded text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          {/* Item Clinical Summary Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1.5 shadow-2xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="font-bold text-slate-900 text-xs block leading-snug">
                  {title}
                </span>
                {subtitle && (
                  <span className="text-[11px] text-blue-700 font-semibold block mt-0.5">
                    {subtitle}
                  </span>
                )}
              </div>
              <span className="bg-slate-200 text-slate-700 font-mono font-bold text-[11px] px-2 py-0.5 rounded shrink-0">
                {hour} hs
              </span>
            </div>

            <div className="flex items-center gap-3 text-[11px] text-slate-600 pt-1 flex-wrap border-t border-slate-200/80">
              {details && <span>{details}</span>}
              <span>• Frecuencia: <strong className="text-slate-800">{frequency}</strong></span>
              {prescribedBy && (
                <span>• Indicado por: <strong className="text-slate-800">{prescribedBy}</strong></span>
              )}
            </div>
          </div>

          {/* Action Toggle (Aplicar vs Suspender) */}
          <div className="space-y-1">
            <label className="block text-slate-700 font-bold text-[11px] uppercase tracking-wider">
              Acción a Acreditar
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setActionType('administer');
                  setValidationError(null);
                }}
                className={`btn w-100 ${
                  actionType === 'administer' ? 'btn-success' : 'btn-outline-secondary'
                }`}
              >
                <Check className="w-4 h-4 stroke-[2.5]" />
                <span>Aplicar / Administrar</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActionType('suspend');
                  setValidationError(null);
                }}
                className={`btn w-100 ${
                  actionType === 'suspend' ? 'btn-danger' : 'btn-outline-secondary'
                }`}
              >
                <Ban className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>No Aplicar / Suspender</span>
              </button>
            </div>
          </div>

          {/* Schedule vs Effective Application Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3">
            <div>
              <label className="block text-slate-600 text-[11px] font-semibold mb-1">
                Horario programado:
              </label>
              <div className="flex items-center gap-1.5 bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-700 font-mono font-bold">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>{hour} hs</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-slate-700 text-[11px] font-bold">
                  Horario real de aplicación:
                </label>
                <button
                  type="button"
                  onClick={handleSetCurrentTime}
                  className="btn btn-outline-primary btn-sm py-0 px-1.5 text-[10px]"
                >
                  Hora actual
                </button>
              </div>
              <input
                type="text"
                value={effectiveTime}
                onChange={(e) => setEffectiveTime(e.target.value)}
                placeholder="Ej: 14:00"
                className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-500/20"
              />
            </div>
          </div>

          {/* Professional Credentials Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-blue-700" />
                <span>Profesional Acreditador</span>
              </span>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded border border-emerald-300">
                Firma Habilitada
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block text-slate-500 text-[10.5px]">Enfermero/a en pase:</label>
                <input
                  type="text"
                  value={nurseName}
                  onChange={(e) => setNurseName(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800 font-semibold focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-slate-500 text-[10.5px]">Matrícula Profesional:</label>
                <input
                  type="text"
                  value={nurseMatricula}
                  onChange={(e) => setNurseMatricula(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800 font-semibold focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>
          </div>

          {/* Conditional: Suspend Reason */}
          {actionType === 'suspend' && (
            <div className="space-y-2 bg-red-50/70 border border-red-200 rounded-lg p-3">
              <label className="block text-red-900 font-bold text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                <span>Motivo de Suspensión / No Aplicación *</span>
              </label>
              <select
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                className="w-full bg-white border border-red-300 rounded p-1.5 text-xs text-slate-800 focus:outline-none focus:border-red-600 cursor-pointer font-medium"
              >
                {COMMON_SUSPEND_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>

              {suspendReason === 'Otro motivo justificado' && (
                <input
                  type="text"
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  placeholder="Especifique el motivo detallado..."
                  className="w-full bg-white border border-red-300 rounded p-1.5 text-xs text-slate-800 focus:outline-none focus:border-red-600"
                />
              )}
            </div>
          )}

          {/* Clinical Note / Observations */}
          <div className="space-y-1">
            <label className="block text-slate-700 font-bold text-[11px] uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-blue-700" />
              <span>
                {actionType === 'administer'
                  ? 'Observación Clínica / Nota de Acreditación (opcional)'
                  : 'Detalle adicional de la no aplicación'}
              </span>
            </label>
            <textarea
              rows={3}
              value={clinicalNote}
              onChange={(e) => setClinicalNote(e.target.value)}
              placeholder={
                actionType === 'administer'
                  ? 'Describa tolerancia del paciente, control de vía o signos clínicos...'
                  : 'Registre contexto clínico relevante para el pase de guardia...'
              }
              className="w-full bg-white border border-slate-300 rounded p-2 text-xs focus:ring-1 focus:ring-blue-500/20 focus:border-blue-600 focus:outline-none shadow-2xs"
            />
          </div>

          {/* Modal Footer inside form */}
          <div className="bg-slate-50 border-t border-slate-200 -mx-4 -mb-4 p-3 flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-outline-secondary"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className={`btn ${actionType === 'administer' ? 'btn-primary' : 'btn-danger'}`}
            >
              {actionType === 'administer' ? (
                <>
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Confirmar Acreditación</span>
                </>
              ) : (
                <>
                  <Ban className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Acreditar Suspensión</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
