"use client";

import { useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface TiltCard3DProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
}

export function TiltCard3D({
  children,
  className,
  maxTilt = 6,
}: TiltCard3DProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const [tilt, setTilt] = useState({
    rotateX: 0,
    rotateY: 0,
    glareX: 50,
    glareY: 50,
    active: false,
  });

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    // Flatten 3D tilt when hovering interactive buttons/links so hitboxes never shift or jitter
    const target = e.target as HTMLElement | null;
    if (target?.closest("button, [data-flat-hit]")) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      setTilt((prev) =>
        prev.rotateX === 0 && prev.rotateY === 0
          ? prev
          : { ...prev, rotateX: 0, rotateY: 0, active: false }
      );
      return;
    }

    const el = cardRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;

    const rotateY = (x - 0.5) * 2 * maxTilt;
    const rotateX = (0.5 - y) * 2 * maxTilt;

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      setTilt({
        rotateX,
        rotateY,
        glareX: Math.round(x * 100),
        glareY: Math.round(y * 100),
        active: true,
      });
    });
  }

  function handleMouseLeave() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setTilt({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50, active: false });
  }

  return (
    <div className={cn("perspective-container group", className)}>
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          transform: `rotateX(${tilt.rotateX.toFixed(2)}deg) rotateY(${tilt.rotateY.toFixed(2)}deg)`,
          transition: tilt.active
            ? "transform 90ms ease-out"
            : "transform 350ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className="preserve-3d relative h-full w-full rounded-2xl"
      >
        {children}

        {/* Specular Radial Glare Overlay — strictly below interactive controls (z-10) */}
        <div
          aria-hidden="true"
          style={{
            opacity: tilt.active ? 0.2 : 0,
            background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255, 255, 255, 0.8), rgba(251, 146, 60, 0.14) 45%, transparent 70%)`,
            transition: "opacity 250ms ease",
          }}
          className="pointer-events-none absolute inset-0 z-10 rounded-2xl"
        />
      </div>
    </div>
  );
}
