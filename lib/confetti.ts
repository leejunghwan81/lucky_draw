/**
 * Lightweight Canvas fireworks + confetti celebration engine.
 * Runs for ~2.8-3.2 seconds across left, center, and right bursts and cleans up cleanly.
 */

interface Particle {
  kind: 'confetti' | 'spark';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  height: number;
  color: string;
  rotation: number;
  rotationSpeed: number;
  tilt: number;
  tiltSpeed: number;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  drag: number;
}

const FESTIVE_COLORS = [
  '#E02836', // Crimson Red
  '#FF4D5A', // Bright Holly Red
  '#F5C954', // Warm Gold
  '#FFE999', // Champagne Light
  '#1F9D55', // Pine Emerald
  '#38C172', // Holly Green
  '#FFFFFF', // Snow White
  '#FFF6DE', // Warm Ivory
];

export class FireworksController {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private particles: Particle[] = [];
  private rafId: number | null = null;
  private timeouts: number[] = [];
  private width = 0;
  private height = 0;
  private dpr = 1;
  private lastTimestamp = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('2D canvas context unavailable');
    }
    this.ctx = context;
    this.resize();
  }

  public resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  private randomColor(): string {
    return FESTIVE_COLORS[Math.floor(Math.random() * FESTIVE_COLORS.length)];
  }

  private spawnBurst(originX: number, originY: number, confettiCount: number, sparkCount: number): void {
    // Radial firework sparks
    for (let i = 0; i < sparkCount; i++) {
      const angle = (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.28;
      const speed = 150 + Math.random() * 340;
      this.particles.push({
        kind: 'spark',
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        size: 2.5 + Math.random() * 3.5,
        height: 0,
        color: i % 3 === 0 ? '#FFE999' : this.randomColor(),
        rotation: 0,
        rotationSpeed: 0,
        tilt: 0,
        tiltSpeed: 0,
        alpha: 1,
        life: 0,
        maxLife: 1.1 + Math.random() * 0.85,
        gravity: 240,
        drag: 0.96,
      });
    }

    // Tumbling festive confetti ribbons
    for (let i = 0; i < confettiCount; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.18;
      const speed = 220 + Math.random() * 520;
      this.particles.push({
        kind: 'confetti',
        x: originX + (Math.random() - 0.5) * 40,
        y: originY + (Math.random() - 0.5) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 110,
        size: 7 + Math.random() * 7,
        height: 4 + Math.random() * 5,
        color: this.randomColor(),
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 12,
        tilt: Math.random() * Math.PI,
        tiltSpeed: 4 + Math.random() * 7,
        alpha: 1,
        life: 0,
        maxLife: 2.1 + Math.random() * 1.0,
        gravity: 340 + Math.random() * 120,
        drag: 0.975,
      });
    }
  }

  public launch(): void {
    this.resize();
    this.clearTimers();

    const w = this.width;
    const h = this.height;

    // Immediate grand center burst
    this.spawnBurst(w * 0.5, h * 0.42, 70, 34);

    // Staggered left & right celebratory cannon bursts
    this.timeouts.push(
      window.setTimeout(() => {
        this.spawnBurst(w * 0.18, h * 0.52, 55, 28);
        this.spawnBurst(w * 0.82, h * 0.52, 55, 28);
        this.ensureRunning();
      }, 280)
    );

    // Second wave slightly higher
    this.timeouts.push(
      window.setTimeout(() => {
        this.spawnBurst(w * 0.34, h * 0.3, 45, 26);
        this.spawnBurst(w * 0.66, h * 0.3, 45, 26);
        this.ensureRunning();
      }, 650)
    );

    // Final golden shimmer crown
    this.timeouts.push(
      window.setTimeout(() => {
        this.spawnBurst(w * 0.5, h * 0.24, 48, 30);
        this.ensureRunning();
      }, 1050)
    );

    this.ensureRunning();
  }

  private ensureRunning(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  private tick = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTimestamp) / 1000));
    this.lastTimestamp = now;

    this.ctx.clearRect(0, 0, this.width, this.height);

    const alive: Particle[] = [];
    for (const p of this.particles) {
      p.life += dt;
      if (p.life >= p.maxLife) continue;

      const frameDrag = Math.pow(p.drag, dt * 60);
      p.vx *= frameDrag;
      p.vy = p.vy * frameDrag + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      const lifeRatio = p.life / p.maxLife;
      p.alpha = lifeRatio < 0.65 ? 1 : Math.max(0, 1 - (lifeRatio - 0.65) / 0.35);

      this.ctx.save();
      this.ctx.globalAlpha = p.alpha;

      if (p.kind === 'spark') {
        this.ctx.fillStyle = p.color;
        this.ctx.shadowColor = p.color;
        this.ctx.shadowBlur = 10;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.size * (1 - lifeRatio * 0.45), 0, Math.PI * 2);
        this.ctx.fill();
      } else {
        p.rotation += p.rotationSpeed * dt;
        p.tilt += p.tiltSpeed * dt;
        const scaleY = Math.cos(p.tilt);

        this.ctx.translate(p.x, p.y);
        this.ctx.rotate(p.rotation);
        this.ctx.scale(1, Math.abs(scaleY) < 0.15 ? 0.15 : scaleY);
        this.ctx.fillStyle = p.color;
        this.ctx.fillRect(-p.size / 2, -p.height / 2, p.size, p.height);
      }

      this.ctx.restore();
      alive.push(p);
    }

    this.particles = alive;

    if (this.particles.length > 0 || this.timeouts.length > 0) {
      this.rafId = window.requestAnimationFrame(this.tick);
    } else {
      this.ctx.clearRect(0, 0, this.width, this.height);
      this.rafId = null;
    }
  };

  private clearTimers(): void {
    for (const id of this.timeouts) {
      window.clearTimeout(id);
    }
    this.timeouts = [];
  }

  public dispose(): void {
    this.clearTimers();
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.particles = [];
    this.ctx.clearRect(0, 0, this.width, this.height);
  }
}
