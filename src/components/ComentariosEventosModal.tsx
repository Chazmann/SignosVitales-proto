import React, { useState } from 'react';
import {
  X,
  MessageSquare,
  CheckCircle2,
  AlertTriangle,
  Clock,
  User,
  Plus,
  Send,
  RotateCcw,
  ShieldCheck,
  Ban,
  Activity,
} from 'lucide-react';
import { ExecutionSlot, ExecutionEvent } from '../types/ejecucion';

interface ComentariosEventosModalProps {
  isOpen: boolean;
  onClose: () => void;
  itemType: 'farmaco' | 'cuidado';
  title: string;
  subtitle?: string;
  hour: string;
  slot: ExecutionSlot;
  onAddEventOrComment: (event: {
    type: 'Comentario' | 'Incidencia' | 'Aplicado' | 'NoAplicado';
    observation: string;
    user: string;
  }) => void;
  onRevertAdministration?: () => void;
}

export const ComentariosEventosModal: React.FC<ComentariosEventosModalProps> = ({
  isOpen,
  onClose,
  itemType,
  title,
  subtitle,
  hour,
  slot,
  onAddEventOrComment,
  onRevertAdministration,
}) => {
  const [eventType, setEventType] = useState<'Comentario' | 'Incidencia'>('Comentario');
  const [commentText, setCommentText] = useState<string>('');
  const [nurseUser, setNurseUser] = useState<string>('Sidney Pecorino, RN');
  const [showRevertConfirm, setShowRevertConfirm] = useState<boolean>(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  if (!isOpen) return null;

  // Build combined events list including the base slot note if not present in events
  const eventsList: ExecutionEvent[] = [...(slot.events || [])];

  // If slot has a note and no events yet, synthesize the base accreditation event
  if (eventsList.length === 0 && (slot.note || slot.status === 'administered' || slot.status === 'suspended')) {
    eventsList.push({
      id: `base_${hour}`,
      datetimeStr: `16/10 ${slot.timeStr || hour}`,
      type: slot.status === 'suspended' ? 'NoAplicado' : 'Aplicado',
      observation: slot.note || (slot.status === 'suspended' ? 'Dosis suspendida por indicación de enfermería' : 'Aplicación acreditada según indicación.'),
      user: slot.administeredBy || 'Sidney Pecorino, RN',
    });
  }

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) {
      setErrorText('Por favor ingrese el texto del comentario o evento.');
      return;
    }

    onAddEventOrComment({
      type: eventType,
      observation: commentText.trim(),
      user: nurseUser,
    });

    setCommentText('');
    setErrorText(null);
  };

  const handleConfirmRevert = () => {
    if (onRevertAdministration) {
      onRevertAdministration();
      setShowRevertConfirm(false);
      onClose();
    }
  };

  const isSuspended = slot.status === 'suspended';

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs flex items-center justify-center z-60 p-3 animate-fadeIn">
      <div
        className="bg-white rounded-lg shadow-2xl border border-slate-300 w-full max-w-lg overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header matching Austral styling */}
        <div className="bg-[#1e3a8a] text-white px-2 py-1.5 flex items-center justify-between border-b border-blue-900 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-blue-300">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div className="flex items-center gap-2">
              <h5 className="font-bold text-sm uppercase m-0 text-white tracking-wide">
                Comentarios / Eventos
              </h5>
              <span className="bg-blue-400/30 text-blue-100 text-[10px] font-bold px-2 py-0.5 rounded border border-blue-300/40">
                {hour} hs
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

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-2 space-y-2 text-xs text-slate-800">
          {/* Status & Item summary banner */}
          <div className={`p-3 rounded-lg border flex flex-col gap-1.5 shadow-2xs ${
            isSuspended ? 'bg-red-50/80 border-red-200 text-red-950' : 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                {isSuspended ? (
                  <Ban className="w-4 h-4 text-red-600 stroke-[2.5]" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                )}
                <span className="font-bold text-xs uppercase tracking-wider">
                  {isSuspended ? 'Dosis / Cuidado Suspendido' : 'Aplicación Acreditada'}
                </span>
              </div>
              <span className="font-mono font-bold text-xs bg-white/80 px-2 py-0.5 rounded border border-slate-300">
                {slot.timeStr ? `${slot.timeStr} hs` : `${hour} hs`}
              </span>
            </div>

            <div className="pt-0.5">
              <span className="font-bold text-slate-900 text-xs block leading-tight">
                {title}
              </span>
              {subtitle && (
                <span className="text-[11px] text-blue-800 font-semibold block mt-0.5">
                  {subtitle}
                </span>
              )}
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-600 pt-1 border-t border-slate-200/60">
              <span>
                Acreditado por: <strong>{slot.administeredBy || 'Sidney Pecorino, RN'}</strong>
              </span>
              <span className="text-[10.5px] uppercase font-bold text-slate-500">
                {itemType === 'farmaco' ? 'Fármaco' : 'Plan Cuidados'}
              </span>
            </div>
          </div>

          {/* Timeline of events and comments */}
          <div className="space-y-2">
            <h5 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-200 pb-1">
              <Activity className="w-3.5 h-3.5 text-blue-700" />
              <span>Historial de Registros y Comentarios</span>
            </h5>

            {eventsList.length === 0 ? (
              <p className="text-slate-500 italic text-[11px] py-1 m-0">
                Sin notas ni comentarios adicionales registrados para este horario.
              </p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {eventsList.map((ev, idx) => (
                  <div
                    key={ev.id || idx}
                    className="p-2.5 rounded bg-slate-50 border border-slate-200 text-xs space-y-1 relative"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className={`text-[9.5px] font-bold px-1.5 py-0.2 rounded uppercase ${
                          ev.type === 'Aplicado'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : ev.type === 'NoAplicado'
                            ? 'bg-red-100 text-red-800 border border-red-300'
                            : ev.type === 'Incidencia'
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : 'bg-blue-100 text-blue-800 border border-blue-300'
                        }`}>
                          {ev.type === 'Aplicado' ? 'Acreditación' : ev.type === 'NoAplicado' ? 'Suspensión' : ev.type}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-800">
                          {ev.user}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400">
                        {ev.datetimeStr}
                      </span>
                    </div>

                    <p className="text-slate-700 m-0 leading-relaxed text-[11px] pl-1 border-l-2 border-blue-400">
                      {ev.observation}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Form to add new Comment or Event */}
          <form onSubmit={handleAddComment} className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-800 text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5 text-blue-700" />
                <span>Agregar Nuevo Comentario o Incidencia</span>
              </label>

              {/* Type selector */}
              <div className="btn-group btn-group-sm" role="group" aria-label="Tipo de registro">
                <button
                  type="button"
                  onClick={() => setEventType('Comentario')}
                  className={`btn py-0.5 px-2 text-[10.5px] ${
                    eventType === 'Comentario' ? 'btn-primary' : 'btn-outline-secondary'
                  }`}
                >
                  Comentario
                </button>
                <button
                  type="button"
                  onClick={() => setEventType('Incidencia')}
                  className={`btn py-0.5 px-2 text-[10.5px] ${
                    eventType === 'Incidencia' ? 'btn-warning text-dark' : 'btn-outline-secondary'
                  }`}
                >
                  Incidencia
                </button>
              </div>
            </div>

            {errorText && (
              <p className="text-[11px] text-red-600 m-0 font-medium">
                {errorText}
              </p>
            )}

            <textarea
              rows={2}
              value={commentText}
              onChange={(e) => {
                setCommentText(e.target.value);
                if (errorText) setErrorText(null);
              }}
              placeholder="Describa evolución clínica, tolerancia, signos en el sitio o control..."
              className="w-full bg-white border border-slate-300 rounded p-2 text-xs focus:ring-1 focus:ring-blue-500/20 focus:border-blue-600 focus:outline-none shadow-2xs"
            />

            <div className="flex items-center justify-end">
              <button
                type="submit"
                className="btn btn-primary btn-sm"
              >
                <Send className="w-3 h-3" />
                <span>Registrar Comentario</span>
              </button>
            </div>
          </form>

          {/* Option: Revert accreditation if registered in error */}
          {onRevertAdministration && (
            <div className="pt-1 border-t border-slate-200">
              {showRevertConfirm ? (
                <div className="bg-amber-50 border border-amber-300 rounded p-2.5 space-y-2">
                  <div className="flex items-center gap-1.5 text-amber-900 font-bold text-xs">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    <span>¿Confirmar anulación de acreditación?</span>
                  </div>
                  <p className="text-[11px] text-slate-600 m-0">
                    Esta acción restablecerá el horario a estado pendiente/sin aplicar.
                  </p>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowRevertConfirm(false)}
                      className="btn btn-outline-secondary btn-sm"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmRevert}
                      className="btn btn-danger btn-sm"
                    >
                      Sí, anular acreditación
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowRevertConfirm(true)}
                  className="btn btn-outline-danger btn-sm"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Anular / Revertir acreditación de este horario</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 border-t border-slate-200 px-4 py-2.5 flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="btn btn-outline-secondary"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
