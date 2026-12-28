import React from 'react';
import { ShiftPatientPlan } from '../../types/cuidados';
import { Volume2, X, CheckCircle2, Clock, UserCheck } from 'lucide-react';

interface WaitingRoomDisplayModalProps {
  isOpen: boolean;
  onClose: () => void;
  patients: ShiftPatientPlan[];
  onCallPatient: (patientId: string) => void;
  onOpenPatientPlan: (patientId: string) => void;
}

export const WaitingRoomDisplayModal: React.FC<WaitingRoomDisplayModalProps> = ({
  isOpen,
  onClose,
  patients,
  onCallPatient,
  onOpenPatientPlan,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-2xs p-3"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg shadow-2xl border border-slate-300 w-full max-w-4xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Unified Primary Modal Header */}
        <div className="bg-[#1e3a8a] text-white px-2 py-1.5 flex items-center justify-between border-b border-blue-900">
          <h5 className="font-bold text-sm m-0 text-white truncate">
            Orden de turno · Sala de espera
          </h5>
          <button
            type="button"
            onClick={onClose}
            className="btn-close btn-close-white shrink-0"
            title="Cerrar modal"
            aria-label="Cerrar modal"
          />
        </div>

        {/* Subbar matching prototype clinical aesthetic */}
        <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <span>Turno mañana · Clínica Médica Piso 3 · Orden de atención de pacientes</span>
          <span className="font-mono font-bold text-slate-800 tabular-nums">10:42 hs</span>
        </div>

        {/* Turn Order List (Table/List instead of cards, compact p-2 spacing) */}
        <div className="p-2 overflow-y-auto flex-1">
          <div className="border border-slate-200 rounded overflow-hidden bg-white">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-[11px] font-bold text-slate-700 uppercase">
                  <th className="p-2 w-20">Orden</th>
                  <th className="p-2 w-20">Cama</th>
                  <th className="p-2">Paciente</th>
                  <th className="p-2 hidden md:table-cell">Diagnóstico / Próximo cuidado</th>
                  <th className="p-2 w-36">Estado</th>
                  <th className="p-2 text-right w-48">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {patients.map((pat) => {
                  const isCalling = pat.waitingRoomState === 'Llamando ahora';
                  const isInCare = pat.waitingRoomState === 'En atención';

                  return (
                    <tr
                      key={pat.id}
                      className={`transition-colors ${
                        isCalling
                          ? 'bg-blue-50/70'
                          : isInCare
                          ? 'bg-emerald-50/40'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="p-2 align-middle">
                        <span
                          className={`inline-flex items-center justify-center px-2 py-0.5 rounded font-mono font-extrabold text-xs tabular-nums border ${
                            isCalling
                              ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                              : 'bg-slate-100 text-slate-800 border-slate-300'
                          }`}
                        >
                          #{pat.turnOrderNumber}
                        </span>
                      </td>

                      <td className="p-2 align-middle font-bold text-slate-800 tabular-nums">
                        {pat.bed}
                      </td>

                      <td className="p-2 align-middle">
                        <div className="font-bold text-slate-900 leading-tight">
                          {pat.displayName}
                        </div>
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          {pat.age} años · DNI {pat.dni}
                        </div>
                      </td>

                      <td className="p-2 align-middle hidden md:table-cell">
                        <div className="font-medium text-slate-800 leading-tight">
                          {pat.diagnosis}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[260px]">
                          {pat.cardNextSummary}
                        </div>
                      </td>

                      <td className="p-2 align-middle">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold whitespace-nowrap border ${
                            isCalling
                              ? 'bg-blue-100 text-blue-900 border-blue-300'
                              : isInCare
                              ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {isCalling ? (
                            <Volume2 className="w-3 h-3 text-blue-800 shrink-0" />
                          ) : isInCare ? (
                            <CheckCircle2 className="w-3 h-3 text-emerald-700 shrink-0" />
                          ) : (
                            <Clock className="w-3 h-3 text-slate-500 shrink-0" />
                          )}
                          <span>{pat.waitingRoomState}</span>
                        </span>
                      </td>

                      <td className="p-2 align-middle text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onCallPatient(pat.id)}
                            className="btn btn-outline-primary btn-sm"
                          >
                            <Volume2 className="w-3 h-3" />
                            <span>Llamar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenPatientPlan(pat.id);
                            }}
                            className="btn btn-primary btn-sm"
                          >
                            <UserCheck className="w-3 h-3" />
                            <span>Plan vivo</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer matching prototype modals */}
        <div className="bg-slate-100 border-t border-slate-200 px-3 py-2 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="btn btn-outline-secondary"
          >
            <X className="w-3.5 h-3.5" />
            <span>Cerrar</span>
          </button>
        </div>
      </div>
    </div>
  );
};
