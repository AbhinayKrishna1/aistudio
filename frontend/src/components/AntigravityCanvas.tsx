"use client";

import React, { useEffect, useRef } from "react";

interface Particle {
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  angle: number;
  orbitOffset: number;
  length: number;
  thickness: number;
  isEmerald: boolean;
}

export default function AntigravityCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const pointer = {
      x: width * 0.5,
      y: height * 0.34,
      targetX: width * 0.5,
      targetY: height * 0.34,
      vx: 0,
      vy: 0,
      isDown: false,
      lastMoveTime: performance.now(),
    };

    let particles: Particle[] = [];

    function initParticles() {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (!canvas) return;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Higher density so the cursor orbital ring looks crisp and full
      const cols = Math.max(18, Math.min(34, Math.floor(width / 48)));
      const rows = Math.max(12, Math.min(22, Math.floor(height / 48)));
      const cellW = width / cols;
      const cellH = height / rows;

      const next: Particle[] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const hx = (c + 0.5) * cellW + (Math.random() - 0.5) * cellW * 0.65;
          const hy = (r + 0.5) * cellH + (Math.random() - 0.5) * cellH * 0.65;
          const z = 0.48 + Math.random() * 0.72;
          next.push({
            homeX: hx,
            homeY: hy,
            x: hx,
            y: hy,
            z,
            vx: 0,
            vy: 0,
            angle: Math.random() * Math.PI * 2,
            orbitOffset: Math.random() * Math.PI * 2,
            length: (5.5 + Math.random() * 5.5) * z,
            thickness: (1.35 + Math.random() * 0.95) * z,
            isEmerald: (r * cols + c) % 4 === 0,
          });
        }
      }
      particles = next;
    }

    initParticles();

    function onMouseMove(e: MouseEvent) {
      pointer.targetX = e.clientX;
      pointer.targetY = e.clientY;
      pointer.lastMoveTime = performance.now();
    }
    function onMouseDown() {
      pointer.isDown = true;
    }
    function onMouseUp() {
      pointer.isDown = false;
    }

    window.addEventListener("resize", initParticles);
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);

    let rafId = 0;
    let isTabHidden = document.hidden;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    function onVisibilityChange() {
      isTabHidden = document.hidden;
      if (!isTabHidden && !reducedMotion) {
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(animate);
      }
    }
    document.addEventListener("visibilitychange", onVisibilityChange);

    function animate(now: number) {
      if (!ctx || isTabHidden) return;
      const t = now * 0.001;

      const idleSec = (now - pointer.lastMoveTime) * 0.001;
      if (idleSec > 2.5) {
        pointer.targetX = width * 0.5 + Math.cos(t * 0.5) * (width * 0.2);
        pointer.targetY = height * 0.32 + Math.sin(t * 0.85) * (height * 0.1);
      }

      const prevX = pointer.x;
      const prevY = pointer.y;
      pointer.x += (pointer.targetX - pointer.x) * 0.12;
      pointer.y += (pointer.targetY - pointer.y) * 0.12;
      pointer.vx = pointer.x - prevX;
      pointer.vy = pointer.y - prevY;
      const speed = Math.hypot(pointer.vx, pointer.vy);

      ctx.clearRect(0, 0, width, height);

      // Luminous crisp studio halo around the cursor
      const grad = ctx.createRadialGradient(
        pointer.x,
        pointer.y,
        0,
        pointer.x,
        pointer.y,
        320
      );
      grad.addColorStop(0, "rgba(255, 255, 255, 0.09)");
      grad.addColorStop(0.42, "rgba(74, 222, 128, 0.045)");
      grad.addColorStop(1, "rgba(9, 9, 11, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      const magnetRadius = 250;
      const desiredRing = pointer.isDown ? 74 : 122 + Math.min(32, speed * 1.4);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const floatX = p.homeX + Math.sin(t * 0.7 + p.orbitOffset) * 6 * p.z;
        const floatY =
          (((p.homeY - t * 9 * p.z) % height) + height) % height;

        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const dist = Math.hypot(dx, dy) + 0.001;

        let targetAngle = -Math.PI * 0.5;
        let influence = 0;

        if (dist < magnetRadius) {
          influence = 1 - dist / magnetRadius;
          const theta = Math.atan2(dy, dx);
          const waveRim =
            desiredRing +
            Math.sin(theta * 3 + t * 3.2 + p.orbitOffset) * 12 * p.z;
          const radialForce = (waveRim - dist) * 0.065 * influence * p.z;
          const swirl = (pointer.isDown ? 2.8 : 1.25) * influence * p.z;

          p.vx += (dx / dist) * radialForce - (dy / dist) * swirl * 0.42;
          p.vy += (dy / dist) * radialForce + (dx / dist) * swirl * 0.42;
          targetAngle = theta + Math.PI * 0.5;
        } else {
          p.vx += (floatX - p.x) * 0.026;
          p.vy += (floatY - p.y) * 0.026;
        }

        p.vx *= 0.86;
        p.vy *= 0.86;
        p.x += p.vx;
        p.y += p.vy;

        let dAngle = targetAngle - p.angle;
        while (dAngle > Math.PI) dAngle -= Math.PI * 2;
        while (dAngle < -Math.PI) dAngle += Math.PI * 2;
        p.angle += dAngle * 0.15;

        // High-brightness OLED luminance around the cursor; ultra-clean safe zone behind center text
        const boostedInfluence = Math.pow(influence, 0.65);
        const normX = Math.abs(p.x / width - 0.5) * 2; // 0 at center, 1 at edges
        const inCenterTextZone = normX < 0.48 && p.y < height * 0.58;
        const idleAlpha = (inCenterTextZone ? 0.018 : 0.055) * p.z;

        const alpha =
          influence > 0.03
            ? Math.min(1, 0.35 + boostedInfluence * 0.75)
            : idleAlpha;

        const halfLen = p.length * (1 + boostedInfluence * 0.55) * 0.5;
        const cosA = Math.cos(p.angle);
        const sinA = Math.sin(p.angle);

        const activeEmerald = p.isEmerald && influence > 0.08;
        const strokeColor = activeEmerald
          ? `rgba(74, 222, 128, ${alpha})`
          : `rgba(255, 255, 255, ${alpha})`;

        if (influence > 0.2) {
          ctx.shadowBlur = 10 * boostedInfluence;
          ctx.shadowColor = activeEmerald
            ? "rgba(74, 222, 128, 0.75)"
            : "rgba(255, 255, 255, 0.65)";
        } else {
          ctx.shadowBlur = 0;
        }

        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = p.thickness * (1 + boostedInfluence * 0.45);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p.x - cosA * halfLen, p.y - sinA * halfLen);
        ctx.lineTo(p.x + cosA * halfLen, p.y + sinA * halfLen);
        ctx.stroke();
      }

      ctx.shadowBlur = 0;
      rafId = requestAnimationFrame(animate);
    }

    if (!reducedMotion) {
      rafId = requestAnimationFrame(animate);
    }

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("resize", initParticles);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
