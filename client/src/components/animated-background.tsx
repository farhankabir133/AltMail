import React, { useEffect, useRef } from "react";

const ANIM_STYLE: React.CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: -1,
  pointerEvents: "none",
};

export default function AnimatedBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const flares = Array.from({ length: 6 }).map((_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 80 + Math.random() * 180,
      vx: (Math.random() - 0.5) * 0.05,
      vy: (Math.random() - 0.5) * 0.02,
      hue: 180 + Math.random() * 180,
      alpha: 0.06 + Math.random() * 0.06,
    }));

    function resize() {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    }

    window.addEventListener("resize", resize);

    let raf = 0;

    function draw() {
      ctx.clearRect(0, 0, width, height);

      // subtle vignette
      const g = ctx.createLinearGradient(0, 0, 0, height);
      g.addColorStop(0, "rgba(5,6,15,0.35)");
      g.addColorStop(1, "rgba(2,2,6,0.6)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);

      // draw flares
      for (const f of flares) {
        f.x += f.vx;
        f.y += f.vy;

        // wrap
        if (f.x > width + f.r) f.x = -f.r;
        if (f.x < -f.r) f.x = width + f.r;
        if (f.y > height + f.r) f.y = -f.r;
        if (f.y < -f.r) f.y = height + f.r;

        const rg = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        const c1 = `hsla(${f.hue}, 95%, 60%, ${f.alpha})`;
        const c2 = `hsla(${(f.hue + 60) % 360}, 80%, 50%, ${f.alpha * 0.6})`;
        rg.addColorStop(0, c1);
        rg.addColorStop(0.35, c2);
        rg.addColorStop(1, "rgba(0,0,0,0)");

        ctx.globalCompositeOperation = "screen";
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();

        // subtle streak
        ctx.strokeStyle = `hsla(${f.hue}, 90%, 65%, ${f.alpha * 0.6})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(f.x - f.r * 0.6, f.y - 2);
        ctx.quadraticCurveTo(f.x, f.y, f.x + f.r * 0.6, f.y + 2);
        ctx.stroke();
      }

      ctx.globalCompositeOperation = "source-over";
      raf = requestAnimationFrame(draw);
    }

    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} style={ANIM_STYLE} />;
}
