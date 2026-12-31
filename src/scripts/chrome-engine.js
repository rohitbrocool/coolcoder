import * as THREE from 'three';
import gsap from 'gsap';
import { state } from './state.js';

/**
 * Real-time Liquid Chrome 3D Studio Engine
 * Single high-detail sculptural mesh with custom GLSL organic displacement,
 * finite-difference analytical normals, and procedural HDR studio softbox reflections.
 * Zero external textures required — instant frame 0, lightweight single draw call.
 */

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uDistort;
  uniform float uFreq;
  uniform float uMorphPulse;
  uniform float uFlatten;

  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying float vCrest;

  // Compact smooth 3D trigonometric-harmonic liquid field (fast & silky on mobile GPUs)
  float liquidField(vec3 p, float t) {
    float n = 0.0;
    n += sin(p.x * uFreq + t * 0.68) * cos(p.y * (uFreq * 0.92) - t * 0.54) * 0.52;
    n += sin(p.y * (uFreq * 1.24) + p.z * (uFreq * 0.88) + t * 0.46) * 0.34;
    n += cos(p.z * (uFreq * 1.45) - p.x * (uFreq * 1.05) + t * 0.52) * 0.24;
    n += sin((p.x + p.y + p.z) * (uFreq * 1.75) - t * 0.72) * 0.14;
    return n;
  }

  vec3 displace(vec3 p, float t) {
    vec3 dir = normalize(p);
    float f = liquidField(dir, t);
    float ripple = sin(length(dir.xy) * 10.5 - t * 4.2) * uMorphPulse * 0.16;
    float radius = 1.0 + (f * uDistort) + ripple;
    vec3 outPos = dir * radius;
    // Slight sculptural vertical elongation / horizon flattening per chapter
    outPos.y *= mix(1.06, 0.72, uFlatten);
    outPos.x *= mix(1.0, 1.32, uFlatten);
    return outPos;
  }

  void main() {
    float t = uTime;
    vec3 p0 = displace(position, t);

    // Branchless Frisvad orthonormal basis (eliminates polar seam artifacts)
    vec3 nBase = normalize(position);
    float s = nBase.z >= 0.0 ? 1.0 : -1.0;
    float a = -1.0 / (s + nBase.z);
    float b = nBase.x * nBase.y * a;
    vec3 tangent = vec3(1.0 + s * nBase.x * nBase.x * a, s * b, -s * nBase.x);
    vec3 bitangent = vec3(b, s + nBase.y * nBase.y * a, -nBase.y);

    float eps = 0.022;
    vec3 pT = displace(position + tangent * eps, t);
    vec3 pB = displace(position + bitangent * eps, t);

    vec3 computedNormal = normalize(cross(pT - p0, pB - p0));
    if (dot(computedNormal, nBase) < 0.0) {
      computedNormal = -computedNormal;
    }

    vec4 worldPos = modelMatrix * vec4(p0, 1.0);
    vWorldPos = worldPos.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * computedNormal);
    vCrest = liquidField(normalize(position), t);

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uExposure;
  uniform float uOpacity;
  uniform float uLightAngle;
  uniform vec3 uSilver;
  uniform vec3 uWarm;
  uniform vec3 uRose;
  uniform vec3 uDark;
  uniform float uWarmMix;
  uniform float uRoseMix;
  uniform float uSheen;

  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying float vCrest;

  // Rotate vector around Y axis so studio lighting rig glides cinematically
  vec3 rotateY(vec3 v, float a) {
    float s = sin(a);
    float c = cos(a);
    return vec3(c * v.x + s * v.z, v.y, -s * v.x + c * v.z);
  }

  // Soft studio softbox strip reflection helper
  float softbox(vec3 r, vec3 dir, float width, float sharpness) {
    float d = max(dot(normalize(r), normalize(dir)), 0.0);
    return pow(smoothstep(1.0 - width, 1.0, d), sharpness);
  }

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 R = reflect(-V, N);
    vec3 Rl = rotateY(R, uLightAngle);

    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndv, 3.4);

    // Rich dark studio chrome base for true mercury contrast
    vec3 col = mix(uDark * 0.72, uDark * 1.45 + vec3(0.02, 0.024, 0.034), smoothstep(-0.65, 0.85, Rl.y));

    // Crisp sweeping studio softbox reflections (liquid chrome signature)
    float band1 = exp(-pow((Rl.y - 0.34 + sin(Rl.x * 2.1) * 0.14) * 7.4, 2.0));
    float band2 = exp(-pow((Rl.y + 0.1 - cos(Rl.z * 2.2) * 0.17) * 10.5, 2.0));
    float bandSharp = exp(-pow((Rl.x * 0.74 + Rl.y * 0.66 - 0.24) * 13.5, 2.0));
    float hairlineSpec = exp(-pow((Rl.x * 0.42 - Rl.y * 0.88 - 0.18) * 18.0, 2.0));

    col += uSilver * band1 * 0.92;
    col += mix(uSilver, vec3(1.0), 0.48) * band2 * 0.56;
    col += vec3(0.99, 0.98, 0.95) * bandSharp * 0.85;
    col += vec3(1.0, 0.97, 0.92) * hairlineSpec * 0.34;

    // Dramatic studio key specular softbox
    float keySpec = softbox(Rl, vec3(0.42, 0.62, 0.66), 0.46, 3.2);
    col += mix(uSilver, uWarm, uWarmMix * 0.45) * keySpec * 1.05;

    // Warm champagne side reflector
    float warmStrip = exp(-pow((Rl.x - 0.66 + Rl.y * 0.24) * 5.8, 2.0));
    col += uWarm * warmStrip * (0.24 + uWarmMix * 0.82);

    // Muted rose floor / lower rim bounce
    float roseBounce = exp(-pow((Rl.y + 0.52 + Rl.x * 0.18) * 4.4, 2.0));
    col += uRose * roseBounce * (0.22 + uRoseMix * 0.72);

    // Crisp rim silhouette glow
    vec3 rimCol = mix(uSilver, uWarm, uWarmMix * 0.6);
    rimCol = mix(rimCol, uRose * 1.45, uRoseMix * 0.35);
    col += rimCol * fresnel * (0.85 + uSheen * 0.35);

    // Deep sculptural crevice contrast for liquid mercury weight
    float cavity = smoothstep(-0.62, 0.52, vCrest);
    col *= mix(0.58, 1.16, cavity);

    // Subtle filmic tone compression (prevents harsh digital clipping)
    col *= uExposure;
    col = col / (col + vec3(0.84));
    col = pow(max(col, 0.0), vec3(0.94));

    gl_FragColor = vec4(col, uOpacity);
  }
`;

// Art-directed per-scene visual states
export const CHROME_PRESETS = {
  intro: {
    posX: 0,
    posY: 0.02,
    scale: 1.02,
    distort: 0.25,
    freq: 2.35,
    speed: 0.62,
    exposure: 1.12,
    opacity: 0.76,
    warmMix: 0.22,
    roseMix: 0.14,
    sheen: 0.45,
    flatten: 0.0,
    lightAngle: 0.25,
    dark: [0.02, 0.024, 0.036],
  },
  ch1: {
    posX: 1.62,
    posY: 0.04,
    scale: 0.88,
    distort: 0.22,
    freq: 2.05,
    speed: 0.48,
    exposure: 0.96,
    opacity: 0.62,
    warmMix: 0.28,
    roseMix: 0.14,
    sheen: 0.38,
    flatten: 0.06,
    lightAngle: 0.72,
    dark: [0.032, 0.04, 0.06],
  },
  ch2: {
    posX: -1.68,
    posY: -0.34,
    scale: 0.66,
    distort: 0.2,
    freq: 1.95,
    speed: 0.44,
    exposure: 0.9,
    opacity: 0.34,
    warmMix: 0.68,
    roseMix: 0.42,
    sheen: 0.32,
    flatten: 0.18,
    lightAngle: 1.25,
    dark: [0.042, 0.038, 0.045],
  },
  ch3Count3: {
    posX: 0,
    posY: 0.0,
    scale: 1.05,
    distort: 0.24,
    freq: 2.4,
    speed: 0.85,
    exposure: 0.95,
    opacity: 0.68,
    warmMix: 0.12,
    roseMix: 0.1,
    sheen: 0.55,
    flatten: 0.0,
    lightAngle: 0.0,
    dark: [0.025, 0.032, 0.048],
  },
  ch3Count2: {
    posX: 0,
    posY: 0.0,
    scale: 1.16,
    distort: 0.31,
    freq: 2.75,
    speed: 1.05,
    exposure: 1.08,
    opacity: 0.72,
    warmMix: 0.24,
    roseMix: 0.68,
    sheen: 0.65,
    flatten: 0.08,
    lightAngle: 1.15,
    dark: [0.05, 0.035, 0.046],
  },
  ch3Count1: {
    posX: 0,
    posY: 0.02,
    scale: 1.28,
    distort: 0.36,
    freq: 3.1,
    speed: 1.25,
    exposure: 1.26,
    opacity: 0.78,
    warmMix: 0.78,
    roseMix: 0.26,
    sheen: 0.82,
    flatten: 0.18,
    lightAngle: 2.25,
    dark: [0.06, 0.048, 0.032],
  },
  ch3Zero: {
    posX: 0,
    posY: 0.02,
    scale: 1.36,
    distort: 0.22,
    freq: 2.1,
    speed: 0.52,
    exposure: 1.18,
    opacity: 0.36,
    warmMix: 0.88,
    roseMix: 0.22,
    sheen: 0.85,
    flatten: 0.48,
    lightAngle: 3.1,
    dark: [0.045, 0.038, 0.032],
  },
  ch4Idle: {
    posX: 0,
    posY: 0.16,
    scale: 0.7,
    distort: 0.25,
    freq: 2.2,
    speed: 0.42,
    exposure: 0.88,
    opacity: 0.46,
    warmMix: 0.18,
    roseMix: 0.76,
    sheen: 0.44,
    flatten: 0.0,
    lightAngle: 0.9,
    dark: [0.046, 0.032, 0.046],
  },
  ch4CoreReady: {
    posX: 0,
    posY: -0.02,
    scale: 0.88,
    distort: 0.28,
    freq: 2.55,
    speed: 0.62,
    exposure: 1.06,
    opacity: 0.62,
    warmMix: 0.34,
    roseMix: 0.62,
    sheen: 0.6,
    flatten: 0.0,
    lightAngle: 1.6,
    dark: [0.048, 0.034, 0.048],
  },
  ch4Revealed: {
    posX: 0,
    posY: 0.08,
    scale: 1.32,
    distort: 0.18,
    freq: 1.85,
    speed: 0.36,
    exposure: 1.06,
    opacity: 0.34,
    warmMix: 0.94,
    roseMix: 0.38,
    sheen: 0.78,
    flatten: 0.38,
    lightAngle: 2.8,
    dark: [0.056, 0.04, 0.036],
  },
  ch5: {
    posX: 0,
    posY: 0.02,
    scale: 0.92,
    distort: 0.16,
    freq: 1.8,
    speed: 0.28,
    exposure: 0.76,
    opacity: 0.38,
    warmMix: 0.52,
    roseMix: 0.28,
    sheen: 0.32,
    flatten: 0.12,
    lightAngle: 0.45,
    dark: [0.02, 0.024, 0.032],
  },
  darkness: {
    posX: 0,
    posY: -0.08,
    scale: 0.84,
    distort: 0.12,
    freq: 1.6,
    speed: 0.14,
    exposure: 0.05,
    opacity: 0.0,
    warmMix: 0.2,
    roseMix: 0.1,
    sheen: 0.0,
    flatten: 0.2,
    lightAngle: 0.95,
    dark: [0.008, 0.01, 0.014],
  },
};

export class ChromeEngine {
  constructor(canvas, fallbackEl) {
    this.canvas = canvas;
    this.fallbackEl = fallbackEl;
    this.enabled = false;
    this.rafId = null;
    this.disposed = false;
    this.time = 0;
    this.lastFrame = 0;
    this.speed = CHROME_PRESETS.intro.speed;
    this.pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    this.basePos = { x: 0, y: 0.02 };
    this.isMobile = window.innerWidth < 768;

    this.init();
  }

  init() {
    if (!this.canvas) {
      this.activateFallback();
      return;
    }

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      this.activateFallback();
      return;
    }

    const dprLimit = this.isMobile ? 1.75 : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprLimit));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.setClearColor(0x000000, 0);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      this.isMobile ? 46 : 38,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.1,
      50
    );
    this.camera.position.set(0, 0, this.isMobile ? 5.3 : 4.85);

    const detail = this.isMobile ? 38 : 56;
    this.geometry = new THREE.IcosahedronGeometry(1, detail);

    const p = CHROME_PRESETS.intro;
    this.uniforms = {
      uTime: { value: 0 },
      uDistort: { value: p.distort },
      uFreq: { value: p.freq },
      uMorphPulse: { value: 0 },
      uFlatten: { value: p.flatten },
      uExposure: { value: 0.0 }, // starts in deep darkness for intro arrival
      uOpacity: { value: 0.0 },
      uLightAngle: { value: p.lightAngle },
      uSilver: { value: new THREE.Color('#d7dbe2') },
      uWarm: { value: new THREE.Color('#c8ae82') },
      uRose: { value: new THREE.Color('#75616b') },
      uDark: { value: new THREE.Color(p.dark[0], p.dark[1], p.dark[2]) },
      uWarmMix: { value: p.warmMix },
      uRoseMix: { value: p.roseMix },
      uSheen: { value: p.sheen },
    };

    this.material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: true,
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.position.set(p.posX, p.posY, 0);
    this.mesh.scale.setScalar(p.scale * 0.88);
    this.scene.add(this.mesh);

    this.onResize = this.handleResize.bind(this);
    this.onPointerMove = this.handlePointerMove.bind(this);
    this.onContextLost = this.handleContextLost.bind(this);
    this.onVisibilityChange = this.handleVisibilityChange.bind(this);

    window.addEventListener('resize', this.onResize, { passive: true });
    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    this.canvas.addEventListener('webglcontextlost', this.onContextLost, false);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    this.enabled = true;
    this.lastFrame = performance.now();
    this.renderFrame();
    this.startLoop();
  }

  activateFallback() {
    this.enabled = false;
    if (this.canvas) this.canvas.hidden = true;
    if (this.fallbackEl) this.fallbackEl.hidden = false;
  }

  handleContextLost(e) {
    e.preventDefault();
    this.stopLoop();
    this.activateFallback();
  }

  handleVisibilityChange() {
    if (document.hidden) {
      this.stopLoop();
    } else if (this.enabled && !this.disposed) {
      this.lastFrame = performance.now();
      this.startLoop();
    }
  }

  handleResize() {
    if (!this.enabled) return;
    const width = window.innerWidth;
    const height = Math.max(window.innerHeight, 1);
    this.isMobile = width < 768;
    const dprLimit = this.isMobile ? 1.75 : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprLimit));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.fov = this.isMobile ? 46 : 38;
    this.camera.position.z = this.isMobile ? 5.3 : 4.85;
    this.camera.updateProjectionMatrix();
    this.renderFrame();
  }

  handlePointerMove(e) {
    if (state.reducedMotion || e.pointerType === 'touch') return;
    const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
    const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
    this.pointer.tx = nx;
    this.pointer.ty = ny;
  }

  /**
   * Smoothly transition the Liquid Chrome sculpture to any preset state.
   */
  transitionTo(presetName, duration = 1.6, ease = 'power3.inOut') {
    const preset = CHROME_PRESETS[presetName];
    if (!preset) return;

    if (!this.enabled) {
      if (this.fallbackEl) {
        gsap.to(this.fallbackEl, {
          opacity: preset.opacity,
          scale: Math.min(1.2, Math.max(0.7, preset.scale)),
          duration: state.reducedMotion ? 0.3 : duration,
          ease,
        });
      }
      return;
    }

    const d = state.reducedMotion ? Math.min(0.45, duration * 0.35) : duration;
    const posScale = this.isMobile ? 0.32 : 1;
    const scaleMul = this.isMobile ? 0.84 : 1;
    const targetX = preset.posX * posScale;
    const targetY = this.isMobile ? preset.posY * 0.55 + (presetName === 'ch2' ? 0.2 : 0) : preset.posY;

    gsap.killTweensOf(this.uniforms.uDistort);
    gsap.killTweensOf(this.uniforms.uFreq);
    gsap.killTweensOf(this.uniforms.uExposure);
    gsap.killTweensOf(this.uniforms.uOpacity);
    gsap.killTweensOf(this.uniforms.uLightAngle);
    gsap.killTweensOf(this.uniforms.uWarmMix);
    gsap.killTweensOf(this.uniforms.uRoseMix);
    gsap.killTweensOf(this.uniforms.uSheen);
    gsap.killTweensOf(this.uniforms.uFlatten);
    gsap.killTweensOf(this.uniforms.uDark.value);
    gsap.killTweensOf(this.basePos);
    gsap.killTweensOf(this.mesh.scale);
    gsap.killTweensOf(this);

    gsap.to(this.basePos, { x: targetX, y: targetY, duration: d, ease });
    gsap.to(this.mesh.scale, {
      x: preset.scale * scaleMul,
      y: preset.scale * scaleMul,
      z: preset.scale * scaleMul,
      duration: d,
      ease,
    });
    gsap.to(this, { speed: preset.speed, duration: d, ease });
    gsap.to(this.uniforms.uDistort, { value: preset.distort, duration: d, ease });
    gsap.to(this.uniforms.uFreq, { value: preset.freq, duration: d, ease });
    gsap.to(this.uniforms.uExposure, { value: preset.exposure, duration: d, ease });
    gsap.to(this.uniforms.uOpacity, { value: preset.opacity, duration: d, ease });
    gsap.to(this.uniforms.uLightAngle, { value: preset.lightAngle, duration: d, ease });
    gsap.to(this.uniforms.uWarmMix, { value: preset.warmMix, duration: d, ease });
    gsap.to(this.uniforms.uRoseMix, { value: preset.roseMix, duration: d, ease });
    gsap.to(this.uniforms.uSheen, { value: preset.sheen, duration: d, ease });
    gsap.to(this.uniforms.uFlatten, { value: preset.flatten, duration: d, ease });
    gsap.to(this.uniforms.uDark.value, {
      r: preset.dark[0],
      g: preset.dark[1],
      b: preset.dark[2],
      duration: d,
      ease,
    });
  }

  /**
   * Triggers a smooth radial liquid-metal ripple across the surface.
   */
  pulse(strength = 0.85, duration = 1.8) {
    if (!this.enabled || state.reducedMotion) return;
    gsap.killTweensOf(this.uniforms.uMorphPulse);
    gsap.fromTo(
      this.uniforms.uMorphPulse,
      { value: strength },
      { value: 0, duration, ease: 'power3.out' }
    );
  }

  /**
   * Subtle metallic reveal from total darkness on Intro frame 0.
   */
  revealIntro(duration = 2.6) {
    this.transitionTo('intro', duration, 'power2.out');
  }

  startLoop() {
    if (this.rafId !== null || this.disposed) return;
    const tick = (now) => {
      this.rafId = window.requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
      this.lastFrame = now;

      if (!state.reducedMotion) {
        this.time += dt * this.speed;
      }

      // Smooth pointer parallax easing
      this.pointer.x += (this.pointer.tx - this.pointer.x) * Math.min(1, dt * 2.4);
      this.pointer.y += (this.pointer.ty - this.pointer.y) * Math.min(1, dt * 2.4);

      this.uniforms.uTime.value = this.time;

      if (this.mesh) {
        const floatY = state.reducedMotion ? 0 : Math.sin(this.time * 0.52) * 0.045;
        this.mesh.position.x = this.basePos.x + this.pointer.x * 0.14;
        this.mesh.position.y = this.basePos.y + floatY - this.pointer.y * 0.09;
        this.mesh.rotation.y = this.time * 0.16 + this.pointer.x * 0.24;
        this.mesh.rotation.x = Math.sin(this.time * 0.22) * 0.14 + this.pointer.y * 0.16;
      }

      this.renderFrame();
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  stopLoop() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  renderFrame() {
    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    this.disposed = true;
    this.stopLoop();
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onPointerMove);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    if (this.canvas) {
      this.canvas.removeEventListener('webglcontextlost', this.onContextLost);
    }
    if (this.geometry) this.geometry.dispose();
    if (this.material) this.material.dispose();
    if (this.renderer) this.renderer.dispose();
  }
}
