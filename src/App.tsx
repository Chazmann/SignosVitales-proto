import React, { useState, useEffect, useMemo } from 'react';
import { HeaderNav } from './components/HeaderNav';
import { PatientHeader } from './components/PatientHeader';
import { SidebarNav } from './components/SidebarNav';
import { FlowsheetsToolbar } from './components/FlowsheetsToolbar';
import { FlowsheetsTable } from './components/FlowsheetsTable';
import { VitalDetailsSidebar } from './components/VitalDetailsSidebar';
import { SensorSourcesConfigModal } from './components/SensorSourcesConfigModal';
import { NewColumnModal } from './components/NewColumnModal';
import { CloseHCModal } from './components/CloseHCModal';
import { DeleteColumnModal } from './components/DeleteColumnModal';
import { ProfilesModal } from './components/ProfilesModal';
import { EjecucionView } from './components/EjecucionView';
import { FlowsheetsGraficosView } from './components/FlowsheetsGraficosView';
import { PlanDeCuidadosModule } from './components/cuidados/PlanDeCuidadosModule';
import { INITIAL_SHIFT_PATIENTS } from './data/cuidadosInitialData';
import { ShiftPatientPlan } from './types/cuidados';
import {
  PATIENT_DATA,
  VITAL_DEFINITIONS,
  INITIAL_TEMP_SOURCES,
  INITIAL_HR_SOURCES,
} from './data/clinicalDefinitions';
import {
  PREDEFINED_PROFILES,
  DEFAULT_PROFILE_ID,
} from './data/clinicalProfiles';
import {
  generateCoherentInitialFlowsheets,
  formatClinicalDateTime,
  validateVitalValue,
  validateBloodPressure,
  calculateMAP,
} from './data/initialRecords';
import {
  TimeColumn,
  VitalRecordValue,
  SensorSourceOption,
  VitalSignDefinition,
  ClinicalProfile,
  MANDATORY_VITAL_IDS,
} from './types/clinical';
import {
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  Activity,
  HeartPulse,
  ClipboardList,
  FolderOpen,
} from 'lucide-react';

export default function App() {
  // Navigation tabs state
  const [activeSidebarItem, setActiveSidebarItem] = useState<string>('cuidados');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [selectedSubtab, setSelectedSubtab] = useState<string>('vitals');
  const [isVitalDetailsCollapsed, setIsVitalDetailsCollapsed] = useState<boolean>(true);

  // Plan de Cuidados multi-patient shift state
  const [shiftPatients, setShiftPatients] = useState<ShiftPatientPlan[]>(() => {
    const saved = localStorage.getItem('austral_care_plan_patients_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {
        // fallback to defaults
      }
    }
    return INITIAL_SHIFT_PATIENTS;
  });
  const [selectedCarePatientId, setSelectedCarePatientId] = useState<string>(
    INITIAL_SHIFT_PATIENTS[0].id
  );

  // Closed HC state
  const [isHCClosed, setIsHCClosed] = useState<boolean>(false);
  const [isCloseHCModalOpen, setIsCloseHCModalOpen] = useState<boolean>(false);

  // Initial dynamic flowsheets generation (at least 3 coherent historical columns + current candidate time)
  const initialFlowsheet = generateCoherentInitialFlowsheets(new Date());

  // Clinical data states with local storage resilience
  const [columns, setColumns] = useState<TimeColumn[]>(() => {
    const version = localStorage.getItem('flowsheets_dynamic_v5');
    if (version !== 'v5_dynamic_coherent_6pts') {
      localStorage.setItem('flowsheets_dynamic_v5', 'v5_dynamic_coherent_6pts');
      localStorage.setItem('flowsheets_columns', JSON.stringify(initialFlowsheet.columns));
      localStorage.setItem('flowsheets_records', JSON.stringify(initialFlowsheet.records));
      return initialFlowsheet.columns;
    }
    const saved = localStorage.getItem('flowsheets_columns');
    if (!saved) return initialFlowsheet.columns;
    try {
      const parsed: TimeColumn[] = JSON.parse(saved);
      return parsed.length > 0 ? parsed : initialFlowsheet.columns;
    } catch {
      return initialFlowsheet.columns;
    }
  });

  const [records, setRecords] = useState<VitalRecordValue[]>(() => {
    const version = localStorage.getItem('flowsheets_dynamic_v5');
    if (version !== 'v5_dynamic_coherent_6pts') {
      return initialFlowsheet.records;
    }
    const saved = localStorage.getItem('flowsheets_records');
    if (!saved) return initialFlowsheet.records;
    try {
      const parsed: VitalRecordValue[] = JSON.parse(saved);
      return parsed.length > 0 ? parsed : initialFlowsheet.records;
    } catch {
      return initialFlowsheet.records;
    }
  });

  const [tempSources, setTempSources] = useState<SensorSourceOption[]>(() => {
    const saved = localStorage.getItem('flowsheets_temp_sources');
    return saved ? JSON.parse(saved) : INITIAL_TEMP_SOURCES;
  });

  const [hrSources, setHrSources] = useState<SensorSourceOption[]>(() => {
    const saved = localStorage.getItem('flowsheets_hr_sources');
    return saved ? JSON.parse(saved) : INITIAL_HR_SOURCES;
  });

  // Active selection states - default to the current candidate column
  const candidateColumn = columns.find((c) => c.isCurrent) || columns[columns.length - 1];
  const [selectedVitalId, setSelectedVitalId] = useState<string>('temp');
  const [selectedColumnId, setSelectedColumnId] = useState<string>(candidateColumn?.id || initialFlowsheet.currentColumnId);
  const [editableColumnId, setEditableColumnId] = useState<string>(candidateColumn?.id || initialFlowsheet.currentColumnId);

  // Search filter
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Modals state
  const [isSensorConfigOpen, setIsSensorConfigOpen] = useState<boolean>(false);
  const [isNewColModalOpen, setIsNewColModalOpen] = useState<boolean>(false);
  const [isProfilesModalOpen, setIsProfilesModalOpen] = useState<boolean>(false);
  const [columnToDelete, setColumnToDelete] = useState<TimeColumn | null>(null);

  // Profiles state & persistence
  const [profiles, setProfiles] = useState<ClinicalProfile[]>(() => {
    const saved = localStorage.getItem('flowsheets_profiles_v1');
    if (!saved) return PREDEFINED_PROFILES;
    try {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : PREDEFINED_PROFILES;
    } catch {
      return PREDEFINED_PROFILES;
    }
  });

  const [activeProfileId, setActiveProfileId] = useState<string>(() => {
    const saved = localStorage.getItem('flowsheets_active_profile_id');
    return saved || DEFAULT_PROFILE_ID;
  });

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'info' | 'warning' } | null>(null);

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem('flowsheets_columns', JSON.stringify(columns));
  }, [columns]);

  useEffect(() => {
    localStorage.setItem('flowsheets_records', JSON.stringify(records));
  }, [records]);

  useEffect(() => {
    localStorage.setItem('flowsheets_temp_sources', JSON.stringify(tempSources));
  }, [tempSources]);

  useEffect(() => {
    localStorage.setItem('flowsheets_hr_sources', JSON.stringify(hrSources));
  }, [hrSources]);

  useEffect(() => {
    localStorage.setItem('flowsheets_profiles_v1', JSON.stringify(profiles));
  }, [profiles]);

  useEffect(() => {
    localStorage.setItem('flowsheets_active_profile_id', activeProfileId);
  }, [activeProfileId]);

  useEffect(() => {
    localStorage.setItem('austral_care_plan_patients_v1', JSON.stringify(shiftPatients));
  }, [shiftPatients]);

  const activeCarePatient = useMemo(
    () =>
      shiftPatients.find((p) => p.id === selectedCarePatientId) ||
      shiftPatients[0] ||
      INITIAL_SHIFT_PATIENTS[0],
    [shiftPatients, selectedCarePatientId]
  );

  const displayedHeaderPatient = useMemo(() => {
    if (activeSidebarItem === 'cuidados' && activeCarePatient) {
      return {
        ...PATIENT_DATA,
        name: activeCarePatient.fullName,
        initials: activeCarePatient.initials,
        dni: activeCarePatient.dni,
        hc: activeCarePatient.hc,
        age: activeCarePatient.age,
        sex: (activeCarePatient.sex === 'Masculino' ? 'Masculino' : 'Femenino') as
          | 'Masculino'
          | 'Femenino',
        bed: activeCarePatient.bed,
        service: activeCarePatient.unit,
        diagnosis: activeCarePatient.diagnosis,
      };
    }
    return PATIENT_DATA;
  }, [activeSidebarItem, activeCarePatient]);

  const displayedDispCount =
    activeSidebarItem === 'cuidados' ? activeCarePatient.devices.length : 0;

  const showToast = (text: string, type: 'success' | 'info' | 'warning' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  // Profile actions
  const handleApplyProfile = (profileId: string, updatedVitalIds: string[]) => {
    setProfiles((prev) =>
      prev.map((p) => {
        if (p.id === profileId) {
          return { ...p, selectedVitalIds: updatedVitalIds };
        }
        return p;
      })
    );
    setActiveProfileId(profileId);

    const applied = profiles.find((p) => p.id === profileId);
    const profName = applied?.name || 'Personalizado';
    showToast(`Perfil "${profName}" aplicado: ${updatedVitalIds.length} parámetros configurados`, 'info');

    // If active selected vital is no longer visible, safely reset to 'temp'
    if (!updatedVitalIds.includes(selectedVitalId)) {
      setSelectedVitalId('temp');
    }
  };

  const handleCreateNewProfile = (newProfile: ClinicalProfile) => {
    setProfiles((prev) => [...prev, newProfile]);
    setActiveProfileId(newProfile.id);
    showToast(`Nuevo perfil "${newProfile.name}" creado con éxito`, 'success');
  };

  const handleDeleteProfile = (profileId: string) => {
    setProfiles((prev) => prev.filter((p) => p.id !== profileId));
    if (activeProfileId === profileId) {
      setActiveProfileId(DEFAULT_PROFILE_ID);
    }
    showToast('Perfil eliminado', 'info');
  };

  // Active profile & visible parameters
  const activeProfile =
    profiles.find((p) => p.id === activeProfileId) || profiles[0] || PREDEFINED_PROFILES[0];
  const visibleVitalIds: string[] = activeProfile ? activeProfile.selectedVitalIds : [...MANDATORY_VITAL_IDS];

  // Filter definitions by active profile (mandatory vitals: temp, bp, spo2, hr are guaranteed)
  const profileFilteredVitalDefs = useMemo(() => {
    return VITAL_DEFINITIONS.filter(
      (v) =>
        (MANDATORY_VITAL_IDS as readonly string[]).includes(v.id) ||
        visibleVitalIds.includes(v.id)
    );
  }, [visibleVitalIds]);

  // Find active vital definition and linked definitions
  const activeVitalDef =
    profileFilteredVitalDefs.find((v) => v.id === selectedVitalId) ||
    profileFilteredVitalDefs[0] ||
    VITAL_DEFINITIONS[0];
  const linkedVitalDef = activeVitalDef.linkedVitalId
    ? VITAL_DEFINITIONS.find((v) => v.id === activeVitalDef.linkedVitalId)
    : undefined;

  // Filter definitions by search term
  const filteredVitalDefs = useMemo(() => {
    return profileFilteredVitalDefs.filter(
      (v) =>
        v.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.category.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [profileFilteredVitalDefs, searchTerm]);

  // Handle Save Record
  const handleSaveRecord = (
    columnId: string,
    vitalId: string,
    value: string | number,
    source?: string,
    notes?: string
  ) => {
    const vitalDef = VITAL_DEFINITIONS.find((v) => v.id === vitalId);
    let status: 'normal' | 'warning' | 'critical' = 'normal';
    let sys: number | undefined;
    let dia: number | undefined;

    if (vitalId === 'bp' && typeof value === 'string') {
      const bpRes = validateBloodPressure(value);
      status = bpRes.status;
      sys = bpRes.systolic;
      dia = bpRes.diastolic;
    } else if (vitalDef) {
      status = validateVitalValue(vitalDef, value);
    }

    const col = columns.find((c) => c.id === columnId);
    const timeFormatted = col ? `${col.dateStr} ${col.fullTime}` : new Date().toLocaleString('es-AR');

    setRecords((prev) => {
      const existingIndex = prev.findIndex((r) => r.columnId === columnId && r.vitalId === vitalId);
      const newEntry: VitalRecordValue = {
        id: existingIndex >= 0 ? prev[existingIndex].id : `rec_${Date.now()}_${vitalId}`,
        columnId,
        vitalId,
        value,
        systolic: sys,
        diastolic: dia,
        status,
        sourceUsed: source,
        recordedBy: col?.filedBy || 'Sidney Pecorino, RN',
        recordedAt: timeFormatted,
        notes: notes || (existingIndex >= 0 ? prev[existingIndex].notes : undefined),
      };

      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex] = newEntry;
        return updated;
      }
      return [...prev, newEntry];
    });

    const statusLabel = status === 'critical' ? '🔴 (CRÍTICO)' : status === 'warning' ? '⚠️ (ALERTA)' : '✓ Normal';
    showToast(`Guardado en ${col?.fullTime || 'columna'}: ${vitalDef?.label || vitalId} = ${value} (${statusLabel})`, status === 'critical' ? 'warning' : 'success');
  };

  // Handle Delete Record
  const handleDeleteRecord = (recordId: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== recordId));
    showToast('Registro eliminado del flowsheet.', 'info');
  };

  // Handle Add Column
  const handleAddColumn = (newCol: TimeColumn) => {
    setColumns((prev) => [...prev, newCol]);
    setSelectedColumnId(newCol.id);
    setEditableColumnId(newCol.id);
    setSelectedVitalId('temp');
    showToast(`Nueva columna ${newCol.label} (${newCol.fullTime}) lista para carga directa.`);
  };

  // Handle Request Delete Column
  const handleRequestDeleteColumn = (col: TimeColumn) => {
    setColumnToDelete(col);
  };

  // Handle Confirm Delete Column
  const handleConfirmDeleteColumn = () => {
    if (!columnToDelete) return;
    const colId = columnToDelete.id;
    const colTime = columnToDelete.timeHsStr || `${columnToDelete.fullTime}hs`;

    // Remove column
    const newCols = columns.filter((c) => c.id !== colId);
    setColumns(newCols);

    // Remove associated records
    setRecords((prev) => prev.filter((r) => r.columnId !== colId));

    // Fix selected & editable IDs
    if (selectedColumnId === colId) {
      if (newCols.length > 0) {
        setSelectedColumnId(newCols[newCols.length - 1].id);
      } else {
        setSelectedColumnId('');
      }
    }
    if (editableColumnId === colId) {
      if (newCols.length > 0) {
        setEditableColumnId(newCols[newCols.length - 1].id);
      } else {
        setEditableColumnId('');
      }
    }

    setColumnToDelete(null);
    showToast(`Registro completo de las ${colTime} eliminado correctamente.`, 'info');
  };

  // Handle Toggle Lock / Unlock Column
  const handleToggleLockColumn = (colId: string) => {
    const targetCol = columns.find((c) => c.id === colId);
    if (!targetCol) return;

    const isCurrentlyEditable =
      (colId === editableColumnId || targetCol.isLocked === false) &&
      targetCol.isLocked !== true;

    if (isCurrentlyEditable) {
      // Lock it
      setColumns((prev) =>
        prev.map((c) => (c.id === colId ? { ...c, isLocked: true, isCurrent: false } : c))
      );
      if (editableColumnId === colId) {
        setEditableColumnId('');
      }
      showToast(
        `Columna de las ${targetCol.timeHsStr || `${targetCol.fullTime}hs`} bloqueada (Solo lectura).`,
        'info'
      );
    } else {
      // Unlock it
      setColumns((prev) =>
        prev.map((c) => (c.id === colId ? { ...c, isLocked: false } : c))
      );
      setEditableColumnId(colId);
      setSelectedColumnId(colId);
      showToast(
        `Columna de las ${targetCol.timeHsStr || `${targetCol.fullTime}hs`} desbloqueada para carga directa en celdas.`,
        'success'
      );
    }
  };

  // Handle Clear Column Values
  const handleClearColumnValues = (colId: string) => {
    const targetCol = columns.find((c) => c.id === colId);
    if (!targetCol) return;
    setRecords((prev) => prev.filter((r) => r.columnId !== colId));
    showToast(
      `Se han vaciado todas las mediciones de las ${targetCol.timeHsStr || `${targetCol.fullTime}hs`}.`,
      'info'
    );
  };

  // Simulate Telemetry from Monitor
  const handleSimulateTelemetry = () => {
    const now = new Date();
    const timeInfo = formatClinicalDateTime(now);
    const newColId = `col_${Date.now()}`;

    const newCol: TimeColumn = {
      id: newColId,
      label: timeInfo.label,
      fullTime: timeInfo.fullTime,
      timeHsStr: timeInfo.timeHsStr,
      dateStr: timeInfo.dateStr,
      isCurrent: true,
      filedBy: 'Monitor Phillips IntelliVue (Auto)',
    };

    const simTemp = Number((36.5 + (Math.random() * 0.8 - 0.4)).toFixed(1));
    const simHR = Math.floor(75 + (Math.random() * 16 - 8));
    const simResp = Math.floor(16 + (Math.random() * 4 - 2));
    const simSys = Math.floor(120 + (Math.random() * 10 - 5));
    const simDia = Math.floor(80 + (Math.random() * 8 - 4));
    const simMAP = calculateMAP(simSys, simDia);
    const simSpO2 = Math.floor(97 + Math.random() * 3);

    const activeTempSource = tempSources.find((s) => s.isActive)?.name || 'Infrarrojo Frontal';
    const activeHrSource = hrSources.find((s) => s.isActive)?.name || 'Monitor';

    const newRecords: VitalRecordValue[] = [
      {
        id: `rec_${Date.now()}_temp`,
        columnId: newColId,
        vitalId: 'temp',
        value: simTemp,
        status: simTemp > 37.5 ? 'warning' : 'normal',
        sourceUsed: activeTempSource,
        recordedBy: 'Telemetría Automática',
        recordedAt: timeInfo.dateTimeStr,
        notes: 'Adquisición sincronizada desde sensor de cama',
      },
      {
        id: `rec_${Date.now()}_temp_src`,
        columnId: newColId,
        vitalId: 'temp_source',
        value: activeTempSource,
        status: 'normal',
        recordedBy: 'Telemetría Automática',
        recordedAt: timeInfo.dateTimeStr,
      },
      {
        id: `rec_${Date.now()}_hr`,
        columnId: newColId,
        vitalId: 'hr',
        value: simHR,
        status: 'normal',
        sourceUsed: activeHrSource,
        recordedBy: 'Telemetría Automática',
        recordedAt: timeInfo.dateTimeStr,
      },
      {
        id: `rec_${Date.now()}_hr_src`,
        columnId: newColId,
        vitalId: 'hr_source',
        value: activeHrSource,
        status: 'normal',
        recordedBy: 'Telemetría Automática',
        recordedAt: timeInfo.dateTimeStr,
      },
      {
        id: `rec_${Date.now()}_resp`,
        columnId: newColId,
        vitalId: 'resp',
        value: simResp,
        status: 'normal',
        recordedBy: 'Telemetría Automática',
        recordedAt: timeInfo.dateTimeStr,
      },
      {
        id: `rec_${Date.now()}_bp`,
        columnId: newColId,
        vitalId: 'bp',
        value: `${simSys}/${simDia}`,
        systolic: simSys,
        diastolic: simDia,
        status: 'normal',
        recordedBy: 'Telemetría Automática',
        recordedAt: timeInfo.dateTimeStr,
      },
      {
        id: `rec_${Date.now()}_map`,
        columnId: newColId,
        vitalId: 'map',
        value: simMAP,
        status: 'normal',
        recordedBy: 'Telemetría Automática',
        recordedAt: timeInfo.dateTimeStr,
      },
      {
        id: `rec_${Date.now()}_spo2`,
        columnId: newColId,
        vitalId: 'spo2',
        value: simSpO2,
        status: 'normal',
        recordedBy: 'Telemetría Automática',
        recordedAt: timeInfo.dateTimeStr,
      },
      {
        id: `rec_${Date.now()}_pain`,
        columnId: newColId,
        vitalId: 'pain',
        value: 0,
        status: 'normal',
        recordedBy: 'Sidney Pecorino, RN',
        recordedAt: timeInfo.dateTimeStr,
      },
    ];

    setColumns((prev) => [...prev, newCol]);
    setRecords((prev) => [...prev, ...newRecords]);
    setSelectedColumnId(newColId);
    setEditableColumnId(newColId);

    showToast(`Telemetría recibida a las ${timeInfo.timeHsStr} para todos los signos vitales.`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 text-slate-800 antialiased font-sans">
      {/* 1. Header Fila 1: Logo Austral, Breadcrumbs, Acciones e Iconos */}
      <HeaderNav
        onOpenSensorConfig={() => setIsSensorConfigOpen(true)}
      />

      {/* 2. Header Fila 2: Datos del Paciente, EVAT, DISP, Box y botón "Cerrar HC" */}
      <PatientHeader
        patient={displayedHeaderPatient}
        dispCount={displayedDispCount}
        onCloseHC={() => setIsCloseHCModalOpen(true)}
      />

      {/* 3. Main Workspace Area */}
      {isHCClosed ? (
        <main className="flex-1 p-8 flex flex-col items-center justify-center text-center bg-slate-50">
          <div className="max-w-md bg-white p-8 rounded-lg shadow-sm border border-slate-200">
            <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-slate-800 uppercase tracking-wide">
              Historia Clínica Cerrada
            </h2>
            <p className="text-xs text-slate-600 mt-2">
              La atención de <strong>{PATIENT_DATA.name}</strong> ha sido cerrada. Todos los datos de signos vitales, fuentes y notas han sido archivados en el sistema central.
            </p>
            <button
              type="button"
              onClick={() => setIsHCClosed(false)}
              className="btn btn-primary mt-4"
            >
              <FolderOpen className="w-4 h-4" />
              <span>Reabrir Historia Clínica (Flowsheets)</span>
            </button>
          </div>
        </main>
      ) : (
        <div className="flex-1 flex overflow-hidden">
          {/* Left Sidebar Menu (Collapsible, matching image.png) */}
          <SidebarNav
            isCollapsed={isSidebarCollapsed}
            onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            activeItem={activeSidebarItem}
            onSelectItem={(item) => {
              setActiveSidebarItem(item);
              if (item === 'flowsheets') {
                setIsVitalDetailsCollapsed(true);
              }
            }}
          />

          {/* Central & Right Flowsheets Layout */}
           <main className="flex-1 flex flex-col overflow-hidden bg-white mx-height-scroll">
            {activeSidebarItem === 'flowsheets' ? (
              <>
                {/* Flowsheets Toolbar with subtabs and actions */}
                <FlowsheetsToolbar
                  onAddColumn={() => setIsNewColModalOpen(true)}
                  onOpenSensorConfig={() => setIsSensorConfigOpen(true)}
                  onOpenProfilesModal={() => setIsProfilesModalOpen(true)}
                  activeProfileName={activeProfile?.name}
                  onSimulateTelemetry={handleSimulateTelemetry}
                  searchTerm={searchTerm}
                  onSearchChange={setSearchTerm}
                  selectedSubtab={selectedSubtab}
                  onSelectSubtab={setSelectedSubtab}
                  isVitalDetailsCollapsed={isVitalDetailsCollapsed}
                  onToggleVitalDetails={() => setIsVitalDetailsCollapsed((prev) => !prev)}
                />

                {/* Render Gráficos, Ejecución Table View, or the Flowsheets Grid */}
                {selectedSubtab === 'graficos' ? (
                  <FlowsheetsGraficosView
                    vitalDefs={VITAL_DEFINITIONS}
                    columns={columns}
                    records={records}
                    onSwitchToVitals={() => setSelectedSubtab('vitals')}
                  />
                ) : selectedSubtab === 'cuidado' ? (
                  <EjecucionView onShowToast={showToast} />
                ) : (
                  /* 2-Column Clinical Layout: Matrix on Left, Collapsible Interactive Chart & History on Right */
                  <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
                    {/* Left Primary Section: Flowsheets Grid Table */}
                    <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-white">
                      <FlowsheetsTable
                        vitalDefs={filteredVitalDefs}
                        columns={columns}
                        records={records}
                        selectedVitalId={selectedVitalId}
                        selectedColumnId={selectedColumnId}
                        editableColumnId={editableColumnId}
                        tempSources={tempSources}
                        hrSources={hrSources}
                        onSelectVital={setSelectedVitalId}
                        onSelectColumn={setSelectedColumnId}
                        onSetEditableColumn={setEditableColumnId}
                        onSaveRecord={handleSaveRecord}
                        onOpenSensorConfig={() => setIsSensorConfigOpen(true)}
                        onToggleLockColumn={handleToggleLockColumn}
                        onRequestDeleteColumn={handleRequestDeleteColumn}
                        onClearColumnValues={handleClearColumnValues}
                        onAddColumn={() => setIsNewColModalOpen(true)}
                        onExpandVitalDetails={() => setIsVitalDetailsCollapsed(false)}
                      />
                    </div>

                    {/* Right Dedicated Column: Collapsible Interactive Chart.js + Keypad + Ranges + Historical Records */}
                    {!isVitalDetailsCollapsed && (
                      <div className="w-full lg:w-[420px] xl:w-[460px] h-[550px] lg:h-auto border-t lg:border-t-0 shrink-0">
                        <VitalDetailsSidebar
                          vitalDef={activeVitalDef}
                          linkedVitalDef={linkedVitalDef}
                          allVitalDefs={VITAL_DEFINITIONS}
                          columns={columns}
                          records={records}
                          selectedColumnId={selectedColumnId}
                          tempSources={tempSources}
                          hrSources={hrSources}
                          onOpenSensorConfig={() => setIsSensorConfigOpen(true)}
                          onSaveRecord={handleSaveRecord}
                          onDeleteRecord={handleDeleteRecord}
                          onSelectColumn={setSelectedColumnId}
                          onSelectVital={setSelectedVitalId}
                          isCollapsed={isVitalDetailsCollapsed}
                          onCollapse={() => setIsVitalDetailsCollapsed(true)}
                        />
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : activeSidebarItem === 'cuidados' ? (
              <PlanDeCuidadosModule
                patients={shiftPatients}
                selectedPatientId={selectedCarePatientId}
                onSelectPatientId={setSelectedCarePatientId}
                onUpdatePatients={setShiftPatients}
                onShowToast={showToast}
              />
            ) : (
              /* Fallback view for secondary EHR sections */
              <div className="flex-1 p-6 flex flex-col items-center justify-center text-center">
                <div className="max-w-md bg-white p-6 rounded-lg shadow-sm border border-slate-200">
                  <ClipboardList className="w-12 h-12 text-austral-secondary mx-auto mb-3" />
                  <h2 className="text-base font-bold text-slate-800 uppercase tracking-wide">
                    Sección: {activeSidebarItem.toUpperCase()}
                  </h2>
                  <p className="text-xs text-slate-600 mt-2">
                    Módulo complementario. Para continuar con el registro y evolución de signos vitales, seleccione el módulo principal de monitoreo.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSidebarItem('flowsheets');
                      setIsVitalDetailsCollapsed(true);
                    }}
                    className="btn btn-primary mt-3"
                  >
                    Ir a Monitoreo / Flowsheets
                  </button>
                </div>
              </div>
            )}
          </main>
        </div>
      )}

      {/* Footer Status Bar */}
      <footer className="bg-white border-t border-slate-200 px-3 py-1 text-[11px] text-slate-500 flex flex-wrap items-center justify-between">
        <div>
          © 2026 - Salud - Markey Healthcare Solutions | Versión: 0.5.1.3 - HOSPITAL UNIVERSITARIO AUSTRAL - INTERNACION GENERAL - INTERNACION GENERAL 1° PISO
        </div>
        <div className="flex items-center gap-3">
          <span>BOX 6</span>
          <span>·</span>
          <span className="text-emerald-700 font-bold">● Sincronizado</span>
        </div>
      </footer>

      {/* Sensor Sources Config Modal (Temp Source & HR Source customizable by user) */}
      <SensorSourcesConfigModal
        isOpen={isSensorConfigOpen}
        onClose={() => setIsSensorConfigOpen(false)}
        tempSources={tempSources}
        hrSources={hrSources}
        onUpdateTempSources={setTempSources}
        onUpdateHrSources={setHrSources}
      />

      {/* Add New Observation Column Modal */}
      <NewColumnModal
        isOpen={isNewColModalOpen}
        onClose={() => setIsNewColModalOpen(false)}
        onAddColumn={handleAddColumn}
      />

      {/* Close HC Confirmation Modal */}
      <CloseHCModal
        isOpen={isCloseHCModalOpen}
        onClose={() => setIsCloseHCModalOpen(false)}
        onConfirmClose={() => {
          setIsCloseHCModalOpen(false);
          setIsHCClosed(true);
          showToast('Historia Clínica cerrada correctamente.', 'info');
        }}
        patient={PATIENT_DATA}
        totalRecordsCount={records.length}
      />

      {/* Delete Column Confirmation Modal */}
      <DeleteColumnModal
        isOpen={Boolean(columnToDelete)}
        onClose={() => setColumnToDelete(null)}
        onConfirmDelete={handleConfirmDeleteColumn}
        column={columnToDelete}
        recordsCount={records.filter((r) => r.columnId === columnToDelete?.id).length}
      />

      {/* Clinical Flowsheets Profiles Modal */}
      <ProfilesModal
        isOpen={isProfilesModalOpen}
        onClose={() => setIsProfilesModalOpen(false)}
        profiles={profiles}
        activeProfileId={activeProfileId}
        onApplyProfile={handleApplyProfile}
        onCreateNewProfile={handleCreateNewProfile}
        onDeleteProfile={handleDeleteProfile}
      />

      {/* Floating Action Toast */}
      {toastMessage && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 transition-all">
          <div
            className={`px-4 py-2 rounded-lg shadow-lg text-xs font-bold flex items-center gap-2 border ${
              toastMessage.type === 'warning'
                ? 'bg-amber-900 text-amber-100 border-amber-700'
                : toastMessage.type === 'info'
                ? 'bg-slate-900 text-slate-100 border-slate-700'
                : 'bg-emerald-900 text-emerald-100 border-emerald-700'
            }`}
          >
            {toastMessage.type === 'warning' ? (
              <AlertCircle className="w-4 h-4 text-amber-400" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            )}
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}
    </div>
  );
}
