import React, { useState, useEffect, useRef } from 'react';
import {
  ShiftPatientPlan,
  TranscriptFragment,
  AiRoundDraft,
  SuggestedRoundAction,
} from '../../types/cuidados';
import { DEMO_BEDSIDE_TRANSCRIPT_BY_PATIENT } from '../../data/cuidadosInitialData';
import {
  Check,
  Mic,
  MicOff,
  Sparkles,
  Send,
  RefreshCw,
  CheckCircle2,
  FileText,
  AlertCircle,
} from 'lucide-react';

interface RondaEscuchaViewProps {
  patient: ShiftPatientPlan;
  onConfirmRoundToHC: (payload: {
    summaryLines: string[];
    vitalFindings: string[];
    selectedActions: SuggestedRoundAction[];
    transcript: TranscriptFragment[];
  }) => void;
}

function buildLocalFallbackDraft(
  transcript: TranscriptFragment[],
  patient: ShiftPatientPlan
): AiRoundDraft {
  const fullText = transcript.map((t) => t.text.toLowerCase()).join(' ');
  const detectedTags: string[] = [];
  const vitalFindings: string[] = [];
  const clinicalSummary: string[] = [];
  const suggestedActions: SuggestedRoundAction[] = [];

  if (fullText.includes('desperté') || fullText.includes('sueño')) {
    detectedTags.push('Sueño interrumpido');
    clinicalSummary.push('Paciente refiere sueño fragmentado asociado a episodios de dolor nocturno.');
  }
  if (fullText.includes('cinco') || fullText.includes('5/10') || fullText.includes('dolor')) {
    const label = fullText.includes('cinco') ? 'Dolor 5/10' : 'Control de dolor referido';
    detectedTags.push(label);
    vitalFindings.push(
      fullText.includes('cinco')
        ? 'Dolor facial actual referido: EVA 5/10'
        : 'Valoración subjetiva de dolor registrada en ronda'
    );
    suggestedActions.push({
      id: 'act_pain',
      label: 'Registrar valoración de dolor y respuesta sintomática en Nota de turno',
      category: 'revaloracion',
      selected: true,
    });
  }
  if (fullText.includes('saturás 90') || fullText.includes('saturación')) {
    const tag = fullText.includes('90') ? 'SpO₂ 90 % · O₂ 2 L' : 'Oximetría controlada';
    detectedTags.push(tag);
    vitalFindings.push(
      fullText.includes('90')
        ? 'SpO₂ 90 % con cánula nasal a 2 L/min · FR 20 rpm'
        : 'Control respiratorio y oximetría de pulso realizados'
    );
    clinicalSummary.push('Control respiratorio al pie de cama con soporte de oxígeno verificado.');
    suggestedActions.push({
      id: 'act_resp',
      label: 'Acreditar Monitorización respiratoria y control de oxigenoterapia en Plan vivo',
      category: 'intervencion',
      selected: true,
    });
  }
  if (fullText.includes('sonda') || fullText.includes('bolsa')) {
    detectedTags.push('Cuidados de sonda vesical');
    clinicalSummary.push('Vaciado de bolsa colectora y control de permeabilidad de sonda vesical sin particularidades.');
    suggestedActions.push({
      id: 'act_sv',
      label: 'Marcar realizada intervención: Cuidados del catéter urinario (10:00)',
      category: 'intervencion',
      selected: true,
    });
  }
  if (fullText.includes('catéter') || fullText.includes('apósito') || fullText.includes('vía')) {
    detectedTags.push('Curación de CVP');
    clinicalSummary.push(
      'Sitio de inserción de catéter venoso periférico limpio, sin signos de flebitis (Maddox 0); se realiza cambio de apósito.'
    );
    suggestedActions.push({
      id: 'act_cvp',
      label: 'Actualizar curación de Catéter venoso periférico (Maddox 0 · Apósito nuevo) y mantenimiento EV',
      category: 'dispositivo',
      selected: true,
    });
  }

  if (clinicalSummary.length === 0 && transcript.length > 0) {
    clinicalSummary.push(
      `Ronda clínica realizada en Cama ${patient.bed} (${patient.displayName}) con ${transcript.length} intervenciones dialogadas.`
    );
  }

  return {
    detectedTags,
    clinicalSummary,
    vitalFindings,
    suggestedActions,
  };
}

export const RondaEscuchaView: React.FC<RondaEscuchaViewProps> = ({
  patient,
  onConfirmRoundToHC,
}) => {
  const [consentGiven, setConsentGiven] = useState(false);
  const [consentTime, setConsentTime] = useState('10:42');
  const [roundState, setRoundState] = useState<'idle' | 'listening' | 'review' | 'confirmed'>('idle');
  const [transcript, setTranscript] = useState<TranscriptFragment[]>([]);
  const [draft, setDraft] = useState<AiRoundDraft>({
    detectedTags: [],
    clinicalSummary: [],
    vitalFindings: [],
    suggestedActions: [],
  });

  const [isAnalyzingAI, setIsAnalyzingAI] = useState(false);
  const [aiErrorNote, setAiErrorNote] = useState<string | null>(null);
  const [isMicRecording, setIsMicRecording] = useState(false);
  const [isTranscribingClip, setIsTranscribingClip] = useState(false);
  const [manualSpeaker, setManualSpeaker] = useState<'Enfermera' | 'Paciente'>('Enfermera');
  const [manualText, setManualText] = useState('');
  const [waveHeights, setWaveHeights] = useState<number[]>([
    28, 52, 36, 74, 48, 86, 62, 40, 78, 92, 56, 70, 38, 82, 60, 44, 68, 34, 50,
  ]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const simulationTimersRef = useRef<number[]>([]);

  // Reset state when switching patients
  useEffect(() => {
    clearSimulationTimers();
    stopMicIfActive();
    setConsentGiven(false);
    setRoundState('idle');
    setTranscript([]);
    setDraft({
      detectedTags: [],
      clinicalSummary: [],
      vitalFindings: [],
      suggestedActions: [],
    });
    setAiErrorNote(null);
  }, [patient.id]);

  // Animate waveform while listening
  useEffect(() => {
    if (roundState !== 'listening') return;
    const interval = window.setInterval(() => {
      setWaveHeights((prev) =>
        prev.map((_, idx) => {
          const base = idx % 2 === 0 ? 32 : 48;
          return Math.min(96, Math.max(20, Math.round(base + Math.random() * 52)));
        })
      );
    }, 240);
    return () => window.clearInterval(interval);
  }, [roundState]);

  const clearSimulationTimers = () => {
    simulationTimersRef.current.forEach((id) => window.clearTimeout(id));
    simulationTimersRef.current = [];
  };

  const stopMicIfActive = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsMicRecording(false);
  };

  useEffect(() => {
    return () => {
      clearSimulationTimers();
      stopMicIfActive();
    };
  }, []);

  const getNowHHMM = () => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  };

  const handleToggleConsent = () => {
    if (roundState !== 'idle') return;
    const next = !consentGiven;
    setConsentGiven(next);
    if (next) {
      setConsentTime('10:42');
    }
  };

  // Start bedside round: progressively streams realistic clinical conversation + live Notion-like notes
  const handleStartRound = () => {
    if (!consentGiven) return;
    clearSimulationTimers();
    setTranscript([]);
    setDraft({
      detectedTags: [],
      clinicalSummary: [],
      vitalFindings: [],
      suggestedActions: [],
    });
    setAiErrorNote(null);
    setRoundState('listening');

    const demoLines = DEMO_BEDSIDE_TRANSCRIPT_BY_PATIENT[patient.id] || [];
    demoLines.forEach((line, idx) => {
      const timerId = window.setTimeout(() => {
        setTranscript((prev) => {
          const updated = [...prev, line];
          setDraft(buildLocalFallbackDraft(updated, patient));
          return updated;
        });
      }, 750 + idx * 1450);
      simulationTimersRef.current.push(timerId);
    });
  };

  const handleCancelRound = () => {
    clearSimulationTimers();
    stopMicIfActive();
    setRoundState('idle');
    setTranscript([]);
    setDraft({
      detectedTags: [],
      clinicalSummary: [],
      vitalFindings: [],
      suggestedActions: [],
    });
  };

  // Real microphone audio clip capture -> /api/ronda/transcribe (Gemini 3.5 Transcribe)
  const handleToggleMicClip = async () => {
    if (isMicRecording) {
      stopMicIfActive();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size < 200) return;

        setIsTranscribingClip(true);
        try {
          const base64Audio = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              const res = String(reader.result || '');
              resolve(res.split(',')[1] || '');
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });

          const response = await fetch('/api/ronda/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64: base64Audio,
              mimeType: blob.type || 'audio/webm',
              patientName: patient.displayName,
            }),
          });

          const data = await response.json();
          if (!response.ok) {
            throw new Error(data.error || 'No se pudo transcribir el audio.');
          }

          if (data.text) {
            const newFrag: TranscriptFragment = {
              id: `tr_mic_${Date.now()}`,
              time: getNowHHMM(),
              speaker: manualSpeaker,
              text: data.text,
            };
            setTranscript((prev) => {
              const next = [...prev, newFrag];
              setDraft(buildLocalFallbackDraft(next, patient));
              return next;
            });
          }
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Error al transcribir micrófono.';
          setAiErrorNote(msg);
        } finally {
          setIsTranscribingClip(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsMicRecording(true);
    } catch {
      setAiErrorNote(
        'Permiso de micrófono no concedido en el navegador. Podés escribir o dictar fragmentos debajo.'
      );
    }
  };

  const handleAppendManualFragment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualText.trim()) return;
    const frag: TranscriptFragment = {
      id: `tr_man_${Date.now()}`,
      time: getNowHHMM(),
      speaker: manualSpeaker,
      text: manualText.trim(),
    };
    const updated = [...transcript, frag];
    setTranscript(updated);
    setDraft(buildLocalFallbackDraft(updated, patient));
    setManualText('');
  };

  // Call Gemini AI (/api/ronda/analyze) to synthesize Notion-style structured meeting notes
  const runGeminiAnalysis = async (currentTranscript: TranscriptFragment[]) => {
    if (currentTranscript.length === 0) return;
    setIsAnalyzingAI(true);
    setAiErrorNote(null);

    try {
      const response = await fetch('/api/ronda/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: currentTranscript,
          patientName: patient.displayName,
          activeProblems: patient.problems.map((p) => `${p.title} (${p.code})`),
          activeDevices: patient.devices.map((d) => `${d.name} ${d.spec}`),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Respuesta incompleta del motor de síntesis.');
      }

      const aiDraft: AiRoundDraft = {
        detectedTags:
          Array.isArray(data.detectedTags) && data.detectedTags.length > 0
            ? data.detectedTags
            : buildLocalFallbackDraft(currentTranscript, patient).detectedTags,
        clinicalSummary:
          Array.isArray(data.clinicalSummary) && data.clinicalSummary.length > 0
            ? data.clinicalSummary
            : buildLocalFallbackDraft(currentTranscript, patient).clinicalSummary,
        vitalFindings: Array.isArray(data.vitalFindings) ? data.vitalFindings : [],
        suggestedActions: Array.isArray(data.suggestedActions)
          ? data.suggestedActions.map(
              (a: { label: string; category?: string }, index: number): SuggestedRoundAction => ({
                id: `ai_act_${index}_${Date.now()}`,
                label: a.label,
                category:
                  a.category === 'dispositivo' || a.category === 'revaloracion'
                    ? a.category
                    : 'intervencion',
                selected: true,
              })
            )
          : buildLocalFallbackDraft(currentTranscript, patient).suggestedActions,
      };
      setDraft(aiDraft);
    } catch {
      // Preserve local structured extraction seamlessly if API key isn't attached yet
      setDraft((prev) =>
        prev.clinicalSummary.length > 0 ? prev : buildLocalFallbackDraft(currentTranscript, patient)
      );
    } finally {
      setIsAnalyzingAI(false);
    }
  };

  const handleFinishRound = async () => {
    clearSimulationTimers();
    stopMicIfActive();
    // Ensure if user finishes early before all demo lines streamed, at least current or full lines exist
    let finalTranscript = transcript;
    if (finalTranscript.length === 0) {
      finalTranscript = DEMO_BEDSIDE_TRANSCRIPT_BY_PATIENT[patient.id] || [];
      setTranscript(finalTranscript);
      setDraft(buildLocalFallbackDraft(finalTranscript, patient));
    }
    setRoundState('review');
    await runGeminiAnalysis(finalTranscript);
  };

  const toggleSuggestedAction = (actionId: string) => {
    setDraft((prev) => ({
      ...prev,
      suggestedActions: prev.suggestedActions.map((a) =>
        a.id === actionId ? { ...a, selected: !a.selected } : a
      ),
    }));
  };

  const handleConfirmToHC = () => {
    onConfirmRoundToHC({
      summaryLines: draft.clinicalSummary,
      vitalFindings: draft.vitalFindings,
      selectedActions: draft.suggestedActions.filter((a) => a.selected),
      transcript,
    });
    setRoundState('confirmed');
  };

  return (
    <div className="space-y-3">
      {/* Screen Header */}
      <div className="flex flex-wrap items-baseline gap-3">
        <h5 className="text-base font-bold text-slate-900 m-0 tracking-tight">Ronda con escucha</h5>
        <span className="text-xs text-slate-500">
          El sistema escucha la conversación con la paciente y arma un borrador. Nada entra a la HC sin tu confirmación.
        </span>
      </div>

      {/* Main 2-Column Layout: Left Bedside Phone Companion, Right Notion-Style Live Draft */}
      <div className="flex flex-col lg:flex-row items-start gap-6">
        {/* LEFT DARK BEDSIDE RECORDER CARD (Screenshots 3, 4, 5) */}
        <div className="w-full lg:w-[330px] shrink-0 rounded-[28px] bg-[#0f172a] text-white p-6 border-4 border-[#1e293b] shadow-lg min-h-[540px] flex flex-col justify-between">
          {/* Top Patient Identification */}
          <div className="space-y-3">
            <div>
              <div className="text-xs text-slate-400">
                Cama {patient.bed} · {patient.unit}
              </div>
              <div className="text-lg font-extrabold text-white tracking-tight mt-0.5">
                {patient.displayName}
              </div>
            </div>

            {roundState !== 'idle' && (
              <div className="inline-flex items-center px-3 py-1 rounded-full bg-[#0d3b4c] border border-teal-500/50 text-[11px] font-medium text-teal-200 tabular-nums">
                Consentimiento verbal registrado · {consentTime}
              </div>
            )}
          </div>

          {/* Center Interactive Zone */}
          {roundState === 'idle' ? (
            <div className="space-y-3.5 my-auto pt-12">
              <p className="text-xs text-slate-300 leading-relaxed m-0">
                Antes de empezar, contale a la paciente que el sistema va a escuchar la ronda para ayudarte a registrar.
              </p>

              {/* Verbal Consent Button */}
              <button
                type="button"
                onClick={handleToggleConsent}
                className={`btn w-100 py-2.5 rounded-3 ${
                  consentGiven ? 'btn-info text-dark fw-bold' : 'btn-outline-light'
                }`}
              >
                {consentGiven ? (
                  <>
                    <Check className="w-4 h-4 stroke-[3]" />
                    <span>Consentimiento verbal dado</span>
                  </>
                ) : (
                  'La paciente dio su consentimiento verbal'
                )}
              </button>

              {/* Start Round Button */}
              <button
                type="button"
                disabled={!consentGiven}
                onClick={handleStartRound}
                className="btn btn-light w-100 py-2.5 rounded-3 fw-bold"
              >
                Iniciar ronda
              </button>

              <p className="text-[11px] text-slate-400 leading-snug m-0 pt-1">
                Sin consentimiento, podés registrar a mano desde el Plan vivo.
              </p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between pt-6">
              {/* Waveform & Status */}
              <div className="my-4 text-center space-y-3">
                <div className="h-14 flex items-center justify-center gap-1.5 px-4">
                  {waveHeights.map((h, i) => (
                    <span
                      key={i}
                      style={{ height: roundState === 'listening' ? `${h}%` : '22%' }}
                      className={`w-1.5 rounded-full transition-all duration-200 ${
                        roundState === 'listening' ? 'bg-teal-400' : 'bg-slate-600'
                      }`}
                    />
                  ))}
                </div>
                <div className="text-xs text-slate-300 font-medium">
                  {roundState === 'listening'
                    ? isMicRecording
                      ? 'Grabando micrófono en vivo...'
                      : 'Escuchando la ronda...'
                    : roundState === 'review'
                    ? 'Ronda finalizada · Revisá el borrador'
                    : 'Borrador incorporado a la HC'}
                </div>

                {roundState === 'listening' && (
                  <div className="flex justify-center pt-1">
                    <button
                      type="button"
                      onClick={handleToggleMicClip}
                      disabled={isTranscribingClip}
                      className={`btn btn-sm ${
                        isMicRecording ? 'btn-danger' : 'btn-outline-light'
                      }`}
                      title="Capturar voz real mediante micrófono y transcribir con IA"
                    >
                      {isMicRecording ? (
                        <>
                          <MicOff className="w-3.5 h-3.5" />
                          <span>Detener captura de voz</span>
                        </>
                      ) : (
                        <>
                          <Mic className="w-3.5 h-3.5" />
                          <span>
                            {isTranscribingClip ? 'Transcribiendo audio...' : 'Dictar con micrófono'}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {/* Detected AI Findings List (Screenshot 5) */}
              <div className="space-y-2 pb-4">
                <div className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  Detectado
                </div>
                {draft.detectedTags.length === 0 ? (
                  <div className="text-xs text-slate-500 py-2">
                    Aguardando fragmentos clínicos...
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {draft.detectedTags.map((tag, idx) => (
                      <div
                        key={`${tag}-${idx}`}
                        className="px-3 py-2 rounded-lg bg-[#1b263b] text-xs font-medium text-slate-100 flex items-center gap-2.5"
                      >
                        <span className="w-2 h-2 rounded-full bg-teal-400 shrink-0" />
                        <span>{tag}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Bottom Recorder Controls */}
              {roundState === 'listening' ? (
                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={handleCancelRound}
                    className="btn btn-outline-light w-100 py-2 rounded-3"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleFinishRound}
                    className="btn btn-light w-100 py-2 rounded-3 fw-bold"
                  >
                    Terminar ronda
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleCancelRound}
                  className="btn btn-outline-light w-100 py-2 rounded-3"
                >
                  Iniciar nueva ronda
                </button>
              )}
            </div>
          )}
        </div>

        {/* RIGHT PANEL: NOTION-STYLE AI LIVE NOTE-TAKER & DRAFT WORKSPACE */}
        <div className="flex-1 w-full space-y-4">
          {/* Card 1: Live Clinical Transcript */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-baseline gap-2.5">
                <h5 className="text-sm font-bold text-slate-900 m-0">Borrador de la ronda</h5>
                <span className="text-xs text-slate-500">
                  {roundState === 'idle'
                    ? 'Sin ronda en curso'
                    : roundState === 'listening'
                    ? 'Escuchando...'
                    : roundState === 'review'
                    ? 'Listo para revisión clínica'
                    : 'Confirmado en Historia Clínica'}
                </span>
              </div>

              {transcript.length > 0 && roundState !== 'confirmed' && (
                <button
                  type="button"
                  onClick={() => runGeminiAnalysis(transcript)}
                  disabled={isAnalyzingAI}
                  className="btn btn-outline-primary btn-sm"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isAnalyzingAI ? 'animate-spin' : ''}`} />
                  <span>{isAnalyzingAI ? 'Sintetizando con IA...' : 'Sintetizar notas con IA'}</span>
                </button>
              )}
            </div>

            <div className="px-5 py-4">
              {roundState === 'idle' ? (
                <p className="text-xs text-slate-500 m-0 py-2">
                  Iniciá la ronda en el teléfono. Mientras hablás con la paciente, acá van a aparecer la transcripción y los datos detectados.
                </p>
              ) : (
                <div className="space-y-4">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                    Transcripción · Solo fragmentos clínicos
                  </div>

                  {transcript.length === 0 ? (
                    <div className="text-xs text-slate-400 py-2">
                      Capturando diálogo al pie de la cama...
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {transcript.map((frag) => (
                        <div
                          key={frag.id}
                          className="grid grid-cols-[46px_78px_1fr] items-baseline gap-2 text-xs leading-relaxed"
                        >
                          <span className="font-bold text-teal-800 tabular-nums">{frag.time}</span>
                          <span className="text-slate-500 font-medium">{frag.speaker}</span>
                          <span className="text-slate-800">{frag.text}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Live Fragment Input / Dictation Helper */}
                  {roundState !== 'confirmed' && (
                    <form
                      onSubmit={handleAppendManualFragment}
                      className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2"
                    >
                      <select
                        value={manualSpeaker}
                        onChange={(e) =>
                          setManualSpeaker(e.target.value as 'Enfermera' | 'Paciente')
                        }
                        className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-slate-50 text-slate-700 font-medium focus:outline-none"
                      >
                        <option value="Enfermera">Enfermera</option>
                        <option value="Paciente">Paciente</option>
                      </select>
                      <input
                        type="text"
                        value={manualText}
                        onChange={(e) => setManualText(e.target.value)}
                        placeholder="Agregar frase dicha en la ronda (ej: Control de glucemia 118 mg/dL)..."
                        className="flex-1 min-w-[210px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                      />
                      <button
                        type="button"
                        onClick={handleToggleMicClip}
                        className={`btn btn-sm ${
                          isMicRecording ? 'btn-danger' : 'btn-outline-secondary'
                        }`}
                        title="Grabar fragmento con micrófono"
                      >
                        <Mic className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="submit"
                        disabled={!manualText.trim()}
                        className="btn btn-primary btn-sm"
                      >
                        <Send className="w-3 h-3" />
                        <span>Agregar</span>
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          </div>

          {aiErrorNote && (
            <div className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
              <span>{aiErrorNote}</span>
            </div>
          )}

          {/* Card 2: Notion-in-Meet Style Structured AI Clinical Notes */}
          {roundState !== 'idle' && (draft.clinicalSummary.length > 0 || isAnalyzingAI) && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
              <div className="px-3 py-2 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-teal-700" />
                  <h5 className="text-sm font-bold text-slate-900 m-0">
                    Toma de notas inteligente · Resumen estructurado de la ronda
                  </h5>
                </div>
                <span className="text-[11px] text-slate-500">
                  {isAnalyzingAI ? 'Procesando con Gemini...' : 'Editable antes de confirmar'}
                </span>
              </div>

              <div className="p-5 space-y-5">
                {/* Summary Bullets */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-slate-500" />
                    <span>Síntesis evolutiva (subjetivo y objetivo)</span>
                  </div>
                  <div className="space-y-2">
                    {draft.clinicalSummary.map((line, idx) => (
                      <div key={idx} className="flex items-start gap-2">
                        <span className="text-slate-400 font-bold mt-1.5">·</span>
                        <input
                          type="text"
                          disabled={roundState === 'confirmed'}
                          value={line}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDraft((prev) => ({
                              ...prev,
                              clinicalSummary: prev.clinicalSummary.map((item, i) =>
                                i === idx ? val : item
                              ),
                            }));
                          }}
                          className="w-full px-2.5 py-1.5 text-xs text-slate-800 bg-slate-50/70 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-700"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Vital Findings */}
                {draft.vitalFindings.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-slate-800">
                      Parámetros clínicos captados
                    </div>
                    <div className="text-xs text-slate-700 flex flex-wrap items-center gap-x-3 gap-y-1">
                      {draft.vitalFindings.map((vf, i) => (
                        <span key={i} className="tabular-nums">
                          {i > 0 ? '· ' : ''}
                          {vf}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actionable Items to Confirm into Plan Vivo & Dispositivos */}
                {draft.suggestedActions.length > 0 && (
                  <div className="space-y-2.5 pt-1 border-t border-slate-100">
                    <div className="text-xs font-bold text-slate-800">
                      Registros propuestos para impactar en Plan vivo y Nota de turno
                    </div>
                    <div className="space-y-2">
                      {draft.suggestedActions.map((act) => (
                        <label
                          key={act.id}
                          className="d-flex items-center gap-3 cursor-pointer select-none text-xs text-slate-800"
                        >
                          <button
                            type="button"
                            disabled={roundState === 'confirmed'}
                            onClick={() => toggleSuggestedAction(act.id)}
                            className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors shrink-0 ${
                              act.selected
                                ? 'bg-[#0f766e] border-[#0f766e] text-white'
                                : 'bg-white border-slate-400'
                            } ${roundState === 'confirmed' ? 'opacity-60' : 'cursor-pointer'}`}
                          >
                            {act.selected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          </button>
                          <span>{act.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {/* Confirm Action Bar */}
                <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  {roundState === 'confirmed' ? (
                    <div className="flex items-center gap-2 text-emerald-800 font-semibold text-xs">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>
                        Borrador confirmado: se actualizaron el Plan vivo, Dispositivos y la Nota de turno.
                      </span>
                    </div>
                  ) : (
                    <>
                      <span className="text-xs text-slate-500">
                        Revisá los ítems seleccionados antes de firmar el pase a la Historia Clínica.
                      </span>
                      <button
                        type="button"
                        onClick={handleConfirmToHC}
                        className="btn btn-primary"
                      >
                        Confirmar y pasar a Historia Clínica
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
