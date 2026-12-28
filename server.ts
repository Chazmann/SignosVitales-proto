import 'dotenv/config';
import express from 'express';
import { createServer as createHttpServer } from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY no está configurada en el entorno del servidor.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '20mb' }));

  // 1. Transcribe recorded bedside round audio clip using gemini-3.5-transcribe
  app.post('/api/ronda/transcribe', async (req, res) => {
    try {
      const { audioBase64, mimeType, patientName } = req.body as {
        audioBase64?: string;
        mimeType?: string;
        patientName?: string;
      };

      if (!audioBase64) {
        res.status(400).json({ error: 'No se recibió audio para transcribir.' });
        return;
      }

      const ai = getGenAIClient();
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: mimeType || 'audio/webm',
                data: audioBase64,
              },
            },
            {
              text: `Transcribí en español clínico este fragmento de conversación de ronda de enfermería con el/la paciente ${patientName || ''}. Mantené únicamente el contenido relevante y natural sin agregar comentarios externos.`,
            },
          ],
        },
      });

      const transcriptText = (response.text || '').trim();
      res.json({ text: transcriptText });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Error al transcribir el audio.';
      console.error('Error en /api/ronda/transcribe:', message);
      res.status(500).json({ error: message });
    }
  });

  // 2. Analyze clinical round transcript (Notion-in-Meet style structured notes & detected entities)
  app.post('/api/ronda/analyze', async (req, res) => {
    try {
      const { transcript, patientName, activeProblems, activeDevices } = req.body as {
        transcript?: Array<{ time: string; speaker: string; text: string }>;
        patientName?: string;
        activeProblems?: string[];
        activeDevices?: string[];
      };

      if (!transcript || transcript.length === 0) {
        res.status(400).json({ error: 'No hay fragmentos en la transcripción para analizar.' });
        return;
      }

      const ai = getGenAIClient();
      const formattedDialogue = transcript
        .map((line) => `[${line.time}] ${line.speaker}: ${line.text}`)
        .join('\n');

      const prompt = `Analizá la siguiente conversación clínica durante una ronda de enfermería al pie de la cama y generá un borrador estructurado estilo toma de notas inteligente (como Notion AI en una reunión), listo para revisión antes de pasar a la Historia Clínica.

Paciente: ${patientName || 'Paciente internado'}
Problemas NANDA activos: ${(activeProblems || []).join(', ') || 'Sin especificar'}
Dispositivos activos: ${(activeDevices || []).join(', ') || 'Sin especificar'}

Transcripción de la ronda:
${formattedDialogue}`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
        config: {
          systemInstruction:
            'Sos un asistente clínico de enfermería hospitalaria en Argentina. Extraé únicamente datos clínicos objetivos y subjetivos mencionados en la conversación, sin inventar parámetros que no se hayan dicho. Usá español claro y conciso.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedTags: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  'Etiquetas breves (máx 4 palabras cada una) con hallazgos y cuidados detectados, ej: "Dolor 5/10", "SpO₂ 90 % · O₂ 2 L", "Curación de CVP".',
              },
              clinicalSummary: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  'Puntos clave del resumen estructurado de la ronda (subjetivo del paciente y valoración objetiva de enfermería).',
              },
              vitalFindings: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  'Signos vitales, escalas de dolor o síntomas puntuales mencionados.',
              },
              suggestedActions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: {
                      type: Type.STRING,
                      description: 'Acción o registro concreto sugerido para confirmar en el Plan vivo o HC.',
                    },
                    category: {
                      type: Type.STRING,
                      description: 'Categoría: "intervencion", "dispositivo" o "revaloracion".',
                    },
                  },
                  required: ['label', 'category'],
                },
                description: 'Acciones sugeridas para acreditar en el Plan vivo o Dispositivos.',
              },
            },
            required: ['detectedTags', 'clinicalSummary', 'vitalFindings', 'suggestedActions'],
          },
        },
      });

      const rawJson = (response.text || '{}').trim();
      const parsed = JSON.parse(rawJson);
      res.json(parsed);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Error al analizar la ronda con IA.';
      console.error('Error en /api/ronda/analyze:', message);
      res.status(500).json({ error: message });
    }
  });

  const httpServer = createHttpServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
