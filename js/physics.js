(function (global) {
  'use strict';

  const { Config, MathUtil } = global.Tether;

  const Physics = {
    integrateBody(body, dt) {
      if (body.invMass === 0) return;
      body.vy += Config.GRAVITY * dt;
      const damp = Math.pow(Config.AIR_DAMPING, dt * 60);
      body.vx *= damp;
      body.vy *= damp;
      body.x += body.vx * dt;
      body.y += body.vy * dt;
    },

    resolvePlayerPlatforms(player, platforms, onImpact) {
      player.grounded = false;
      player.platformCarryVx = 0;

      for (let i = 0; i < platforms.length; i++) {
        const p = platforms[i];
        if (p.open) continue; // open gate/door lets entities pass
        const hit = MathUtil.circleRectOverlap(player.x, player.y, player.radius, p.x, p.y, p.w, p.h);
        if (!hit) continue;

        player.x += hit.nx * hit.penetration;
        player.y += hit.ny * hit.penetration;

        const relVx = player.vx - (p.vx || 0);
        const relVy = player.vy - (p.vy || 0);
        const vn = relVx * hit.nx + relVy * hit.ny;

        if (vn < 0) {
          if (Math.abs(vn) > 190 && onImpact) {
            onImpact(Math.abs(vn), player.x - hit.nx * player.radius, player.y - hit.ny * player.radius);
            player.squash = 0.78;
          }
          const bounce = Math.abs(vn) > 140 ? Config.PLAYER.BOUNCE : 0;
          player.vx -= (1 + bounce) * vn * hit.nx;
          player.vy -= (1 + bounce) * vn * hit.ny;
        }

        if (hit.ny < -0.65) {
          player.grounded = true;
          player.coyoteTimer = 0.09;
          if (p.dx || p.dy) {
            player.x += p.dx || 0;
            if (p.dy > 0) player.y += p.dy;
            player.platformCarryVx = p.vx || 0;
          }
        }
      }
    },

    resolveCratePlatforms(crates, platforms, dt, onImpact) {
      for (let cIdx = 0; cIdx < crates.length; cIdx++) {
        const c = crates[cIdx];
        c.grounded = false;

        for (let i = 0; i < platforms.length; i++) {
          const p = platforms[i];
          if (p.open) continue;

          const overlapX = Math.min(c.x + c.w, p.x + p.w) - Math.max(c.x, p.x);
          const overlapY = Math.min(c.y + c.h, p.y + p.h) - Math.max(c.y, p.y);
          if (overlapX <= 0 || overlapY <= 0) continue;

          if (overlapX < overlapY) {
            const dir = c.x + c.w * 0.5 < p.x + p.w * 0.5 ? -1 : 1;
            c.x += dir * overlapX;
            const relVx = c.vx - (p.vx || 0);
            if (relVx * dir < 0) {
              if (Math.abs(relVx) > 220 && onImpact) {
                onImpact(Math.abs(relVx), c.x + c.w * 0.5, c.y + c.h * 0.5);
              }
              c.vx = p.vx || 0;
            }
          } else {
            const dir = c.y + c.h * 0.5 < p.y + p.h * 0.5 ? -1 : 1;
            c.y += dir * overlapY;
            const relVy = c.vy - (p.vy || 0);
            if (relVy * dir < 0) {
              if (Math.abs(relVy) > 200 && onImpact) {
                onImpact(Math.abs(relVy), c.x + c.w * 0.5, c.y + c.h);
              }
              c.vy = p.vy || 0;
            }
            if (dir === -1) {
              c.grounded = true;
              if (p.dx) c.x += p.dx;
              if (p.dy > 0) c.y += p.dy;
              // Apply surface friction scaled by crate weight/friction
              const relVx = c.vx - (p.vx || 0);
              const frictionFactor = Math.pow(c.surfaceFriction, dt * 60);
              c.vx = (p.vx || 0) + relVx * frictionFactor;
              if (Math.abs(c.vx - (p.vx || 0)) < 2) c.vx = p.vx || 0;
            }
          }
        }
      }
    },

    resolvePlayerCrates(player, crates, onImpact) {
      for (let i = 0; i < crates.length; i++) {
        const c = crates[i];
        const hit = MathUtil.circleRectOverlap(player.x, player.y, player.radius, c.x, c.y, c.w, c.h);
        if (!hit) continue;

        const totalInvMass = player.invMass + c.invMass;
        if (totalInvMass <= 0) continue;

        // Positional correction weighted by inverse mass
        const playerShare = player.invMass / totalInvMass;
        const crateShare = c.invMass / totalInvMass;

        player.x += hit.nx * hit.penetration * playerShare;
        player.y += hit.ny * hit.penetration * playerShare;
        c.x -= hit.nx * hit.penetration * crateShare;
        c.y -= hit.ny * hit.penetration * crateShare;

        const rvx = player.vx - c.vx;
        const rvy = player.vy - c.vy;
        const velAlongNormal = rvx * hit.nx + rvy * hit.ny;

        if (velAlongNormal < 0) {
          if (Math.abs(velAlongNormal) > 210 && onImpact) {
            onImpact(Math.abs(velAlongNormal), player.x - hit.nx * player.radius, player.y - hit.ny * player.radius);
          }
          const j = -(1 + 0.08) * velAlongNormal / totalInvMass;
          player.vx += j * hit.nx * player.invMass;
          player.vy += j * hit.ny * player.invMass;
          c.vx -= j * hit.nx * c.invMass;
          c.vy -= j * hit.ny * c.invMass;
        }

        if (hit.ny < -0.65) {
          player.grounded = true;
          player.coyoteTimer = 0.09;
        }
      }
    },

    resolveCrateCrates(crates) {
      for (let i = 0; i < crates.length; i++) {
        for (let j = i + 1; j < crates.length; j++) {
          const a = crates[i];
          const b = crates[j];
          const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
          const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
          if (overlapX <= 0 || overlapY <= 0) continue;

          const totalInv = a.invMass + b.invMass;
          if (totalInv <= 0) continue;

          if (overlapX < overlapY) {
            const dir = a.x + a.w * 0.5 < b.x + b.w * 0.5 ? -1 : 1;
            a.x += dir * overlapX * (a.invMass / totalInv);
            b.x -= dir * overlapX * (b.invMass / totalInv);
            const rvx = a.vx - b.vx;
            if (rvx * dir < 0) {
              const imp = -rvx / totalInv;
              a.vx += imp * a.invMass;
              b.vx -= imp * b.invMass;
            }
          } else {
            const dir = a.y + a.h * 0.5 < b.y + b.h * 0.5 ? -1 : 1;
            a.y += dir * overlapY * (a.invMass / totalInv);
            b.y -= dir * overlapY * (b.invMass / totalInv);
            const rvy = a.vy - b.vy;
            if (rvy * dir < 0) {
              const imp = -rvy / totalInv;
              a.vy += imp * a.invMass;
              b.vy -= imp * b.invMass;
            }
          }
        }
      }
    },
  };

  global.Tether = global.Tether || {};
  global.Tether.Physics = Physics;
})(window);
