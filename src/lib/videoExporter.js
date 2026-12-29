import { projectGeo, LAND_POLYGONS } from '../components/MapCanvas.jsx';
import { buildFilterString } from '../components/ShotPreview.jsx';

function pickSupportedMimeType() {
  const candidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9',
    'video/webm',
  ];
  for (const mime of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

function loadImage(url) {
  return new Promise((resolve) => {
    if (!url) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function loadVideo(url) {
  return new Promise((resolve) => {
    if (!url) {
      resolve(null);
      return;
    }
    const vid = document.createElement('video');
    vid.crossOrigin = 'anonymous';
    vid.muted = true;
    vid.playsInline = true;
    vid.loop = true;
    vid.onloadeddata = () => resolve(vid);
    vid.onerror = () => resolve(null);
    vid.src = url;
  });
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawCoverImage(ctx, img, w, h, motion, progress, filterStr) {
  const p = Math.max(0, Math.min(1, progress));
  let scale = 1.0;
  let offsetX = 0;

  if (motion === 'zoom_in') scale = 1.0 + 0.13 * p;
  else if (motion === 'zoom_out') scale = 1.13 - 0.13 * p;
  else if (motion === 'pan_left') {
    scale = 1.12;
    offsetX = (0.025 - 0.05 * p) * w;
  } else if (motion === 'pan_right') {
    scale = 1.12;
    offsetX = (-0.025 + 0.05 * p) * w;
  }

  const imgRatio = img.naturalWidth / img.naturalHeight;
  const canvasRatio = w / h;
  let drawW = w;
  let drawH = h;
  if (imgRatio > canvasRatio) {
    drawH = h * scale;
    drawW = drawH * imgRatio;
  } else {
    drawW = w * scale;
    drawH = drawW / imgRatio;
  }

  const x = (w - drawW) / 2 + offsetX;
  const y = (h - drawH) / 2;

  ctx.save();
  ctx.filter = filterStr || 'none';
  ctx.drawImage(img, x, y, drawW, drawH);
  ctx.restore();
}

function drawMapFrame(ctx, shot, preset, w, h, progress, elapsedSec) {
  const target = shot.coords || [2.35, 48.86];
  const [tx, ty] = projectGeo(target);
  const from = shot.routeFrom ? projectGeo(shot.routeFrom) : null;

  const baseViewW = from ? 320 : 260;
  const zoomFactor =
    shot.motion === 'zoom_in'
      ? 1 - 0.1 * progress
      : shot.motion === 'zoom_out'
      ? 0.9 + 0.1 * progress
      : 1;
  const viewW = baseViewW * zoomFactor;
  const viewH = viewW * (9 / 16);
  const centerX = from ? (tx + from[0]) / 2 : tx;
  const centerY = from ? (ty + from[1]) / 2 : ty;
  const minX = Math.max(0, Math.min(800 - viewW, centerX - viewW / 2));
  const minY = Math.max(0, Math.min(450 - viewH, centerY - viewH / 2));

  const scaleX = w / viewW;
  const scaleY = h / viewH;

  ctx.save();
  ctx.fillStyle = preset.mapWater;
  ctx.fillRect(0, 0, w, h);

  ctx.translate(-minX * scaleX, -minY * scaleY);
  ctx.scale(scaleX, scaleY);

  // Graticule grid
  ctx.strokeStyle = preset.mapBorder;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 0.4;
  for (let gx = 0; gx <= 800; gx += 20) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, 450);
    ctx.stroke();
  }
  for (let gy = 0; gy <= 450; gy += 20) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(800, gy);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Continents
  ctx.fillStyle = preset.mapLand;
  ctx.strokeStyle = preset.mapBorder;
  ctx.lineWidth = 1.1;
  for (const d of LAND_POLYGONS) {
    const path = new Path2D(d);
    ctx.fill(path);
    ctx.stroke(path);
  }

  // Route arc
  if (from) {
    ctx.save();
    ctx.strokeStyle = preset.mapPin;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 3]);
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.moveTo(from[0], from[1]);
    ctx.quadraticCurveTo((from[0] + tx) / 2, Math.min(from[1], ty) - 26, tx, ty);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = preset.mapPin;
    ctx.beginPath();
    ctx.arc(from[0], from[1], 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pulsing pin
  const pulse = (elapsedSec % 1.8) / 1.8;
  ctx.save();
  ctx.strokeStyle = preset.mapPin;
  ctx.globalAlpha = 0.7 * (1 - pulse);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(tx, ty, 5 + pulse * 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = preset.mapPin;
  ctx.beginPath();
  ctx.arc(tx, ty, 4.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(tx, ty, 1.6, 0, Math.PI * 2);
  ctx.fill();

  // Location tag
  if (shot.location) {
    const label = shot.location.toUpperCase();
    ctx.font = '600 7.2px "JetBrains Mono", monospace';
    const labelW = Math.max(52, ctx.measureText(label).width + 14);
    const lx = tx + 10 + labelW > minX + viewW ? tx - labelW - 10 : tx + 10;
    const ly = ty - 17;
    ctx.fillStyle = 'rgba(10,10,12,0.88)';
    ctx.strokeStyle = preset.mapPin;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.roundRect(lx, ly, labelW, 15, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#eceae4';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, lx + 7, ly + 7.5);
  }

  ctx.restore();

  // Coordinate stamp
  const coordText = `${Math.abs(target[1]).toFixed(2)}°${target[1] >= 0 ? 'N' : 'S'} · ${Math.abs(target[0]).toFixed(2)}°${target[0] >= 0 ? 'E' : 'W'}`;
  ctx.save();
  ctx.font = `${Math.round(w * 0.011)}px "JetBrains Mono", monospace`;
  const cw = ctx.measureText(coordText).width + 20;
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(w * 0.02, h * 0.032, cw, h * 0.042, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.textBaseline = 'middle';
  ctx.fillText(coordText, w * 0.02 + 10, h * 0.032 + h * 0.021);
  ctx.restore();
}

function drawVignette(ctx, w, h) {
  const grad = ctx.createRadialGradient(w / 2, h / 2, h * 0.28, w / 2, h / 2, Math.max(w, h) * 0.68);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.78)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

function drawTitleCard(ctx, shot, preset, w, h) {
  const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
  bgGrad.addColorStop(0, '#16161a');
  bgGrad.addColorStop(1, '#08080a');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const kicker = (shot.subtitle || 'CHAPTER').toUpperCase();
  ctx.fillStyle = preset.accent;
  ctx.font = `600 ${Math.round(w * 0.013)}px "JetBrains Mono", monospace`;
  ctx.fillText(kicker, w / 2, h * 0.38);

  ctx.fillStyle = '#eceae4';
  ctx.font = `400 ${Math.round(w * 0.048)}px "Instrument Serif", Georgia, serif`;
  const lines = wrapText(ctx, shot.text, w * 0.72);
  const lineHeight = w * 0.056;
  const startY = h * 0.52 - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, i) => ctx.fillText(line, w / 2, startY + i * lineHeight));
  ctx.textAlign = 'left';
}

function drawOverlays(ctx, shot, preset, w, h, progress) {
  if (shot.type === 'title_card' || shot.hideCaption) return;

  // Top-right subtitle badge
  if (shot.subtitle) {
    const tag = shot.subtitle.toUpperCase();
    ctx.save();
    ctx.font = `600 ${Math.round(w * 0.011)}px "JetBrains Mono", monospace`;
    const tw = ctx.measureText(tag).width + 24;
    const x = w - w * 0.02 - tw;
    const y = h * 0.032;
    const bh = h * 0.042;
    ctx.fillStyle = 'rgba(0,0,0,0.68)';
    ctx.strokeStyle = preset.accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, tw, bh, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = preset.accent;
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, x + 12, y + bh / 2);
    ctx.restore();
  }

  // Bottom caption gradient + wrapped text
  const grad = ctx.createLinearGradient(0, h * 0.66, 0, h);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.88)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, h * 0.66, w, h * 0.34);

  const isMono = preset.id === 'map-wars';
  const fontSize = isMono ? Math.round(w * 0.019) : Math.round(w * 0.03);
  ctx.font = isMono
    ? `600 ${fontSize}px "JetBrains Mono", monospace`
    : `italic 400 ${fontSize}px "Instrument Serif", Georgia, serif`;

  const displayText = isMono ? String(shot.text || '').toUpperCase() : String(shot.text || '');
  const lines = wrapText(ctx, displayText, w * 0.84);
  const lineH = fontSize * 1.28;
  const baseY = h * 0.91 - (lines.length - 1) * lineH;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 12;

  // Highlight active word approximation
  const totalWords = displayText.split(/\s+/).filter(Boolean).length || 1;
  const activeWord = Math.min(totalWords - 1, Math.floor(progress * totalWords));
  let wordCounter = 0;

  lines.forEach((line, li) => {
    const words = line.split(/\s+/).filter(Boolean);
    const fullWidth = ctx.measureText(line).width;
    let cursorX = w / 2 - fullWidth / 2;
    ctx.textAlign = 'left';

    words.forEach((word, wi) => {
      const piece = wi < words.length - 1 ? `${word} ` : word;
      if (wordCounter === activeWord) ctx.fillStyle = preset.accent;
      else if (wordCounter < activeWord) ctx.fillStyle = '#eceae4';
      else ctx.fillStyle = 'rgba(236,234,228,0.68)';
      ctx.fillText(piece, cursorX, baseY + li * lineH);
      cursorX += ctx.measureText(piece).width;
      wordCounter++;
    });
  });

  ctx.restore();
}

/**
 * Render the storyboard into a downloadable WebM documentary video in the browser.
 */
export async function exportDocumentaryVideo({
  shots,
  preset,
  audioUrl = '',
  width = 1280,
  height = 720,
  fps = 30,
  onProgress,
  signal,
}) {
  if (!shots?.length) throw new Error('No shots to export.');
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video recording is not supported in this browser.');
  }

  const totalDuration = shots[shots.length - 1].end;
  if (!totalDuration || totalDuration <= 0) throw new Error('Invalid storyboard duration.');

  onProgress?.({ percent: 2, status: 'Loading archival imagery...', shotIndex: 0, totalShots: shots.length });

  const imageMap = new Map();
  const videoMap = new Map();
  await Promise.all(
    shots.map(async (shot) => {
      if (shot.type === 'video' && (shot.videoUrl || shot.imageUrl)) {
        const vid = await loadVideo(shot.videoUrl || shot.imageUrl);
        if (vid) videoMap.set(shot.id, vid);
      } else if (shot.type === 'photo' && shot.imageUrl) {
        const img = await loadImage(shot.imageUrl);
        if (img) imageMap.set(shot.id, img);
      }
    })
  );

  if (signal?.aborted) throw new Error('Export cancelled.');

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const videoStream = canvas.captureStream(fps);
  let audioCtx = null;
  let audioEl = null;

  if (audioUrl) {
    try {
      audioCtx = new AudioContext();
      audioEl = new Audio(audioUrl);
      audioEl.crossOrigin = 'anonymous';
      const source = audioCtx.createMediaElementSource(audioEl);
      const dest = audioCtx.createMediaStreamDestination();
      source.connect(dest);
      source.connect(audioCtx.destination);
      dest.stream.getAudioTracks().forEach((track) => videoStream.addTrack(track));
    } catch {
      // Fallback cleanly to video-only if audio capture fails
    }
  }

  const mimeType = pickSupportedMimeType();
  const recorder = new MediaRecorder(
    videoStream,
    mimeType ? { mimeType, videoBitsPerSecond: width >= 1920 ? 5_500_000 : 3_200_000 } : undefined
  );

  const chunks = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const stopped = new Promise((resolve) => {
    recorder.onstop = () => resolve();
  });

  recorder.start(200);
  if (audioEl) {
    audioEl.currentTime = 0;
    await audioEl.play().catch(() => {});
  }

  const startWall = performance.now();
  const frameInterval = 1000 / fps;

  const renderFrame = (t) => {
    let shotIdx = shots.findIndex((s) => t >= s.start && t < s.end);
    if (shotIdx < 0) shotIdx = shots.length - 1;
    const shot = shots[shotIdx];
    const dur = Math.max(0.5, shot.end - shot.start);
    const localProgress = Math.max(0, Math.min(1, (t - shot.start) / dur));

    const shotFilter = buildFilterString(preset.filter, shot.grade);
    const tf = shot.transform || {};
    const tfScale = (tf.scale ?? 100) / 100;
    const tfX = ((tf.x ?? 0) / 100) * width;
    const tfY = ((tf.y ?? 0) / 100) * height;
    const tfRot = ((tf.rotation ?? 0) * Math.PI) / 180;
    const tfOpacity = (tf.opacity ?? 100) / 100;

    ctx.fillStyle = preset.bg;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, tfOpacity));
    if (tfScale !== 1 || tfX !== 0 || tfY !== 0 || tfRot !== 0) {
      ctx.translate(width / 2 + tfX, height / 2 + tfY);
      ctx.rotate(tfRot);
      ctx.scale(tfScale, tfScale);
      ctx.translate(-width / 2, -height / 2);
    }

    if (shot.type === 'video') {
      const vid = videoMap.get(shot.id);
      if (vid) {
        const speed = shot.speed ?? 1;
        const targetTime = Math.max(0, (t - shot.start) * speed) % Math.max(0.1, vid.duration || 10);
        if (Math.abs(vid.currentTime - targetTime) > 0.25) vid.currentTime = targetTime;
        const vRatio = (vid.videoWidth || 16) / (vid.videoHeight || 9);
        const cRatio = width / height;
        let dw = width;
        let dh = height;
        if (vRatio > cRatio) {
          dh = height;
          dw = dh * vRatio;
        } else {
          dw = width;
          dh = dw / vRatio;
        }
        ctx.save();
        ctx.filter = shotFilter || 'none';
        ctx.drawImage(vid, (width - dw) / 2, (height - dh) / 2, dw, dh);
        ctx.restore();
      }
    } else if (shot.type === 'map') {
      drawMapFrame(ctx, shot, preset, width, height, localProgress, t);
    } else if (shot.type === 'title_card') {
      drawTitleCard(ctx, shot, preset, width, height);
    } else {
      const img = imageMap.get(shot.id);
      if (img) {
        drawCoverImage(ctx, img, width, height, shot.motion, localProgress, shotFilter);
      } else {
        ctx.fillStyle = '#141418';
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = '#8b8b93';
        ctx.font = `400 ${Math.round(width * 0.016)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(shot.query || 'archival image unavailable', width / 2, height / 2);
        ctx.textAlign = 'left';
      }
    }
    ctx.restore();

    drawVignette(ctx, width, height);
    drawOverlays(ctx, shot, preset, width, height, localProgress);

    if (shot.transition === 'fade') {
      const fadeEdge = Math.min(0.18, 0.55 / dur);
      let fadeAlpha = 0;
      if (localProgress < fadeEdge) fadeAlpha = 1 - localProgress / fadeEdge;
      else if (localProgress > 1 - fadeEdge) fadeAlpha = (localProgress - (1 - fadeEdge)) / fadeEdge;
      if (fadeAlpha > 0) {
        ctx.fillStyle = `rgba(0,0,0,${Math.max(0, Math.min(1, fadeAlpha))})`;
        ctx.fillRect(0, 0, width, height);
      }
    }

    onProgress?.({
      percent: Math.min(99, Math.round((t / totalDuration) * 100)),
      status: `Rendering shot ${shotIdx + 1} of ${shots.length}...`,
      shotIndex: shotIdx,
      totalShots: shots.length,
    });
  };

  while (true) {
    if (signal?.aborted) {
      recorder.stop();
      audioEl?.pause();
      audioCtx?.close().catch(() => {});
      throw new Error('Export cancelled.');
    }

    const elapsed = (performance.now() - startWall) / 1000;
    if (elapsed >= totalDuration) {
      renderFrame(totalDuration - 0.01);
      break;
    }

    renderFrame(elapsed);
    await new Promise((r) => setTimeout(r, frameInterval));
  }

  recorder.stop();
  audioEl?.pause();
  await stopped;
  audioCtx?.close().catch(() => {});

  const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
  onProgress?.({ percent: 100, status: 'Done!', shotIndex: shots.length - 1, totalShots: shots.length });
  return blob;
}
