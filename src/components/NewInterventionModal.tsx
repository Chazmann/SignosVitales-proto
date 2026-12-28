import React, { useState } from 'react';
import { FREQUENCIES_OPTIONS, getScheduledHoursForFrequency } from '../data/ejecucionData';
import { CarePlanIntervention, ExecutionSlot } from '../types/ejecucion';
import { Search, FileText, Plus, X } from 'lucide-react';
import { InterventionsCatalogModal } from './InterventionsCatalogModal';

interface NewInterventionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddIntervention: (intervention: CarePlanIntervention) => void;
}

export const NewInterventionModal: React.FC<NewInterventionModalProps> = ({
  isOpen,
  onClose,
  onAddIntervention,
}) => {
  const [interventionText, setInterventionText] = useState<string>('');
  const [frequency, setFrequency] = useState<string>('Seleccionar');
  const [observation, setObservation] = useState<string>('');
  const [isCatalogOpen, setIsCatalogOpen] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSearchClick = () => {
    // When clicking search icon, whether input is empty or not, open the catalog modal as requested
    setIsCatalogOpen(true);
  };

  const handleSelectFromCatalog = (selectedText: string) => {
    setInterventionText(selectedText);
    setValidationError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!interventionText.trim()) {
      setValidationError('Por favor seleccione o ingrese una intervención.');
      return;
    }
    if (frequency === 'Seleccionar') {
      setValidationError('Por favor seleccione una frecuencia de aplicación.');
      return;
    }

    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const mins = String(now.getMinutes()).padStart(2, '0');
    const datetimeStr = `${day}/${month} ${hours}:${mins}`;

    const scheduledHours = getScheduledHoursForFrequency(frequency);
    const initialSlots: Record<string, ExecutionSlot> = {};
    scheduledHours.forEach((hour) => {
      initialSlots[hour] = {
        hour,
        status: 'pending',
        timeStr: hour,
        colorVariant: 'clock',
      };
    });

    const newIntervention: CarePlanIntervention = {
      id: `int_${Date.now()}`,
      datetimeStr,
      title: interventionText.trim(),
      status: 'Indicada',
      frequency: frequency,
      observation: observation.trim() || undefined,
      prescribedBy: 'Sidney Pecorino, RN',
      slots: initialSlots,
      executions: {},
    };

    onAddIntervention(newIntervention);
    // Reset form
    setInterventionText('');
    setFrequency('Seleccionar');
    setObservation('');
    setValidationError(null);
    onClose();
  };

  return (
    <>
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs flex items-center justify-center z-50 p-3 animate-fadeIn">
        <div
          className="bg-white rounded-lg shadow-2xl border border-slate-300 w-full max-w-2xl overflow-hidden flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header matching Image 2: NUEVA INTERVENCIÓN */}
          <div className="bg-[#1e3a8a] text-white px-2 py-1.5 flex items-center justify-between border-b border-blue-900">
            <h5 className="font-bold text-sm tracking-wide uppercase m-0 text-white">
              NUEVA INTERVENCIÓN
            </h5>
            <button
              type="button"
              onClick={onClose}
              className="btn-close btn-close-white"
              title="Cerrar modal"
              aria-label="Cerrar modal"
            />
          </div>

          {/* Form Body matching Image 2 */}
          <form onSubmit={handleSubmit} className="p-2 space-y-2 text-xs text-slate-800">
            {validationError && (
              <div className="p-2 bg-red-50 border border-red-200 text-red-700 rounded text-xs flex items-center gap-1.5">
                <i className="fa fa-circle-exclamation text-red-500"></i>
                <span>{validationError}</span>
              </div>
            )}

            {/* Field 1: Intervención */}
            <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-2">
              <label className="sm:col-span-1 font-semibold text-slate-700 text-xs">
                Intervención
              </label>
              <div className="sm:col-span-3 flex items-center rounded border border-blue-300 overflow-hidden focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-600 bg-white shadow-2xs">
                <input
                  type="text"
                  placeholder="Buscar"
                  value={interventionText}
                  onChange={(e) => {
                    setInterventionText(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  className="flex-1 px-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSearchClick}
                  className="btn btn-primary btn-sm rounded-0 border-start border-blue-400 py-2 px-2.5"
                  title="Buscar en catálogo de intervenciones disponibles"
                >
                  <Search className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleSearchClick}
                  className="btn btn-primary btn-sm rounded-0 border-start border-blue-400 py-2 px-2.5"
                  title="Abrir catálogo completo de intervenciones"
                >
                  <FileText className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Field 2: Frecuencia */}
            <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-2">
              <label className="sm:col-span-1 font-semibold text-slate-700 text-xs">
                Frecuencia
              </label>
              <div className="sm:col-span-3">
                <select
                  value={frequency}
                  onChange={(e) => {
                    setFrequency(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  className="w-full bg-white border border-blue-300 rounded px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 shadow-2xs cursor-pointer"
                >
                  <option value="Seleccionar">Seleccionar</option>
                  {FREQUENCIES_OPTIONS.map((freq) => (
                    <option key={freq} value={freq}>
                      {freq}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Field 3: Observación */}
            <div className="grid grid-cols-1 sm:grid-cols-4 items-start gap-2">
              <label className="sm:col-span-1 font-semibold text-slate-700 text-xs pt-1">
                Observación
              </label>
              <div className="sm:col-span-3">
                <textarea
                  rows={3}
                  value={observation}
                  onChange={(e) => setObservation(e.target.value)}
                  placeholder="Detalles clínicos u observaciones adicionales..."
                  className="w-full bg-white border border-blue-300 rounded p-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 shadow-2xs resize-none"
                />
              </div>
            </div>

            {/* Footer Buttons matching Image 2 */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={onClose}
                className="btn btn-outline-secondary"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancelar</span>
              </button>
              <button
                type="submit"
                className="btn btn-primary"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Catalog modal (RESULTADO) */}
      <InterventionsCatalogModal
        isOpen={isCatalogOpen}
        onClose={() => setIsCatalogOpen(false)}
        onSelectIntervention={handleSelectFromCatalog}
      />
    </>
  );
};
