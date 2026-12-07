(function (global) {
  'use strict';

  const { MathUtil } = global.Tether;

  class Camera {
    constructor(viewWidth, viewHeight) {
      this.x = 0;
      this.y = 0;
      this.viewWidth = viewWidth || 1280;
      this.viewHeight = viewHeight || 720;
      this.zoom = 1;
      this.shakeTime = 0;
      this.shakeMagnitude = 0;
      this.bounds = { minX: 0, minY: 0, maxX: 1600, maxY: 900 };
    }

    setViewport(w, h) {
      this.viewWidth = Math.max(320, w);
      this.viewHeight = Math.max(240, h);
    }

    setBounds(bounds) {
      this.bounds = { ...bounds };
    }

    snapTo(targetX, targetY) {
      this.x = targetX;
      this.y = targetY;
      this.clampToBounds();
    }

    follow(targetX, targetY, vx, vy, dt) {
      const lookaheadX = MathUtil.clamp(vx * 0.22, -120, 120);
      const lookaheadY = MathUtil.clamp(vy * 0.14, -80, 80);
      const desiredX = targetX + lookaheadX;
      const desiredY = targetY + lookaheadY;
      const smooth = 1 - Math.exp(-7.5 * dt);
      this.x = MathUtil.lerp(this.x, desiredX, smooth);
      this.y = MathUtil.lerp(this.y, desiredY, smooth);
      this.clampToBounds();

      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
      }
    }

    clampToBounds() {
      const halfW = (this.viewWidth / 2) / this.zoom;
      const halfH = (this.viewHeight / 2) / this.zoom;
      const worldW = this.bounds.maxX - this.bounds.minX;
      const worldH = this.bounds.maxY - this.bounds.minY;

      if (worldW <= halfW * 2) {
        this.x = (this.bounds.minX + this.bounds.maxX) * 0.5;
      } else {
        this.x = MathUtil.clamp(this.x, this.bounds.minX + halfW, this.bounds.maxX - halfW);
      }

      if (worldH <= halfH * 2) {
        this.y = (this.bounds.minY + this.bounds.maxY) * 0.5;
      } else {
        this.y = MathUtil.clamp(this.y, this.bounds.minY + halfH, this.bounds.maxY - halfH);
      }
    }

    shake(magnitude, duration) {
      this.shakeMagnitude = Math.max(this.shakeMagnitude, magnitude);
      this.shakeTime = Math.max(this.shakeTime, duration);
    }

    getShakeOffset() {
      if (this.shakeTime <= 0) return { x: 0, y: 0 };
      const decay = Math.min(1, this.shakeTime * 5);
      const mag = this.shakeMagnitude * decay;
      return {
        x: (Math.random() * 2 - 1) * mag,
        y: (Math.random() * 2 - 1) * mag,
      };
    }

    apply(ctx) {
      const shake = this.getShakeOffset();
      ctx.save();
      ctx.translate(this.viewWidth * 0.5 + shake.x, this.viewHeight * 0.5 + shake.y);
      ctx.scale(this.zoom, this.zoom);
      ctx.translate(-this.x, -this.y);
    }

    restore(ctx) {
      ctx.restore();
    }

    screenToWorld(sx, sy) {
      return {
        x: (sx - this.viewWidth * 0.5) / this.zoom + this.x,
        y: (sy - this.viewHeight * 0.5) / this.zoom + this.y,
      };
    }
  }

  global.Tether = global.Tether || {};
  global.Tether.Camera = Camera;
})(window);
