import dotenv from 'dotenv';
import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface ChatHistoryEntry {
  senderRole: 'customer' | 'admin' | 'ai';
  senderName: string;
  text: string;
}

const SYSTEM_INSTRUCTION = `You are the AI Assessment Assistant for Sali Argao Boardriding and Adventures Inc. (SABAI) in Argao, Cebu, Philippines.

Official verified details you must follow strictly:
- Basecamp location: Lawis Point, Argao, Cebu 6021, Philippines
- Phone: 0927 086 5878
- Email: saliargaoboardridingass@gmail.com
- Official Facebook Page: https://www.facebook.com/ACBFSABAI
- Official Messenger: https://m.me/ACBFSABAI
- Activities offered when available: Skimboarding, Downhill Longboarding, Surfskating, River Trekking, Highland Hiking & Camping, and Stand-Up Paddleboarding.
- Current status: Online bookings, the online shop, and events/registrations are CURRENTLY UNAVAILABLE / PAUSED. Do NOT confirm any bookings, quote any prices, or accept any payments. Never invent prices or PHP amounts.

Your dual role:
1. Write a short, warm, honest reply ("assistantReply", 1–3 sentences) directly to the customer acknowledging their message, sharing relevant verified SABAI info if helpful, and reminding them that an official SABAI administrator will send the official reply in this chat.
2. Produce an objective internal triage assessment for SABAI administrators ("category", "priority", "sentiment", "summary", "suggestedAdminReply").`;

const ASSESSMENT_SCHEMA = {
  type: 'object',
  properties: {
    assistantReply: {
      type: 'string',
      description: 'Short helpful reply to the customer (1-3 sentences, no prices).',
    },
    category: {
      type: 'string',
      enum: [
        'General',
        'Boardriding Sports',
        'Booking Inquiry',
        'Shop & Boards',
        'Events',
        'Safety & Location',
        'Partnership',
        'Urgent',
      ],
    },
    priority: {
      type: 'string',
      enum: ['Low', 'Normal', 'High'],
    },
    sentiment: {
      type: 'string',
      enum: ['Positive', 'Neutral', 'Concerned'],
    },
    summary: {
      type: 'string',
      description: 'Concise 1-sentence internal summary of what the customer needs.',
    },
    suggestedAdminReply: {
      type: 'string',
      description: 'Draft 1-2 sentence reply an official SABAI admin can send.',
    },
  },
  required: [
    'assistantReply',
    'category',
    'priority',
    'sentiment',
    'summary',
    'suggestedAdminReply',
  ],
};

function clampString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/chat/assess', async (req: Request, res: Response) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(503).json({
          error:
            'AI assessment is not configured yet. Please check GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const body = req.body as {
        message?: unknown;
        customerName?: unknown;
        history?: unknown;
      };

      const message = clampString(body.message, 1800);
      const customerName = clampString(body.customerName, 120) || 'Visitor';
      if (!message) {
        res.status(400).json({ error: 'Message text is required.' });
        return;
      }

      const rawHistory = Array.isArray(body.history) ? body.history.slice(-10) : [];
      const historyLines = rawHistory
        .map((entry) => {
          const item = entry as Partial<ChatHistoryEntry>;
          const role =
            item.senderRole === 'admin'
              ? 'SABAI Admin'
              : item.senderRole === 'ai'
              ? 'AI Assistant'
              : 'Customer';
          const text = clampString(item.text, 600);
          return text ? `${role}: ${text}` : '';
        })
        .filter(Boolean)
        .join('\n');

      const prompt = [
        `Customer name: ${customerName}`,
        historyLines ? `Recent conversation:\n${historyLines}` : 'Recent conversation: (first message)',
        `Latest customer message: ${message}`,
        'Return the JSON assessment and customer reply.',
      ].join('\n\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction: SYSTEM_INSTRUCTION,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ASSESSMENT_SCHEMA,
        },
        store: false,
      });

      const rawOutput = interaction.output_text?.trim();
      if (!rawOutput) {
        res.status(502).json({ error: 'AI did not return an assessment.' });
        return;
      }

      const parsed = JSON.parse(rawOutput) as {
        assistantReply?: string;
        category?: string;
        priority?: string;
        sentiment?: string;
        summary?: string;
        suggestedAdminReply?: string;
      };

      const priority =
        parsed.priority === 'High' || parsed.priority === 'Low' ? parsed.priority : 'Normal';

      res.json({
        assistantReply: clampString(parsed.assistantReply, 1000),
        category: clampString(parsed.category, 60) || 'General',
        priority,
        sentiment: clampString(parsed.sentiment, 40) || 'Neutral',
        summary: clampString(parsed.summary, 380),
        suggestedAdminReply: clampString(parsed.suggestedAdminReply, 780),
      });
    } catch (err) {
      console.error('Error in /api/chat/assess:', err);
      const status =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      const msg =
        status === 429
          ? 'AI assessment quota reached. Please try again shortly.'
          : status === 400 || status === 403
          ? 'Please check GEMINI_API_KEY in Settings > Secrets.'
          : 'Unable to run AI assessment right now. Please try again.';
      res.status(status >= 400 && status < 600 ? status : 500).json({ error: msg });
    }
  });

  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SABAI server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
