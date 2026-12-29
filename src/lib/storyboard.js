import { KNOWN_PLACES } from './styles.js';

const MOTIONS = ['zoom_in', 'pan_left', 'pan_right', 'zoom_out'];

function detectPlace(text) {
  const lower = text.toLowerCase();
  for (const [key, val] of Object.entries(KNOWN_PLACES)) {
    if (lower.includes(key)) return val;
  }
  return null;
}

function extractVisualQuery(sentence) {
  const cleaned = sentence
    .replace(/[^\w\s-]/g, ' ')
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 3 &&
        !/^(that|this|with|from|into|they|them|were|have|been|when|what|there|their|about|after|before|would|could|should|just|only|very|even|also|some|many|more|most|than|then|here|where|while|never|every|straight|walked|named|arrived|discovered|morning|inside|single|twenty|eight|hours|years|later|still|until)$/i.test(
          w
        )
    );
  return cleaned.slice(0, 4).join(' ') || 'historic archive';
}

function extractSubtitle(sentence) {
  const yearMatch = sentence.match(/\b(1[6-9]\d{2}|20\d{2})\b/);
  if (yearMatch) return yearMatch[1];
  const words = sentence.replace(/[^\w\s]/g, '').split(/\s+/).filter(Boolean);
  return words.slice(0, 3).join(' ').toUpperCase();
}

/**
 * Deterministic zero-API-key storyboard planner (always works offline/instantly).
 */
export function buildLocalStoryboard(script, totalDurationSec = null, style = 'true-crime') {
  const sentences = script
    .replace(/\n+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 8);

  if (!sentences.length) return [];

  const totalWords = sentences.reduce((acc, s) => acc + s.split(/\s+/).length, 0) || 1;
  const estDuration = totalDurationSec || Math.max(12, Math.round((totalWords / 150) * 60));

  let cursor = 0;
  let lastCoords = null;

  return sentences.map((text, idx) => {
    const wc = text.split(/\s+/).length;
    const dur = Math.max(3.2, Number(((wc / totalWords) * estDuration).toFixed(1)));
    const start = Number(cursor.toFixed(1));
    const end = Number((cursor + dur).toFixed(1));
    cursor = end;

    const place = detectPlace(text);
    let type = 'photo';
    if (place && (idx === 0 || style === 'map-wars' || /border|route|city|country|arrived|letter|marched|crossed/i.test(text))) {
      type = 'map';
    } else if (idx === Math.floor(sentences.length / 2) && wc <= 14) {
      type = 'title_card';
    }

    const shot = {
      id: `shot_${idx + 1}`,
      start,
      end,
      text,
      type,
      query: extractVisualQuery(text),
      motion: MOTIONS[idx % MOTIONS.length],
      location: place?.name || '',
      coords: place?.coords || null,
      routeFrom: type === 'map' && lastCoords && place && lastCoords[0] !== place.coords[0] ? lastCoords : null,
      subtitle: extractSubtitle(text),
      imageUrl: '',
      credit: type === 'map' ? 'Aether Built-in Cartography' : type === 'title_card' ? 'Aether Typography' : 'Pending fetch',
    };

    if (place?.coords) lastCoords = place.coords;
    return shot;
  });
}

/**
 * Optional BYO-Key LLM Storyboard Generator (Groq or Gemini).
 */
export async function generateStoryboardWithAI({ script, totalDurationSec, style, provider, apiKey }) {
  if (!apiKey || provider === 'local') {
    return buildLocalStoryboard(script, totalDurationSec, style);
  }

  const prompt = `You are a documentary director. Split this script into 5 to 12 cinematic shots for a "${style}" documentary.
Total target duration: ${totalDurationSec || 'auto'} seconds.
Return ONLY valid JSON array with objects matching:
{ "text": "exact script line", "type": "photo" | "map" | "title_card", "query": "short 2-4 word archive search query", "motion": "zoom_in" | "zoom_out" | "pan_left" | "pan_right", "location": "City, Country or empty", "subtitle": "SHORT 2-3 WORD OVERLAY" }

Script:
"""${script}"""`;

  try {
    let rawText = '';

    if (provider === 'groq') {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.35,
          max_tokens: 1800,
        }),
      });
      if (!res.ok) throw new Error('Groq API error');
      const json = await res.json();
      rawText = json.choices?.[0]?.message?.content || '';
    } else if (provider === 'gemini') {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.35, maxOutputTokens: 1800 },
          }),
        }
      );
      if (!res.ok) throw new Error('Gemini API error');
      const json = await res.json();
      rawText = json.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else {
      return buildLocalStoryboard(script, totalDurationSec, style);
    }

    const match = rawText.match(/\[[\s\S]*\]/);
    if (!match) throw new Error('No JSON array returned');
    const parsed = JSON.parse(match[0]);
    if (!Array.isArray(parsed) || !parsed.length) throw new Error('Invalid storyboard array');

    const totalWords = parsed.reduce((acc, s) => acc + String(s.text || '').split(/\s+/).length, 0) || 1;
    const est = totalDurationSec || Math.max(15, Math.round((totalWords / 150) * 60));
    let cursor = 0;

    return parsed.map((item, idx) => {
      const wc = String(item.text || '').split(/\s+/).length;
      const dur = Math.max(3.0, Number(((wc / totalWords) * est).toFixed(1)));
      const start = Number(cursor.toFixed(1));
      const end = Number((cursor + dur).toFixed(1));
      cursor = end;

      const place = detectPlace(item.location || item.text || '');
      const type = ['photo', 'map', 'title_card'].includes(item.type) ? item.type : 'photo';

      return {
        id: `shot_${idx + 1}`,
        start,
        end,
        text: String(item.text || ''),
        type,
        query: String(item.query || extractVisualQuery(item.text || '')),
        motion: MOTIONS.includes(item.motion) ? item.motion : MOTIONS[idx % MOTIONS.length],
        location: item.location || place?.name || '',
        coords: place?.coords || null,
        subtitle: String(item.subtitle || extractSubtitle(item.text || '')).toUpperCase().slice(0, 28),
        imageUrl: '',
        credit: type === 'map' ? 'Aether Built-in Cartography' : type === 'title_card' ? 'Aether Typography' : 'Pending fetch',
      };
    });
  } catch {
    return buildLocalStoryboard(script, totalDurationSec, style);
  }
}

export function retimeShots(shots) {
  let cursor = 0;
  return shots.map((shot, idx) => {
    const rawDur = Number(shot.end) - Number(shot.start);
    const dur = Number.isFinite(rawDur) && rawDur >= 1.5 ? Number(rawDur.toFixed(1)) : 4.5;
    const start = Number(cursor.toFixed(1));
    const end = Number((cursor + dur).toFixed(1));
    cursor = end;
    return {
      ...shot,
      id: shot.id || `shot_${idx + 1}`,
      start,
      end,
    };
  });
}

/**
 * Targeted single-shot natural language editor (e.g. "show it on the map of Berlin", "make it a title card", "zoom out").
 */
export function applyShotPromptEdit(shot, promptText) {
  const lower = String(promptText || '').toLowerCase().trim();
  const next = { ...shot };

  if (/\b(map|globe|border|route|location)\b/.test(lower)) {
    next.type = 'map';
    const place = detectPlace(lower) || detectPlace(shot.text || '');
    if (place) {
      next.location = place.name;
      next.coords = place.coords;
    } else if (!next.coords) {
      next.location = 'Paris, France';
      next.coords = [2.35, 48.86];
    }
    next.credit = 'Aether Built-in Cartography';
  } else if (/\b(title|text|card|black screen|quote)\b/.test(lower)) {
    next.type = 'title_card';
    next.credit = 'Aether Typography';
  } else if (/\b(photo|image|picture|archive|clip|shot)\b/.test(lower)) {
    next.type = 'photo';
    const stripped = lower
      .replace(/\b(change|show|make|use|find|swap|replace|this|shot|to|a|an|the|with|photo|image|picture|of)\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (stripped.length >= 3) next.query = stripped;
    next.imageUrl = '';
    next.credit = 'Pending fetch';
  }

  if (/\bzoom in\b/.test(lower)) next.motion = 'zoom_in';
  else if (/\bzoom out\b/.test(lower)) next.motion = 'zoom_out';
  else if (/\bpan left\b/.test(lower)) next.motion = 'pan_left';
  else if (/\bpan right\b/.test(lower)) next.motion = 'pan_right';
  else if (/\bstatic|still\b/.test(lower)) next.motion = 'static';

  // If the user only typed a topic/search phrase, update query and refetch photo
  if (next.type === shot.type && next.motion === shot.motion && lower.length >= 3) {
    next.query = promptText.trim();
    next.type = 'photo';
    next.imageUrl = '';
    next.credit = 'Pending fetch';
  }

  return next;
}
