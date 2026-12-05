import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getTtsClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY') });
  });

  // 1. AI Script Assistant
  app.post('/api/ai/script', async (req, res) => {
    try {
      const { topic, tone, durationSec } = req.body as { topic?: string; tone?: string; durationSec?: number };
      if (!topic || !topic.trim()) {
        return res.status(400).json({ error: 'Please enter a topic or prompt for your script.' });
      }
      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({ error: 'GEMINI_API_KEY is not configured in Settings > Secrets.' });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Create a crisp, production-ready video script for a ${durationSec || 30}-second edit about: "${topic.trim()}". Tone: ${tone || 'Cinematic & Engaging'}. Return structured JSON with a title, hook, narration segments (with startSec, endSec, voiceover, visualCue), and captionLines.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              hook: { type: Type.STRING },
              segments: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    startSec: { type: Type.NUMBER },
                    endSec: { type: Type.NUMBER },
                    voiceover: { type: Type.STRING },
                    visualCue: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ ok: true, script: parsed });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Script generation failed';
      res.status(500).json({ error: message });
    }
  });

  // 2. AI Text-to-Speech Voiceover
  app.post('/api/ai/tts', async (req, res) => {
    try {
      const { text, voiceName, style } = req.body as { text?: string; voiceName?: string; style?: string };
      if (!text || !text.trim()) {
        return res.status(400).json({ error: 'Please enter text to synthesize speech.' });
      }
      const ttsAi = getTtsClient();
      if (!ttsAi) {
        return res.status(503).json({ error: 'GEMINI_API_KEY is not configured in Settings > Secrets.' });
      }

      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: text.trim(),
                speechMetadata: {
                  style: style || 'Clear, warm, broadcast narration',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: voiceName || 'Kore',
              },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        return res.status(502).json({ error: 'No audio data returned by TTS model.' });
      }
      res.json({
        ok: true,
        audioDataUrl: `data:audio/wav;base64,${base64Audio}`,
        mimeType: 'audio/wav',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'TTS generation failed';
      res.status(500).json({ error: message });
    }
  });

  // 3. AI Speech-to-Text / Auto Captions & Transcript (with Hinglish Roman Hindi support)
  app.post('/api/ai/transcribe', async (req, res) => {
    try {
      const { audioBase64, mimeType, durationSec, mode, languageName } = req.body as {
        audioBase64?: string;
        mimeType?: string;
        durationSec?: number;
        mode?: 'hinglish' | 'hindi' | 'english' | 'mixed';
        languageName?: string;
      };
      if (!audioBase64) {
        return res.status(400).json({ error: 'Audio payload is required for transcription.' });
      }
      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({ error: 'GEMINI_API_KEY is not configured in Settings > Secrets.' });
      }

      const modeInstruction =
        mode === 'hinglish'
          ? 'CRITICAL RULE: Transcribe spoken Hindi in natural Roman/English letters (Hinglish). Do NOT translate the Hindi meaning into English. Example: "आज मैं तुम्हें एक बहुत जरूरी बात बताने वाला हूं" MUST become "Aaj main tumhe ek bahut zaroori baat batane wala hoon."'
          : mode === 'hindi'
            ? 'Transcribe Hindi speech in Devanagari script accurately.'
            : mode === 'mixed'
              ? 'Transcribe Hindi-English mixed speech preserving spoken Hindi words in Roman Hinglish letters and English words in English.'
              : `Transcribe the spoken audio accurately in ${languageName || 'the original spoken language'}.`;

      const transcriptRes = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: mimeType || 'audio/wav',
                data: audioBase64,
              },
            },
            { text: `${modeInstruction} Include speaker labels if multiple speakers are clearly audible.` },
          ],
        },
      });

      const rawText = (transcriptRes.text ?? '').trim();
      if (!rawText) {
        return res.json({ ok: true, transcript: '', cues: [] });
      }

      const total = Math.max(1, durationSec || 10);
      const sentences = rawText
        .split(/(?<=[.!?।])\s+|\n+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const step = total / Math.max(1, sentences.length);
      const cues = sentences.map((line, idx) => {
        const spMatch = line.match(/^((?:Speaker\s*\d+|[A-Z][a-z]+)):\s*(.+)$/);
        return {
          startSec: Number((idx * step).toFixed(2)),
          endSec: Number(((idx + 1) * step).toFixed(2)),
          speaker: spMatch ? spMatch[1] : undefined,
          text: spMatch ? spMatch[2] : line,
        };
      });

      res.json({ ok: true, transcript: rawText, cues });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Audio transcription failed';
      res.status(500).json({ error: message });
    }
  });

  // 3b. Dedicated AI Hinglish Transliteration (preserves spoken Hindi in Roman script; NEVER translates)
  app.post('/api/ai/transliterate', async (req, res) => {
    try {
      const { cues } = req.body as { cues?: Array<{ id: string; text: string }> };
      if (!cues || cues.length === 0) {
        return res.status(400).json({ error: 'No caption or transcript lines provided.' });
      }
      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({ error: 'GEMINI_API_KEY is not configured in Settings > Secrets.' });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Convert the following Hindi/Devanagari lines into natural Hinglish (Hindi written in Roman/English letters). NEVER translate the meaning into English. Example: "आज मैं तुम्हें एक बहुत जरूरी बात बताने वाला हूं।" -> "Aaj main tumhe ek bahut zaroori baat batane wala hoon." Return JSON array of {id, hinglishText}.\n\n${JSON.stringify(cues)}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                hinglishText: { type: Type.STRING },
              },
            },
          },
        },
      });

      const transliterated = JSON.parse((response.text ?? '[]').trim());
      res.json({ ok: true, transliterations: transliterated });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Transliteration failed';
      res.status(500).json({ error: message });
    }
  });

  // 4. AI Subtitle Translation
  app.post('/api/ai/translate', async (req, res) => {
    try {
      const { cues, targetLanguage } = req.body as {
        cues?: Array<{ id: string; startSec: number; endSec: number; text: string }>;
        targetLanguage?: string;
      };
      if (!cues || cues.length === 0) {
        return res.status(400).json({ error: 'No captions or text clips available to translate.' });
      }
      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({ error: 'GEMINI_API_KEY is not configured in Settings > Secrets.' });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Translate the following subtitle cue texts into ${targetLanguage || 'Spanish'}. Keep concise natural phrasing suitable for video captions and return an array of objects with id and translatedText matching the input IDs.\n\n${JSON.stringify(cues.map((c) => ({ id: c.id, text: c.text })))}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                translatedText: { type: Type.STRING },
              },
            },
          },
        },
      });

      const translated = JSON.parse((response.text ?? '[]').trim());
      res.json({ ok: true, translations: translated });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Translation failed';
      res.status(500).json({ error: message });
    }
  });

  // 5. AI Smart Reframe / Scene & Enhancement Analysis
  app.post('/api/ai/analyze', async (req, res) => {
    try {
      const { frameBase64, task, targetAspectRatio } = req.body as {
        frameBase64?: string;
        task?: string;
        targetAspectRatio?: string;
      };
      if (!frameBase64) {
        return res.status(400).json({ error: 'A video frame snapshot is required for visual analysis.' });
      }
      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({ error: 'GEMINI_API_KEY is not configured in Settings > Secrets.' });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: 'image/jpeg',
                data: frameBase64.replace(/^data:image\/\w+;base64,/, ''),
              },
            },
            {
              text: `Analyze this video frame for task "${task || 'smart-reframe'}" (target aspect ratio: ${targetAspectRatio || '9:16'}). Return JSON with recommended panX (-0.5 to 0.5 normalized), panY (-0.5 to 0.5 normalized), zoom (1.0 to 2.2), exposure (-30 to 30), contrast (-30 to 30), saturation (-30 to 30), sharpen (0 to 100), subjectDescription, and sceneTags.`,
            },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              panX: { type: Type.NUMBER },
              panY: { type: Type.NUMBER },
              zoom: { type: Type.NUMBER },
              exposure: { type: Type.NUMBER },
              contrast: { type: Type.NUMBER },
              saturation: { type: Type.NUMBER },
              sharpen: { type: Type.NUMBER },
              subjectDescription: { type: Type.STRING },
              sceneTags: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
          },
        },
      });

      const analysis = JSON.parse((response.text ?? '{}').trim());
      res.json({ ok: true, analysis });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Frame analysis failed';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`POWER EDITOR PRO running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
