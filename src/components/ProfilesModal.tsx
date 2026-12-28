import React, { useState, useEffect } from 'react';
import { ClinicalProfile, MANDATORY_VITAL_IDS } from '../types/clinical';
import { UserCheck, Sliders, Check, Plus, Trash2, X, AlertCircle, ShieldCheck } from 'lucide-react';

interface ProfilesModalProps {
  isOpen: boolean;
  onClose: () => void;
  profiles: ClinicalProfile[];
  activeProfileId: string;
  onApplyProfile: (profileId: string, updatedVitalIds: string[]) => void;
  onCreateNewProfile: (newProfile: ClinicalProfile) => void;
  onDeleteProfile?: (profileId: string) => void;
}

export const ProfilesModal: React.FC<ProfilesModalProps> = ({
  isOpen,
  onClose,
  profiles,
  activeProfileId,
  onApplyProfile,
  onCreateNewProfile,
  onDeleteProfile,
}) => {
  // Current selected profile in the dropdown
  const [selectedProfileId, setSelectedProfileId] = useState<string>(activeProfileId);
  // Current checked vital definition IDs
  const [selectedVitalIds, setSelectedVitalIds] = useState<string[]>([]);
  
  // State for creating a new profile
  const [isCreatingNew, setIsCreatingNew] = useState<boolean>(false);
  const [newProfileName, setNewProfileName] = useState<string>('');
  const [newProfileDesc, setNewProfileDesc] = useState<string>('');
  const [creationError, setCreationError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<boolean>(false);

  // Sync state when modal opens or activeProfileId changes
  useEffect(() => {
    if (isOpen) {
      setSelectedProfileId(activeProfileId);
      const current = profiles.find((p) => p.id === activeProfileId) || profiles[0];
      if (current) {
        // Ensure mandatory vitals are always present
        const combined = Array.from(new Set([...MANDATORY_VITAL_IDS, ...current.selectedVitalIds]));
        setSelectedVitalIds(combined);
      }
      setIsCreatingNew(false);
      setNewProfileName('');
      setNewProfileDesc('');
      setCreationError(null);
      setConfirmDelete(false);
    }
  }, [isOpen, activeProfileId, profiles]);

  // When dropdown selection changes
  const handleSelectProfileChange = (profileId: string) => {
    setSelectedProfileId(profileId);
    const target = profiles.find((p) => p.id === profileId);
    if (target) {
      const combined = Array.from(new Set([...MANDATORY_VITAL_IDS, ...target.selectedVitalIds]));
      setSelectedVitalIds(combined);
    }
    setIsCreatingNew(false);
    setConfirmDelete(false);
  };

  if (!isOpen) return null;

  const currentProfile = profiles.find((p) => p.id === selectedProfileId) || profiles[0];

  // Toggle switch helper
  const handleToggleVital = (vitalId: string) => {
    // Cannot toggle mandatory cardinal vitals
    if ((MANDATORY_VITAL_IDS as readonly string[]).includes(vitalId)) {
      return;
    }

    setSelectedVitalIds((prev) => {
      if (prev.includes(vitalId)) {
        return prev.filter((id) => id !== vitalId);
      } else {
        return [...prev, vitalId];
      }
    });
  };

  // Handle saving brand new profile
  const handleCreateProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newProfileName.trim();
    if (!trimmedName) {
      setCreationError('Por favor ingrese un nombre para el nuevo perfil.');
      return;
    }

    if (profiles.some((p) => p.name.toLowerCase() === trimmedName.toLowerCase())) {
      setCreationError('Ya existe un perfil con este nombre.');
      return;
    }

    const newId = `profile_${Date.now()}`;
    // Always include mandatory vitals
    const finalVitals = Array.from(new Set([...MANDATORY_VITAL_IDS, ...selectedVitalIds]));

    const created: ClinicalProfile = {
      id: newId,
      name: trimmedName,
      description: newProfileDesc.trim() || 'Perfil personalizado de signos vitales configurado por el profesional.',
      isPredefined: false,
      selectedVitalIds: finalVitals,
    };

    onCreateNewProfile(created);
    setSelectedProfileId(newId);
    setIsCreatingNew(false);
    setNewProfileName('');
    setNewProfileDesc('');
    setCreationError(null);
  };

  // Handle apply to flowsheet
  const handleApply = () => {
    // Guarantee mandatory vitals
    const finalVitals = Array.from(new Set([...MANDATORY_VITAL_IDS, ...selectedVitalIds]));
    onApplyProfile(selectedProfileId, finalVitals);
    onClose();
  };

  // Reset to the original profile settings
  const handleResetToProfileDefaults = () => {
    if (currentProfile) {
      const combined = Array.from(new Set([...MANDATORY_VITAL_IDS, ...currentProfile.selectedVitalIds]));
      setSelectedVitalIds(combined);
    }
  };

  // Total count of visible items excluding source rows for user-friendly badge
  const totalVisibleCount = selectedVitalIds.length;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-3 sm:p-4 animate-fadeIn">
      <div
        className="bg-white rounded-lg shadow-2xl border border-slate-300 w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Austral Branding */}
        <div className="bg-austral-primary text-white px-3 py-1 flex items-center justify-between border-b border-blue-900">
          <div className="flex items-center gap-2.5">
            {/*<div className="w-8 h-8 rounded-5 bg-white/10 flex items-center justify-center text-white">
              <UserCheck className="w-5 h-5 text-emerald-400" />
            </div>*/}
            <div>
              <h5 className="font-bold text-base tracking-tight leading-tight mb-0">
                Perfiles de Registro de Signos Vitales
              </h5>
              {/*<p className="text-[12px] text-blue-100 font-light">
                Configure los parámetros y fuentes de adquisición a visualizar en la planilla clínica
              </p>*/}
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
        <div className="flex-1 overflow-y-auto p-2.5 space-y-3 text-slate-800 text-xs">
          {/* Profile Selection & Actions Row */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-1.5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex-1">
                <label className="block text-slate-700 font-bold mb-1 text-xs">
                  Seleccionar Perfil Profesional:
                </label>
                <div className="relative">
                  <select
                    value={selectedProfileId}
                    onChange={(e) => handleSelectProfileChange(e.target.value)}
                    disabled={isCreatingNew}
                    className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-austral-secondary/20 focus:border-austral-secondary transition-all cursor-pointer shadow-2xs"
                  >
                    {profiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} {p.isPredefined ? '(Predefinido)' : '(Personalizado)'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-2 pt-1 sm:pt-4">
                {!isCreatingNew ? (
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreatingNew(true);
                      setNewProfileName('');
                      setNewProfileDesc('');
                      setCreationError(null);
                      setConfirmDelete(false);
                    }}
                    className="btn btn-primary btn-sm mt-3 whitespace-nowrap"
                    title="Crear un nuevo perfil personalizado con parámetros a medida"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Nuevo Perfil</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsCreatingNew(false)}
                    className="btn btn-outline-secondary btn-sm mt-3"
                  >
                    <span>Volver a perfiles</span>
                  </button>
                )}

                {/* Delete button if custom profile */}
                {!isCreatingNew && !currentProfile?.isPredefined && onDeleteProfile && (
                  confirmDelete ? (
                    <div className="flex items-center gap-1 mt-3">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteProfile(currentProfile.id);
                          setSelectedProfileId(profiles[0].id);
                          setConfirmDelete(false);
                        }}
                        className="btn btn-danger btn-sm"
                      >
                        Confirmar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="btn btn-outline-secondary btn-sm"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="btn btn-outline-danger btn-sm mt-3"
                      title="Eliminar este perfil personalizado"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Eliminar</span>
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Profile info banner */}
            {!isCreatingNew && currentProfile && (
              <div className="bg-white border border-slate-200 rounded p-2.5 text-xs text-slate-600 flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-slate-700">{currentProfile.description}</p>
                </div>
                <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-5 text-[11px] font-bold bg-blue-50 text-austral-secondary border border-blue-200">
                  <Check className="w-3 h-3 text-emerald-600" />
                  <span>{totalVisibleCount} items visibles</span>
                </span>
              </div>
            )}

            {/* Form for Creating New Profile */}
            {isCreatingNew && (
              <form onSubmit={handleCreateProfileSubmit} className="bg-white border-2 border-emerald-500/50 rounded-lg p-3.5 space-y-2 mt-2 animate-fadeIn">
                <div className="flex items-center gap-1.5 text-emerald-800 font-bold text-xs">
                  <Plus className="w-4 h-4 text-emerald-600" />
                  <span>Creación de Nuevo Perfil de Registro Clínico</span>
                </div>

                {creationError && (
                  <div className="p-2 bg-red-50 border border-red-200 text-red-700 rounded text-xs flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{creationError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1 text-xs">
                      Nombre del Perfil <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Ej: Guardia Quirúrgica, Cardiología..."
                      value={newProfileName}
                      onChange={(e) => setNewProfileName(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 focus:outline-none"
                      autoFocus
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1 text-xs">
                      Descripción breve
                    </label>
                    <input
                      type="text"
                      placeholder="Ej: Monitoreo hemodinámico post-intervención"
                      value={newProfileDesc}
                      onChange={(e) => setNewProfileDesc(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-slate-500">
                    Ajuste los switches de abajo para personalizar qué parámetros tendrá este nuevo perfil.
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsCreatingNew(false)}
                      className="btn btn-outline-secondary btn-sm"
                    >
                      <i className="fa fa-xmark me-1"></i>
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                    >
                      <i className="fa fa-floppy-disk me-1"></i>
                      Guardar
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>

          {/* Mandatory Parameters Banner Notice */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-1 flex items-start gap-2.5 text-slate-700">
            <ShieldCheck className="w-5 h-5 text-austral-secondary shrink-0 mt-0.5" />
            <div className="text-[11px] leading-relaxed">
              <span className="font-bold text-austral-secondary">
                Parámetros Obligatorios Universales:
              </span>{' '}
              Por normativa clínica de la institución,{' '}
              <strong>Temperatura Corporal</strong>, <strong>Presión Arterial</strong>,{' '}
              <strong>Saturación de Oxígeno (SpO2)</strong> y{' '}
              <strong>Frecuencia Cardíaca</strong> son requeridos en todos los perfiles clínicos. Las
              filas complementarias de fuentes/sensores y los demás parámetros pueden activarse o
              desactivarse a discreción.
            </div>
          </div>

          {/* Parameters Switch List */}
          <div className="space-y-2">
            <h5 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-200 pb-1.5">
              <Sliders className="w-3.5 h-3.5 text-austral-secondary" />
              <span>Parámetros y Filas de Adquisición Disponibles</span>
            </h5>

            {/* List of items */}
            <div className="space-y-2">
              {/* 1. TEMPERATURA CORPORAL (MANDATORY) */}
              <div className="bg-white border border-slate-200 rounded-lg p-1 hover:border-slate-300 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded bg-red-50 text-red-600 flex items-center justify-center font-bold text-xs">
                      °C
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800 text-xs">
                          Temperatura Corporal (Temp)
                        </span>
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] px-1.5 py-0.2 rounded font-bold uppercase tracking-wider border border-emerald-300">
                          Obligatorio
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mb-0">
                        Rango clínico estándar: 36.1 - 37.5 °C. Monitoreo térmico central o periférico.
                      </p>
                    </div>
                  </div>

                  {/* Switch (Locked ON) */}
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-emerald-700">Fijo</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={true}
                      disabled
                      className="relative inline-flex h-5 w-9 shrink-0 cursor-not-allowed rounded-5 border-2 border-transparent bg-austral-secondary opacity-75"
                      title="Parámetro obligatorio en todos los perfiles"
                    >
                      <span className="pointer-events-none inline-block h-4 w-4 transform rounded-5 bg-white shadow translate-x-4" />
                    </button>
                  </div>
                </div>

                {/* Sub-item: Sensor Source Row Toggle */}
                <div className="mt-1 pt-2.5 border-t border-slate-100 pl-4 flex items-center justify-between bg-slate-50/70 p-2 rounded">
                  <div>
                    <span className="font-semibold text-slate-700 text-xs">
                      Mostrar fila de Sensor / Fuente de Temperatura
                    </span>
                    <p className="text-[10px] text-slate-500 mb-0">
                      Habilita la fila para seleccionar o documentar el método (Oral, Axilar, Timpánica, Rectal, etc.)
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={selectedVitalIds.includes('temp_source')}
                    onClick={() => handleToggleVital('temp_source')}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-5 border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      selectedVitalIds.includes('temp_source')
                        ? 'bg-austral-secondary'
                        : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-5 bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        selectedVitalIds.includes('temp_source') ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* 2. FRECUENCIA CARDÍACA (MANDATORY) */}
              <div className="bg-white border border-slate-200 rounded-lg p-1 hover:border-slate-300 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded bg-blue-50 text-austral-secondary flex items-center justify-center font-bold text-xs">
                      lpm
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800 text-xs">
                          Frecuencia Cardíaca (FC)
                        </span>
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] px-1.5 py-0.2 rounded font-bold uppercase tracking-wider border border-emerald-300">
                          Obligatorio
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mb-0">
                        Latidos por minuto. Evaluación del ritmo y taquicardia/bradicardia.
                      </p>
                    </div>
                  </div>

                  {/* Switch (Locked ON) */}
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-emerald-700">Fijo</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={true}
                      disabled
                      className="relative inline-flex h-5 w-9 shrink-0 cursor-not-allowed rounded-5 border-2 border-transparent bg-austral-secondary opacity-75"
                      title="Parámetro obligatorio en todos los perfiles"
                    >
                      <span className="pointer-events-none inline-block h-4 w-4 transform rounded-5 bg-white shadow translate-x-4" />
                    </button>
                  </div>
                </div>

                {/* Sub-item: HR Source Row Toggle */}
                <div className="mt-1 pt-2.5 border-t border-slate-100 pl-4 flex items-center justify-between bg-slate-50/70 p-2 rounded">
                  <div>
                    <span className="font-semibold text-slate-700 text-xs">
                      Mostrar fila de Fuente de Frecuencia Cardíaca
                    </span>
                    <p className="text-[10px] text-slate-500 mb-0">
                      Habilita la fila de origen del registro (Monitor, Radial, Apical, Carotídeo, etc.)
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={selectedVitalIds.includes('hr_source')}
                    onClick={() => handleToggleVital('hr_source')}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-5 border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      selectedVitalIds.includes('hr_source')
                        ? 'bg-austral-secondary'
                        : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-5 bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        selectedVitalIds.includes('hr_source') ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* 3. PRESIÓN ARTERIAL (MANDATORY) */}
              <div className="bg-white border border-slate-200 rounded-lg p-1 hover:border-slate-300 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-xs">
                      BP
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800 text-xs">
                          Presión Arterial (PAS / PAD)
                        </span>
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] px-1.5 py-0.2 rounded font-bold uppercase tracking-wider border border-emerald-300">
                          Obligatorio
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mb-0">
                        Presión Sistólica y Diastólica no invasiva (ej: 120/80 mmHg).
                      </p>
                    </div>
                  </div>

                  {/* Switch (Locked ON) */}
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-emerald-700">Fijo</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={true}
                      disabled
                      className="relative inline-flex h-5 w-9 shrink-0 cursor-not-allowed rounded-5 border-2 border-transparent bg-austral-secondary opacity-75"
                      title="Parámetro obligatorio en todos los perfiles"
                    >
                      <span className="pointer-events-none inline-block h-4 w-4 transform rounded-5 bg-white shadow translate-x-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* 4. SATURACIÓN DE OXÍGENO SpO2 (MANDATORY) */}
              <div className="bg-white border border-slate-200 rounded-lg p-1 hover:border-slate-300 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded bg-cyan-50 text-cyan-700 flex items-center justify-center font-bold text-xs">
                      %
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800 text-xs">
                          Saturación de Oxígeno (SpO2)
                        </span>
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] px-1.5 py-0.2 rounded font-bold uppercase tracking-wider border border-emerald-300">
                          Obligatorio
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mb-0">
                        Oximetría periférica en porcentaje. Alertas de hipoxemia leve, moderada y severa.
                      </p>
                    </div>
                  </div>

                  {/* Switch (Locked ON) */}
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-emerald-700">Fijo</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={true}
                      disabled
                      className="relative inline-flex h-5 w-9 shrink-0 cursor-not-allowed rounded-5 border-2 border-transparent bg-austral-secondary opacity-75"
                      title="Parámetro obligatorio en todos los perfiles"
                    >
                      <span className="pointer-events-none inline-block h-4 w-4 transform rounded-5 bg-white shadow translate-x-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* 5. FRECUENCIA RESPIRATORIA (CONFIGURABLE) */}
              <div className="bg-white border border-slate-200 rounded-lg p-1 hover:border-slate-300 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-xs">
                      rpm
                    </div>
                    <div>
                      <span className="font-bold text-slate-800 text-xs">
                        Frecuencia Respiratoria (Resp)
                      </span>
                      <p className="text-[11px] text-slate-500 mb-0">
                        Respiraciones por minuto. Detección de taquipnea o bradipnea.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={selectedVitalIds.includes('resp')}
                    onClick={() => handleToggleVital('resp')}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-5 border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      selectedVitalIds.includes('resp') ? 'bg-austral-secondary' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-5 bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        selectedVitalIds.includes('resp') ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* 6. PRESIÓN ARTERIAL MEDIA (MAP) (CONFIGURABLE) */}
              <div className="bg-white border border-slate-200 rounded-lg p-1 hover:border-slate-300 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded bg-purple-50 text-purple-700 flex items-center justify-center font-bold text-xs">
                      PAM
                    </div>
                    <div>
                      <span className="font-bold text-slate-800 text-xs">
                        Presión Arterial Media (PAM / MAP)
                      </span>
                      <p className="text-[11px] text-slate-500 mb-0">
                        Presión media de perfusión calculada tisular en mmHg. Esencial en cuidados críticos y médicos.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={selectedVitalIds.includes('map')}
                    onClick={() => handleToggleVital('map')}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-5 border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      selectedVitalIds.includes('map') ? 'bg-austral-secondary' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-5 bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        selectedVitalIds.includes('map') ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* 7. ESCALA DE DOLOR EVA (CONFIGURABLE) */}
              <div className="bg-white border border-slate-200 rounded-lg p-1 hover:border-slate-300 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded bg-amber-50 text-amber-700 flex items-center justify-center font-bold text-xs">
                      EVA
                    </div>
                    <div>
                      <span className="font-bold text-slate-800 text-xs">
                        Escala Visual Analógica de Dolor (EVA)
                      </span>
                      <p className="text-[11px] text-slate-500 mb-0">
                        Puntaje subjetivo de dolor de 0 a 10 con categorización leve, moderada o severa.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={selectedVitalIds.includes('pain')}
                    onClick={() => handleToggleVital('pain')}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-5 border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      selectedVitalIds.includes('pain') ? 'bg-austral-secondary' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-5 bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        selectedVitalIds.includes('pain') ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* 8. GLUCEMIA CAPILAR HGT (CONFIGURABLE) */}
              <div className="bg-white border border-slate-200 rounded-lg p-1 hover:border-slate-300 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded bg-teal-50 text-teal-700 flex items-center justify-center font-bold text-xs">
                      HGT
                    </div>
                    <div>
                      <span className="font-bold text-slate-800 text-xs">
                        Glucemia Capilar (HGT)
                      </span>
                      <p className="text-[11px] text-slate-500 mb-0">
                        Nivel de glucosa capilar en mg/dL. Relevante para control diabético y postquirúrgico.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={selectedVitalIds.includes('glucose')}
                    onClick={() => handleToggleVital('glucose')}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-5 border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      selectedVitalIds.includes('glucose') ? 'bg-austral-secondary' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-5 bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        selectedVitalIds.includes('glucose') ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-100 border-t border-slate-300 p-2 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleResetToProfileDefaults}
            className="btn btn-outline-secondary btn-sm"
            title="Volver a los valores predeterminados de este perfil"
          >
            <i className="fa fa-redo me-1"></i>
            Restablecer valores
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-outline-secondary btn-sm"
            >
              <i className="fa fa-xmark me-1"></i>
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="btn btn-primary btn-sm"
            >
              <i className="fa fa-plus me-1"></i>
              <span>Aplicar Perfil</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
