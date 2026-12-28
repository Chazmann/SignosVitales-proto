import React from 'react';
import { TimeColumn } from '../types/clinical';

interface DeleteColumnModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmDelete: () => void;
  column: TimeColumn | null;
  recordsCount: number;
}

export const DeleteColumnModal: React.FC<DeleteColumnModalProps> = ({
  isOpen,
  onClose,
  onConfirmDelete,
  column,
  recordsCount,
}) => {
  if (!isOpen || !column) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden border border-slate-300">
        {/* Modal Header */}
        <div className="bg-red-700 text-white px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <i className="fa-solid fa-trash-can text-white text-base"></i>
            <h5 className="text-sm font-bold m-0 tracking-tight">
              Eliminar Registro Completo de Flowsheet
            </h5>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-close btn-close-white"
            title="Cerrar ventana"
            aria-label="Cerrar ventana"
          />
        </div>

        {/* Modal Body */}
        <div className="p-2 space-y-3.5 text-xs">
          <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded p-3 text-red-950">
            <i className="fa-solid fa-triangle-exclamation text-red-600 text-lg mt-0.5 shrink-0"></i>
            <div>
              <div className="font-bold text-sm text-red-900">
                ¿Confirma que desea eliminar la columna de las {column.timeHsStr || `${column.fullTime}hs`}?
              </div>
              <p className="text-red-800 text-xs mt-1 mb-0 leading-relaxed">
                Esta acción eliminará de forma permanente todas las mediciones de signos vitales archivadas en este horario.
              </p>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded p-3 text-slate-700 text-xs space-y-1.5">
            <div className="flex justify-between items-center py-0.5 border-b border-slate-200">
              <span className="text-slate-500">Horario de toma:</span>
              <strong className="text-slate-900 font-mono text-sm">
                {column.timeHsStr || `${column.fullTime}hs`}
              </strong>
            </div>
            <div className="flex justify-between items-center py-0.5 border-b border-slate-200">
              <span className="text-slate-500">Fecha del registro:</span>
              <strong className="text-slate-900">{column.dateStr}</strong>
            </div>
            <div className="flex justify-between items-center py-0.5 border-b border-slate-200">
              <span className="text-slate-500">Mediciones asociadas:</span>
              <span className="badge bg-red-100 text-red-800 border border-red-300 font-bold px-2 py-0.5 rounded">
                {recordsCount} signos vitales
              </span>
            </div>
            <div className="flex justify-between items-center py-0.5">
              <span className="text-slate-500">Responsable:</span>
              <span className="text-slate-700">{column.filedBy || 'Sidney Pecorino, RN'}</span>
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
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirmDelete}
            className="btn btn-danger"
          >
            <i className="fa-solid fa-trash-can text-xs"></i>
            <span>Sí, Eliminar Registro Completo</span>
          </button>
        </div>
      </div>
    </div>
  );
};
