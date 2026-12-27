import { GoogleGenAI } from '@google/genai';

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

function clampString(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  };
}

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: {
        Allow: 'POST, OPTIONS',
      },
      body: '',
    };
  }

  if (event.httpMethod !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed. Use POST.' });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return jsonResponse(503, {
        error:
          'AI assessment is not configured yet. Please add GEMINI_API_KEY in Netlify Environment variables.',
      });
    }

    let body = {};
    try {
      body = event.body ? JSON.parse(event.body) : {};
    } catch {
      return jsonResponse(400, { error: 'Invalid JSON request body.' });
    }

    const message = clampString(body.message, 1800);
    const customerName = clampString(body.customerName, 120) || 'Visitor';
    if (!message) {
      return jsonResponse(400, { error: 'Message text is required.' });
    }

    const rawHistory = Array.isArray(body.history) ? body.history.slice(-10) : [];
    const historyLines = rawHistory
      .map((entry) => {
        const role =
          entry?.senderRole === 'admin'
            ? 'SABAI Admin'
            : entry?.senderRole === 'ai'
            ? 'AI Assistant'
            : 'Customer';
        const text = clampString(entry?.text, 600);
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

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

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
      return jsonResponse(502, { error: 'AI did not return an assessment.' });
    }

    const parsed = JSON.parse(rawOutput);
    const priority =
      parsed.priority === 'High' || parsed.priority === 'Low' ? parsed.priority : 'Normal';

    return jsonResponse(200, {
      assistantReply: clampString(parsed.assistantReply, 1000),
      category: clampString(parsed.category, 60) || 'General',
      priority,
      sentiment: clampString(parsed.sentiment, 40) || 'Neutral',
      summary: clampString(parsed.summary, 380),
      suggestedAdminReply: clampString(parsed.suggestedAdminReply, 780),
    });
  } catch (err) {
    console.error('Error in Netlify function chat-assess:', err);
    const status = typeof err?.status === 'number' ? err.status : 500;
    const msg =
      status === 429
        ? 'AI assessment quota reached. Please try again shortly.'
        : status === 400 || status === 403
        ? 'Please check GEMINI_API_KEY in Netlify Environment variables.'
        : 'Unable to run AI assessment right now. Please try again.';
    return jsonResponse(status >= 400 && status < 600 ? status : 500, { error: msg });
  }
}
