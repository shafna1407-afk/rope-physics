(function (global) {
  'use strict';

  const { MathUtil } = global.Tether;

  class Platform {
    constructor(opts) {
      this.id = opts.id || null;
      this.x = opts.x;
      this.y = opts.y;
      this.w = opts.w;
      this.h = opts.h;
      this.startX = opts.x;
      this.startY = opts.y;
      this.endX = opts.endX !== undefined ? opts.endX : opts.x;
      this.endY = opts.endY !== undefined ? opts.endY : opts.y;
      this.speed = opts.speed || 1.0;
      this.phase = opts.phase || 0;
      this.moving = this.startX !== this.endX || this.startY !== this.endY;
      this.isGate = Boolean(opts.isGate);
      this.open = false;
      this.elapsed = 0;
      this.dx = 0;
      this.dy = 0;
      this.vx = 0;
      this.vy = 0;
    }

    reset() {
      this.elapsed = 0;
      this.x = this.startX;
      this.y = this.startY;
      this.dx = 0;
      this.dy = 0;
      this.vx = 0;
      this.vy = 0;
      this.open = false;
      if (this.moving) {
        const t = 0.5 - 0.5 * Math.cos(this.phase);
        this.x = MathUtil.lerp(this.startX, this.endX, t);
        this.y = MathUtil.lerp(this.startY, this.endY, t);
      }
    }

    update(dt) {
      if (!this.moving) {
        this.dx = 0;
        this.dy = 0;
        this.vx = 0;
        this.vy = 0;
        return;
      }
      const prevX = this.x;
      const prevY = this.y;
      this.elapsed += dt;
      const t = 0.5 - 0.5 * Math.cos(this.elapsed * this.speed + this.phase);
      this.x = MathUtil.lerp(this.startX, this.endX, t);
      this.y = MathUtil.lerp(this.startY, this.endY, t);
      this.dx = this.x - prevX;
      this.dy = this.y - prevY;
      if (dt > 1e-6) {
        this.vx = this.dx / dt;
        this.vy = this.dy / dt;
      }
    }

    draw(ctx, theme) {
      if (this.isGate) {
        ctx.save();
        if (this.open) {
          ctx.strokeStyle = 'rgba(34, 197, 94, 0.35)';
          ctx.setLineDash([5, 5]);
          ctx.strokeRect(this.x, this.y, this.w, this.h);
        } else {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
          ctx.fillRect(this.x, this.y, this.w, this.h);
          ctx.strokeStyle = '#f87171';
          ctx.lineWidth = 2;
          ctx.strokeRect(this.x, this.y, this.w, this.h);
          ctx.font = 'bold 10px Consolas, monospace';
          ctx.fillStyle = '#fecaca';
          ctx.textAlign = 'center';
          ctx.fillText('LOCKED', this.x + this.w * 0.5, this.y + this.h * 0.5 + 3);
        }
        ctx.restore();
        return;
      }

      ctx.save();
      if (this.moving) {
        ctx.beginPath();
        ctx.setLineDash([5, 5]);
        ctx.moveTo(this.startX + this.w * 0.5, this.startY + this.h * 0.5);
        ctx.lineTo(this.endX + this.w * 0.5, this.endY + this.h * 0.5);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.fillStyle = theme.platform;
      ctx.fillRect(this.x, this.y, this.w, this.h);

      // Top highlight edge
      ctx.fillStyle = this.moving ? '#a5b4fc' : theme.platformTop;
      ctx.fillRect(this.x, this.y, this.w, Math.min(4, this.h));

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.strokeRect(this.x, this.y, this.w, this.h);
      ctx.restore();
    }
  }

  class Crate {
    constructor(opts) {
      this.id = opts.id;
      this.startX = opts.x;
      this.startY = opts.y;
      this.x = opts.x;
      this.y = opts.y;
      this.w = opts.w || 42;
      this.h = opts.h || 42;
      this.mass = opts.mass || 1.0;
      this.invMass = 1 / this.mass;
      this.heavy = this.mass >= 2.2;
      this.surfaceFriction = opts.surfaceFriction !== undefined ? opts.surfaceFriction : (this.heavy ? 0.72 : 0.86);
      this.grappleable = opts.grappleable !== undefined ? opts.grappleable : true;
      this.vx = 0;
      this.vy = 0;
      this.grounded = false;
    }

    reset() {
      this.x = this.startX;
      this.y = this.startY;
      this.vx = 0;
      this.vy = 0;
      this.grounded = false;
    }

    draw(ctx, state) {
      const { inRange, hovered, attached } = state;
      ctx.save();
      const fill = this.heavy ? '#334155' : '#92400e';
      const border = attached ? '#38bdf8' : (hovered ? '#f8fafc' : (this.heavy ? '#94a3b8' : '#fbbf24'));

      ctx.fillStyle = fill;
      ctx.fillRect(this.x, this.y, this.w, this.h);
      ctx.lineWidth = attached || hovered ? 2.5 : 2;
      ctx.strokeStyle = border;
      ctx.strokeRect(this.x, this.y, this.w, this.h);

      // Diagonal brace
      ctx.beginPath();
      ctx.moveTo(this.x + 5, this.y + 5);
      ctx.lineTo(this.x + this.w - 5, this.y + this.h - 5);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Grapple ring in center
      const cx = this.x + this.w * 0.5;
      const cy = this.y + this.h * 0.5;
      if (this.grappleable) {
        ctx.beginPath();
        ctx.arc(cx, cy, 8, 0, Math.PI * 2);
        ctx.fillStyle = attached ? '#38bdf8' : '#0f172a';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = inRange ? '#38bdf8' : '#64748b';
        ctx.stroke();
      }

      ctx.font = 'bold 9px Consolas, monospace';
      ctx.fillStyle = this.heavy ? '#cbd5e1' : '#fef3c7';
      ctx.textAlign = 'center';
      ctx.fillText(this.heavy ? `${this.mass.toFixed(1)}t` : 'LIGHT', cx, this.y - 5);
      ctx.restore();
    }
  }

  class PressurePlate {
    constructor(opts) {
      this.id = opts.id;
      this.x = opts.x;
      this.y = opts.y;
      this.w = opts.w || 64;
      this.h = opts.h || 10;
      this.gateId = opts.gateId;
      this.requiresHeavy = Boolean(opts.requiresHeavy);
      this.active = false;
    }

    reset() {
      this.active = false;
    }

    evaluate(player, crates) {
      this.active = false;
      const checkRect = (rx, ry, rw, rh, mass) => {
        if (this.requiresHeavy && mass < 2.0) return false;
        return (
          rx + rw > this.x &&
          rx < this.x + this.w &&
          ry + rh >= this.y - 4 &&
          ry <= this.y + this.h + 4
        );
      };

      if (!this.requiresHeavy) {
        if (checkRect(player.x - player.radius, player.y - player.radius, player.radius * 2, player.radius * 2, player.mass)) {
          this.active = true;
          return;
        }
      }

      for (let i = 0; i < crates.length; i++) {
        const c = crates[i];
        if (checkRect(c.x, c.y, c.w, c.h, c.mass)) {
          this.active = true;
          return;
        }
      }
    }

    draw(ctx) {
      ctx.save();
      const pressOffset = this.active ? 4 : 0;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(this.x - 4, this.y + this.h - 4, this.w + 8, 6);

      ctx.fillStyle = this.active ? '#22c55e' : (this.requiresHeavy ? '#f59e0b' : '#38bdf8');
      ctx.fillRect(this.x, this.y + pressOffset, this.w, this.h - pressOffset);

      ctx.font = 'bold 9px Consolas, monospace';
      ctx.fillStyle = this.active ? '#86efac' : '#cbd5e1';
      ctx.textAlign = 'center';
      ctx.fillText(this.requiresHeavy ? 'HEAVY PAD' : 'PAD', this.x + this.w * 0.5, this.y - 6);
      ctx.restore();
    }
  }

  class Hazard {
    constructor(opts) {
      this.x = opts.x;
      this.y = opts.y;
      this.w = opts.w;
      this.h = opts.h;
      this.kind = opts.kind || 'spikes';
    }

    hitsPlayer(player) {
      return Boolean(MathUtil.circleRectOverlap(player.x, player.y, player.radius - 2, this.x, this.y, this.w, this.h));
    }

    draw(ctx, theme, time) {
      ctx.save();
      const pulse = 0.72 + 0.28 * Math.sin(time * 5);
      ctx.fillStyle = `rgba(239, 68, 68, ${(0.3 + pulse * 0.25).toFixed(2)})`;
      ctx.fillRect(this.x, this.y, this.w, this.h);

      ctx.fillStyle = theme.hazard;
      if (this.kind === 'spikes') {
        const toothW = 14;
        const count = Math.max(1, Math.floor(this.w / toothW));
        const actualW = this.w / count;
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const sx = this.x + i * actualW;
          ctx.moveTo(sx, this.y + this.h);
          ctx.lineTo(sx + actualW * 0.5, this.y);
          ctx.lineTo(sx + actualW, this.y + this.h);
        }
        ctx.fill();
      } else {
        ctx.fillRect(this.x, this.y, this.w, this.h);
        ctx.fillStyle = '#fecaca';
        ctx.fillRect(this.x, this.y + 2, this.w, 3);
      }
      ctx.restore();
    }
  }

  class GoalPortal {
    constructor(x, y, radius = 28) {
      this.x = x;
      this.y = y;
      this.radius = radius;
    }

    isReached(player) {
      return MathUtil.dist(player.x, player.y, this.x, this.y) <= this.radius + player.radius * 0.7;
    }

    draw(ctx, time, unlocked = true) {
      ctx.save();
      ctx.translate(this.x, this.y);

      const pulse = 1 + 0.08 * Math.sin(time * 4);
      const outerColor = unlocked ? 'rgba(34, 197, 94, 0.25)' : 'rgba(148, 163, 184, 0.18)';
      const coreColor = unlocked ? '#22c55e' : '#64748b';

      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 1.35 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = outerColor;
      ctx.fill();

      ctx.rotate(time * (unlocked ? 1.8 : 0.4));
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.strokeStyle = coreColor;
      ctx.lineWidth = 3.5;
      ctx.setLineDash([12, 8]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 0.55, 0, Math.PI * 2);
      ctx.fillStyle = unlocked ? 'rgba(134, 239, 172, 0.45)' : 'rgba(100, 116, 139, 0.3)';
      ctx.fill();

      ctx.rotate(-time * (unlocked ? 1.8 : 0.4));
      ctx.font = 'bold 10px Consolas, monospace';
      ctx.fillStyle = unlocked ? '#bbf7d0' : '#94a3b8';
      ctx.textAlign = 'center';
      ctx.fillText(unlocked ? 'GOAL' : 'LOCKED', 0, -this.radius - 10);

      ctx.restore();
    }
  }

  class ParticleSystem {
    constructor() {
      this.particles = [];
    }

    clear() {
      this.particles = [];
    }

    emit(x, y, count, color, speed = 140, life = 0.45) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = speed * (0.35 + Math.random() * 0.75);
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          life: life * (0.7 + Math.random() * 0.5),
          maxLife: life,
          size: 2 + Math.random() * 3,
          color,
        });
      }
    }

    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += 320 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }

    draw(ctx) {
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  global.Tether = global.Tether || {};
  global.Tether.Entities = {
    Platform,
    Crate,
    PressurePlate,
    Hazard,
    GoalPortal,
    ParticleSystem,
  };
})(window);
