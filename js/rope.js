(function (global) {
  'use strict';

  const { Config, MathUtil } = global.Tether;

  class Rope {
    constructor(id, endA, endB, initialLength) {
      this.id = id;
      this.endA = endA;
      this.endB = endB;
      const pA = this.getPos(endA);
      const pB = this.getPos(endB);
      const directDist = MathUtil.dist(pA.x, pA.y, pB.x, pB.y);

      this.restLength = MathUtil.clamp(
        initialLength !== undefined ? initialLength : directDist + Config.ROPE.DEFAULT_SLACK_OFFSET,
        Config.ROPE.MIN_LENGTH,
        Config.ROPE.MAX_LENGTH
      );

      this.tension = 0;
      this.stretchRatio = 0;
      this.overstretchTimer = 0;
      this.broken = false;
      this.attachPulse = 1;
      this.nodes = [];
      this.initNodes();
    }

    getPos(end) {
      if (end.type === 'crate') {
        return { x: end.ref.x + end.ref.w * 0.5, y: end.ref.y + end.ref.h * 0.5 };
      }
      return { x: end.ref.x, y: end.ref.y };
    }

    getInvMass(end) {
      if (end.type === 'anchor') return 0;
      return end.ref.invMass || 0;
    }

    applyDelta(end, dx, dy) {
      if (end.type === 'anchor') return;
      end.ref.x += dx;
      end.ref.y += dy;
    }

    initNodes() {
      const pA = this.getPos(this.endA);
      const pB = this.getPos(this.endB);
      const count = Config.ROPE.SEGMENTS + 1;
      this.nodes = [];
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const x = MathUtil.lerp(pA.x, pB.x, t);
        const y = MathUtil.lerp(pA.y, pB.y, t);
        this.nodes.push({ x, y, oldX: x, oldY: y });
      }
    }

    adjustLength(delta) {
      this.restLength = MathUtil.clamp(
        this.restLength + delta,
        Config.ROPE.MIN_LENGTH,
        Config.ROPE.MAX_LENGTH
      );
    }

    getCurrentDistance() {
      const pA = this.getPos(this.endA);
      const pB = this.getPos(this.endB);
      return MathUtil.dist(pA.x, pA.y, pB.x, pB.y);
    }

    updateVisualNodes(dt) {
      if (this.attachPulse > 0) {
        this.attachPulse = Math.max(0, this.attachPulse - dt * 3.5);
      }

      const pA = this.getPos(this.endA);
      const pB = this.getPos(this.endB);
      const n = this.nodes.length;
      if (n < 2) return;

      const stepDt = Math.min(dt, 0.033);
      const gravityStep = Config.GRAVITY * 0.45 * stepDt * stepDt;

      // Verlet integration for slack rope drape
      for (let i = 1; i < n - 1; i++) {
        const node = this.nodes[i];
        const vx = (node.x - node.oldX) * 0.9;
        const vy = (node.y - node.oldY) * 0.9;
        node.oldX = node.x;
        node.oldY = node.y;
        node.x += vx;
        node.y += vy + gravityStep;
      }

      const segLen = Math.max(this.restLength, this.getCurrentDistance()) / (n - 1);
      for (let iter = 0; iter < 8; iter++) {
        this.nodes[0].x = pA.x;
        this.nodes[0].y = pA.y;
        this.nodes[n - 1].x = pB.x;
        this.nodes[n - 1].y = pB.y;

        for (let i = 0; i < n - 1; i++) {
          const a = this.nodes[i];
          const b = this.nodes[i + 1];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 0.0001;
          const diff = (d - segLen) / d;

          if (i === 0) {
            b.x -= dx * diff;
            b.y -= dy * diff;
          } else if (i + 1 === n - 1) {
            a.x += dx * diff;
            a.y += dy * diff;
          } else {
            a.x += dx * diff * 0.5;
            a.y += dy * diff * 0.5;
            b.x -= dx * diff * 0.5;
            b.y -= dy * diff * 0.5;
          }
        }
      }
    }

    getStateLabel() {
      if (this.broken) return 'BROKEN';
      if (this.tension > 0.8) return 'CRITICAL';
      if (this.tension > 0.45) return 'STRAINED';
      if (this.tension > 0.08) return 'TAUT';
      return 'SLACK';
    }

    getColor() {
      if (this.broken) return '#ef4444';
      if (this.tension > 0.8) return '#ef4444';
      if (this.tension > 0.45) return '#f59e0b';
      if (this.tension > 0.08) return '#38bdf8';
      return '#94a3b8';
    }

    draw(ctx, isSelected) {
      if (this.broken || this.nodes.length < 2) return;

      const color = this.getColor();
      const pA = this.getPos(this.endA);
      const pB = this.getPos(this.endB);

      ctx.save();

      // Subtle vibration when critically strained
      const jitter = this.tension > 0.72 ? (this.tension - 0.7) * 5.0 : 0;

      // Outer tension glow
      if (this.tension > 0.1 || isSelected) {
        ctx.beginPath();
        ctx.moveTo(this.nodes[0].x, this.nodes[0].y);
        for (let i = 1; i < this.nodes.length; i++) {
          ctx.lineTo(this.nodes[i].x, this.nodes[i].y);
        }
        ctx.strokeStyle = this.tension > 0.7 ? 'rgba(239, 68, 68, 0.35)' : 'rgba(56, 189, 248, 0.25)';
        ctx.lineWidth = isSelected ? 9 : 7;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
      }

      // Main rope body
      ctx.beginPath();
      ctx.moveTo(this.nodes[0].x, this.nodes[0].y);
      for (let i = 1; i < this.nodes.length; i++) {
        const jx = i < this.nodes.length - 1 ? (Math.random() - 0.5) * jitter : 0;
        const jy = i < this.nodes.length - 1 ? (Math.random() - 0.5) * jitter : 0;
        ctx.lineTo(this.nodes[i].x + jx, this.nodes[i].y + jy);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = isSelected ? 4 : 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Attach pulse ring
      if (this.attachPulse > 0) {
        const radius = 10 + (1 - this.attachPulse) * 28;
        ctx.beginPath();
        ctx.arc(pB.x, pB.y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(56, 189, 248, ${this.attachPulse.toFixed(3)})`;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // Small knot / connector dots at endpoints
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(pA.x, pA.y, 4, 0, Math.PI * 2);
      ctx.arc(pB.x, pB.y, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  global.Tether = global.Tether || {};
  global.Tether.Rope = Rope;
})(window);
