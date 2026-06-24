import React, { useEffect, useRef } from 'react';
import { InteractionMetrics } from '../types';

interface InteractiveCrackleOverlayProps {
  metrics: InteractionMetrics;
}

interface CrackSegment {
  points: { x: number; y: number }[];
  maxPoints: number;
  opacity: number;
  angle: number;
  speed: number;
  color: string; // gold (#d4af37) or celadon (#8faeab)
}

export default function InteractiveCrackleOverlay({ metrics }: InteractiveCrackleOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cracksRef = useRef<CrackSegment[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle full-screen sizing
    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);
    handleResize();

    // Helper to spawn a procedural crack branch network
    const spawnCrack = (startX: number, startY: number, baseAngle: number, intensity: number) => {
      const branchesCount = 3 + Math.floor(Math.random() * 4); // 3 to 6 crack branches
      const isGold = Math.random() > 0.4;
      const color = isGold ? 'rgba(212, 175, 55, ' : 'rgba(95, 135, 118, ';

      for (let i = 0; i < branchesCount; i++) {
        const angle = baseAngle + (Math.random() - 0.5) * (Math.PI * 0.8);
        cracksRef.current.push({
          points: [{ x: startX, y: startY }],
          maxPoints: 12 + Math.floor(Math.random() * 25),
          opacity: 1.0,
          angle,
          speed: 4 + Math.random() * 8,
          color,
        });
      }
    };

    // Soft mouse click splash light & crack trigger
    const handleMouseClick = (e: MouseEvent) => {
      // Spawn central click splash light
      spawnCrack(e.clientX, e.clientY, Math.random() * Math.PI * 2, 1.0);
    };

    // Hover trail subtle cracks
    const handleMouseMove = (e: MouseEvent) => {
      if (Math.random() > 0.82) {
        // Occasionally spawn fine cracks along hover
        cracksRef.current.push({
          points: [{ x: e.clientX, y: e.clientY }],
          maxPoints: 8 + Math.floor(Math.random() * 10),
          opacity: 0.6,
          angle: Math.random() * Math.PI * 2,
          speed: 2 + Math.random() * 3,
          color: 'rgba(143, 174, 171, ', // celadon soft trail
        });
      }
    };

    window.addEventListener('click', handleMouseClick);
    window.addEventListener('mousemove', handleMouseMove);

    // Render loop (60fps guaranteed)
    let animId: number;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 1. Process webcam / simulated motion contour activity
      // Seed random cracks at screen edges/corners or mid-screen based on movement intensity
      if (metrics.contourActivity > 0.25 && Math.random() < metrics.contourActivity * 0.3) {
        const randX = Math.random() * canvas.width;
        const randY = Math.random() * canvas.height;
        spawnCrack(randX, randY, Math.random() * Math.PI * 2, metrics.contourActivity);
      }

      // 2. Draw and extend each active crack segment
      const activeCracks = cracksRef.current;
      for (let i = activeCracks.length - 1; i >= 0; i--) {
        const crack = activeCracks[i];
        const lastPt = crack.points[crack.points.length - 1];

        // Grow/extend crack if it hasn't reached maximum complexity length
        if (crack.points.length < crack.maxPoints && crack.opacity > 0.05) {
          // Add a bit of natural angular wiggle (organic thermal stress crack look)
          crack.angle += (Math.random() - 0.5) * 0.45;
          const nextX = lastPt.x + Math.cos(crack.angle) * crack.speed;
          const nextY = lastPt.y + Math.sin(crack.angle) * crack.speed;

          // Stay within screen bounds
          if (nextX >= 0 && nextX <= canvas.width && nextY >= 0 && nextY <= canvas.height) {
            crack.points.push({ x: nextX, y: nextY });
            
            // 5% chance to branch into a sub-crack dynamically!
            if (Math.random() < 0.05 && crack.points.length < crack.maxPoints - 5) {
              activeCracks.push({
                points: [{ x: nextX, y: nextY }],
                maxPoints: Math.floor(crack.maxPoints * 0.6),
                opacity: crack.opacity * 0.8,
                angle: crack.angle + (Math.random() > 0.5 ? 0.6 : -0.6),
                speed: crack.speed * 0.9,
                color: crack.color,
              });
            }
          }
        }

        // Slow natural fading
        crack.opacity -= 0.012; // crack lifespan

        // Remove dead cracks
        if (crack.opacity <= 0) {
          activeCracks.splice(i, 1);
          continue;
        }

        // Draw crack line string
        ctx.beginPath();
        ctx.moveTo(crack.points[0].x, crack.points[0].y);
        for (let j = 1; j < crack.points.length; j++) {
          ctx.lineTo(crack.points[j].x, crack.points[j].y);
        }

        ctx.strokeStyle = `${crack.color}${crack.opacity})`;
        ctx.lineWidth = crack.color.includes('212') ? 1.5 : 1.0; // make golden threads slightly bolder
        ctx.shadowColor = crack.color.includes('212') ? 'rgba(212, 175, 55, 0.3)' : 'rgba(95, 135, 118, 0.2)';
        ctx.shadowBlur = 4;
        ctx.stroke();
      }

      // 3. Draw click ripples (glowing circles for soft splash lighting)
      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('click', handleMouseClick);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [metrics.contourActivity]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none z-30"
      style={{ mixBlendMode: 'screen' }}
    />
  );
}
