/**
 * A gentle, one-off burst of gold and blue sparkles, drawn on a throwaway
 * canvas that ignores the pointer and removes itself when done. Loaded lazily,
 * only when there's something to celebrate.
 */

const COLOURS = ["#e8c66c", "#f4e8c2", "#ffd97a", "#ddddc8", "#8fb8ff", "#ffffff"];
const COUNT = 110;
const DURATION = 3800;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  spin: number;
  angle: number;
  colour: string;
  /** Twinkling four-pointed stars, the rest little paper squares */
  star: boolean;
}

export interface Origin {
  x: number;
  y: number;
}

export function sparkleBurst(origin?: Origin): void {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    zIndex: "25",
  });
  document.body.appendChild(canvas);
  ctx.scale(dpr, dpr);

  const ox = origin?.x ?? width / 2;
  const oy = origin?.y ?? height / 3;
  const particles: Particle[] = Array.from({ length: COUNT }, () => {
    // Mostly upwards, fanning out
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.3;
    const speed = 3 + Math.random() * 6;
    return {
      x: ox + (Math.random() - 0.5) * 40,
      y: oy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 3 + Math.random() * 4,
      spin: (Math.random() - 0.5) * 0.3,
      angle: Math.random() * Math.PI,
      colour: COLOURS[Math.floor(Math.random() * COLOURS.length)],
      star: Math.random() < 0.35,
    };
  });

  const start = performance.now();
  let last = start;

  const frame = (now: number) => {
    const elapsed = now - start;
    // Steps of ~16ms, so a slow frame doesn't fling things about
    const dt = Math.min((now - last) / 16.7, 3);
    last = now;
    ctx.clearRect(0, 0, width, height);
    ctx.globalAlpha = Math.max(0, 1 - Math.max(0, elapsed - DURATION * 0.55) / (DURATION * 0.45));

    for (const p of particles) {
      p.vx *= 0.985 ** dt;
      p.vy = p.vy * 0.985 ** dt + 0.09 * dt;
      p.x += p.vx * dt + Math.sin((elapsed + p.size * 300) / 300) * 0.4;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = p.colour;
      if (p.star) {
        const s = p.size * (0.7 + 0.3 * Math.sin(elapsed / 90 + p.size));
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.quadraticCurveTo(0, 0, s, 0);
        ctx.quadraticCurveTo(0, 0, 0, s);
        ctx.quadraticCurveTo(0, 0, -s, 0);
        ctx.quadraticCurveTo(0, 0, 0, -s);
        ctx.fill();
      } else {
        // Flip like paper as it turns
        ctx.scale(1, Math.cos(p.angle * 2));
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      }
      ctx.restore();
    }

    if (elapsed < DURATION) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}
