import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { isLowPowerDevice, isWebGLAvailable, prefersReducedMotion } from '../utils/webgl.js';

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform float uTime;
  uniform vec2 uPointer;
  uniform vec2 uResolution;
  uniform float uReveal;
  varying vec2 vUv;

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

    // Studio key spotlight positioned behind the right-hand product stage on desktop
    vec2 keyCenter = vec2(0.24 * aspect, 0.04) + uPointer * vec2(0.14, 0.10);
    float keyDist = length(p - keyCenter);
    float keySpot = exp(-keyDist * keyDist * 2.2) * 0.42 * uReveal;

    // Secondary rim light from lower-left for architectural depth
    vec2 rimCenter = vec2(-0.34 * aspect, -0.26) - uPointer * vec2(0.06, 0.05);
    float rimDist = length(p - rimCenter);
    float rimSpot = exp(-rimDist * rimDist * 2.8) * 0.16 * uReveal;

    // Subtle studio floor horizon gradient
    float floorFade = smoothstep(-0.55, 0.15, p.y);
    float vignette = smoothstep(1.35, 0.25, length(p * vec2(0.72, 1.0)));

    vec3 obsidian = vec3(0.039, 0.039, 0.043);
    vec3 graphite = vec3(0.094, 0.094, 0.106);
    vec3 signalOrange = vec3(1.0, 0.361, 0.086);
    vec3 warmIvory = vec3(0.961, 0.949, 0.922);

    vec3 color = mix(obsidian, graphite, floorFade * 0.45 * vignette);
    color += signalOrange * keySpot;
    color += mix(signalOrange, warmIvory, 0.35) * rimSpot;

    // Subtle breathing studio sweep
    float sweep = 0.5 + 0.5 * sin(uTime * 0.35 + p.x * 1.4);
    color += signalOrange * sweep * 0.018 * uReveal * vignette;

    gl_FragColor = vec4(color, 1.0);
  }
`;

export default function HeroStudioCanvas() {
  const containerRef = useRef(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !isWebGLAvailable() || prefersReducedMotion() || isLowPowerDevice()) {
      setFallback(true);
      return undefined;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: false,
        antialias: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallback(true);
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uResolution: { value: new THREE.Vector2(width, height) },
      uReveal: { value: 0 },
    };

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      depthWrite: false,
      depthTest: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    let targetX = 0;
    let targetY = 0;
    let rafId = 0;
    const start = performance.now();

    const onPointerMove = (e) => {
      targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetY = (0.5 - e.clientY / window.innerHeight) * 2;
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      renderer.setSize(w, h);
      uniforms.uResolution.value.set(w, h);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', onResize);

    const renderLoop = (now) => {
      rafId = window.requestAnimationFrame(renderLoop);
      const elapsed = (now - start) / 1000;
      uniforms.uTime.value = elapsed;
      uniforms.uReveal.value = Math.min(1, elapsed / 1.1);
      uniforms.uPointer.value.x += (targetX - uniforms.uPointer.value.x) * 0.04;
      uniforms.uPointer.value.y += (targetY - uniforms.uPointer.value.y) * 0.04;
      renderer.render(scene, camera);
    };
    rafId = window.requestAnimationFrame(renderLoop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallback) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 72% 45%, rgba(255, 92, 22, 0.24) 0%, rgba(24, 24, 27, 0.45) 38%, #0A0A0B 78%)',
        }}
      />
    );
  }

  return <div ref={containerRef} aria-hidden="true" className="pointer-events-none absolute inset-0" />;
}
