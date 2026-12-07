(function (global) {
  'use strict';

  const { Config, MathUtil } = global.Tether;

  class Player {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.radius = Config.PLAYER.RADIUS;
      this.mass = Config.PLAYER.MASS;
      this.invMass = 1 / this.mass;

      this.grounded = false;
      this.coyoteTimer = 0;
      this.facing = 1;
      this.platformCarryVx = 0;
      this.platformCarryVy = 0;
      this.squash = 1;
      this.trail = [];
      this.eyeTargetX = 1;
      this.eyeTargetY = 0;
    }

    reset(x, y) {
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.facing = 1;
      this.platformCarryVx = 0;
      this.platformCarryVy = 0;
      this.squash = 1;
      this.trail = [];
    }

    applyInput(input, hasAttachedRope, dt) {
      let moveDir = 0;
      if (input.left) moveDir -= 1;
      if (input.right) moveDir += 1;

      if (moveDir !== 0) {
        this.facing = moveDir;
      }

      if (this.grounded) {
        if (moveDir !== 0) {
          this.vx += moveDir * Config.PLAYER.GROUND_ACCEL * dt;
          this.vx = MathUtil.clamp(
            this.vx,
            -Config.PLAYER.MAX_GROUND_SPEED,
            Config.PLAYER.MAX_GROUND_SPEED
          );
        } else {
          // Smooth horizontal braking on ground
          const brake = Math.pow(0.0004, dt);
          this.vx *= brake;
          if (Math.abs(this.vx) < 2) this.vx = 0;
        }
      } else if (moveDir !== 0) {
        // Air swing pump / subtle mid-air steer
        const accel = hasAttachedRope
          ? Config.PLAYER.SWING_PUMP_ACCEL
          : Config.PLAYER.SWING_PUMP_ACCEL * 0.45;
        this.vx += moveDir * accel * dt;
        this.vx = MathUtil.clamp(
          this.vx,
          -Config.PLAYER.MAX_AIR_SPEED,
          Config.PLAYER.MAX_AIR_SPEED
        );
      }

      if (input.jumpPressed && (this.grounded || this.coyoteTimer > 0)) {
        this.vy = -Config.PLAYER.JUMP_SPEED;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.squash = 1.24;
      }
    }

    updateVisuals(dt, aimTarget) {
      this.squash = MathUtil.lerp(this.squash, 1, 1 - Math.exp(-14 * dt));

      if (aimTarget) {
        const dir = MathUtil.normalize(aimTarget.x - this.x, aimTarget.y - this.y);
        if (dir.len > 1) {
          this.eyeTargetX = MathUtil.lerp(this.eyeTargetX, dir.x, 0.25);
          this.eyeTargetY = MathUtil.lerp(this.eyeTargetY, dir.y, 0.25);
        }
      } else {
        const speed = Math.hypot(this.vx, this.vy);
        if (speed > 20) {
          this.eyeTargetX = MathUtil.lerp(this.eyeTargetX, this.vx / speed, 0.2);
          this.eyeTargetY = MathUtil.lerp(this.eyeTargetY, this.vy / speed, 0.2);
        } else {
          this.eyeTargetX = MathUtil.lerp(this.eyeTargetX, this.facing, 0.15);
          this.eyeTargetY = MathUtil.lerp(this.eyeTargetY, 0, 0.15);
        }
      }

      this.trail.push({ x: this.x, y: this.y, life: 0.28 });
      if (this.trail.length > 16) this.trail.shift();
      for (let i = this.trail.length - 1; i >= 0; i--) {
        this.trail[i].life -= dt;
        if (this.trail[i].life <= 0) {
          this.trail.splice(i, 1);
        }
      }
    }

    draw(ctx, theme, showMomentumVector = false) {
      // Motion trail when moving fast
      const speed = Math.hypot(this.vx, this.vy);
      if (showMomentumVector && speed > 160) {
        const dirX = this.vx / speed;
        const dirY = this.vy / speed;
        const arrowLen = Math.min(70, speed * 0.14);
        ctx.save();
        ctx.beginPath();
        ctx.setLineDash([4, 4]);
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.x + dirX * arrowLen, this.y + dirY * arrowLen);
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
      if (speed > 170) {
        for (let i = 0; i < this.trail.length; i++) {
          const p = this.trail[i];
          const alpha = (p.life / 0.28) * 0.22;
          const r = this.radius * (0.45 + 0.45 * (i / this.trail.length));
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
          ctx.fill();
        }
      }

      ctx.save();
      ctx.translate(this.x, this.y);
      const scaleY = this.squash;
      const scaleX = 2 - this.squash;
      ctx.scale(scaleX, scaleY);

      // Outer glow
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
      ctx.fill();

      // Main body
      const grad = ctx.createRadialGradient(-5, -6, 3, 0, 0, this.radius);
      grad.addColorStop(0, '#f8fafc');
      grad.addColorStop(0.55, theme ? theme.accent : '#38bdf8');
      grad.addColorStop(1, '#0369a1');
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#e0f2fe';
      ctx.stroke();

      // Visor / Eye
      const ex = this.eyeTargetX * 5;
      const ey = this.eyeTargetY * 4;
      ctx.beginPath();
      ctx.arc(ex, ey, 6.2, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(ex + this.eyeTargetX * 1.6, ey + this.eyeTargetY * 1.4, 2.3, 0, Math.PI * 2);
      ctx.fillStyle = '#7dd3fc';
      ctx.fill();

      ctx.restore();
    }
  }

  global.Tether = global.Tether || {};
  global.Tether.Player = Player;
})(window);
