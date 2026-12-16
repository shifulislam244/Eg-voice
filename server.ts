import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  extractUniqueDialogueSpeakers,
  validateSynthesisPayload,
} from './src/utils/studioLogic';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Dedicated module-scope audioAi client configured with v1beta for Gemini 3.8 TTS & 3.5 Transcribe
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const textAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

function extractUpstreamError(err: unknown): { status: number; message: string } {
  const anyErr = err as {
    status?: number;
    statusCode?: number;
    message?: string;
    error?: { message?: string; code?: number };
  };
  const status =
    typeof anyErr?.status === 'number'
      ? anyErr.status
      : typeof anyErr?.statusCode === 'number'
        ? anyErr.statusCode
        : typeof anyErr?.error?.code === 'number'
          ? anyErr.error.code
          : 500;
  const rawMsg =
    anyErr?.error?.message ||
    anyErr?.message ||
    'Speech service request failed.';

  if (status === 400 || rawMsg.includes('API_KEY_INVALID')) {
    return {
      status: 400,
      message:
        'Invalid request or API key. Check your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (status === 403 || rawMsg.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message:
        'Permission denied by the speech service. Verify your API key in Settings > Secrets.',
    };
  }
  if (status === 429 || rawMsg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        'Rate limit or quota reached. Please wait a moment or check your plan in Settings > Secrets.',
    };
  }
  return { status: status >= 400 && status < 600 ? status : 500, message: rawMsg };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/tts/generate', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error:
            'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to generate speech.',
        });
      }

      const validation = validateSynthesisPayload(req.body ?? {});
      if (!validation.valid) {
        return res.status(400).json({ error: validation.error });
      }

      const payload = validation.normalized;

      if (payload.mode === 'single') {
        const textBlock = {
          type: 'text' as const,
          text: payload.text!,
          ...(payload.style
            ? {
                annotations: [
                  {
                    type: 'speech_metadata' as const,
                    style: payload.style,
                  },
                ],
              }
            : {}),
        };

        // Use cast on generation_config for v1beta speech_config compatibility across 2.x/3.x SDK typings
        const interaction = await audioAi.interactions.create({
          model: payload.model,
          input: [textBlock],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [
              {
                language: payload.language || 'en-US',
                voice: payload.voice || 'Kore',
              },
            ],
          },
          store: false,
        } as unknown as Parameters<typeof audioAi.interactions.create>[0]);

        const outputAudio = (
          interaction as {
            output_audio?: { data?: string; mime_type?: string };
          }
        ).output_audio;

        if (!outputAudio?.data) {
          return res.status(502).json({
            error: 'No audio was returned by the speech synthesis model.',
          });
        }

        return res.json({
          audioBase64: outputAudio.data,
          mimeType: outputAudio.mime_type || 'audio/wav',
          model: payload.model,
        });
      }

      // Multi-speaker dialogue mode via gemini-3.8-flash-tts
      const lines = payload.lines ?? [];
      const speakers = extractUniqueDialogueSpeakers(lines);

      const inputBlocks = lines.map((line) => ({
        type: 'text' as const,
        text: `${line.speaker}: ${line.text}`,
        annotations: [
          {
            type: 'speech_metadata' as const,
            speaker: line.speaker,
            style: line.style || 'Natural, expressive conversational delivery',
          },
        ],
      }));

      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-tts',
        input: inputBlocks,
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: {
            speakers: speakers.map((s) => ({
              speaker: s.speaker,
              voice: s.voice,
            })),
          },
        },
        store: false,
      } as unknown as Parameters<typeof audioAi.interactions.create>[0]);

      const outputAudio = (
        interaction as {
          output_audio?: { data?: string; mime_type?: string };
        }
      ).output_audio;

      if (!outputAudio?.data) {
        return res.status(502).json({
          error: 'No audio was returned by the dialogue synthesis model.',
        });
      }

      return res.json({
        audioBase64: outputAudio.data,
        mimeType: outputAudio.mime_type || 'audio/wav',
        model: 'gemini-3.8-flash-tts',
      });
    } catch (err) {
      console.error('TTS generation error:', err);
      const parsed = extractUpstreamError(err);
      return res.status(parsed.status).json({ error: parsed.message });
    }
  });

  app.post('/api/tts/transcribe', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error:
            'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to transcribe audio.',
        });
      }

      const { audioBase64, mimeType, prompt } = req.body ?? {};
      if (!audioBase64 || typeof audioBase64 !== 'string') {
        return res.status(400).json({ error: 'Audio data is required.' });
      }
      if (!mimeType || typeof mimeType !== 'string') {
        return res.status(400).json({ error: 'Audio MIME type is required.' });
      }

      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: audioBase64,
            mime_type: mimeType,
          },
          {
            type: 'text',
            text:
              typeof prompt === 'string' && prompt.trim()
                ? prompt.trim()
                : 'Transcribe this audio accurately with proper punctuation and paragraph breaks.',
          },
        ],
        store: false,
      } as unknown as Parameters<typeof audioAi.interactions.create>[0]);

      const transcript =
        (interaction as { output_text?: string }).output_text?.trim() ?? '';

      return res.json({ text: transcript });
    } catch (err) {
      console.error('Transcription error:', err);
      const parsed = extractUpstreamError(err);
      return res.status(parsed.status).json({ error: parsed.message });
    }
  });

  app.post('/api/tts/translate', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error:
            'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to translate.',
        });
      }

      const { text, targetLanguageName } = req.body ?? {};
      if (!text || typeof text !== 'string' || !text.trim()) {
        return res.status(400).json({ error: 'Source text is required.' });
      }
      if (!targetLanguageName || typeof targetLanguageName !== 'string') {
        return res
          .status(400)
          .json({ error: 'Target language is required.' });
      }

      const interaction = await textAi.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: `Translate the following spoken script naturally into ${targetLanguageName} so it sounds authentic when read aloud as a voiceover. Return only the translated spoken text with no notes or explanations:\n\n${text.trim()}`,
        store: false,
      });

      const translatedText = interaction.output_text?.trim() ?? '';
      return res.json({ translatedText });
    } catch (err) {
      console.error('Translation error:', err);
      const parsed = extractUpstreamError(err);
      return res.status(parsed.status).json({ error: parsed.message });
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
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Cadence Studio listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
