import React, { useState } from 'react';
import { AVAILABLE_INTERVENTIONS_CATALOG } from '../data/ejecucionData';
import { Search, Check, X } from 'lucide-react';

interface InterventionsCatalogModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectIntervention: (text: string) => void;
}

export const InterventionsCatalogModal: React.FC<InterventionsCatalogModalProps> = ({
  isOpen,
  onClose,
  onSelectIntervention,
}) => {
  const [filterText, setFilterText] = useState<string>('');

  if (!isOpen) return null;

  const filteredItems = AVAILABLE_INTERVENTIONS_CATALOG.filter((item) =>
    item.toLowerCase().includes(filterText.toLowerCase())
  );

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs flex items-center justify-center z-60 p-3 animate-fadeIn">
      <div
        className="bg-white rounded-lg shadow-2xl border border-slate-300 w-full max-w-4xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header matching Image 3: RESULTADO */}
        <div className="bg-[#1e3a8a] text-white px-2 py-1.5 flex items-center justify-between border-b border-blue-900">
          <div className="flex items-center gap-2">
            <h5 className="font-bold text-sm tracking-wide uppercase m-0 text-white">
              RESULTADO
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

        {/* Filter input */}
        <div className="p-3 bg-slate-50 border-b border-slate-200">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filtrar intervenciones del catálogo..."
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded pl-9 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 shadow-2xs"
              autoFocus
            />
          </div>
        </div>

        {/* List of interventions with select button */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-1">
          {filteredItems.length === 0 ? (
            <div className="p-6 text-center text-slate-500 text-xs">
              No se encontraron intervenciones que coincidan con la búsqueda.
            </div>
          ) : (
            filteredItems.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-blue-50/60 transition-colors text-xs text-slate-800 font-medium group"
              >
                <span className="flex-1 leading-snug">{item}</span>
                <button
                  type="button"
                  onClick={() => {
                    onSelectIntervention(item);
                    onClose();
                  }}
                  className="btn btn-primary btn-sm shrink-0"
                  title="Seleccionar esta intervención"
                >
                  <Check className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Footer with Cerrar button */}
        <div className="bg-slate-100 border-t border-slate-200 px-4 py-2.5 flex items-center justify-end">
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
