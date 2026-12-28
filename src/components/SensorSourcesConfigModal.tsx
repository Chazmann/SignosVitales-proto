import React, { useState } from 'react';
import { SensorSourceOption } from '../types/clinical';
import { Sliders, Plus, Trash2, Check, X, RotateCcw, Thermometer, Heart, Info } from 'lucide-react';
import { INITIAL_TEMP_SOURCES, INITIAL_HR_SOURCES } from '../data/clinicalDefinitions';

interface SensorSourcesConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  tempSources: SensorSourceOption[];
  hrSources: SensorSourceOption[];
  onUpdateTempSources: (sources: SensorSourceOption[]) => void;
  onUpdateHrSources: (sources: SensorSourceOption[]) => void;
}

export const SensorSourcesConfigModal: React.FC<SensorSourcesConfigModalProps> = ({
  isOpen,
  onClose,
  tempSources,
  hrSources,
  onUpdateTempSources,
  onUpdateHrSources,
}) => {
  const [activeTab, setActiveTab] = useState<'temp' | 'hr'>('temp');
  const [newSourceName, setNewSourceName] = useState('');
  const [newSourceDesc, setNewSourceDesc] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const currentSources = activeTab === 'temp' ? tempSources : hrSources;

  const handleAddSource = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSourceName.trim()) return;

    const newOption: SensorSourceOption = {
      id: `src_${Date.now()}`,
      name: newSourceName.trim(),
      category: activeTab,
      description: newSourceDesc.trim() || 'Sensor configurado por usuario',
      isCustom: true,
      isActive: true,
    };

    if (activeTab === 'temp') {
      onUpdateTempSources([...tempSources, newOption]);
    } else {
      onUpdateHrSources([...hrSources, newOption]);
    }

    setNewSourceName('');
    setNewSourceDesc('');
    setFeedbackMsg(`Fuente "${newOption.name}" añadida con éxito.`);
    setTimeout(() => setFeedbackMsg(null), 3000);
  };

  const handleToggleActive = (id: string) => {
    if (activeTab === 'temp') {
      onUpdateTempSources(
        tempSources.map((s) => (s.id === id ? { ...s, isActive: !s.isActive } : s))
      );
    } else {
      onUpdateHrSources(
        hrSources.map((s) => (s.id === id ? { ...s, isActive: !s.isActive } : s))
      );
    }
  };

  const handleDelete = (id: string) => {
    if (activeTab === 'temp') {
      onUpdateTempSources(tempSources.filter((s) => s.id !== id));
    } else {
      onUpdateHrSources(hrSources.filter((s) => s.id !== id));
    }
  };

  const handleResetDefaults = () => {
    if (activeTab === 'temp') {
      onUpdateTempSources(INITIAL_TEMP_SOURCES);
    } else {
      onUpdateHrSources(INITIAL_HR_SOURCES);
    }
    setFeedbackMsg('Valores reestablecidos a los predeterminados de fábrica.');
    setTimeout(() => setFeedbackMsg(null), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-xl overflow-hidden border border-slate-300 flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="bg-austral-primary text-white px-2 py-1 flex items-center justify-between">
          <div className="flex items-center gap-2">
    
            <div>
              <h5 className="text-sm font-bold m-0 leading-tight">
                Configuración de Fuentes y Sensores Clínicos
              </h5>
              {/*<p className="text-[11px] text-blue-200 m-0">
                Personalice las opciones que aparecen en el selector de Temp Source y Heart Rate
              </p>*/}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-close btn-close-white"
            aria-label="Cerrar"
          />
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-4 pt-2">
          <button
            onClick={() => setActiveTab('temp')}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold border-b-2 cursor-pointer transition-colors ${
              activeTab === 'temp'
                ? 'border-austral-secondary text-austral-secondary bg-white rounded-t'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Thermometer className="w-4 h-4 text-orange-500" />
            <span>Temp Source (Temperatura)</span>
            <span className="bg-blue-100 text-austral-secondary text-[10px] px-1.5 py-0.2 rounded-full font-mono">
              {tempSources.filter((s) => s.isActive).length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('hr')}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold border-b-2 cursor-pointer transition-colors ${
              activeTab === 'hr'
                ? 'border-austral-secondary text-austral-secondary bg-white rounded-t'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Heart className="w-4 h-4 text-rose-500" />
            <span>Heart Rate Source (Frecuencia)</span>
            <span className="bg-blue-100 text-austral-secondary text-[10px] px-1.5 py-0.2 rounded-full font-mono">
              {hrSources.filter((s) => s.isActive).length}
            </span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 overflow-y-auto space-y-4 flex-1">
          {/* Informational tip */}
          <div className="bg-blue-50 border border-blue-200 rounded p-2.5 flex items-start gap-2 text-xs text-blue-900">
            <Info className="w-4 h-4 text-austral-secondary shrink-0 mt-0.5" />
            <div>
              <strong>Requerimiento:</strong> Temp Source define el sensor o metodología utilizada
              para la medición (ej: Axilar, Rectal, Oral, Sensor Infrarrojo Cutáneo). Las fuentes
              activadas aquí estarán disponibles al instante en la tabla Flowsheets y en el panel
              lateral de carga rápida.
            </div>
          </div>

          {feedbackMsg && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs px-3 py-2 rounded flex items-center gap-1.5 font-medium">
              <Check className="w-4 h-4 text-emerald-600" />
              <span>{feedbackMsg}</span>
            </div>
          )}

          {/* Add New Source Form */}
          <div className="bg-slate-50 border border-slate-200 rounded p-3">
            <h4 className="text-xs font-bold text-slate-800 mb-2 flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5 text-austral-secondary" />
              Agregar Nueva Fuente de Sensor
            </h4>
            <form onSubmit={handleAddSource} className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                    Nombre del Sensor / Método:
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={activeTab === 'temp' ? 'Ej: Sonda Esofágica / Catéter PICC' : 'Ej: Sensor Doppler Acústico'}
                    value={newSourceName}
                    onChange={(e) => setNewSourceName(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded px-2.5 py-1 text-xs focus:ring-1 focus:ring-austral-secondary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                    Descripción / Dispositivo (Opcional):
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: Sensor continuo UCI cama 102"
                    value={newSourceDesc}
                    onChange={(e) => setNewSourceDesc(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded px-2.5 py-1 text-xs focus:ring-1 focus:ring-austral-secondary focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Añadir a Lista Desplegable</span>
                </button>
              </div>
            </form>
          </div>

          {/* List of current sources */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-bold text-slate-800">
                Fuentes Configuradas Actualmente ({currentSources.length})
              </h4>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="btn btn-outline-secondary btn-sm py-0.5 px-2 text-[11px]"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Restaurar Predeterminados</span>
              </button>
            </div>

            <div className="divide-y divide-slate-200 border border-slate-200 rounded overflow-hidden">
              {currentSources.map((source) => (
                <div
                  key={source.id}
                  className={`p-2.5 flex items-center justify-between text-xs transition-colors ${
                    source.isActive ? 'bg-white' : 'bg-slate-100 opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={source.isActive}
                      onChange={() => handleToggleActive(source.id)}
                      className="rounded text-austral-secondary focus:ring-austral-secondary cursor-pointer h-3.5 w-3.5"
                      id={`chk_${source.id}`}
                    />
                    <div>
                      <label
                        htmlFor={`chk_${source.id}`}
                        className="font-bold text-slate-900 cursor-pointer block leading-tight"
                      >
                        {source.name}
                        {source.isCustom && (
                          <span className="ml-1.5 text-[10px] font-normal bg-orange-100 text-orange-800 px-1 py-0.2 rounded">
                            Personalizado
                          </span>
                        )}
                      </label>
                      {source.description && (
                        <span className="text-[11px] text-slate-500">{source.description}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                        source.isActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {source.isActive ? 'Activo en Dropdown' : 'Inactivo'}
                    </span>

                    {source.isCustom && (
                      <button
                        type="button"
                        onClick={() => handleDelete(source.id)}
                        className="btn btn-outline-danger btn-sm p-1 border-0"
                        title="Eliminar fuente personalizada"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 border-t border-slate-200 px-4 py-2.5 flex items-center justify-between">
          <span className="text-[11px] text-slate-500">
            * Los cambios se aplican automáticamente en los selectores.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-outline-secondary"
          >
            <i className="fa-solid fa-xmark"></i>
            <span>Cerrar</span>
          </button>
        </div>
      </div>
    </div>
  );
};
