import React, { useEffect, useRef } from 'react';
import { Application, Graphics } from 'pixi.js';

/**
 * Subtle, whisper-light interactive PixiJS WebGL constellation field behind the Hero.
 * Particles drift softly and gently react near the pointer — no heavy globe distraction.
 */
export default function PixiHeroField() {
  const containerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let destroyed = false;
    let app = null;

    const init = async () => {
      try {
        app = new Application();
        await app.init({
          backgroundAlpha: 0,
          resizeTo: el,
          antialias: true,
          autoDensity: true,
          resolution: Math.min(window.devicePixelRatio || 1, 2),
        });
        if (destroyed) {
          app.destroy(true);
          return;
        }
        el.appendChild(app.canvas);

        const g = new Graphics();
        app.stage.addChild(g);

        const count = 42;
        const nodes = Array.from({ length: count }, () => ({
          x: Math.random() * (el.clientWidth || 1200),
          y: Math.random() * (el.clientHeight || 720),
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.35,
          r: 1.2 + Math.random() * 1.4,
        }));

        const mouse = { x: -999, y: -999 };
        const onMove = (e) => {
          const rect = el.getBoundingClientRect();
          mouse.x = e.clientX - rect.left;
          mouse.y = e.clientY - rect.top;
        };
        const onLeave = () => {
          mouse.x = -999;
          mouse.y = -999;
        };
        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('pointerleave', onLeave);

        app.ticker.add(() => {
          const w = el.clientWidth || 1200;
          const h = el.clientHeight || 720;
          g.clear();

          for (const n of nodes) {
            n.x += n.vx;
            n.y += n.vy;
            if (n.x < 0 || n.x > w) n.vx *= -1;
            if (n.y < 0 || n.y > h) n.vy *= -1;
          }

          // Subtle connecting lines between nearby nodes
          for (let i = 0; i < nodes.length; i++) {
            const a = nodes[i];
            for (let j = i + 1; j < nodes.length; j++) {
              const b = nodes[j];
              const dx = a.x - b.x;
              const dy = a.y - b.y;
              const dist = Math.hypot(dx, dy);
              if (dist < 135) {
                g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({
                  width: 1,
                  color: 0x3b7bff,
                  alpha: (1 - dist / 135) * 0.18,
                });
              }
            }

            // Connect gently to cursor
            const md = Math.hypot(a.x - mouse.x, a.y - mouse.y);
            if (md < 170) {
              g.moveTo(a.x, a.y).lineTo(mouse.x, mouse.y).stroke({
                width: 1,
                color: 0x73b8ff,
                alpha: (1 - md / 170) * 0.32,
              });
            }

            g.circle(a.x, a.y, a.r).fill({
              color: md < 170 ? 0xffffff : 0x5f90ff,
              alpha: md < 170 ? 0.75 : 0.42,
            });
          }
        });

        return () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerleave', onLeave);
        };
      } catch {
        // Fallback gracefully if WebGL context is unavailable
      }
    };

    init();

    return () => {
      destroyed = true;
      if (app) {
        try {
          app.destroy(true, { children: true });
        } catch {
          // ignore cleanup error
        }
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden opacity-85"
    />
  );
}
