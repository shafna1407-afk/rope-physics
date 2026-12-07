(function (global) {
  'use strict';

  const { Config, MathUtil, Camera, Player, Physics, Anchor, RopeManager, Entities, Levels } = global.Tether;

  class Game {
    constructor(canvas, ctx) {
      this.canvas = canvas;
      this.ctx = ctx;
      this.camera = new Camera(window.innerWidth, window.innerHeight);
      this.player = new Player(150, 400);
      this.ropeManager = new RopeManager(1);
      this.particles = new Entities.ParticleSystem();

      this.state = 'MENU'; // MENU, LEVELS, OBJECTIVE, PLAYING, PAUSED, COMPLETE_ANIM, COMPLETE, GAMEOVER
      this.currentLevelIndex = 0;
      this.level = null;
      this.platforms = [];
      this.anchors = [];
      this.crates = [];
      this.plates = [];
      this.hazards = [];
      this.goal = null;
      this.hints = [];
      this.theme = Config.THEMES[0];

      this.elapsed = 0;
      this.levelTime = 0;
      this.attachCount = 0;
      this.mistakesLeft = null;
      this.completeAnimTimer = 0;

      this.accumulator = 0;
      this.lastTimestamp = 0;
      this.bannerTimer = 0;
      this.bannerText = '';

      this.input = {
        left: false,
        right: false,
        up: false,
        down: false,
        jumpPressed: false,
        shift: false,
        mouseScreenX: 0,
        mouseScreenY: 0,
        mouseMoved: false,
      };

      this.hoveredTarget = null;
      this.bindEvents();

      if (global.Tether.UI) {
        this.ui = new global.Tether.UI(this);
        this.ui.syncMenu();
      } else {
        this.loadLevel(0, false);
      }
    }

    clearInput() {
      this.input.left = false;
      this.input.right = false;
      this.input.up = false;
      this.input.down = false;
      this.input.jumpPressed = false;
      this.input.shift = false;
    }

    handleResize(w, h) {
      this.camera.setViewport(w, h);
    }

    showBanner(text, duration = 1.4) {
      this.bannerText = text;
      this.bannerTimer = duration;
      if (this.ui) this.ui.showBanner(text);
    }

    playSound(name, arg) {
      if (global.Tether.Audio) {
        global.Tether.Audio.play(name, arg);
      }
    }

    bindEvents() {
      window.addEventListener('keydown', (e) => {
        const key = e.key.toLowerCase();
        if (key === 'a' || e.key === 'ArrowLeft') this.input.left = true;
        if (key === 'd' || e.key === 'ArrowRight') this.input.right = true;
        if (key === 'w' || e.key === 'ArrowUp') this.input.up = true;
        if (key === 's' || e.key === 'ArrowDown') this.input.down = true;
        if (e.key === 'Shift') this.input.shift = true;

        if (key === 'm') {
          if (global.Tether.Audio) {
            global.Tether.Audio.toggleMute();
            if (this.ui) this.ui.updateMuteButtons();
          }
        }

        if (this.state !== 'PLAYING') {
          if (key === 'r' && (this.state === 'GAMEOVER' || this.state === 'PAUSED' || this.state === 'COMPLETE')) {
            this.loadLevel(this.currentLevelIndex, false);
          } else if (e.key === 'Escape' && this.state === 'PAUSED') {
            this.resume();
          } else if (e.key === 'Escape' && this.state === 'LEVELS' && this.ui) {
            this.ui.syncMenu();
            this.ui.showScreen('MENU');
          } else if ((e.key === 'Enter' || e.key === ' ') && this.state === 'OBJECTIVE') {
            e.preventDefault();
            this.beginGameplay();
          } else if (e.key === 'Enter' && this.state === 'GAMEOVER') {
            this.loadLevel(this.currentLevelIndex, false);
          } else if (e.key === 'Enter' && this.state === 'COMPLETE') {
            const nextIdx = this.currentLevelIndex + 1;
            if (nextIdx < Levels.length) {
              this.loadLevel(nextIdx, true);
            } else if (this.ui) {
              this.ui.syncMenu();
              this.ui.showScreen('MENU');
            }
          }
          return;
        }

        if (e.key === ' ' || key === 'q') {
          e.preventDefault();
          this.detachActiveRope();
        } else if (key === 'e') {
          this.attachNearestTarget();
        } else if (key === 'c') {
          this.detachAllRopes();
        } else if (key === 'r') {
          this.loadLevel(this.currentLevelIndex, false);
        } else if (e.key === 'Escape' || key === 'p') {
          this.pause();
        } else if (key === '1' || key === '2' || key === '3') {
          this.ropeManager.selectRope(parseInt(key, 10) - 1);
        } else if (key === 'f') {
          this.input.jumpPressed = true;
        }
      });

      window.addEventListener('keyup', (e) => {
        const key = e.key.toLowerCase();
        if (key === 'a' || e.key === 'ArrowLeft') this.input.left = false;
        if (key === 'd' || e.key === 'ArrowRight') this.input.right = false;
        if (key === 'w' || e.key === 'ArrowUp') this.input.up = false;
        if (key === 's' || e.key === 'ArrowDown') this.input.down = false;
        if (e.key === 'Shift') this.input.shift = false;
      });

      window.addEventListener('blur', () => this.clearInput());

      this.canvas.addEventListener('mousemove', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        this.input.mouseScreenX = e.clientX - rect.left;
        this.input.mouseScreenY = e.clientY - rect.top;
        this.input.mouseMoved = true;
      });

      this.canvas.addEventListener('mousedown', (e) => {
        if (global.Tether.Audio) global.Tether.Audio.unlock();
        if (this.state !== 'PLAYING') return;

        const rect = this.canvas.getBoundingClientRect();
        this.input.mouseScreenX = e.clientX - rect.left;
        this.input.mouseScreenY = e.clientY - rect.top;
        const worldPos = this.camera.screenToWorld(this.input.mouseScreenX, this.input.mouseScreenY);

        if (e.button === 2) {
          this.handleRightClick(worldPos);
          return;
        }

        if (e.button === 0) {
          this.handleLeftClick(worldPos);
        }
      });

      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      this.canvas.addEventListener('wheel', (e) => {
        if (this.state !== 'PLAYING') return;
        e.preventDefault();
        const dir = e.deltaY > 0 ? 1 : -1;
        this.ropeManager.reel(dir, 0.08, this.input.shift);
      }, { passive: false });
    }

    handleLeftClick(worldPos) {
      const target = Anchor.findHoveredTarget(this.player, this.anchors, this.crates, worldPos);
      if (!target) return;

      const existingIdx = this.ropeManager.findRopeByTarget(target.ref);
      if (existingIdx !== -1) {
        const removed = this.ropeManager.detachAt(existingIdx);
        if (removed) {
          this.onRopeDetached(removed);
        }
        return;
      }

      this.attachToTarget(target);
    }

    handleRightClick(worldPos) {
      const target = Anchor.findHoveredTarget(this.player, this.anchors, this.crates, worldPos);
      if (target) {
        const idx = this.ropeManager.findRopeByTarget(target.ref);
        if (idx !== -1) {
          const removed = this.ropeManager.detachAt(idx);
          if (removed) this.onRopeDetached(removed);
          return;
        }
      }
      this.detachActiveRope();
    }

    attachNearestTarget() {
      const attached = this.ropeManager.getAttachedRefs();
      const target = Anchor.findNearestInRange(this.player, this.anchors, this.crates, attached);
      if (target) {
        this.attachToTarget(target);
      } else if (this.ropeManager.ropes.length > 0) {
        this.detachActiveRope();
      }
    }

    attachToTarget(target) {
      const endA = { type: 'player', ref: this.player };
      const endB = { type: target.type, ref: target.ref };
      const res = this.ropeManager.attach(endA, endB);

      if (res.action === 'limit_reached') {
        this.showBanner('MAX ROPES ATTACHED — DETACH ONE FIRST');
        this.playSound('ui');
        return;
      }

      if (res.action === 'attached') {
        this.attachCount += 1;
        this.particles.emit(target.x, target.y, 12, '#38bdf8', 150, 0.35);
        this.showBanner(target.type === 'crate' ? 'TETHERED TO OBJECT' : 'ROPE ATTACHED');
        this.playSound('attach');
      }
    }

    onRopeDetached(removed) {
      const pB = removed.getPos(removed.endB);
      this.particles.emit(pB.x, pB.y, 8, '#cbd5e1', 110, 0.28);
      this.showBanner('ROPE DETACHED');
      this.playSound('detach');
    }

    detachActiveRope() {
      const removed = this.ropeManager.detachLatest();
      if (removed) this.onRopeDetached(removed);
    }

    detachAllRopes() {
      const list = this.ropeManager.detachAll();
      if (list.length > 0) {
        this.showBanner('ALL ROPES DETACHED');
        this.playSound('detach');
      }
    }

    loadLevel(index, showObjectiveModal = true) {
      this.clearInput();
      const safeIdx = MathUtil.clamp(index, 0, Levels.length - 1);
      this.currentLevelIndex = safeIdx;
      const def = Levels[safeIdx];
      this.level = def;
      this.theme = Config.THEMES[def.themeIndex % Config.THEMES.length];

      this.platforms = def.platforms.map((p) => new Entities.Platform(p));
      this.anchors = def.anchors.map((a) => new Anchor(a));
      this.crates = (def.crates || []).map((c) => new Entities.Crate(c));
      this.plates = (def.plates || []).map((pl) => new Entities.PressurePlate(pl));
      this.hazards = (def.hazards || []).map((h) => new Entities.Hazard(h));
      this.goal = new Entities.GoalPortal(def.goal.x, def.goal.y, def.goal.radius || 28);
      this.hints = def.hints || [];

      this.player.reset(def.spawn.x, def.spawn.y);
      this.ropeManager.reset(def.maxRopes || 1);
      this.particles.clear();

      this.levelTime = 0;
      this.attachCount = 0;
      this.mistakesLeft = def.maxMistakes !== null && def.maxMistakes !== undefined ? def.maxMistakes : null;
      this.completeAnimTimer = 0;

      this.camera.setBounds(def.bounds);
      this.camera.snapTo(def.spawn.x, def.spawn.y);

      if (this.ui) {
        this.ui.syncLevelInfo(def);
        if (showObjectiveModal) {
          this.state = 'OBJECTIVE';
          this.ui.showScreen('OBJECTIVE');
        } else {
          this.state = 'PLAYING';
          this.ui.showScreen('PLAYING');
        }
      } else {
        this.state = 'PLAYING';
      }
    }

    beginGameplay() {
      this.state = 'PLAYING';
      if (this.ui) this.ui.showScreen('PLAYING');
    }

    pause() {
      if (this.state !== 'PLAYING') return;
      this.clearInput();
      this.state = 'PAUSED';
      if (this.ui) this.ui.showScreen('PAUSED');
    }

    resume() {
      if (this.state !== 'PAUSED') return;
      this.clearInput();
      this.state = 'PLAYING';
      if (this.ui) this.ui.showScreen('PLAYING');
    }

    triggerGameOver(reason) {
      if (this.state === 'GAMEOVER' || this.state === 'COMPLETE' || this.state === 'COMPLETE_ANIM') return;
      this.playSound('fail');
      this.camera.shake(9, 0.3);
      this.particles.emit(this.player.x, this.player.y, 24, '#ef4444', 220, 0.55);

      if (this.mistakesLeft !== null && this.mistakesLeft > 1) {
        this.mistakesLeft -= 1;
        this.showBanner(`INTEGRITY LOST (${this.mistakesLeft} LEFT)`, 1.8);
        this.respawnAtStart();
        return;
      }

      if (this.mistakesLeft !== null) this.mistakesLeft = 0;
      this.clearInput();
      this.state = 'GAMEOVER';
      if (this.ui) {
        this.ui.showGameOver(reason);
      }
    }

    respawnAtStart() {
      this.ropeManager.detachAll();
      this.player.reset(this.level.spawn.x, this.level.spawn.y);
      this.camera.snapTo(this.player.x, this.player.y);
    }

    triggerLevelComplete() {
      if (this.state !== 'PLAYING') return;
      this.clearInput();
      this.state = 'COMPLETE_ANIM';
      this.completeAnimTimer = 0.85;
      this.playSound('win');
      this.particles.emit(this.goal.x, this.goal.y, 45, '#4ade80', 260, 0.85);
      this.particles.emit(this.goal.x, this.goal.y, 20, '#38bdf8', 180, 0.7);
      this.showBanner('GOAL REACHED!', 1.2);

      if (global.Tether.Storage) {
        global.Tether.Storage.recordCompletion(this.level.id, this.levelTime, this.attachCount);
      }
    }

    startLoop() {
      this.lastTimestamp = performance.now();
      const tick = (now) => {
        const rawDt = Math.min(0.05, (now - this.lastTimestamp) / 1000);
        this.lastTimestamp = now;
        this.update(rawDt);
        this.render();
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }

    update(rawDt) {
      this.elapsed += rawDt;

      if (this.bannerTimer > 0) {
        this.bannerTimer -= rawDt;
        if (this.bannerTimer <= 0 && this.ui) {
          this.ui.hideBanner();
        }
      }

      if (this.state === 'COMPLETE_ANIM') {
        this.particles.update(rawDt);
        this.ropeManager.updateGhosts(rawDt);
        this.completeAnimTimer -= rawDt;
        if (this.completeAnimTimer <= 0) {
          this.state = 'COMPLETE';
          if (this.ui) {
            this.ui.showComplete(this.level, this.levelTime, this.attachCount);
          }
        }
        return;
      }

      if (this.state !== 'PLAYING') {
        return;
      }

      this.accumulator += rawDt;
      while (this.accumulator >= Config.FIXED_DT) {
        this.fixedStep(Config.FIXED_DT);
        this.accumulator -= Config.FIXED_DT;
      }

      if (this.ui) {
        this.ui.updateHud(this);
      }
    }

    fixedStep(dt) {
      this.levelTime += dt;
      if (this.player.coyoteTimer > 0) {
        this.player.coyoteTimer = Math.max(0, this.player.coyoteTimer - dt);
      }

      // Reel rope length
      let reelDir = 0;
      if (this.input.up) reelDir -= 1;
      if (this.input.down) reelDir += 1;
      if (reelDir !== 0) {
        this.ropeManager.reel(reelDir, dt, this.input.shift);
      }

      this.player.applyInput(this.input, this.ropeManager.ropes.length > 0, dt);
      this.input.jumpPressed = false;

      const subDt = dt / Config.SUBSTEPS;
      const impulseMap = new Map();

      const onImpact = (speed, ix, iy) => {
        if (speed > 260) {
          this.playSound('hit', MathUtil.clamp(speed / 650, 0.2, 1));
          this.particles.emit(ix, iy, 6, '#94a3b8', 90, 0.25);
          if (speed > 480) this.camera.shake(4, 0.14);
        }
      };

      for (let step = 0; step < Config.SUBSTEPS; step++) {
        // Advance kinematic platforms and moving anchors per substep for accurate carry & rope transfer
        for (let i = 0; i < this.platforms.length; i++) {
          this.platforms[i].update(subDt);
        }
        for (let i = 0; i < this.anchors.length; i++) {
          this.anchors[i].update(subDt);
        }

        Physics.integrateBody(this.player, subDt);
        for (let i = 0; i < this.crates.length; i++) {
          Physics.integrateBody(this.crates[i], subDt);
        }

        for (let iter = 0; iter < Config.CONSTRAINT_ITERS; iter++) {
          this.ropeManager.solvePositions(1.0);
        }

        Physics.resolveCratePlatforms(this.crates, this.platforms, subDt, onImpact);
        Physics.resolveCrateCrates(this.crates);
        Physics.resolvePlayerCrates(this.player, this.crates, onImpact);
        Physics.resolvePlayerPlatforms(this.player, this.platforms, onImpact);

        this.ropeManager.solveVelocities(impulseMap);
      }

      // Tension & break check
      this.ropeManager.updateTensionsAndBreaks(dt, impulseMap, (brokenRope, mid) => {
        this.particles.emit(mid.x, mid.y, 18, '#ef4444', 210, 0.45);
        this.camera.shake(6, 0.2);
        this.showBanner('ROPE SNAPPED!', 1.5);
        this.playSound('snap');
        if (this.mistakesLeft !== null) {
          this.mistakesLeft -= 1;
          if (this.mistakesLeft <= 0) {
            this.triggerGameOver('Too many rope breaks or errors!');
          }
        }
      });

      this.ropeManager.updateGhosts(dt);
      this.particles.update(dt);

      // Pressure plates & gates
      let allPlatesActive = true;
      for (let i = 0; i < this.plates.length; i++) {
        const prev = this.plates[i].active;
        this.plates[i].evaluate(this.player, this.crates);
        if (this.plates[i].active && !prev) {
          this.playSound('switch');
          this.showBanner('SWITCH ACTIVATED');
        }
        if (!this.plates[i].active) allPlatesActive = false;
        const gate = this.platforms.find((p) => p.id && p.id === this.plates[i].gateId);
        if (gate) gate.open = this.plates[i].active;
      }

      // Update hovered target for cursor visual feedback
      const mouseWorld = this.input.mouseMoved
        ? this.camera.screenToWorld(this.input.mouseScreenX, this.input.mouseScreenY)
        : null;
      this.hoveredTarget = Anchor.findHoveredTarget(this.player, this.anchors, this.crates, mouseWorld);

      this.player.updateVisuals(dt, this.hoveredTarget);
      this.camera.follow(this.player.x, this.player.y, this.player.vx, this.player.vy, dt);

      // Keep player and crates inside horizontal level bounds
      const b = this.level.bounds;
      if (this.player.x < b.minX + this.player.radius) {
        this.player.x = b.minX + this.player.radius;
        if (this.player.vx < 0) this.player.vx = 0;
      } else if (this.player.x > b.maxX - this.player.radius) {
        this.player.x = b.maxX - this.player.radius;
        if (this.player.vx > 0) this.player.vx = 0;
      }

      for (let i = 0; i < this.crates.length; i++) {
        const c = this.crates[i];
        if (c.x < b.minX) {
          c.x = b.minX;
          if (c.vx < 0) c.vx = 0;
        } else if (c.x + c.w > b.maxX) {
          c.x = b.maxX - c.w;
          if (c.vx > 0) c.vx = 0;
        }
      }

      // Check hazards & out-of-bounds
      for (let i = 0; i < this.hazards.length; i++) {
        if (this.hazards[i].hitsPlayer(this.player)) {
          this.triggerGameOver('Contacted hazard!');
          return;
        }
      }

      if (this.player.y > this.level.bounds.maxY + 80) {
        this.triggerGameOver('Fell out of bounds!');
        return;
      }

      // Check Goal
      const goalUnlocked = !this.level.goalRequiresAllPlates || allPlatesActive;
      if (goalUnlocked && this.goal.isReached(this.player)) {
        this.triggerLevelComplete();
      }
    }

    render() {
      const ctx = this.ctx;
      const w = this.camera.viewWidth;
      const h = this.camera.viewHeight;

      // Background gradient per level theme
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, this.theme.bgTop);
      grad.addColorStop(1, this.theme.bgBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      if (!this.level) {
        this.drawMenuBackdrop(ctx, w, h);
        return;
      }

      this.drawParallaxBackdrop(ctx, w, h);

      this.camera.apply(ctx);

      // Subtle world blueprint grid
      this.drawGrid(ctx);

      // World tutorial hints
      this.drawHints(ctx);

      // Anchor tracks
      for (let i = 0; i < this.anchors.length; i++) {
        this.anchors[i].drawTrack(ctx);
      }

      // Platforms & gates
      for (let i = 0; i < this.platforms.length; i++) {
        this.platforms[i].draw(ctx, this.theme);
      }

      // Pressure plates
      for (let i = 0; i < this.plates.length; i++) {
        this.plates[i].draw(ctx);
      }

      // Hazards
      for (let i = 0; i < this.hazards.length; i++) {
        this.hazards[i].draw(ctx, this.theme, this.elapsed);
      }

      // Goal portal
      const allPlatesActive = this.plates.every((p) => p.active);
      const goalUnlocked = !this.level.goalRequiresAllPlates || allPlatesActive;
      this.goal.draw(ctx, this.elapsed, goalUnlocked);

      // Subtle player attach-range ring
      if (this.state === 'PLAYING') {
        ctx.save();
        ctx.beginPath();
        ctx.arc(this.player.x, this.player.y, Config.ROPE.ATTACH_RANGE, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.09)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([8, 10]);
        ctx.stroke();
        ctx.restore();
      }

      // Aim preview dashed line to hovered anchor/crate
      if (this.hoveredTarget && this.state === 'PLAYING') {
        const isAttached = this.ropeManager.findRopeByTarget(this.hoveredTarget.ref) !== -1;
        ctx.save();
        ctx.beginPath();
        ctx.setLineDash([6, 6]);
        ctx.moveTo(this.player.x, this.player.y);
        ctx.lineTo(this.hoveredTarget.x, this.hoveredTarget.y);
        ctx.strokeStyle = isAttached ? 'rgba(248, 113, 113, 0.7)' : 'rgba(224, 242, 254, 0.6)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.setLineDash([]);

        const tag = isAttached ? 'DETACH [Click]' : (this.hoveredTarget.type === 'crate' ? 'TETHER [Click]' : 'ATTACH [Click]');
        ctx.font = 'bold 10px Consolas, monospace';
        const tw = ctx.measureText(tag).width + 10;
        const tx = this.hoveredTarget.x;
        const ty = this.hoveredTarget.y - 26;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.beginPath();
        ctx.roundRect(tx - tw * 0.5, ty - 11, tw, 16, 4);
        ctx.fill();
        ctx.fillStyle = isAttached ? '#fca5a5' : '#bae6fd';
        ctx.textAlign = 'center';
        ctx.fillText(tag, tx, ty);
        ctx.restore();
      }

      const attachedSet = this.ropeManager.getAttachedRefs();

      // Crates
      for (let i = 0; i < this.crates.length; i++) {
        const c = this.crates[i];
        const cx = c.x + c.w * 0.5;
        const cy = c.y + c.h * 0.5;
        const inRange = MathUtil.dist(this.player.x, this.player.y, cx, cy) <= Config.ROPE.ATTACH_RANGE;
        const hovered = this.hoveredTarget && this.hoveredTarget.ref === c;
        c.draw(ctx, { inRange, hovered, attached: attachedSet.has(c) });
      }

      // Ropes
      this.ropeManager.drawAll(ctx);

      // Anchors
      for (let i = 0; i < this.anchors.length; i++) {
        const a = this.anchors[i];
        const inRange = MathUtil.dist(this.player.x, this.player.y, a.x, a.y) <= a.range;
        const hovered = this.hoveredTarget && this.hoveredTarget.ref === a;
        a.draw(ctx, { inRange, hovered, attached: attachedSet.has(a), theme: this.theme });
      }

      // Player
      this.player.draw(ctx, this.theme, this.ropeManager.ropes.length > 0);

      // Particles
      this.particles.draw(ctx);

      this.camera.restore(ctx);
    }

    drawGrid(ctx) {
      const b = this.level.bounds;
      const step = 64;
      ctx.save();
      ctx.strokeStyle = this.theme.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = b.minX; x <= b.maxX; x += step) {
        ctx.moveTo(x, b.minY);
        ctx.lineTo(x, b.maxY);
      }
      for (let y = b.minY; y <= b.maxY; y += step) {
        ctx.moveTo(b.minX, y);
        ctx.lineTo(b.maxX, y);
      }
      ctx.stroke();

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.lineWidth = 2;
      ctx.strokeRect(b.minX, b.minY, b.maxX - b.minX, b.maxY - b.minY);
      ctx.restore();
    }

    drawHints(ctx) {
      if (!this.hints || this.hints.length === 0) return;
      ctx.save();
      ctx.font = '600 13px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      for (let i = 0; i < this.hints.length; i++) {
        const h = this.hints[i];
        const metrics = ctx.measureText(h.text);
        const padX = 12;
        const boxW = metrics.width + padX * 2;
        const boxH = 26;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(h.x - boxW * 0.5, h.y - 17, boxW, boxH, 7);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(h.text, h.x, h.y);
      }
      ctx.restore();
    }

    drawMenuBackdrop(ctx, w, h) {
      ctx.save();
      const pivotX = w * 0.5;
      const pivotY = 50;
      const len = Math.min(260, h * 0.38);
      const angle = Math.sin(this.elapsed * 1.4) * 0.55;
      const bobX = pivotX + Math.sin(angle) * len;
      const bobY = pivotY + Math.cos(angle) * len;

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(bobX, bobY);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(pivotX, pivotY, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(bobX, bobY, 16, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.fill();
      ctx.restore();
    }

    drawParallaxBackdrop(ctx, w, h) {
      ctx.save();
      const offset = -(this.camera.x * 0.18) % 240;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
      for (let x = offset - 240; x < w + 240; x += 240) {
        ctx.fillRect(x, 0, 38, h);
        ctx.fillRect(x + 90, h * 0.25, 16, h * 0.75);
      }
      ctx.restore();
    }
  }

  global.Tether = global.Tether || {};
  global.Tether.Game = Game;
})(window);
