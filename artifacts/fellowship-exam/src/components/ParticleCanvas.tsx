import { useEffect, useRef } from "react";

interface Particle {
  x: number; y: number; vx: number; vy: number;
  radius: number; opacity: number; pulseSpeed: number; pulsePhase: number;
  baseVx: number; baseVy: number;
}

interface Props {
  className?: string;
  count?: number;
  color?: string;
  connectionColor?: string;
  maxDistance?: number;
}

export default function ParticleCanvas({
  className = "",
  count = 80,
  color = "255, 122, 0",
  connectionColor = "255, 122, 0",
  maxDistance = 140,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef(0);
  const mouseRef = useRef({ x: -9999, y: -9999 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let W = canvas.offsetWidth;
    let H = canvas.offsetHeight;
    canvas.width = W;
    canvas.height = H;

    const particles: Particle[] = Array.from({ length: count }, () => {
      const vx = (Math.random() - 0.5) * 0.6;
      const vy = (Math.random() - 0.5) * 0.6;
      return {
        x: Math.random() * W,
        y: Math.random() * H,
        vx, vy,
        baseVx: vx,
        baseVy: vy,
        radius: Math.random() * 2.5 + 1,
        opacity: Math.random() * 0.5 + 0.25,
        pulseSpeed: Math.random() * 0.02 + 0.005,
        pulsePhase: Math.random() * Math.PI * 2,
      };
    });

    let frame = 0;
    const REPEL_RADIUS = 100;
    const REPEL_STRENGTH = 0.018;

    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, W, H);
      frame++;

      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;

      for (const p of particles) {
        // Mouse repulsion
        const dx = p.x - mx;
        const dy = p.y - my;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < REPEL_RADIUS && dist > 0) {
          const force = (1 - dist / REPEL_RADIUS) * REPEL_STRENGTH;
          p.vx += (dx / dist) * force * 8;
          p.vy += (dy / dist) * force * 8;
        }

        // Dampen back towards base velocity
        p.vx += (p.baseVx - p.vx) * 0.04;
        p.vy += (p.baseVy - p.vy) * 0.04;

        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0) p.x = W;
        if (p.x > W) p.x = 0;
        if (p.y < 0) p.y = H;
        if (p.y > H) p.y = 0;

        const pulse = p.opacity + Math.sin(frame * p.pulseSpeed + p.pulsePhase) * 0.15;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${color}, ${Math.max(0.05, Math.min(0.9, pulse))})`;
        ctx.fill();
      }

      // Draw connections
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i]!;
          const b = particles[j]!;
          const cdx = a.x - b.x;
          const cdy = a.y - b.y;
          const d = Math.sqrt(cdx * cdx + cdy * cdy);
          if (d < maxDistance) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(${connectionColor}, ${(1 - d / maxDistance) * 0.28})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }

      animRef.current = requestAnimationFrame(draw);
    }

    const onResize = () => {
      W = canvas.offsetWidth;
      H = canvas.offsetHeight;
      canvas.width = W;
      canvas.height = H;
    };

    const onMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const onMouseLeave = () => { mouseRef.current = { x: -9999, y: -9999 }; };

    window.addEventListener("resize", onResize);
    // Listen on the parent so the full screen is covered
    const parent = canvas.parentElement ?? window;
    parent.addEventListener("mousemove", onMouseMove as EventListener);
    parent.addEventListener("mouseleave", onMouseLeave as EventListener);

    animRef.current = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener("resize", onResize);
      parent.removeEventListener("mousemove", onMouseMove as EventListener);
      parent.removeEventListener("mouseleave", onMouseLeave as EventListener);
    };
  }, [count, color, connectionColor, maxDistance]);

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 w-full h-full ${className}`}
      style={{ pointerEvents: "none" }}
    />
  );
}
