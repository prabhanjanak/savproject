import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

interface Props {
  className?: string;
  color?: number;
  shininess?: number;
  waveHeight?: number;
  waveSpeed?: number;
  zoom?: number;
}

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

export default function VantaBackground({
  className = "",
  color = 0x0b1f3a,
  shininess = 60,
  waveHeight = 18,
  waveSpeed = 0.8,
  zoom = 0.9,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglAvailable] = useState(() => hasWebGL());

  useEffect(() => {
    if (!webglAvailable) return;
    let effect: { destroy: () => void } | null = null;

    async function init() {
      try {
        const VANTA = await import("vanta/dist/vanta.waves.min");
        const vanta = (VANTA as unknown as { default?: typeof VANTA }).default ?? VANTA;
        if (!containerRef.current) return;
        effect = (vanta as (opts: object) => { destroy: () => void })({
          el: containerRef.current,
          THREE,
          mouseControls: true,
          touchControls: true,
          gyroControls: false,
          minHeight: 200,
          minWidth: 200,
          scale: 1.0,
          scaleMobile: 1.0,
          color,
          shininess,
          waveHeight,
          waveSpeed,
          zoom,
        });
      } catch {
        // WebGL unavailable — CSS fallback is shown
      }
    }

    init();
    return () => { effect?.destroy(); };
  }, [webglAvailable, color, shininess, waveHeight, waveSpeed, zoom]);

  if (!webglAvailable) {
    return (
      <div
        className={`absolute inset-0 w-full h-full ${className}`}
        style={{
          background: "linear-gradient(135deg, #0b1f3a 0%, #112d54 50%, #0b1f3a 100%)",
          zIndex: 0,
        }}
      />
    );
  }

  return (
    <div
      ref={containerRef}
      className={`absolute inset-0 w-full h-full ${className}`}
      style={{ zIndex: 0 }}
    />
  );
}
