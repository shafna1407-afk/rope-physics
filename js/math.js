(function (global) {
  'use strict';

  const MathUtil = {
    clamp(val, min, max) {
      return Math.max(min, Math.min(max, val));
    },

    lerp(a, b, t) {
      return a + (b - a) * t;
    },

    dist(x1, y1, x2, y2) {
      return Math.hypot(x2 - x1, y2 - y1);
    },

    distSq(x1, y1, x2, y2) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      return dx * dx + dy * dy;
    },

    normalize(x, y) {
      const len = Math.hypot(x, y);
      if (len < 1e-6) return { x: 0, y: 0, len: 0 };
      return { x: x / len, y: y / len, len };
    },

    pointToRectDist(px, py, rx, ry, rw, rh) {
      const cx = MathUtil.clamp(px, rx, rx + rw);
      const cy = MathUtil.clamp(py, ry, ry + rh);
      return Math.hypot(px - cx, py - cy);
    },

    circleRectOverlap(cx, cy, r, rx, ry, rw, rh) {
      const nearestX = MathUtil.clamp(cx, rx, rx + rw);
      const nearestY = MathUtil.clamp(cy, ry, ry + rh);
      const dx = cx - nearestX;
      const dy = cy - nearestY;
      const dSq = dx * dx + dy * dy;
      if (dSq >= r * r) return null;

      const d = Math.sqrt(dSq);
      if (d > 1e-5) {
        return {
          nx: dx / d,
          ny: dy / d,
          penetration: r - d,
        };
      }

      // Circle center is inside the rectangle; push out along shallowest axis
      const left = cx - rx;
      const right = rx + rw - cx;
      const top = cy - ry;
      const bottom = ry + rh - cy;
      const minSide = Math.min(left, right, top, bottom);
      if (minSide === top) return { nx: 0, ny: -1, penetration: r + top };
      if (minSide === bottom) return { nx: 0, ny: 1, penetration: r + bottom };
      if (minSide === left) return { nx: -1, ny: 0, penetration: r + left };
      return { nx: 1, ny: 0, penetration: r + right };
    },
  };

  global.Tether = global.Tether || {};
  global.Tether.MathUtil = MathUtil;
})(window);
