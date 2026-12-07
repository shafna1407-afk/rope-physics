(function (global) {
  'use strict';

  const { Config, MathUtil } = global.Tether;

  class Anchor {
    constructor(opts) {
      this.id = opts.id;
      this.x = opts.x;
      this.y = opts.y;
      this.startX = opts.x;
      this.startY = opts.y;
      this.endX = opts.endX !== undefined ? opts.endX : opts.x;
      this.endY = opts.endY !== undefined ? opts.endY : opts.y;
      this.speed = opts.speed || 1.2; // radians/sec phase speed
      this.phase = opts.phase || 0;
      this.kind = opts.kind || (this.startX !== this.endX || this.startY !== this.endY ? 'moving' : 'fixed');
      this.radius = opts.radius || 14;
      this.range = opts.range || Config.ROPE.ATTACH_RANGE;
      this.label = opts.label || '';
      this.invMass = 0;
      this.vx = 0;
      this.vy = 0;
      this.dx = 0;
      this.dy = 0;
      this.elapsed = 0;
    }

    reset() {
      this.elapsed = 0;
      this.x = this.startX;
      this.y = this.startY;
      this.vx = 0;
      this.vy = 0;
      this.dx = 0;
      this.dy = 0;
      if (this.kind === 'moving') {
        const t = 0.5 - 0.5 * Math.cos(this.phase);
        this.x = MathUtil.lerp(this.startX, this.endX, t);
        this.y = MathUtil.lerp(this.startY, this.endY, t);
      }
    }

    update(dt) {
      if (this.kind !== 'moving') {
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

    drawTrack(ctx) {
      if (this.kind !== 'moving') return;
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([6, 6]);
      ctx.moveTo(this.startX, this.startY);
      ctx.lineTo(this.endX, this.endY);
      ctx.strokeStyle = 'rgba(165, 180, 252, 0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);

      // End caps
      ctx.fillStyle = 'rgba(165, 180, 252, 0.5)';
      ctx.beginPath();
      ctx.arc(this.startX, this.startY, 4, 0, Math.PI * 2);
      ctx.arc(this.endX, this.endY, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    draw(ctx, state) {
      const { inRange, hovered, attached, theme } = state;
      const isMoving = this.kind === 'moving';
      const baseColor = isMoving ? '#a5b4fc' : (theme ? theme.accent : '#38bdf8');

      ctx.save();

      // Subtle range halo when in range
      if (inRange && !attached) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius + 9, 0, Math.PI * 2);
        ctx.strokeStyle = hovered ? '#f8fafc' : 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = hovered ? 2.5 : 1.5;
        ctx.setLineDash(hovered ? [] : [4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Attached lock glow
      if (attached) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius + 8, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.fill();
      }

      // Outer ring
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fillStyle = attached ? baseColor : '#1e293b';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = attached ? '#f8fafc' : (inRange ? baseColor : '#64748b');
      ctx.stroke();

      // Inner core
      ctx.beginPath();
      ctx.arc(this.x, this.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = attached ? '#0f172a' : (inRange ? '#e0f2fe' : '#94a3b8');
      ctx.fill();

      if (isMoving) {
        // Small chevron/ring indicating kinetic anchor
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius - 5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      if (this.label) {
        ctx.font = 'bold 11px Consolas, monospace';
        ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
        ctx.textAlign = 'center';
        ctx.fillText(this.label, this.x, this.y - this.radius - 10);
      }

      ctx.restore();
    }
  }

  Anchor.findHoveredTarget = function (player, anchors, crates, mouseWorld) {
    if (!mouseWorld) return null;

    let best = null;
    let bestCursorDist = 42;

    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      const cursorDist = MathUtil.dist(mouseWorld.x, mouseWorld.y, a.x, a.y);
      const playerDist = MathUtil.dist(player.x, player.y, a.x, a.y);
      if (cursorDist < bestCursorDist && playerDist <= a.range) {
        bestCursorDist = cursorDist;
        best = { type: 'anchor', ref: a, x: a.x, y: a.y, playerDist };
      }
    }

    for (let i = 0; i < crates.length; i++) {
      const c = crates[i];
      if (!c.grappleable) continue;
      const cx = c.x + c.w * 0.5;
      const cy = c.y + c.h * 0.5;
      const cursorDist = MathUtil.dist(mouseWorld.x, mouseWorld.y, cx, cy);
      const playerDist = MathUtil.dist(player.x, player.y, cx, cy);
      if (cursorDist < Math.max(bestCursorDist, c.w * 0.6) && playerDist <= Config.ROPE.ATTACH_RANGE) {
        bestCursorDist = cursorDist;
        best = { type: 'crate', ref: c, x: cx, y: cy, playerDist };
      }
    }

    return best;
  };

  Anchor.findNearestInRange = function (player, anchors, crates, attachedRefs) {
    let best = null;
    let bestDist = Infinity;

    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      if (attachedRefs && attachedRefs.has(a)) continue;
      const d = MathUtil.dist(player.x, player.y, a.x, a.y);
      if (d <= a.range && d < bestDist) {
        bestDist = d;
        best = { type: 'anchor', ref: a, x: a.x, y: a.y, playerDist: d };
      }
    }

    for (let i = 0; i < crates.length; i++) {
      const c = crates[i];
      if (!c.grappleable) continue;
      if (attachedRefs && attachedRefs.has(c)) continue;
      const cx = c.x + c.w * 0.5;
      const cy = c.y + c.h * 0.5;
      const d = MathUtil.dist(player.x, player.y, cx, cy);
      if (d <= Config.ROPE.ATTACH_RANGE && d < bestDist) {
        bestDist = d;
        best = { type: 'crate', ref: c, x: cx, y: cy, playerDist: d };
      }
    }

    return best;
  };

  global.Tether = global.Tether || {};
  global.Tether.Anchor = Anchor;
})(window);
