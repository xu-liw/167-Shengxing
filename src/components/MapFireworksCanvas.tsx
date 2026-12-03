import { useEffect, useRef } from 'react';

export type FireworksDurationMode = 'standard' | 'finale';

interface MapFireworksCanvasProps {
  triggerKey: number;
  mode?: FireworksDurationMode;
}

type BurstStyle = 'chrysanthemum' | 'willow' | 'doubleRing';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  size: number;
  coreColor: string;
  trailColor: string;
  emberColor: string;
  drag: number;
  gravity: number;
  twinkle?: boolean;
  twinklePhase?: number;
  trail: Array<{ x: number; y: number }>;
}

interface FlashGlow {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  color: string;
}

interface Rocket {
  x: number;
  y: number;
  targetY: number;
  vx: number;
  vy: number;
  wobblePhase: number;
  wobbleSpeed: number;
  paletteIndex: number;
  isGrand: boolean;
  style: BurstStyle;
}

// 延續策展主色，並區分「高溫核心色 → 主色光暈 → 冷卻餘燼色」
const FIREWORK_THEMES = [
  {
    core: '#FFF7E8',
    main: '#F05E1C', // 莒光橘
    ember: '#8C2D0B',
  },
  {
    core: '#FFF9ED',
    main: '#FFBA84', // 暖杏光
    ember: '#9E5B2B',
  },
  {
    core: '#FFFFFF',
    main: '#FFE3B3', // 站房暖燈金
    ember: '#8F6B32',
  },
  {
    core: '#F2F8FF',
    main: '#9EC5FF', // 勘測星藍
    ember: '#36588C',
  },
] as const;

const STANDARD_SCHEDULE: Array<{ delay: number; grand?: boolean; style?: BurstStyle }> = [
  { delay: 0, style: 'chrysanthemum' },
  { delay: 260, style: 'doubleRing' },
  { delay: 560, style: 'willow' },
  { delay: 920, style: 'chrysanthemum' },
  { delay: 1280, style: 'doubleRing' },
  { delay: 1680, style: 'willow' },
  { delay: 2050, style: 'chrysanthemum' },
  { delay: 2450, grand: true, style: 'willow' },
  { delay: 2800, style: 'doubleRing' },
];

// 12 處全探索完走加長版：層次更豐富、含柳垂與雙環壓軸
const FINALE_SCHEDULE: Array<{ delay: number; grand?: boolean; style?: BurstStyle }> = [
  { delay: 0, style: 'chrysanthemum' },
  { delay: 320, style: 'doubleRing' },
  { delay: 650, grand: true, style: 'willow' },
  { delay: 1080, style: 'chrysanthemum' },
  { delay: 1480, style: 'doubleRing' },
  { delay: 1920, style: 'willow' },
  { delay: 2380, grand: true, style: 'doubleRing' },
  { delay: 2900, style: 'chrysanthemum' },
  { delay: 3380, style: 'willow' },
  { delay: 3900, style: 'doubleRing' },
  { delay: 4420, grand: true, style: 'willow' },
  { delay: 4980, style: 'chrysanthemum' },
  { delay: 5480, style: 'doubleRing' },
  { delay: 6020, grand: true, style: 'chrysanthemum' },
  { delay: 6550, style: 'willow' },
  { delay: 7100, grand: true, style: 'willow' },
];

export function MapFireworksCanvas({
  triggerKey,
  mode = 'standard',
}: MapFireworksCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (triggerKey <= 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const parent = canvas.parentElement;
    const resize = () => {
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w, h };
    };

    let { w, h } = resize();
    const handleResize = () => {
      const size = resize();
      w = size.w;
      h = size.h;
    };
    window.addEventListener('resize', handleResize);

    const rockets: Rocket[] = [];
    const particles: Particle[] = [];
    const flashes: FlashGlow[] = [];

    const spawnBurst = (
      cx: number,
      cy: number,
      themeIndex: number,
      style: BurstStyle,
      isGrand = false
    ) => {
      const theme = FIREWORK_THEMES[themeIndex % FIREWORK_THEMES.length];
      const secondaryTheme = FIREWORK_THEMES[(themeIndex + 1) % FIREWORK_THEMES.length];

      // 1. 爆心瞬時氛圍閃光（模擬火藥引爆照亮夜空雲霧）
      flashes.push({
        x: cx,
        y: cy,
        radius: isGrand ? 150 : 95,
        alpha: isGrand ? 0.32 : 0.22,
        color: theme.main,
      });

      // 2. 根據煙火類型產生不同物理特性的星屑
      if (style === 'doubleRing') {
        const outerCount = isGrand ? 84 : 58;
        const innerCount = isGrand ? 42 : 28;

        // 外圈主色星芒
        for (let i = 0; i < outerCount; i++) {
          const angle = (Math.PI * 2 * i) / outerCount + (Math.random() - 0.5) * 0.08;
          const speed = (isGrand ? 5.6 : 4.2) + (Math.random() - 0.5) * 0.65;
          particles.push({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            alpha: 1,
            decay: 0.011 + Math.random() * 0.006,
            size: isGrand ? 2.1 : 1.7,
            coreColor: theme.core,
            trailColor: theme.main,
            emberColor: theme.ember,
            drag: 0.955,
            gravity: 0.045,
            twinkle: i % 4 === 0,
            twinklePhase: Math.random() * Math.PI * 2,
            trail: [],
          });
        }

        // 內圈副色星蕊
        for (let i = 0; i < innerCount; i++) {
          const angle = (Math.PI * 2 * i) / innerCount + (Math.random() - 0.5) * 0.12;
          const speed = (isGrand ? 2.9 : 2.1) + (Math.random() - 0.5) * 0.45;
          particles.push({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            alpha: 1,
            decay: 0.013 + Math.random() * 0.007,
            size: isGrand ? 1.8 : 1.5,
            coreColor: secondaryTheme.core,
            trailColor: secondaryTheme.main,
            emberColor: secondaryTheme.ember,
            drag: 0.95,
            gravity: 0.04,
            twinkle: true,
            twinklePhase: Math.random() * Math.PI * 2,
            trail: [],
          });
        }
        return;
      }

      if (style === 'willow') {
        // 柳垂煙火：長尾跡、高空氣阻力、緩慢垂落與閃爍餘燼
        const count = isGrand ? 92 : 62;
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.16;
          const speed = (isGrand ? 2.2 + Math.random() * 4.6 : 1.8 + Math.random() * 3.4);
          particles.push({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.4,
            alpha: 1,
            decay: isGrand ? 0.0075 + Math.random() * 0.0045 : 0.0095 + Math.random() * 0.005,
            size: isGrand ? 2.0 : 1.6,
            coreColor: '#FFF7E6',
            trailColor: '#FFBA84',
            emberColor: '#F05E1C',
            drag: 0.942,
            gravity: 0.052,
            twinkle: i % 3 === 0,
            twinklePhase: Math.random() * Math.PI * 2,
            trail: [],
          });
        }
        return;
      }

      // 經典菊花煙火（Chrysanthemum）：放射狀均勻展開＋細碎銀白閃星
      const count = isGrand ? 96 : 64;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.1;
        const speed = (isGrand ? 2.4 + Math.random() * 4.4 : 1.9 + Math.random() * 3.3);
        const useAccent = i % 6 === 0;
        const chosen = useAccent ? secondaryTheme : theme;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.25,
          alpha: 1,
          decay: isGrand ? 0.01 + Math.random() * 0.006 : 0.012 + Math.random() * 0.007,
          size: isGrand ? 1.6 + Math.random() * 1.1 : 1.3 + Math.random() * 0.9,
          coreColor: chosen.core,
          trailColor: chosen.main,
          emberColor: chosen.ember,
          drag: 0.956,
          gravity: 0.044,
          twinkle: i % 5 === 0,
          twinklePhase: Math.random() * Math.PI * 2,
          trail: [],
        });
      }
    };

    const launchRocket = (isGrand = false, style: BurstStyle = 'chrysanthemum') => {
      const xRatio = isGrand ? 0.32 + Math.random() * 0.36 : 0.16 + Math.random() * 0.68;
      const startX = w * xRatio;
      const targetY = h * (isGrand ? 0.2 + Math.random() * 0.13 : 0.17 + Math.random() * 0.33);
      const paletteIndex = Math.floor(Math.random() * FIREWORK_THEMES.length);
      rockets.push({
        x: startX,
        y: h + 10,
        targetY,
        vx: (Math.random() - 0.5) * 0.9,
        vy: -(isGrand ? 8.8 + Math.random() * 1.4 : 7.2 + Math.random() * 1.6),
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.12 + Math.random() * 0.08,
        paletteIndex,
        isGrand,
        style,
      });
    };

    const schedule = mode === 'finale' ? FINALE_SCHEDULE : STANDARD_SCHEDULE;
    const maxDurationMs = mode === 'finale' ? 10600 : 5800;

    const scheduleTimers: number[] = schedule.map(({ delay, grand, style }) =>
      window.setTimeout(
        () => launchRocket(Boolean(grand), style || 'chrysanthemum'),
        delay
      )
    );

    let rafId = 0;
    const startTime = performance.now();

    const render = (now: number) => {
      ctx.clearRect(0, 0, w, h);

      // 使用 lighter 混色模式讓火花交疊時呈現真實高溫白熱光感
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // 1. 爆心瞬時氛圍光暈
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.alpha -= 0.018;
        f.radius += 1.8;
        if (f.alpha <= 0) {
          flashes.splice(i, 1);
          continue;
        }
        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius);
        grad.addColorStop(0, `rgba(255, 244, 224, ${f.alpha})`);
        grad.addColorStop(0.45, `rgba(255, 186, 132, ${f.alpha * 0.45})`);
        grad.addColorStop(1, 'rgba(240, 94, 28, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. 升空火藥軌跡與微弱推進火花
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.wobblePhase += r.wobbleSpeed;
        r.x += r.vx + Math.sin(r.wobblePhase) * 0.35;
        r.y += r.vy;
        r.vy += 0.095;

        // 推進尾焰微粒
        if (Math.random() < 0.75) {
          particles.push({
            x: r.x + (Math.random() - 0.5) * 2,
            y: r.y + 3,
            vx: (Math.random() - 0.5) * 0.6,
            vy: 0.6 + Math.random() * 0.9,
            alpha: 0.65,
            decay: 0.045,
            size: 1.1,
            coreColor: '#FFF3D6',
            trailColor: '#FFBA84',
            emberColor: '#F05E1C',
            drag: 0.94,
            gravity: 0.03,
            trail: [],
          });
        }

        const rocketGrad = ctx.createRadialGradient(r.x, r.y, 0, r.x, r.y, r.isGrand ? 8 : 5.5);
        rocketGrad.addColorStop(0, 'rgba(255, 250, 235, 0.95)');
        rocketGrad.addColorStop(0.5, 'rgba(255, 186, 132, 0.5)');
        rocketGrad.addColorStop(1, 'rgba(240, 94, 28, 0)');
        ctx.fillStyle = rocketGrad;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.isGrand ? 8 : 5.5, 0, Math.PI * 2);
        ctx.fill();

        if (r.vy >= -0.9 || r.y <= r.targetY) {
          spawnBurst(r.x, r.y, r.paletteIndex, r.style, r.isGrand);
          rockets.splice(i, 1);
        }
      }

      // 3. 炸開星屑：依生命週期從「白熱核心 → 主色光暈 → 餘燼微光」自然演變
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.trail.push({ x: p.x, y: p.y });
        const maxTrailLen = p.gravity > 0.048 ? 11 : 8; // 柳垂煙火保留更長餘燼弧線
        if (p.trail.length > maxTrailLen) p.trail.shift();

        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        // 閃爍星屑（Strobe / Crackling）
        let renderAlpha = p.alpha;
        if (p.twinkle && p.alpha < 0.65) {
          p.twinklePhase = (p.twinklePhase || 0) + 0.45;
          renderAlpha *= 0.45 + 0.55 * Math.abs(Math.sin(p.twinklePhase));
        }

        // 漸層尾跡
        if (p.trail.length > 1) {
          const tailStart = p.trail[0];
          const lineGrad = ctx.createLinearGradient(tailStart.x, tailStart.y, p.x, p.y);
          lineGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
          lineGrad.addColorStop(0.55, p.alpha > 0.35 ? p.trailColor : p.emberColor);
          lineGrad.addColorStop(1, p.alpha > 0.6 ? p.coreColor : p.trailColor);

          ctx.beginPath();
          ctx.moveTo(tailStart.x, tailStart.y);
          for (let t = 1; t < p.trail.length; t++) {
            ctx.lineTo(p.trail[t].x, p.trail[t].y);
          }
          ctx.lineTo(p.x, p.y);
          ctx.strokeStyle = lineGrad;
          ctx.globalAlpha = Math.max(0, renderAlpha * 0.68);
          ctx.lineWidth = p.size * (p.alpha > 0.5 ? 1.15 : 0.85);
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        // 火星外暈 + 高溫核心點
        ctx.globalAlpha = Math.max(0, renderAlpha);
        const haloRadius = p.size * 2.4;
        const haloGrad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, haloRadius);
        haloGrad.addColorStop(0, p.alpha > 0.55 ? p.coreColor : p.trailColor);
        haloGrad.addColorStop(0.5, p.alpha > 0.3 ? p.trailColor : p.emberColor);
        haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.fillStyle = haloGrad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, haloRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      const elapsed = now - startTime;
      if (elapsed < maxDurationMs || rockets.length > 0 || particles.length > 0 || flashes.length > 0) {
        rafId = window.requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', handleResize);
      scheduleTimers.forEach((id) => window.clearTimeout(id));
      window.cancelAnimationFrame(rafId);
    };
  }, [triggerKey, mode]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 bottom-0 top-16 z-30"
    />
  );
}