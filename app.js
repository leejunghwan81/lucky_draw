/* ==========================================================================
   크리스마스 행운 추첨 - Standalone Vanilla JS (GitHub Pages Root Ready)
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_KEY = 'christmas_raffle_state_v1';
  const DEFAULT_TITLE = '크리스마스 행운 추첨';
  const DEFAULT_SUBTITLE = '';
  const DEFAULT_BG_ID = 'christmas-vintage';

  const DEFAULT_PARTICIPANTS = [
    '김민준', '이서연', '박도윤', '최지우', '정하준',
    '강서현', '조시우', '윤지민', '장주원', '임하은',
    '한지호', '오수아', '서준서', '신채원', '권예준',
    '황다은', '안건우', '송지아', '전유준', '홍수빈',
  ];

  const BACKGROUND_TEMPLATES = [
    {
      id: 'christmas-vintage',
      name: '클래식 그린',
      description: '짙은 녹색·하단 트리 일러스트',
      baseColor: '#0B2B1C',
      previewGradient: 'linear-gradient(135deg, #13442C 0%, #092115 100%)',
      imageSrc: './images/bg-classic-green.jpg',
      vignette:
        'radial-gradient(ellipse 64% 62% at 50% 54%, rgba(10, 42, 26, 0.72) 0%, rgba(10, 42, 26, 0.25) 68%, rgba(5, 22, 14, 0.35) 100%)',
      panelBg: 'linear-gradient(180deg, rgba(13, 48, 32, 0.92) 0%, rgba(9, 34, 22, 0.94) 100%)',
      panelRowBg: 'rgba(8, 34, 22, 0.65)',
      isClassicGreen: true,
    },
    {
      id: 'winter-navy',
      name: '미드나잇 네이비',
      description: '네이비·하단 눈꽃 트리 일러스트',
      baseColor: '#0B1A33',
      previewGradient: 'linear-gradient(135deg, #17345F 0%, #091529 100%)',
      imageSrc: './images/bg-midnight-navy.jpg',
      vignette:
        'radial-gradient(ellipse 64% 62% at 50% 54%, rgba(11, 26, 51, 0.70) 0%, rgba(11, 26, 51, 0.22) 68%, rgba(5, 12, 26, 0.38) 100%)',
      panelBg: 'linear-gradient(180deg, rgba(14, 32, 61, 0.92) 0%, rgba(9, 21, 42, 0.95) 100%)',
      panelRowBg: 'rgba(7, 17, 36, 0.65)',
      isClassicGreen: false,
    },
    {
      id: 'royal-burgundy',
      name: '로열 버건디',
      description: '와인빛 벨벳·골드 트리 포인트',
      baseColor: '#360B15',
      previewGradient: 'linear-gradient(135deg, #5C1526 0%, #26070F 100%)',
      imageSrc: './images/bg-burgundy-gala.jpg',
      vignette:
        'radial-gradient(ellipse 64% 62% at 50% 54%, rgba(54, 11, 21, 0.70) 0%, rgba(54, 11, 21, 0.24) 68%, rgba(28, 4, 10, 0.38) 100%)',
      panelBg: 'linear-gradient(180deg, rgba(64, 15, 27, 0.92) 0%, rgba(42, 9, 17, 0.95) 100%)',
      panelRowBg: 'rgba(34, 6, 13, 0.65)',
      isClassicGreen: false,
    },
    {
      id: 'champagne-gold',
      name: '골드 갈라',
      description: '차콜·샴페인 골드 보케 무대',
      baseColor: '#1A1511',
      previewGradient: 'linear-gradient(135deg, #3A2E21 0%, #14100C 100%)',
      imageSrc: './images/bg-gold-gala.jpg',
      vignette:
        'radial-gradient(ellipse 64% 62% at 50% 54%, rgba(26, 21, 17, 0.72) 0%, rgba(26, 21, 17, 0.24) 68%, rgba(12, 9, 6, 0.40) 100%)',
      panelBg: 'linear-gradient(180deg, rgba(38, 30, 23, 0.92) 0%, rgba(24, 19, 14, 0.95) 100%)',
      panelRowBg: 'rgba(18, 14, 10, 0.68)',
      isClassicGreen: false,
    },
    {
      id: 'simple-forest',
      name: '심플 딥그린',
      description: '일러스트 없는 깔끔한 단색 배경',
      baseColor: '#0B2B1C',
      previewGradient: 'radial-gradient(circle at 50% 35%, #164C32 0%, #092116 100%)',
      imageSrc: null,
      vignette:
        'radial-gradient(ellipse 75% 70% at 50% 30%, rgba(25, 86, 56, 0.48) 0%, rgba(11, 43, 28, 0.15) 60%, rgba(5, 22, 14, 0.55) 100%)',
      panelBg: 'linear-gradient(180deg, rgba(13, 48, 32, 0.94) 0%, rgba(9, 34, 22, 0.96) 100%)',
      panelRowBg: 'rgba(8, 34, 22, 0.65)',
      isClassicGreen: true,
    },
  ];

  function getTemplate(id) {
    return BACKGROUND_TEMPLATES.find((t) => t.id === id) || BACKGROUND_TEMPLATES[0];
  }

  /* ---------- Utilities: Text Cleaning & Unbiased Crypto RNG ---------- */
  function normalizeName(raw) {
    return String(raw)
      .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u180E]/g, '')
      .replace(/[\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\u115F\u1160\u3164\uFFA0]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function parseParticipants(raw) {
    const tokens = String(raw).split(/[\r\n,\t]+/);
    const names = [];
    const seen = new Set();
    const duplicates = new Set();

    for (const token of tokens) {
      const cleaned = normalizeName(token);
      if (!cleaned) continue;
      if (seen.has(cleaned)) {
        duplicates.add(cleaned);
      } else {
        seen.add(cleaned);
      }
      names.push(cleaned);
    }

    return { names, duplicates: Array.from(duplicates) };
  }

  function areListsEqual(a, b) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }

  function getSecureRandomInt(maxExclusive) {
    if (maxExclusive <= 1) return 0;
    const MAX_UINT32 = 0x100000000;
    const limit = Math.floor(MAX_UINT32 / maxExclusive) * maxExclusive;
    const buf = new Uint32Array(1);
    if (window.crypto && window.crypto.getRandomValues) {
      while (true) {
        window.crypto.getRandomValues(buf);
        if (buf[0] < limit) return buf[0] % maxExclusive;
      }
    }
    return Math.floor(Math.random() * maxExclusive);
  }

  function secureShuffle(items) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = getSecureRandomInt(i + 1);
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function dramaticSlotEase(t) {
    const inv = 1 - Math.max(0, Math.min(1, t));
    return 1 - (0.75 * Math.pow(inv, 3.5) + 0.25 * Math.pow(inv, 2.2));
  }

  function buildReelSequence(pool, length) {
    const safePool = pool.length > 0 ? pool : ['행운의 주인공'];
    const result = [];
    let deck = secureShuffle(safePool);
    let cursor = 0;
    for (let i = 0; i < length; i++) {
      if (cursor >= deck.length) {
        deck = secureShuffle(safePool);
        if (deck.length > 1 && result.length > 0 && deck[0] === result[result.length - 1]) {
          const swapIdx = 1 + getSecureRandomInt(deck.length - 1);
          const tmp = deck[0];
          deck[0] = deck[swapIdx];
          deck[swapIdx] = tmp;
        }
        cursor = 0;
      }
      result.push(deck[cursor++]);
    }
    return result;
  }

  /* ---------- Audio Engine (Web Audio API Drumroll + Fanfare) ---------- */
  class RaffleAudioEngine {
    constructor() {
      this.ctx = null;
      this.noiseBuffer = null;
      this.drumTimer = null;
      this.drumMasterGain = null;
      this.drumStartTime = 0;
      this.drumMode = 'idle';
      this.drumDurationMs = 5200;
      this.fanfareNodes = [];
      this.isEnabled = true;
    }

    setEnabled(enabled) {
      this.isEnabled = enabled;
      if (!enabled) this.stopAll();
    }

    unlock() {
      try {
        if (!this.ctx) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtx) return null;
          this.ctx = new AudioCtx();
        }
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        if (!this.noiseBuffer && this.ctx) {
          const len = this.ctx.sampleRate * 1.5;
          const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
          const data = buffer.getChannelData(0);
          for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
          this.noiseBuffer = buffer;
        }
        return this.ctx;
      } catch {
        return null;
      }
    }

    playSnareHit(time, intensity, accent) {
      if (!this.ctx || !this.noiseBuffer || !this.drumMasterGain) return;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(accent ? 2200 : 1850, time);
      filter.Q.setValueAtTime(accent ? 1.1 : 1.4, time);

      const nGain = this.ctx.createGain();
      const vol = Math.min(0.45, (accent ? 0.36 : 0.22) * intensity);
      nGain.gain.setValueAtTime(0.0001, time);
      nGain.gain.linearRampToValueAtTime(vol, time + 0.004);
      nGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.085);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.drumMasterGain);
      noise.start(time);
      noise.stop(time + 0.1);

      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(accent ? 210 : 185, time);
      osc.frequency.exponentialRampToValueAtTime(105, time + 0.055);

      const oGain = this.ctx.createGain();
      oGain.gain.setValueAtTime(0.0001, time);
      oGain.gain.linearRampToValueAtTime(vol * 0.42, time + 0.003);
      oGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.065);

      osc.connect(oGain);
      oGain.connect(this.drumMasterGain);
      osc.start(time);
      osc.stop(time + 0.075);
    }

    startDrumRoll(mode, durationMs) {
      this.stopDrumRoll();
      if (!this.isEnabled) return;
      const ctx = this.unlock();
      if (!ctx) return;

      this.drumMode = mode;
      this.drumDurationMs = durationMs || 5200;
      this.drumStartTime = performance.now();

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.68, ctx.currentTime);
      master.connect(ctx.destination);
      this.drumMasterGain = master;

      let hitCount = 0;
      const scheduleNext = () => {
        if (!this.isEnabled || !this.ctx || !this.drumMasterGain || this.drumMode === 'idle') return;
        const elapsed = performance.now() - this.drumStartTime;
        let progress = 0.4;
        let intervalMs = 68;
        let intensity = 0.52;

        if (this.drumMode === 'crescendo') {
          progress = Math.min(1, elapsed / Math.max(1000, this.drumDurationMs));
          intensity = 0.36 + 0.68 * Math.pow(progress, 1.35);
          intervalMs = Math.max(36, 76 - progress * 34);
        } else {
          intensity = 0.58 + Math.sin(elapsed / 320) * 0.08;
          intervalMs = 56;
        }

        const accent = hitCount % 4 === 0 || (this.drumMode === 'crescendo' && progress > 0.85);
        this.playSnareHit(this.ctx.currentTime + 0.005, intensity, accent);
        hitCount++;
        this.drumTimer = window.setTimeout(scheduleNext, intervalMs);
      };

      scheduleNext();
    }

    switchDrumToCrescendo(durationMs) {
      if (!this.isEnabled) return;
      if (this.drumMode === 'idle' || !this.drumMasterGain) {
        this.startDrumRoll('crescendo', durationMs || 3000);
        return;
      }
      this.drumMode = 'crescendo';
      this.drumDurationMs = durationMs || 3000;
      this.drumStartTime = performance.now();
    }

    playSlotTick(intensity) {
      if (!this.isEnabled) return;
      const ctx = this.unlock();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.025);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.09 * (intensity || 0.45), now + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.035);
    }

    stopDrumRoll() {
      this.drumMode = 'idle';
      if (this.drumTimer !== null) {
        window.clearTimeout(this.drumTimer);
        this.drumTimer = null;
      }
      if (this.drumMasterGain && this.ctx) {
        try {
          const g = this.drumMasterGain;
          const now = this.ctx.currentTime;
          g.gain.cancelScheduledValues(now);
          g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
          window.setTimeout(() => { try { g.disconnect(); } catch {} }, 120);
        } catch {}
        this.drumMasterGain = null;
      }
    }

    playBrassNote(freq, startOffset, duration, volume) {
      if (!this.ctx) return;
      const now = this.ctx.currentTime + startOffset;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 1.003, now);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(freq * 2.2, now);
      filter.frequency.linearRampToValueAtTime(freq * 4.5, now + 0.06);
      filter.frequency.exponentialRampToValueAtTime(freq * 1.9, now + duration);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(volume * 0.72, now + 0.16);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + duration + 0.05);
      osc2.stop(now + duration + 0.05);
      this.fanfareNodes.push(osc1, osc2, filter, gain);
    }

    playBellChime(freq, startOffset, duration, volume) {
      if (!this.ctx) return;
      const now = this.ctx.currentTime + startOffset;
      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      osc.type = 'sine';
      overtone.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      overtone.frequency.setValueAtTime(freq * 2, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      const og = this.ctx.createGain();
      og.gain.setValueAtTime(0.0001, now);
      og.gain.linearRampToValueAtTime(volume * 0.35, now + 0.006);
      og.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.55);

      osc.connect(gain);
      overtone.connect(og);
      gain.connect(this.ctx.destination);
      og.connect(this.ctx.destination);
      osc.start(now);
      overtone.start(now);
      osc.stop(now + duration + 0.04);
      overtone.stop(now + duration * 0.6 + 0.04);
      this.fanfareNodes.push(osc, overtone, gain, og);
    }

    playFanfare() {
      this.stopDrumRoll();
      this.stopFanfare();
      if (!this.isEnabled) return;
      const ctx = this.unlock();
      if (!ctx) return;

      if (this.noiseBuffer) {
        const crash = ctx.createBufferSource();
        crash.buffer = this.noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(4200, ctx.currentTime);
        const cg = ctx.createGain();
        cg.gain.setValueAtTime(0.0001, ctx.currentTime);
        cg.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 0.015);
        cg.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.15);
        crash.connect(hp);
        hp.connect(cg);
        cg.connect(ctx.destination);
        crash.start(ctx.currentTime);
        crash.stop(ctx.currentTime + 1.2);
        this.fanfareNodes.push(crash, hp, cg);
      }

      this.playBrassNote(523.25, 0.0, 0.22, 0.13);
      this.playBrassNote(659.25, 0.13, 0.22, 0.13);
      this.playBrassNote(783.99, 0.26, 0.24, 0.14);

      this.playBrassNote(261.63, 0.42, 1.85, 0.11);
      this.playBrassNote(523.25, 0.42, 1.75, 0.12);
      this.playBrassNote(659.25, 0.42, 1.75, 0.11);
      this.playBrassNote(783.99, 0.42, 1.75, 0.12);
      this.playBrassNote(1046.5, 0.42, 1.9, 0.14);

      this.playBellChime(1046.5, 0.44, 1.4, 0.09);
      this.playBellChime(1318.51, 0.56, 1.3, 0.08);
      this.playBellChime(1567.98, 0.68, 1.25, 0.08);
      this.playBellChime(2093.0, 0.82, 1.45, 0.07);
    }

    stopFanfare() {
      for (const node of this.fanfareNodes) {
        try {
          if (typeof node.stop === 'function') node.stop();
          node.disconnect();
        } catch {}
      }
      this.fanfareNodes = [];
    }

    stopAll() {
      this.stopDrumRoll();
      this.stopFanfare();
    }
  }

  /* ---------- Canvas Fireworks & Confetti ---------- */
  const FESTIVE_COLORS = [
    '#E02836', '#FF4D5A', '#F5C954', '#FFE999',
    '#1F9D55', '#38C172', '#FFFFFF', '#FFF6DE',
  ];

  class FireworksController {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.particles = [];
      this.rafId = null;
      this.timeouts = [];
      this.width = 0;
      this.height = 0;
      this.lastTimestamp = 0;
      this.resize();
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.canvas.style.width = this.width + 'px';
      this.canvas.style.height = this.height + 'px';
      if (this.ctx) this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    randomColor() {
      return FESTIVE_COLORS[Math.floor(Math.random() * FESTIVE_COLORS.length)];
    }

    spawnBurst(ox, oy, confettiCount, sparkCount) {
      for (let i = 0; i < sparkCount; i++) {
        const angle = (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.28;
        const speed = 150 + Math.random() * 340;
        this.particles.push({
          kind: 'spark',
          x: ox,
          y: oy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 60,
          size: 2.5 + Math.random() * 3.5,
          height: 0,
          color: i % 3 === 0 ? '#FFE999' : this.randomColor(),
          rotation: 0,
          rotationSpeed: 0,
          tilt: 0,
          tiltSpeed: 0,
          life: 0,
          maxLife: 1.1 + Math.random() * 0.85,
          gravity: 240,
          drag: 0.96,
        });
      }

      for (let i = 0; i < confettiCount; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.18;
        const speed = 220 + Math.random() * 520;
        this.particles.push({
          kind: 'confetti',
          x: ox + (Math.random() - 0.5) * 40,
          y: oy + (Math.random() - 0.5) * 20,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 110,
          size: 7 + Math.random() * 7,
          height: 4 + Math.random() * 5,
          color: this.randomColor(),
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 12,
          tilt: Math.random() * Math.PI,
          tiltSpeed: 4 + Math.random() * 7,
          life: 0,
          maxLife: 2.1 + Math.random() * 1.0,
          gravity: 340 + Math.random() * 120,
          drag: 0.975,
        });
      }
    }

    launch() {
      if (!this.ctx) return;
      this.resize();
      this.timeouts.forEach((id) => window.clearTimeout(id));
      this.timeouts = [];

      const w = this.width;
      const h = this.height;
      this.spawnBurst(w * 0.5, h * 0.42, 70, 34);
      this.timeouts.push(window.setTimeout(() => {
        this.spawnBurst(w * 0.18, h * 0.52, 55, 28);
        this.spawnBurst(w * 0.82, h * 0.52, 55, 28);
        this.ensureRunning();
      }, 280));
      this.timeouts.push(window.setTimeout(() => {
        this.spawnBurst(w * 0.34, h * 0.3, 45, 26);
        this.spawnBurst(w * 0.66, h * 0.3, 45, 26);
        this.ensureRunning();
      }, 650));
      this.timeouts.push(window.setTimeout(() => {
        this.spawnBurst(w * 0.5, h * 0.24, 48, 30);
        this.ensureRunning();
      }, 1050));
      this.ensureRunning();
    }

    ensureRunning() {
      if (this.rafId !== null) return;
      this.lastTimestamp = performance.now();
      this.rafId = window.requestAnimationFrame((now) => this.tick(now));
    }

    tick(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTimestamp) / 1000));
      this.lastTimestamp = now;
      this.ctx.clearRect(0, 0, this.width, this.height);

      const alive = [];
      for (const p of this.particles) {
        p.life += dt;
        if (p.life >= p.maxLife) continue;
        const drag = Math.pow(p.drag, dt * 60);
        p.vx *= drag;
        p.vy = p.vy * drag + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const ratio = p.life / p.maxLife;
        const alpha = ratio < 0.65 ? 1 : Math.max(0, 1 - (ratio - 0.65) / 0.35);

        this.ctx.save();
        this.ctx.globalAlpha = alpha;
        if (p.kind === 'spark') {
          this.ctx.fillStyle = p.color;
          this.ctx.shadowColor = p.color;
          this.ctx.shadowBlur = 10;
          this.ctx.beginPath();
          this.ctx.arc(p.x, p.y, p.size * (1 - ratio * 0.45), 0, Math.PI * 2);
          this.ctx.fill();
        } else {
          p.rotation += p.rotationSpeed * dt;
          p.tilt += p.tiltSpeed * dt;
          const sy = Math.cos(p.tilt);
          this.ctx.translate(p.x, p.y);
          this.ctx.rotate(p.rotation);
          this.ctx.scale(1, Math.abs(sy) < 0.15 ? 0.15 : sy);
          this.ctx.fillStyle = p.color;
          this.ctx.fillRect(-p.size / 2, -p.height / 2, p.size, p.height);
        }
        this.ctx.restore();
        alive.push(p);
      }
      this.particles = alive;

      if (this.particles.length > 0 || this.timeouts.length > 0) {
        this.rafId = window.requestAnimationFrame((n) => this.tick(n));
      } else {
        this.ctx.clearRect(0, 0, this.width, this.height);
        this.rafId = null;
      }
    }
  }

  /* ---------- Storage ---------- */
  function createDefaultState() {
    return {
      title: DEFAULT_TITLE,
      subtitle: DEFAULT_SUBTITLE,
      participants: DEFAULT_PARTICIPANTS.slice(),
      backgroundTemplate: DEFAULT_BG_ID,
      manualStop: false,
      confettiEnabled: true,
      soundEnabled: true,
      winners: [],
      lastWinner: null,
    };
  }

  function loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { state: createDefaultState(), failed: false };
      const p = JSON.parse(raw);
      const unique = [];
      const seen = new Set();
      const rawList = Array.isArray(p.participants) ? p.participants : DEFAULT_PARTICIPANTS;
      for (const item of rawList) {
        const cleaned = normalizeName(item);
        if (cleaned && !seen.has(cleaned)) {
          seen.add(cleaned);
          unique.push(cleaned);
        }
      }
      const participants = unique.length > 0 ? unique : DEFAULT_PARTICIPANTS.slice();
      const pSet = new Set(participants);
      const winners = [];
      const seenW = new Set();
      if (Array.isArray(p.winners)) {
        for (const w of p.winners) {
          if (w && typeof w.name === 'string' && pSet.has(w.name) && !seenW.has(w.name)) {
            seenW.add(w.name);
            winners.push({
              order: winners.length + 1,
              name: w.name,
              drawnAt: typeof w.drawnAt === 'string' ? w.drawnAt : new Date().toISOString(),
            });
          }
        }
      }
      return {
        state: {
          title: typeof p.title === 'string' && p.title.trim() ? p.title.trim() : DEFAULT_TITLE,
          subtitle: typeof p.subtitle === 'string' ? p.subtitle.trim() : '',
          participants,
          backgroundTemplate: getTemplate(p.backgroundTemplate).id,
          manualStop: Boolean(p.manualStop),
          confettiEnabled: typeof p.confettiEnabled === 'boolean' ? p.confettiEnabled : true,
          soundEnabled: typeof p.soundEnabled === 'boolean' ? p.soundEnabled : true,
          winners,
          lastWinner: winners.length > 0 ? winners[winners.length - 1].name : null,
        },
        failed: false,
      };
    } catch {
      return { state: createDefaultState(), failed: true };
    }
  }

  function saveState(st) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
      return true;
    } catch {
      return false;
    }
  }

  /* ---------- DOM References ---------- */
  const el = {
    appRoot: document.getElementById('appRoot'),
    bgLayer: document.getElementById('bgLayer'),
    bgImage: document.getElementById('bgImage'),
    bgVignette: document.getElementById('bgVignette'),
    fireworksCanvas: document.getElementById('fireworksCanvas'),
    mainSubtitle: document.getElementById('mainSubtitle'),
    mainTitle: document.getElementById('mainTitle'),
    openSettingsBtn: document.getElementById('openSettingsBtn'),
    slotBezel: document.getElementById('slotBezel'),
    marqueeBulbs: document.getElementById('marqueeBulbs'),
    slotWindow: document.getElementById('slotWindow'),
    slotCenterBand: document.getElementById('slotCenterBand'),
    slotTrack: document.getElementById('slotTrack'),
    slotSettled: document.getElementById('slotSettled'),
    slotPrevRow: document.getElementById('slotPrevRow'),
    slotCenterRow: document.getElementById('slotCenterRow'),
    slotNextRow: document.getElementById('slotNextRow'),
    totalCount: document.getElementById('totalCount'),
    remainingCount: document.getElementById('remainingCount'),
    drawActionBtn: document.getElementById('drawActionBtn'),
    drawBtnIcon: document.getElementById('drawBtnIcon'),
    drawBtnLabel: document.getElementById('drawBtnLabel'),
    winnerPanel: document.getElementById('winnerPanel'),
    winnerCount: document.getElementById('winnerCount'),
    winnerScroll: document.getElementById('winnerScroll'),
    winnerEmpty: document.getElementById('winnerEmpty'),
    giftFrame: document.getElementById('giftFrame'),
    giftImage: document.getElementById('giftImage'),
    giftFallback: document.getElementById('giftFallback'),
    winnerList: document.getElementById('winnerList'),
    openResetBtn: document.getElementById('openResetBtn'),
    // Settings Modal
    settingsModal: document.getElementById('settingsModal'),
    settingsForm: document.getElementById('settingsForm'),
    closeSettingsBtn: document.getElementById('closeSettingsBtn'),
    cancelSettingsBtn: document.getElementById('cancelSettingsBtn'),
    saveSettingsBtn: document.getElementById('saveSettingsBtn'),
    subtitleInput: document.getElementById('subtitleInput'),
    titleInput: document.getElementById('titleInput'),
    templateGrid: document.getElementById('templateGrid'),
    participantsInput: document.getElementById('participantsInput'),
    validCountLabel: document.getElementById('validCountLabel'),
    emptyListError: document.getElementById('emptyListError'),
    duplicateError: document.getElementById('duplicateError'),
    duplicateNamesText: document.getElementById('duplicateNamesText'),
    resetNoticeBox: document.getElementById('resetNoticeBox'),
    toggleManualStop: document.getElementById('toggleManualStop'),
    manualModeDesc: document.getElementById('manualModeDesc'),
    toggleConfetti: document.getElementById('toggleConfetti'),
    toggleSound: document.getElementById('toggleSound'),
    // Reset Modal
    resetModal: document.getElementById('resetModal'),
    closeResetBtn: document.getElementById('closeResetBtn'),
    cancelResetBtn: document.getElementById('cancelResetBtn'),
    confirmResetBtn: document.getElementById('confirmResetBtn'),
  };

  /* ---------- Application State ---------- */
  const loaded = loadState();
  let state = loaded.state;
  let storageFailed = loaded.failed;
  let phase = 'idle'; // 'idle' | 'auto_spinning' | 'manual_spinning' | 'manual_decelerating'
  let actionLocked = false;
  let settingsOpen = false;
  let settingsDirty = false;
  let rowHeight = 112;
  let settledNeighbors = { prev: '', next: '' };
  let rafId = null;
  let manualState = null;
  let currentReelItems = [];
  let lastTickIdx = -1;
  let prevWinnerCount = state.winners.length;

  // Draft values inside Settings modal
  let draftBgId = state.backgroundTemplate;
  let draftManual = state.manualStop;
  let draftConfetti = state.confettiEnabled;
  let draftSound = state.soundEnabled;

  const audio = new RaffleAudioEngine();
  audio.setEnabled(state.soundEnabled);
  const fireworks = new FireworksController(el.fireworksCanvas);

  /* ---------- Marquee Bulbs Generation (32 evenly spaced alternating bulbs) ---------- */
  function initMarqueeBulbs() {
    const frag = document.createDocumentFragment();
    let idx = 0;
    const tbCount = 12;
    const sideCount = 4;

    const addBulb = (isOdd, styleObj) => {
      const span = document.createElement('span');
      span.className = 'marquee-bulb ' + (isOdd ? 'marquee-bulb-odd' : 'marquee-bulb-even');
      Object.assign(span.style, styleObj);
      frag.appendChild(span);
    };

    for (let i = 0; i < tbCount; i++) {
      addBulb(idx++ % 2 === 0, { top: '10px', left: (5 + (90 * i) / (tbCount - 1)) + '%', transform: 'translate(-50%, -50%)' });
    }
    for (let i = 1; i <= sideCount; i++) {
      addBulb(idx++ % 2 === 0, { top: (100 * i) / (sideCount + 1) + '%', right: '10px', transform: 'translate(50%, -50%)' });
    }
    for (let i = tbCount - 1; i >= 0; i--) {
      addBulb(idx++ % 2 === 0, { bottom: '10px', left: (5 + (90 * i) / (tbCount - 1)) + '%', transform: 'translate(-50%, 50%)' });
    }
    for (let i = sideCount; i >= 1; i--) {
      addBulb(idx++ % 2 === 0, { top: (100 * i) / (sideCount + 1) + '%', left: '10px', transform: 'translate(-50%, -50%)' });
    }

    el.marqueeBulbs.appendChild(frag);
  }

  /* ---------- Responsive Row Height ---------- */
  function updateSlotGeometry() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w < 640) rowHeight = 84;
    else if (w < 1024) rowHeight = 98;
    else if (h < 760) rowHeight = 94;
    else rowHeight = 114;

    el.slotWindow.style.height = rowHeight * 3 + 'px';
    el.slotCenterBand.style.top = rowHeight + 'px';
    el.slotCenterBand.style.height = rowHeight + 'px';
    el.slotPrevRow.style.height = rowHeight + 'px';
    el.slotCenterRow.style.height = rowHeight + 'px';
    el.slotNextRow.style.height = rowHeight + 'px';
  }

  function nameFontSize(text, isCenter) {
    const len = text.length;
    const w = window.innerWidth;
    if (!isCenter) {
      if (len > 12) return w < 640 ? '1.1rem' : '1.4rem';
      if (len > 8) return w < 640 ? '1.25rem' : '1.75rem';
      return w < 640 ? '1.45rem' : '2.1rem';
    }
    if (len > 14) return w < 640 ? '1.5rem' : '2.25rem';
    if (len > 10) return w < 640 ? '1.85rem' : '2.75rem';
    if (len > 6) return w < 640 ? '2.2rem' : '3.4rem';
    return w < 640 ? '2.85rem' : '4.2rem';
  }

  /* ---------- Helpers ---------- */
  function getRemaining() {
    const won = new Set(state.winners.map((w) => w.name));
    return state.participants.filter((name) => !won.has(name));
  }

  function applyTrackOffset(centerIdxFloat) {
    const y = rowHeight - centerIdxFloat * rowHeight;
    el.slotTrack.style.transform = `translate3d(0, ${y}px, 0)`;
  }

  function populateReelTrack(items) {
    currentReelItems = items;
    const frag = document.createDocumentFragment();
    for (const name of items) {
      const row = document.createElement('div');
      row.className = 'slot-row';
      row.style.height = rowHeight + 'px';
      const span = document.createElement('span');
      span.className = 'slot-name';
      span.style.fontSize = nameFontSize(name, true);
      span.textContent = name;
      row.appendChild(span);
      frag.appendChild(row);
    }
    el.slotTrack.innerHTML = '';
    el.slotTrack.appendChild(frag);
  }

  function renderSettledSlot(animatePop) {
    el.slotTrack.hidden = true;
    el.slotSettled.hidden = false;
    el.slotPrevRow.innerHTML = '';
    el.slotCenterRow.innerHTML = '';
    el.slotNextRow.innerHTML = '';

    if (!state.lastWinner) {
      const ph = document.createElement('span');
      ph.className = 'slot-placeholder';
      ph.textContent = '???';
      el.slotCenterRow.appendChild(ph);
      return;
    }

    let prev = settledNeighbors.prev;
    let next = settledNeighbors.next;
    if ((!prev && !next) && state.participants.length > 1) {
      const idx = state.participants.indexOf(state.lastWinner);
      if (idx !== -1) {
        prev = state.participants[(idx - 1 + state.participants.length) % state.participants.length];
        next = state.participants[(idx + 1) % state.participants.length];
      }
    }

    if (prev) {
      const pSpan = document.createElement('span');
      pSpan.className = 'slot-name slot-name-side';
      pSpan.style.fontSize = nameFontSize(prev, false);
      pSpan.textContent = prev;
      el.slotPrevRow.appendChild(pSpan);
    }

    const cSpan = document.createElement('span');
    cSpan.className = 'slot-name slot-name-center' + (animatePop ? ' winner-pop' : '');
    cSpan.style.fontSize = nameFontSize(state.lastWinner, true);
    cSpan.textContent = state.lastWinner;
    el.slotCenterRow.appendChild(cSpan);

    if (next) {
      const nSpan = document.createElement('span');
      nSpan.className = 'slot-name slot-name-side';
      nSpan.style.fontSize = nameFontSize(next, false);
      nSpan.textContent = next;
      el.slotNextRow.appendChild(nSpan);
    }
  }

  const ICONS = {
    play: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg>',
    stop: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/></svg>',
    done: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>',
  };

  function renderUI(animatePop) {
    const tpl = getTemplate(state.backgroundTemplate);
    el.appRoot.style.backgroundColor = tpl.baseColor;
    el.bgLayer.style.background = tpl.previewGradient;
    el.bgVignette.style.background = tpl.vignette;

    if (tpl.imageSrc) {
      if (el.bgImage.getAttribute('src') !== tpl.imageSrc) {
        el.bgImage.setAttribute('src', tpl.imageSrc);
      }
      el.bgImage.style.display = 'block';
    } else {
      el.bgImage.style.display = 'none';
    }

    el.winnerPanel.style.background = tpl.panelBg;
    el.giftFrame.className = 'gift-frame ' + (tpl.isClassicGreen ? 'gift-mask' : 'gift-framed');

    if (state.subtitle) {
      el.mainSubtitle.textContent = state.subtitle;
      el.mainSubtitle.hidden = false;
    } else {
      el.mainSubtitle.textContent = '';
      el.mainSubtitle.hidden = true;
    }
    el.mainTitle.textContent = state.title;
    document.title = state.title;

    const remaining = getRemaining();
    const isCompleted = state.participants.length > 0 && remaining.length === 0;
    const isDrawing = phase !== 'idle';

    el.totalCount.textContent = state.participants.length + '명';
    el.remainingCount.textContent = remaining.length + '명';
    el.remainingCount.classList.toggle('is-done', isCompleted);

    el.slotBezel.classList.toggle('is-spinning', isDrawing);
    el.openSettingsBtn.disabled = isDrawing;
    el.openResetBtn.disabled = isDrawing || state.winners.length === 0;

    // Button state & label
    let label = '추첨 시작';
    let disabled = false;
    let isStop = false;
    let iconHtml = ICONS.play;

    if (isCompleted) {
      label = '추첨 완료';
      disabled = true;
      iconHtml = ICONS.done;
    } else if (phase === 'auto_spinning' || phase === 'manual_decelerating') {
      label = '추첨 중...';
      disabled = true;
      iconHtml = '';
    } else if (phase === 'manual_spinning') {
      label = '추첨';
      isStop = true;
      iconHtml = ICONS.stop;
    } else if (state.manualStop) {
      label = state.winners.length === 0 ? '회전 시작' : '다음 회전 시작';
    } else {
      label = state.winners.length === 0 ? '추첨 시작' : '다음 추첨';
    }

    el.drawActionBtn.className = (isStop ? 'btn-crimson' : 'btn-gold') + ' draw-btn';
    el.drawActionBtn.disabled = disabled;
    el.drawBtnIcon.innerHTML = iconHtml;
    el.drawBtnLabel.textContent = label;

    // Winner panel
    el.winnerCount.textContent = state.winners.length + '명';
    if (state.winners.length === 0) {
      el.winnerEmpty.hidden = false;
      el.winnerList.hidden = true;
      el.winnerList.innerHTML = '';
    } else {
      el.winnerEmpty.hidden = true;
      el.winnerList.hidden = false;
      const frag = document.createDocumentFragment();
      state.winners.forEach((w, idx) => {
        const isLatest = idx === state.winners.length - 1;
        const li = document.createElement('li');
        li.className = 'winner-item' + (isLatest ? ' is-latest' : '');
        if (!isLatest) li.style.backgroundColor = tpl.panelRowBg;

        const order = document.createElement('span');
        order.className = 'winner-order';
        order.textContent = String(w.order);

        const name = document.createElement('span');
        name.className = 'winner-name';
        name.textContent = w.name;

        li.appendChild(order);
        li.appendChild(name);
        frag.appendChild(li);
      });
      el.winnerList.innerHTML = '';
      el.winnerList.appendChild(frag);

      if (state.winners.length > prevWinnerCount) {
        el.winnerScroll.scrollTo({ top: el.winnerScroll.scrollHeight, behavior: 'smooth' });
      }
    }
    prevWinnerCount = state.winners.length;

    if (!isDrawing) renderSettledSlot(Boolean(animatePop));
  }

  function persist() {
    storageFailed = !saveState(state);
  }

  /* ---------- Slot Spin Animations ---------- */
  function stopRaf() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function finalizeWinner(winnerName) {
    if (!state.winners.some((w) => w.name === winnerName)) {
      state.winners.push({
        order: state.winners.length + 1,
        name: winnerName,
        drawnAt: new Date().toISOString(),
      });
      state.lastWinner = winnerName;
      persist();
    }
    phase = 'idle';
    actionLocked = false;
    renderUI(true);

    if (state.soundEnabled) audio.playFanfare();
    else audio.stopDrumRoll();

    if (state.confettiEnabled) fireworks.launch();
  }

  function startAutoDraw() {
    const remaining = getRemaining();
    if (remaining.length === 0) return;

    actionLocked = true;
    phase = 'auto_spinning';
    renderUI(false);

    if (state.soundEnabled) audio.startDrumRoll('crescendo', 5200);

    const winner = remaining[getSecureRandomInt(remaining.length)];
    const pool = remaining.length >= 6 ? remaining : state.participants.length >= 2 ? state.participants : remaining;
    const startIdx = 2;
    const travel = 50;
    const targetIdx = startIdx + travel;
    const strip = buildReelSequence(pool, targetIdx + 5);
    strip[targetIdx] = winner;

    if (pool.length > 1) {
      if (strip[targetIdx - 1] === winner) strip[targetIdx - 1] = pool.find((n) => n !== winner) || winner;
      if (strip[targetIdx + 1] === winner) {
        const others = pool.filter((n) => n !== winner);
        strip[targetIdx + 1] = others[getSecureRandomInt(others.length)];
      }
    }

    el.slotSettled.hidden = true;
    el.slotTrack.hidden = false;
    populateReelTrack(strip);
    applyTrackOffset(startIdx);
    lastTickIdx = startIdx;

    const duration = 5200;
    const t0 = performance.now();

    const step = (now) => {
      const t = Math.min(1, (now - t0) / duration);
      const curIdx = startIdx + travel * dramaticSlotEase(t);
      applyTrackOffset(curIdx);

      const rounded = Math.floor(curIdx + 0.5);
      if (rounded !== lastTickIdx) {
        lastTickIdx = rounded;
        if (t > 0.45 && state.soundEnabled) audio.playSlotTick(0.45);
      }

      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        rafId = null;
        settledNeighbors = { prev: strip[targetIdx - 1] || '', next: strip[targetIdx + 1] || '' };
        finalizeWinner(winner);
      }
    };
    rafId = window.requestAnimationFrame(step);
  }

  function startManualSpin() {
    const remaining = getRemaining();
    if (remaining.length === 0) return;

    phase = 'manual_spinning';
    renderUI(false);
    if (state.soundEnabled) audio.startDrumRoll('sustain');

    const pool = remaining.length >= 6 ? remaining : state.participants.length >= 2 ? state.participants : remaining;
    const loopLen = Math.max(pool.length, 16);
    const loopItems = buildReelSequence(pool, loopLen);
    const extended = loopItems.concat(loopItems.slice(0, 6));

    el.slotSettled.hidden = true;
    el.slotTrack.hidden = false;
    populateReelTrack(extended);

    manualState = { pool: loopItems, offset: 1, lastTime: performance.now(), speed: 13.5 };
    const step = (now) => {
      if (!manualState) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - manualState.lastTime) / 1000));
      manualState.lastTime = now;
      manualState.offset += manualState.speed * dt;
      while (manualState.offset >= 1 + manualState.pool.length) {
        manualState.offset -= manualState.pool.length;
      }
      applyTrackOffset(manualState.offset);
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
  }

  function stopManualDraw() {
    const remaining = getRemaining();
    if (remaining.length === 0) return;

    stopRaf();
    actionLocked = true;
    phase = 'manual_decelerating';
    renderUI(false);
    if (state.soundEnabled) audio.switchDrumToCrescendo(3000);

    const winner = remaining[getSecureRandomInt(remaining.length)];
    const pool = remaining.length >= 6 ? remaining : state.participants.length >= 2 ? state.participants : remaining;
    const curPos = manualState ? manualState.offset : 2;
    manualState = null;

    const baseIdx = Math.floor(curPos);
    const frac = curPos - baseIdx;
    const startIdx = 2;
    const travel = 24;
    const targetIdx = startIdx + travel;
    const strip = buildReelSequence(pool, targetIdx + 5);

    for (let k = -2; k <= 2; k++) {
      const s = baseIdx + k;
      const d = startIdx + k;
      if (s >= 0 && s < currentReelItems.length && d >= 0 && d < strip.length) {
        strip[d] = currentReelItems[s];
      }
    }

    strip[targetIdx] = winner;
    if (pool.length > 1) {
      if (strip[targetIdx - 1] === winner) strip[targetIdx - 1] = pool.find((n) => n !== winner) || winner;
      if (strip[targetIdx + 1] === winner) {
        const others = pool.filter((n) => n !== winner);
        strip[targetIdx + 1] = others[getSecureRandomInt(others.length)];
      }
    }

    populateReelTrack(strip);
    const startPos = startIdx + frac;
    const distance = targetIdx - startPos;
    applyTrackOffset(startPos);
    lastTickIdx = Math.floor(startPos + 0.5);

    const duration = 3000;
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / duration);
      const curIdx = startPos + distance * dramaticSlotEase(t);
      applyTrackOffset(curIdx);

      const rounded = Math.floor(curIdx + 0.5);
      if (rounded !== lastTickIdx) {
        lastTickIdx = rounded;
        if (t > 0.25 && state.soundEnabled) audio.playSlotTick(0.45);
      }

      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        rafId = null;
        settledNeighbors = { prev: strip[targetIdx - 1] || '', next: strip[targetIdx + 1] || '' };
        finalizeWinner(winner);
      }
    };
    rafId = window.requestAnimationFrame(step);
  }

  /* ---------- Settings Modal ---------- */
  function renderTemplateGrid() {
    el.templateGrid.innerHTML = '';
    for (const tpl of BACKGROUND_TEMPLATES) {
      const selected = draftBgId === tpl.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'template-card' + (selected ? ' is-selected' : '');
      btn.setAttribute('aria-pressed', String(selected));

      const thumb = document.createElement('div');
      thumb.className = 'template-thumb';
      thumb.style.background = tpl.previewGradient;
      if (tpl.imageSrc) {
        const img = document.createElement('img');
        img.src = tpl.imageSrc;
        img.alt = '';
        img.setAttribute('aria-hidden', 'true');
        thumb.appendChild(img);
      }
      if (selected) {
        const check = document.createElement('span');
        check.className = 'template-check';
        check.textContent = '✓';
        thumb.appendChild(check);
      }

      const meta = document.createElement('div');
      meta.className = 'template-meta';
      const name = document.createElement('p');
      name.className = 'template-name';
      name.textContent = tpl.name;
      const desc = document.createElement('p');
      desc.className = 'template-desc';
      desc.textContent = tpl.description;
      meta.appendChild(name);
      meta.appendChild(desc);

      btn.appendChild(thumb);
      btn.appendChild(meta);
      btn.addEventListener('click', () => {
        draftBgId = tpl.id;
        renderTemplateGrid();
        validateSettingsDraft();
      });
      el.templateGrid.appendChild(btn);
    }
  }

  function syncToggleUI() {
    el.toggleManualStop.setAttribute('aria-checked', String(draftManual));
    el.manualModeDesc.textContent = draftManual
      ? '수동: 버튼을 누를 때까지 무제한 회전'
      : '자동: 약 5.2초 후 자동으로 확정';
    el.toggleConfetti.setAttribute('aria-checked', String(draftConfetti));
    el.toggleSound.setAttribute('aria-checked', String(draftSound));
  }

  function validateSettingsDraft() {
    const parsed = parseParticipants(el.participantsInput.value);
    const hasDuplicates = parsed.duplicates.length > 0;
    const isEmpty = parsed.names.length === 0;
    const listChanged = !areListsEqual(parsed.names, state.participants);
    const canSave = !hasDuplicates && !isEmpty;

    el.validCountLabel.textContent = '유효 인원 ' + parsed.names.length + '명';
    el.participantsInput.classList.toggle('is-invalid', hasDuplicates || isEmpty);
    el.emptyListError.hidden = !isEmpty;
    el.duplicateError.hidden = !hasDuplicates;
    if (hasDuplicates) {
      const shown = parsed.duplicates.slice(0, 6).join(', ');
      const extra = parsed.duplicates.length > 6 ? ' 외 ' + (parsed.duplicates.length - 6) + '명' : '';
      el.duplicateNamesText.textContent = '중복된 이름이 있습니다: ' + shown + extra;
    }
    el.resetNoticeBox.hidden = !(state.winners.length > 0 && listChanged && canSave);
    el.saveSettingsBtn.disabled = !canSave;

    settingsDirty =
      settingsOpen &&
      (el.titleInput.value.trim() !== state.title ||
        el.subtitleInput.value.trim() !== state.subtitle ||
        listChanged ||
        el.participantsInput.value !== state.participants.join('\n') ||
        draftBgId !== state.backgroundTemplate ||
        draftManual !== state.manualStop ||
        draftConfetti !== state.confettiEnabled ||
        draftSound !== state.soundEnabled);

    return { parsed, listChanged, canSave };
  }

  function openSettings() {
    if (phase !== 'idle') return;
    settingsOpen = true;
    el.subtitleInput.value = state.subtitle;
    el.titleInput.value = state.title;
    el.participantsInput.value = state.participants.join('\n');
    draftBgId = state.backgroundTemplate;
    draftManual = state.manualStop;
    draftConfetti = state.confettiEnabled;
    draftSound = state.soundEnabled;
    renderTemplateGrid();
    syncToggleUI();
    validateSettingsDraft();
    el.settingsModal.hidden = false;
  }

  function closeSettings() {
    settingsOpen = false;
    settingsDirty = false;
    el.settingsModal.hidden = true;
  }

  /* ---------- Event Wiring ---------- */
  el.drawActionBtn.addEventListener('click', () => {
    if (actionLocked) return;
    if (phase === 'manual_spinning') {
      stopManualDraw();
      return;
    }
    if (phase !== 'idle' || getRemaining().length === 0) return;
    audio.unlock();
    if (state.manualStop) startManualSpin();
    else startAutoDraw();
  });

  el.openSettingsBtn.addEventListener('click', openSettings);
  el.closeSettingsBtn.addEventListener('click', closeSettings);
  el.cancelSettingsBtn.addEventListener('click', closeSettings);
  el.settingsModal.addEventListener('click', (e) => {
    if (e.target === el.settingsModal) closeSettings();
  });

  el.subtitleInput.addEventListener('input', validateSettingsDraft);
  el.titleInput.addEventListener('input', validateSettingsDraft);
  el.participantsInput.addEventListener('input', validateSettingsDraft);

  el.toggleManualStop.addEventListener('click', () => {
    draftManual = !draftManual;
    syncToggleUI();
    validateSettingsDraft();
  });
  el.toggleConfetti.addEventListener('click', () => {
    draftConfetti = !draftConfetti;
    syncToggleUI();
    validateSettingsDraft();
  });
  el.toggleSound.addEventListener('click', () => {
    draftSound = !draftSound;
    syncToggleUI();
    validateSettingsDraft();
  });

  el.settingsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const { parsed, listChanged, canSave } = validateSettingsDraft();
    if (!canSave) return;

    state.subtitle = el.subtitleInput.value.trim();
    state.title = el.titleInput.value.trim() || DEFAULT_TITLE;
    state.participants = parsed.names;
    state.backgroundTemplate = draftBgId;
    state.manualStop = draftManual;
    state.confettiEnabled = draftConfetti;
    state.soundEnabled = draftSound;
    audio.setEnabled(state.soundEnabled);

    if (listChanged) {
      state.winners = [];
      state.lastWinner = null;
      settledNeighbors = { prev: '', next: '' };
    }

    persist();
    closeSettings();
    renderUI(false);
  });

  // Reset modal
  el.openResetBtn.addEventListener('click', () => {
    if (phase !== 'idle' || state.winners.length === 0) return;
    el.resetModal.hidden = false;
  });
  const closeReset = () => { el.resetModal.hidden = true; };
  el.closeResetBtn.addEventListener('click', closeReset);
  el.cancelResetBtn.addEventListener('click', closeReset);
  el.resetModal.addEventListener('click', (e) => {
    if (e.target === el.resetModal) closeReset();
  });
  el.confirmResetBtn.addEventListener('click', () => {
    audio.stopAll();
    stopRaf();
    manualState = null;
    phase = 'idle';
    actionLocked = false;
    state.winners = [];
    state.lastWinner = null;
    settledNeighbors = { prev: '', next: '' };
    persist();
    closeReset();
    renderUI(false);
  });

  // Escape key closes open modal
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!el.resetModal.hidden) closeReset();
    else if (settingsOpen) closeSettings();
  });

  // Image graceful fallbacks
  el.bgImage.addEventListener('error', () => { el.bgImage.style.display = 'none'; });
  el.giftImage.addEventListener('error', () => {
    el.giftFrame.hidden = true;
    el.giftFallback.hidden = false;
  });

  // Responsive resize
  window.addEventListener('resize', () => {
    fireworks.resize();
    updateSlotGeometry();
    if (phase === 'idle') renderSettledSlot(false);
  });

  // beforeunload warning
  window.addEventListener('beforeunload', (e) => {
    const shouldWarn = phase !== 'idle' || state.winners.length > 0 || settingsDirty || storageFailed;
    if (!shouldWarn) return;
    e.preventDefault();
    e.returnValue = '';
  });

  /* ---------- Init ---------- */
  initMarqueeBulbs();
  updateSlotGeometry();
  renderUI(false);
})();
