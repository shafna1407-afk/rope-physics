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

    getVel(end) {
      return { vx: end.ref.vx || 0, vy: end.ref.vy || 0 };
    }

    addVel(end, dvx, dvy) {
      if (end.type === 'anchor') return;
      end.ref.vx += dvx;
      end.ref.vy += dvy;
    }

    solvePositionConstraint(stiffness = 1.0) {
      if (this.broken) return 0;
      const pA = this.getPos(this.endA);
      const pB = this.getPos(this.endB);
      const dx = pB.x - pA.x;
      const dy = pB.y - pA.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= this.restLength || dist < 1e-5) return 0;

      const wA = this.getInvMass(this.endA);
      const wB = this.getInvMass(this.endB);
      const wSum = wA + wB;
      if (wSum <= 0) return 0;

      const nx = dx / dist;
      const ny = dy / dist;
      const corr = (dist - this.restLength) * stiffness;

      this.applyDelta(this.endA, nx * corr * (wA / wSum), ny * corr * (wA / wSum));
      this.applyDelta(this.endB, -nx * corr * (wB / wSum), -ny * corr * (wB / wSum));
      return corr;
    }

    solveVelocityConstraint() {
      if (this.broken) return 0;
      const pA = this.getPos(this.endA);
      const pB = this.getPos(this.endB);
      const dx = pB.x - pA.x;
      const dy = pB.y - pA.y;
      const dist = Math.hypot(dx, dy);
      if (dist < this.restLength - 0.5 || dist < 1e-5) return 0;

      const wA = this.getInvMass(this.endA);
      const wB = this.getInvMass(this.endB);
      const wSum = wA + wB;
      if (wSum <= 0) return 0;

      const nx = dx / dist;
      const ny = dy / dist;
      const vA = this.getVel(this.endA);
      const vB = this.getVel(this.endB);

      // Positive when endpoints are separating along the rope axis
      const sepVel = (vB.vx - vA.vx) * nx + (vB.vy - vA.vy) * ny;
      if (sepVel <= 0) return 0;

      const impulse = sepVel / wSum;
      this.addVel(this.endA, nx * impulse * wA, ny * impulse * wA);
      this.addVel(this.endB, -nx * impulse * wB, -ny * impulse * wB);
      return impulse;
    }

    updateTension(dt, impulseAccum) {
      if (this.broken) return;
      const dist = this.getCurrentDistance();
      const stretch = Math.max(0, dist - this.restLength);
      this.stretchRatio = stretch / Math.max(40, this.restLength);

      const weightRef = Config.PLAYER.MASS * Config.GRAVITY * Math.max(dt, 1e-4);
      const loadFactor = impulseAccum / weightRef;
      const stretchFactor = this.stretchRatio / Config.ROPE.BREAK_STRETCH_RATIO;

      const rawTension = MathUtil.clamp(Math.max(loadFactor * 0.34, stretchFactor), 0, 1.35);
      this.tension = MathUtil.lerp(this.tension, rawTension, 1 - Math.exp(-18 * dt));

      if (this.stretchRatio > Config.ROPE.BREAK_STRETCH_RATIO) {
        this.overstretchTimer += dt;
        if (this.overstretchTimer >= Config.ROPE.BREAK_TIME) {
          this.broken = true;
        }
      } else {
        this.overstretchTimer = Math.max(0, this.overstretchTimer - dt * 2.0);
      }
    }
    adjustLength(delta) {
      const prev = this.restLength;
      this.restLength = MathUtil.clamp(
        this.restLength + delta,
        Config.ROPE.MIN_LENGTH,
        Config.ROPE.MAX_LENGTH
      );
      return this.restLength - prev;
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

      // Subtle in-world length & state pill on selected rope
      if (isSelected) {
        const midX = (pA.x + pB.x) * 0.5;
        const midY = (pA.y + pB.y) * 0.5 - 12;
        const label = `${Math.round(this.restLength)}px · ${this.getStateLabel()}`;
        ctx.font = 'bold 10px Consolas, monospace';
        const tw = ctx.measureText(label).width + 10;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        ctx.beginPath();
        ctx.roundRect(midX - tw * 0.5, midY - 10, tw, 15, 4);
        ctx.fill();
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.fillText(label, midX, midY + 1);
      }

      ctx.restore();
    }
  }

  class DetachedRopeGhost {
    constructor(nodes, color) {
      this.nodes = nodes.map((n) => ({ x: n.x, y: n.y, vx: (Math.random() - 0.5) * 40, vy: 20 }));
      this.color = color;
      this.life = 0.35;
      this.maxLife = 0.35;
    }

    update(dt) {
      this.life -= dt;
      for (let i = 0; i < this.nodes.length; i++) {
        this.nodes[i].vy += 260 * dt;
        this.nodes[i].x += this.nodes[i].vx * dt;
        this.nodes[i].y += this.nodes[i].vy * dt;
      }
    }

    draw(ctx) {
      if (this.life <= 0 || this.nodes.length < 2) return;
      const alpha = Math.max(0, this.life / this.maxLife) * 0.75;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.moveTo(this.nodes[0].x, this.nodes[0].y);
      for (let i = 1; i < this.nodes.length; i++) {
        ctx.lineTo(this.nodes[i].x, this.nodes[i].y);
      }
      ctx.strokeStyle = this.color;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }
  }

  class RopeManager {
    constructor(maxRopes = 1) {
      this.maxRopes = maxRopes;
      this.ropes = [];
      this.ghosts = [];
      this.selectedIndex = 0;
      this.nextId = 1;
    }

    reset(maxRopes) {
      this.maxRopes = maxRopes || 1;
      this.ropes = [];
      this.ghosts = [];
      this.selectedIndex = 0;
      this.nextId = 1;
    }

    getAttachedRefs() {
      const set = new Set();
      for (let i = 0; i < this.ropes.length; i++) {
        set.add(this.ropes[i].endB.ref);
      }
      return set;
    }

    findRopeByTarget(ref) {
      return this.ropes.findIndex((r) => r.endB.ref === ref || r.endA.ref === ref);
    }

    attach(endA, endB, initialLength) {
      const existing = this.findRopeByTarget(endB.ref);
      if (existing !== -1) {
        return { action: 'already_attached', index: existing };
      }

      if (this.ropes.length >= this.maxRopes) {
        // Detach the oldest rope in single-rope mode to feel snappy; block in multi-rope mode
        if (this.maxRopes === 1) {
          this.detachAt(0);
        } else {
          return { action: 'limit_reached' };
        }
      }

      const rope = new Rope(this.nextId++, endA, endB, initialLength);
      this.ropes.push(rope);
      this.selectedIndex = this.ropes.length - 1;
      return { action: 'attached', rope, index: this.selectedIndex };
    }

    detachAt(index) {
      if (index < 0 || index >= this.ropes.length) return null;
      const [removed] = this.ropes.splice(index, 1);
      // Player and crate velocities remain untouched so pendulum momentum carries naturally
      this.ghosts.push(new DetachedRopeGhost(removed.nodes, removed.getColor()));
      if (this.selectedIndex >= this.ropes.length) {
        this.selectedIndex = Math.max(0, this.ropes.length - 1);
      }
      return removed;
    }

    detachLatest() {
      if (this.ropes.length === 0) return null;
      const idx = MathUtil.clamp(this.selectedIndex, 0, this.ropes.length - 1);
      return this.detachAt(idx);
    }

    detachAll() {
      const removed = [];
      while (this.ropes.length > 0) {
        removed.push(this.detachAt(this.ropes.length - 1));
      }
      return removed;
    }

    getSelectedRope() {
      if (this.ropes.length === 0) return null;
      const idx = MathUtil.clamp(this.selectedIndex, 0, this.ropes.length - 1);
      return this.ropes[idx];
    }

    selectRope(index) {
      if (index >= 0 && index < this.ropes.length) {
        this.selectedIndex = index;
      }
    }

    reel(dir, dt, adjustAll = false) {
      if (dir === 0 || this.ropes.length === 0) return false;
      const delta = dir * Config.ROPE.REEL_SPEED * dt;
      let changed = false;
      if (adjustAll) {
        for (let i = 0; i < this.ropes.length; i++) {
          if (Math.abs(this.ropes[i].adjustLength(delta)) > 1e-4) {
            changed = true;
          }
        }
      } else {
        const active = this.getSelectedRope();
        if (active && Math.abs(active.adjustLength(delta)) > 1e-4) {
          changed = true;
        }
      }
      return changed;
    }

    solvePositions(stiffness = 1.0) {
      for (let i = 0; i < this.ropes.length; i++) {
        this.ropes[i].solvePositionConstraint(stiffness);
      }
    }

    solveVelocities(impulseMap) {
      for (let i = 0; i < this.ropes.length; i++) {
        const rope = this.ropes[i];
        const imp = rope.solveVelocityConstraint();
        if (impulseMap && imp > 0) {
          impulseMap.set(rope.id, (impulseMap.get(rope.id) || 0) + imp);
        }
      }
    }

    updateTensionsAndBreaks(dt, impulseMap, onBreak) {
      for (let i = this.ropes.length - 1; i >= 0; i--) {
        const rope = this.ropes[i];
        const imp = impulseMap ? (impulseMap.get(rope.id) || 0) : 0;
        rope.updateTension(dt, imp);
        rope.updateVisualNodes(dt);
        if (rope.broken) {
          const midA = rope.getPos(rope.endA);
          const midB = rope.getPos(rope.endB);
          const mid = { x: (midA.x + midB.x) * 0.5, y: (midA.y + midB.y) * 0.5 };
          this.detachAt(i);
          if (onBreak) onBreak(rope, mid);
        }
      }
    }

    updateGhosts(dt) {
      for (let i = this.ghosts.length - 1; i >= 0; i--) {
        this.ghosts[i].update(dt);
        if (this.ghosts[i].life <= 0) {
          this.ghosts.splice(i, 1);
        }
      }
    }

    drawAll(ctx) {
      for (let i = 0; i < this.ghosts.length; i++) {
        this.ghosts[i].draw(ctx);
      }
      for (let i = 0; i < this.ropes.length; i++) {
        this.ropes[i].draw(ctx, i === this.selectedIndex);
      }
    }
  }

  global.Tether = global.Tether || {};
  global.Tether.Rope = Rope;
  global.Tether.RopeManager = RopeManager;
})(window);
