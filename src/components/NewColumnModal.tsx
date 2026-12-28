import React, { useState } from 'react';
import { TimeColumn } from '../types/clinical';
import { Clock, Plus, X, Calendar } from 'lucide-react';

interface NewColumnModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddColumn: (newCol: TimeColumn) => void;
}

export const NewColumnModal: React.FC<NewColumnModalProps> = ({
  isOpen,
  onClose,
  onAddColumn,
}) => {
  // Get current HH:mm and current date
  const now = new Date();
  const defaultHour = String(now.getHours()).padStart(2, '0');
  const defaultMin = String(now.getMinutes()).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = now.getFullYear();
  const todayFormatted = `${day}/${month}/${year}`;

  const [timeValue, setTimeValue] = useState<string>(`${defaultHour}:${defaultMin}`);
  const [dateValue, setDateValue] = useState<string>(todayFormatted);
  const [filedBy, setFiledBy] = useState<string>('Sidney Pecorino, RN');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!timeValue) return;

    const labelClean = timeValue.replace(':', '');
    const newCol: TimeColumn = {
      id: `col_${Date.now()}`,
      label: labelClean,
      fullTime: timeValue,
      timeHsStr: `${timeValue}hs`,
      dateStr: dateValue,
      isCurrent: true,
      filedBy: filedBy.trim() || 'Sidney Pecorino, RN',
    };

    onAddColumn(newCol);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden border border-slate-300">
        <div className="bg-austral-primary text-white px-2 py-1 flex items-center justify-between">
          <div className="flex items-center gap-2">
           
            <h5 className="text-sm font-bold m-0">Añadir Nueva Columna Horaria a Flowsheets</h5>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-close btn-close-white"
            aria-label="Cerrar"
          />
        </div>

        <form onSubmit={handleSubmit} className="p-3 space-y-3 text-xs">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Hora de Observación / Toma (HH:mm):
            </label>
            <div className="flex gap-2">
              <input
                type="time"
                required
                value={timeValue}
                onChange={(e) => setTimeValue(e.target.value)}
                className="flex-1 bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs font-mono font-bold focus:ring-1 focus:ring-austral-secondary focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const d = new Date();
                  setTimeValue(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
                }}
                className="btn btn-outline-secondary btn-sm"
              >
                Hora Actual
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Fecha de Registro:
            </label>
            <input
              type="text"
              value={dateValue}
              onChange={(e) => setDateValue(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs font-mono focus:ring-1 focus:ring-austral-secondary focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Profesional Responsable:
            </label>
            <input
              type="text"
              value={filedBy}
              onChange={(e) => setFiledBy(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-austral-secondary focus:outline-none"
            />
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded p-2 text-slate-500 text-[11px]">
            Se creará una columna en la cuadrícula temporal donde podrá cargar Temperatura, Sensor Temp, Frecuencia Cardíaca, Presión Arterial y demás signos vitales.
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-outline-secondary"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn btn-primary"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Insertar Columna</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
