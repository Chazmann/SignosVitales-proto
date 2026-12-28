import React from 'react';
import { X, AlertCircle, CheckCircle, FileCheck, LogOut } from 'lucide-react';
import { PatientData } from '../types/clinical';

interface CloseHCModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmClose: () => void;
  patient: PatientData;
  totalRecordsCount: number;
}

export const CloseHCModal: React.FC<CloseHCModalProps> = ({
  isOpen,
  onClose,
  onConfirmClose,
  patient,
  totalRecordsCount,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden border border-slate-300">
        {/* Modal Header */}
        <div className="bg-[#2a3792] text-white px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LogOut className="w-4 h-4 text-orange-400" />
            <h5 className="text-sm font-bold m-0">Cerrar Historia Clínica</h5>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-close btn-close-white"
            aria-label="Cerrar"
          />
        </div>

        {/* Modal Body */}
        <div className="p-4 space-y-3 text-xs">
          <div className="flex items-start gap-3 bg-blue-50 border border-blue-200 rounded p-3 text-blue-950">
            <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-extrabold text-sm text-slate-900">
                {patient.name} (HC: {patient.hc})
              </div>
              <p className="text-slate-600 text-xs mt-1 m-0">
                ¿Confirma el cierre de la atención actual? Se han sincronizado con éxito{' '}
                <strong>{totalRecordsCount} registros</strong> en la hoja de Flowsheets.
              </p>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded p-2.5 text-slate-600 text-[11px] space-y-1">
            <div className="flex justify-between">
              <span>Servicio:</span>
              <strong className="text-slate-800">Internación General 1° Piso (BOX 6)</strong>
            </div>
            <div className="flex justify-between">
              <span>Profesional Activo:</span>
              <strong className="text-slate-800">Sidney Pecorino, RN / Dra. Villavicencio</strong>
            </div>
            <div className="flex justify-between">
              <span>Estado Flowsheet:</span>
              <strong className="text-emerald-700">Auditado y Guardado</strong>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 border-t border-slate-200 px-4 py-2.5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="btn btn-outline-secondary"
          >
            Continuar Editando
          </button>
          <button
            type="button"
            onClick={onConfirmClose}
            className="btn btn-primary"
          >
            Confirmar Cierre de HC
          </button>
        </div>
      </div>
    </div>
  );
};
