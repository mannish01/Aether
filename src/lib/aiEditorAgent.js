import { KNOWN_PLACES, STYLE_PRESETS } from './styles.js';
import { retimeShots } from './storyboard.js';

const MOTIONS = ['zoom_in', 'pan_left', 'pan_right', 'zoom_out'];

function detectPlace(text) {
  const lower = String(text || '').toLowerCase();
  for (const [key, val] of Object.entries(KNOWN_PLACES)) {
    if (lower.includes(key)) return val;
  }
  return null;
}

function splitShotAt(shots, idx, atTime = null) {
  const shot = shots[idx];
  if (!shot) return { shots, selectedIdx: idx, ok: false };
  const dur = shot.end - shot.start;
  if (dur < 2.2) return { shots, selectedIdx: idx, ok: false };

  const splitOffset =
    atTime !== null && atTime > shot.start + 0.9 && atTime < shot.end - 0.9
      ? atTime - shot.start
      : dur / 2;

  const ratio = splitOffset / dur;
  const words = String(shot.text || '').split(/\s+/).filter(Boolean);
  const splitWord = words.length >= 2 ? Math.max(1, Math.min(words.length - 1, Math.round(words.length * ratio))) : 0;

  const textA = splitWord ? words.slice(0, splitWord).join(' ') : shot.text;
  const textB = splitWord ? words.slice(splitWord).join(' ') : shot.text;

  const first = {
    ...shot,
    end: Number((shot.start + splitOffset).toFixed(1)),
    text: textA,
  };
  const second = {
    ...shot,
    id: `shot_${Date.now().toString(36)}_b`,
    start: Number((shot.start + splitOffset).toFixed(1)),
    end: shot.end,
    text: textB,
    motion: MOTIONS[(MOTIONS.indexOf(shot.motion || 'zoom_in') + 1) % MOTIONS.length],
  };

  const next = [...shots];
  next.splice(idx, 1, first, second);
  return { shots: retimeShots(next), selectedIdx: idx + 1, ok: true };
}

export function splitShotHelper(shots, idx, playTime) {
  return splitShotAt(shots, idx, playTime);
}

/**
 * Execute a list of structured edit actions against the current editor state.
 */
export function applyEditorActions(actions, state) {
  let shots = [...state.shots];
  let selectedIdx = state.selectedIdx;
  let styleId = state.styleId;
  let aspectRatio = state.aspectRatio;
  let musicEnabled = state.musicEnabled;
  const summary = [];
  const refetchIndices = [];

  for (const act of actions || []) {
    switch (act.type) {
      case 'set_duration_all': {
        const dur = Math.max(1.5, Math.min(20, Number(act.duration) || 3.5));
        shots = retimeShots(shots.map((s) => ({ ...s, end: s.start + dur })));
        summary.push(`Set all ${shots.length} shots to ${dur}s each`);
        break;
      }
      case 'tighten_total': {
        const target = Math.max(shots.length * 1.5, Number(act.totalSeconds) || 30);
        const current = shots.reduce((acc, s) => acc + (s.end - s.start), 0) || 1;
        const factor = target / current;
        shots = retimeShots(
          shots.map((s) => ({ ...s, end: s.start + Math.max(1.5, (s.end - s.start) * factor) }))
        );
        summary.push(`Retimed sequence to ~${shots[shots.length - 1]?.end.toFixed(1)}s`);
        break;
      }
      case 'set_transition_all': {
        const transition = ['cut', 'fade', 'zoom'].includes(act.transition) ? act.transition : 'fade';
        shots = shots.map((s) => ({ ...s, transition }));
        summary.push(`Applied "${transition}" transitions to all clips`);
        break;
      }
      case 'auto_motion': {
        shots = shots.map((s, i) => ({ ...s, motion: MOTIONS[i % MOTIONS.length] }));
        summary.push('Assigned alternating Ken Burns motion across timeline');
        break;
      }
      case 'update_shot': {
        const idx = Number.isInteger(act.index) ? act.index : selectedIdx;
        if (idx >= 0 && idx < shots.length) {
          const patch = { ...act.patch };
          shots[idx] = { ...shots[idx], ...patch };
          if (patch.end !== undefined || patch.duration !== undefined) {
            const dur = patch.duration !== undefined ? Math.max(1.5, Math.min(30, Number(patch.duration))) : shots[idx].end - shots[idx].start;
            shots[idx] = { ...shots[idx], end: shots[idx].start + dur };
            shots = retimeShots(shots);
          }
          if (patch.type === 'photo' && patch.query && !patch.imageUrl) {
            shots[idx].imageUrl = '';
            refetchIndices.push(idx);
          }
          selectedIdx = idx;
          summary.push(act.label || `Updated shot #${idx + 1}`);
        }
        break;
      }
      case 'split_shot': {
        const idx = Number.isInteger(act.index) ? act.index : selectedIdx;
        const res = splitShotAt(shots, idx, act.atTime ?? null);
        if (res.ok) {
          shots = res.shots;
          selectedIdx = res.selectedIdx;
          summary.push(`Split shot #${idx + 1} into two clips`);
        } else {
          summary.push(`Shot #${idx + 1} is too short to split (min 2.2s)`);
        }
        break;
      }
      case 'delete_shot': {
        const idx = Number.isInteger(act.index) ? act.index : selectedIdx;
        if (shots.length > 1 && idx >= 0 && idx < shots.length) {
          shots = retimeShots(shots.filter((_, i) => i !== idx));
          selectedIdx = Math.max(0, Math.min(selectedIdx, shots.length - 1));
          summary.push(`Deleted shot #${idx + 1}`);
        }
        break;
      }
      case 'duplicate_shot': {
        const idx = Number.isInteger(act.index) ? act.index : selectedIdx;
        if (idx >= 0 && idx < shots.length) {
          const dup = { ...shots[idx], id: `shot_${Date.now().toString(36)}` };
          shots.splice(idx + 1, 0, dup);
          shots = retimeShots(shots);
          selectedIdx = idx + 1;
          summary.push(`Duplicated shot #${idx + 1}`);
        }
        break;
      }
      case 'move_shot': {
        const from = Number.isInteger(act.from) ? act.from : selectedIdx;
        const to = Math.max(0, Math.min(shots.length - 1, Number(act.to)));
        if (from >= 0 && from < shots.length && from !== to) {
          const [item] = shots.splice(from, 1);
          shots.splice(to, 0, item);
          shots = retimeShots(shots);
          selectedIdx = to;
          summary.push(`Moved shot #${from + 1} to position #${to + 1}`);
        }
        break;
      }
      case 'add_shot': {
        const pos = act.position === 'start' ? 0 : act.position === 'end' ? shots.length : selectedIdx + 1;
        const newShot = {
          id: `shot_${Date.now().toString(36)}`,
          start: 0,
          end: Math.max(1.5, Number(act.duration) || 4.0),
          text: act.text || 'New scene',
          type: act.shotType || 'title_card',
          query: act.query || 'historic archive',
          motion: act.motion || 'zoom_in',
          location: act.location || '',
          coords: act.coords || null,
          subtitle: String(act.subtitle || 'CHAPTER').toUpperCase().slice(0, 28),
          transition: act.transition || 'fade',
          imageUrl: '',
          credit: act.shotType === 'map' ? 'Aether Built-in Cartography' : act.shotType === 'title_card' ? 'Aether Typography' : 'Pending fetch',
        };
        shots.splice(pos, 0, newShot);
        shots = retimeShots(shots);
        selectedIdx = pos;
        if (newShot.type === 'photo') refetchIndices.push(pos);
        summary.push(`Added ${newShot.type.replace('_', ' ')} at position #${pos + 1}`);
        break;
      }
      case 'set_style': {
        if (STYLE_PRESETS[act.styleId]) {
          styleId = act.styleId;
          summary.push(`Switched style to ${STYLE_PRESETS[act.styleId].name}`);
        }
        break;
      }
      case 'set_aspect': {
        if (act.aspectRatio === '9:16' || act.aspectRatio === '16:9') {
          aspectRatio = act.aspectRatio;
          summary.push(`Switched format to ${act.aspectRatio}`);
        }
        break;
      }
      case 'set_music': {
        musicEnabled = Boolean(act.enabled);
        summary.push(musicEnabled ? 'Enabled documentary ambient music bed' : 'Muted ambient music bed');
        break;
      }
      case 'grade_all': {
        shots = shots.map((s) => ({
          ...s,
          grade: {
            brightness: act.grade?.brightness ?? s.grade?.brightness ?? 100,
            contrast: act.grade?.contrast ?? s.grade?.contrast ?? 100,
            saturation: act.grade?.saturation ?? s.grade?.saturation ?? 100,
          },
        }));
        summary.push('Updated color grading across all clips');
        break;
      }
      default:
        break;
    }
  }

  return { shots, selectedIdx, styleId, aspectRatio, musicEnabled, summary, refetchIndices };
}

/**
 * Deterministic zero-key local AI Editor Agent parser.
 */
function parseLocalCommand(prompt, state) {
  const lower = String(prompt || '').toLowerCase().trim();
  const actions = [];

  // Parse explicit shot number (1-indexed -> 0-indexed)
  const shotMatch = lower.match(/\b(?:shot|clip)\s*#?(\d+)\b/);
  const targetIdx = shotMatch ? Math.max(0, Math.min(state.shots.length - 1, Number(shotMatch[1]) - 1)) : state.selectedIdx;

  // Aspect ratio
  if (/\b(9:16|vertical|reel|reels|short|shorts|tiktok|portrait)\b/.test(lower)) {
    actions.push({ type: 'set_aspect', aspectRatio: '9:16' });
  } else if (/\b(16:9|landscape|widescreen|youtube|horizontal)\b/.test(lower)) {
    actions.push({ type: 'set_aspect', aspectRatio: '16:9' });
  }

  // Style presets
  if (/\btrue crime\b/.test(lower)) actions.push({ type: 'set_style', styleId: 'true-crime' });
  else if (/\bmap wars\b/.test(lower)) actions.push({ type: 'set_style', styleId: 'map-wars' });
  else if (/\bdeep history|history style|sepia\b/.test(lower)) actions.push({ type: 'set_style', styleId: 'deep-history' });

  // Music toggle
  if (/\b(mute|stop|turn off|disable)\b.*\b(music|audio|bed|ambient)\b/.test(lower)) {
    actions.push({ type: 'set_music', enabled: false });
  } else if (/\b(music|ambient|soundtrack|score|drone)\b/.test(lower)) {
    actions.push({ type: 'set_music', enabled: true });
  }

  // Transitions
  if (/\b(fade|crossfade)\b/.test(lower)) {
    if (/\ball|every\b/.test(lower)) actions.push({ type: 'set_transition_all', transition: 'fade' });
    else actions.push({ type: 'update_shot', index: targetIdx, patch: { transition: 'fade' }, label: `Added fade transition to shot #${targetIdx + 1}` });
  } else if (/\b(hard cut|cut transition)\b/.test(lower)) {
    if (/\ball|every\b/.test(lower)) actions.push({ type: 'set_transition_all', transition: 'cut' });
    else actions.push({ type: 'update_shot', index: targetIdx, patch: { transition: 'cut' }, label: `Set hard cut on shot #${targetIdx + 1}` });
  }

  // Pacing / duration
  const allDurMatch = lower.match(/\b(?:all|every)\s+(?:shots?|clips?)\s+(?:to\s+)?(\d+(?:\.\d+)?)\s*(?:s|sec|second|seconds)\b/);
  const tightenMatch = lower.match(/\b(?:tighten|fit|make|cut|trim)\b.*\b(\d+(?:\.\d+)?)\s*(?:s|sec|second|seconds)\s*(?:total)?\b/);
  if (allDurMatch) {
    actions.push({ type: 'set_duration_all', duration: Number(allDurMatch[1]) });
  } else if (tightenMatch && /\b(total|pacing|video|edit|sequence)\b/.test(lower)) {
    actions.push({ type: 'tighten_total', totalSeconds: Number(tightenMatch[1]) });
  } else if (/\b(fast pacing|faster|speed up|snappier)\b/.test(lower)) {
    actions.push({ type: 'set_duration_all', duration: 3.0 });
  } else if (/\b(slower|slow pacing|breathe|longer)\b/.test(lower)) {
    actions.push({ type: 'set_duration_all', duration: 6.0 });
  } else {
    const singleDurMatch = lower.match(/\b(\d+(?:\.\d+)?)\s*(?:s|sec|second|seconds)\b/);
    if (singleDurMatch && !/\badd\b/.test(lower)) {
      actions.push({
        type: 'update_shot',
        index: targetIdx,
        patch: { duration: Number(singleDurMatch[1]) },
        label: `Set shot #${targetIdx + 1} duration to ${singleDurMatch[1]}s`,
      });
    }
  }

  // Dynamic motion
  if (/\b(dynamic|auto|ken burns)\b.*\bmotion\b/.test(lower) || /\banimate all\b/.test(lower)) {
    actions.push({ type: 'auto_motion' });
  } else if (/\bzoom in\b/.test(lower)) {
    actions.push({ type: 'update_shot', index: targetIdx, patch: { motion: 'zoom_in' }, label: `Zoom in on shot #${targetIdx + 1}` });
  } else if (/\bzoom out\b/.test(lower)) {
    actions.push({ type: 'update_shot', index: targetIdx, patch: { motion: 'zoom_out' }, label: `Zoom out on shot #${targetIdx + 1}` });
  } else if (/\bpan left\b/.test(lower)) {
    actions.push({ type: 'update_shot', index: targetIdx, patch: { motion: 'pan_left' }, label: `Pan left on shot #${targetIdx + 1}` });
  } else if (/\bpan right\b/.test(lower)) {
    actions.push({ type: 'update_shot', index: targetIdx, patch: { motion: 'pan_right' }, label: `Pan right on shot #${targetIdx + 1}` });
  } else if (/\bstatic|still\b/.test(lower)) {
    actions.push({ type: 'update_shot', index: targetIdx, patch: { motion: 'static' }, label: `Set shot #${targetIdx + 1} static` });
  }

  // Color grading
  if (/\b(black and white|b&w|monochrome|desaturate)\b/.test(lower)) {
    const scope = /\ball|every\b/.test(lower);
    if (scope) actions.push({ type: 'grade_all', grade: { saturation: 0, contrast: 120 } });
    else actions.push({ type: 'update_shot', index: targetIdx, patch: { grade: { brightness: 96, contrast: 122, saturation: 0 } }, label: `Made shot #${targetIdx + 1} monochrome` });
  } else if (/\b(brighter|brighten|lighten)\b/.test(lower)) {
    actions.push({ type: 'update_shot', index: targetIdx, patch: { grade: { brightness: 120, contrast: 105, saturation: 105 } }, label: `Brightened shot #${targetIdx + 1}` });
  } else if (/\b(darker|moody|moodier|dramatic)\b/.test(lower)) {
    if (/\ball|every\b/.test(lower)) actions.push({ type: 'grade_all', grade: { brightness: 84, contrast: 124, saturation: 80 } });
    else actions.push({ type: 'update_shot', index: targetIdx, patch: { grade: { brightness: 82, contrast: 125, saturation: 78 } }, label: `Applied dramatic grade to shot #${targetIdx + 1}` });
  }

  // Split / Duplicate / Delete / Move
  if (/\bsplit\b/.test(lower)) {
    actions.push({ type: 'split_shot', index: targetIdx, atTime: shotMatch ? null : state.playTime });
  } else if (/\bduplicate|clone|copy\b/.test(lower)) {
    actions.push({ type: 'duplicate_shot', index: targetIdx });
  } else if (/\bdelete|remove\b/.test(lower)) {
    actions.push({ type: 'delete_shot', index: targetIdx });
  } else if (/\bmove\b.*\b(start|beginning|first)\b/.test(lower)) {
    actions.push({ type: 'move_shot', from: targetIdx, to: 0 });
  } else if (/\bmove\b.*\b(end|last)\b/.test(lower)) {
    actions.push({ type: 'move_shot', from: targetIdx, to: state.shots.length - 1 });
  }

  // Add shot / title card
  if (/\badd\b/.test(lower)) {
    const quoted = prompt.match(/["'“”]([^"'“”]+)["'“”]/);
    const saying = prompt.match(/\bsaying\s+(.+?)(?:\s+at\s+(?:the\s+)?(?:start|beginning|end)|$)/i);
    const place = detectPlace(lower);
    const pos = /\b(start|beginning|intro)\b/.test(lower) ? 'start' : /\b(end|outro)\b/.test(lower) ? 'end' : 'after';

    if (/\bmap\b/.test(lower)) {
      actions.push({
        type: 'add_shot',
        position: pos,
        shotType: 'map',
        location: place?.name || 'Paris, France',
        coords: place?.coords || [2.35, 48.86],
        text: quoted?.[1] || `Meanwhile in ${place?.name || 'Europe'}...`,
        subtitle: (place?.name || 'LOCATION').toUpperCase(),
      });
    } else {
      actions.push({
        type: 'add_shot',
        position: pos,
        shotType: /\bphoto|image\b/.test(lower) ? 'photo' : 'title_card',
        text: quoted?.[1] || saying?.[1] || 'A New Chapter',
        subtitle: pos === 'start' ? 'PROLOGUE' : pos === 'end' ? 'EPILOGUE' : 'CHAPTER',
        query: quoted?.[1] || saying?.[1] || 'historic archive',
      });
    }
  }

  // Map / title / photo conversion on existing shot
  if (!/\badd\b/.test(lower)) {
    if (/\bmap\b/.test(lower) && !/\bmap wars\b/.test(lower)) {
      const place = detectPlace(lower) || detectPlace(state.shots[targetIdx]?.text || '');
      actions.push({
        type: 'update_shot',
        index: targetIdx,
        patch: {
          type: 'map',
          location: place?.name || 'Paris, France',
          coords: place?.coords || [2.35, 48.86],
          credit: 'Aether Built-in Cartography',
        },
        label: `Converted shot #${targetIdx + 1} to map of ${place?.name || 'Paris, France'}`,
      });
    } else if (/\btitle\s*card|text\s*card\b/.test(lower)) {
      actions.push({
        type: 'update_shot',
        index: targetIdx,
        patch: { type: 'title_card', credit: 'Aether Typography' },
        label: `Converted shot #${targetIdx + 1} to title card`,
      });
    }
  }

  // Fallback: treat short descriptive prompt as photo search swap for active shot
  if (!actions.length && prompt.trim().length >= 3) {
    actions.push({
      type: 'update_shot',
      index: targetIdx,
      patch: { type: 'photo', query: prompt.trim(), imageUrl: '', credit: 'Pending fetch' },
      label: `Swapped shot #${targetIdx + 1} photo query to "${prompt.trim()}"`,
    });
  }

  return actions;
}

/**
 * Run AI Editing Agent command (supports Local zero-key, Groq, or Gemini).
 */
export async function runAiEditorCommand(prompt, state, aiSettings) {
  const provider = aiSettings?.provider || 'local';
  const apiKey = aiSettings?.apiKey || '';

  if (provider === 'local' || !apiKey) {
    const actions = parseLocalCommand(prompt, state);
    return {
      reply: actions.length ? 'Applied edits to your timeline.' : 'Try specifying a pacing, transition, map, or clip edit.',
      actions,
      source: 'local',
    };
  }

  const compactShots = state.shots.map((s, i) => ({
    index: i,
    type: s.type,
    duration: Number((s.end - s.start).toFixed(1)),
    text: String(s.text || '').slice(0, 70),
    motion: s.motion,
    transition: s.transition || 'cut',
    location: s.location || '',
  }));

  const systemPrompt = `You are Aether's AI Video Editor Agent. Respond ONLY with valid JSON:
{
  "reply": "Short helpful summary (1 sentence)",
  "actions": [
    // Supported action objects:
    // { "type": "set_duration_all", "duration": 3.5 }
    // { "type": "tighten_total", "totalSeconds": 30 }
    // { "type": "set_transition_all", "transition": "fade" | "cut" | "zoom" }
    // { "type": "auto_motion" }
    // { "type": "update_shot", "index": 0, "patch": { "type": "photo"|"map"|"title_card", "query": "...", "motion": "zoom_in"|"zoom_out"|"pan_left"|"pan_right"|"static", "duration": 4.0, "subtitle": "...", "transition": "fade"|"cut", "location": "Berlin, Germany", "grade": { "brightness": 100, "contrast": 115, "saturation": 0 } }, "label": "short desc" }
    // { "type": "split_shot", "index": 0 }
    // { "type": "delete_shot", "index": 0 }
    // { "type": "duplicate_shot", "index": 0 }
    // { "type": "move_shot", "from": 0, "to": 2 }
    // { "type": "add_shot", "position": "start"|"end"|"after", "shotType": "title_card"|"photo"|"map", "text": "...", "subtitle": "...", "query": "..." }
    // { "type": "set_style", "styleId": "true-crime"|"map-wars"|"deep-history" }
    // { "type": "set_aspect", "aspectRatio": "16:9"|"9:16" }
    // { "type": "set_music", "enabled": true }
    // { "type": "grade_all", "grade": { "brightness": 90, "contrast": 120, "saturation": 80 } }
  ]
}
Current state: selectedIdx=${state.selectedIdx}, style=${state.styleId}, aspect=${state.aspectRatio}, music=${state.musicEnabled}, shots=${JSON.stringify(compactShots)}`;

  try {
    let rawText = '';
    if (provider === 'groq') {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt },
          ],
          temperature: 0.2,
          max_tokens: 900,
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
            contents: [{ parts: [{ text: `${systemPrompt}\n\nUser command: ${prompt}` }] }],
            generationConfig: { temperature: 0.2, maxOutputTokens: 900 },
          }),
        }
      );
      if (!res.ok) throw new Error('Gemini API error');
      const json = await res.json();
      rawText = json.candidates?.[0]?.content?.parts?.[0]?.text || '';
    }

    const match = rawText.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('No JSON returned');
    const parsed = JSON.parse(match[0]);
    if (!Array.isArray(parsed.actions)) throw new Error('Missing actions array');
    return {
      reply: parsed.reply || 'Edits applied.',
      actions: parsed.actions,
      source: provider,
    };
  } catch {
    const actions = parseLocalCommand(prompt, state);
    return {
      reply: 'API unavailable — applied edit with local AI co-editor.',
      actions,
      source: 'local',
    };
  }
}
