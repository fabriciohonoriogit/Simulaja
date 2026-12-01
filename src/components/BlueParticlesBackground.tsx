import { useEffect, useRef } from "react";
import { getActiveCampaignTheme } from "@/utils/campaignThemeManager";

interface BlueParticlesBackgroundProps {
  variant?: "dark" | "light";
}

function drawSnowflake(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = Math.max(1, radius * 0.18);
  ctx.lineCap = "round";

  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, radius);
    // Pequenos galhos laterais do floco de gelo
    ctx.moveTo(0, radius * 0.55);
    ctx.lineTo(radius * 0.28, radius * 0.78);
    ctx.moveTo(0, radius * 0.55);
    ctx.lineTo(-radius * 0.28, radius * 0.78);
    ctx.stroke();
  }

  ctx.restore();
}

export const BlueParticlesBackground = ({ variant = "dark" }: BlueParticlesBackgroundProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const theme = getActiveCampaignTheme();
    const isNatal = theme.id === "natal" || theme.id === "virada";
    const isLight = variant === "light";

    let animationFrameId: number;
    let width = (canvas.width = canvas.parentElement?.clientWidth || window.innerWidth);
    let height = (canvas.height = canvas.parentElement?.clientHeight || window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.height = canvas.parentElement?.clientHeight || window.innerHeight;
    };

    window.addEventListener("resize", handleResize);

    if (isNatal) {
      // Flocos de gelo cristalinos + brilhos dourados
      const flakeCount = isLight
        ? Math.min(Math.floor((width * height) / 22000), 42)
        : Math.min(Math.floor((width * height) / 14000), 65);

      const flakes = Array.from({ length: flakeCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: Math.random() * 0.65 + 0.35,
        radius: isLight ? Math.random() * 6 + 4.5 : Math.random() * 5.5 + 3.5,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.012,
        alpha: isLight ? Math.random() * 0.28 + 0.18 : Math.random() * 0.45 + 0.25,
        isFlake: Math.random() > 0.28,
        color: isLight
          ? Math.random() > 0.35
            ? "#2563EB" // Azul gelo legível sobre champagne
            : "#B45309" // Dourado âmbar sobre champagne
          : Math.random() > 0.3
            ? "#E0F2FE" // Branco-gelo sobre fundo escuro
            : "#FCD34D", // Dourado sobre fundo escuro
      }));

      const drawNatal = () => {
        ctx.clearRect(0, 0, width, height);

        flakes.forEach((f) => {
          f.x += f.vx + Math.sin(f.y * 0.012) * 0.2;
          f.y += f.vy;
          f.rotation += f.rotSpeed;

          if (f.y > height + 16) {
            f.y = -16;
            f.x = Math.random() * width;
          }
          if (f.x < -16) f.x = width + 16;
          if (f.x > width + 16) f.x = -16;

          if (f.isFlake) {
            drawSnowflake(ctx, f.x, f.y, f.radius, f.rotation, f.color, f.alpha);
          } else {
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.radius * 0.35, 0, Math.PI * 2);
            ctx.fillStyle = f.color;
            ctx.globalAlpha = f.alpha;
            ctx.fill();
            ctx.globalAlpha = 1;
          }
        });

        animationFrameId = requestAnimationFrame(drawNatal);
      };

      drawNatal();

      return () => {
        window.removeEventListener("resize", handleResize);
        cancelAnimationFrame(animationFrameId);
      };
    }

    // Padrão original (outros meses)
    const particleCount = Math.min(Math.floor((width * height) / 12000), 80);
    const particles = Array.from({ length: particleCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4 - 0.15,
      radius: Math.random() * 2.2 + 0.8,
      alpha: Math.random() * 0.7 + 0.2,
      pulseSpeed: Math.random() * 0.02 + 0.005,
      color: Math.random() > 0.35 ? "#38bdf8" : Math.random() > 0.5 ? "#fbbf24" : "#818cf8",
    }));

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      const radialGlow1 = ctx.createRadialGradient(width * 0.2, height * 0.3, 0, width * 0.2, height * 0.3, width * 0.5);
      radialGlow1.addColorStop(0, "rgba(56, 189, 248, 0.08)");
      radialGlow1.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = radialGlow1;
      ctx.fillRect(0, 0, width, height);

      const radialGlow2 = ctx.createRadialGradient(width * 0.8, height * 0.7, 0, width * 0.8, height * 0.7, width * 0.5);
      radialGlow2.addColorStop(0, "rgba(245, 158, 11, 0.06)");
      radialGlow2.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = radialGlow2;
      ctx.fillRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 110) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = `rgba(56, 189, 248, ${0.12 * (1 - dist / 110)})`;
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
        }
      }

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        p.alpha += Math.sin(Date.now() * p.pulseSpeed) * 0.005;
        const currentAlpha = Math.max(0.1, Math.min(0.8, p.alpha));

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = currentAlpha;
        ctx.shadowBlur = 8;
        ctx.shadowColor = p.color;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;
      });

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [variant]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none z-0"
    />
  );
};
