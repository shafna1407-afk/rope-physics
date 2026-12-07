(function (global) {
  'use strict';

  const { Levels } = global.Tether;

  class UI {
    constructor(game) {
      this.game = game;
      this.el = {
        hud: document.getElementById('hud'),
        hudDiff: document.getElementById('hud-difficulty'),
        hudNum: document.getElementById('hud-level-num'),
        hudName: document.getElementById('hud-level-name'),
        hudObjective: document.getElementById('hud-objective'),
        banner: document.getElementById('hud-feedback-banner'),
        bannerText: document.getElementById('hud-feedback-text'),
        ropeCount: document.getElementById('hud-rope-count'),
        ropeSlots: document.getElementById('hud-rope-slots'),
        ropeState: document.getElementById('hud-rope-state'),
        ropeLength: document.getElementById('hud-rope-length'),
        tensionBar: document.getElementById('hud-tension-bar'),
        mistakesRow: document.getElementById('hud-mistakes-row'),
        mistakesVal: document.getElementById('hud-mistakes-val'),

        screenMenu: document.getElementById('screen-menu'),
        screenLevels: document.getElementById('screen-levels'),
        screenObjective: document.getElementById('screen-objective'),
        screenPause: document.getElementById('screen-pause'),
        screenComplete: document.getElementById('screen-complete'),
        screenGameover: document.getElementById('screen-gameover'),

        menuProgress: document.getElementById('menu-progress-summary'),
        btnPlay: document.getElementById('btn-play'),
        btnLevelSelect: document.getElementById('btn-level-select'),
        btnMenuMute: document.getElementById('btn-menu-mute'),
        btnMute: document.getElementById('btn-mute'),
        btnRestart: document.getElementById('btn-restart'),
        btnPause: document.getElementById('btn-pause'),

        levelsGrid: document.getElementById('levels-grid'),
        btnResetSave: document.getElementById('btn-reset-save'),
        btnLevelsBack: document.getElementById('btn-levels-back'),

        introDiff: document.getElementById('intro-difficulty'),
        introTitle: document.getElementById('intro-title'),
        introObjective: document.getElementById('intro-objective'),
        introTips: document.getElementById('intro-tips'),
        btnStartLevel: document.getElementById('btn-start-level'),

        pauseTitle: document.getElementById('pause-level-title'),
        btnResume: document.getElementById('btn-resume'),
        btnPauseRestart: document.getElementById('btn-pause-restart'),
        btnPauseLevels: document.getElementById('btn-pause-levels'),
        btnPauseMenu: document.getElementById('btn-pause-menu'),

        completeTitle: document.getElementById('complete-title'),
        completeSummary: document.getElementById('complete-summary'),
        completeTime: document.getElementById('complete-time'),
        completeAttaches: document.getElementById('complete-attaches'),
        btnNextLevel: document.getElementById('btn-next-level'),
        btnCompleteReplay: document.getElementById('btn-complete-replay'),
        btnCompleteLevels: document.getElementById('btn-complete-levels'),

        gameoverTitle: document.getElementById('gameover-title'),
        gameoverReason: document.getElementById('gameover-reason'),
        btnRetry: document.getElementById('btn-retry'),
        btnGameoverLevels: document.getElementById('btn-gameover-levels'),
      };

      this.bindButtons();
    }

    getProgress() {
      if (global.Tether.Storage) {
        return global.Tether.Storage.load();
      }
      return { unlockedUpTo: Levels.length, completed: {} };
    }

    bindButtons() {
      const clickSfx = () => this.game.playSound('ui');

      this.el.btnPlay.addEventListener('click', () => {
        clickSfx();
        const prog = this.getProgress();
        const targetIdx = Math.min(prog.unlockedUpTo - 1, Levels.length - 1);
        this.game.loadLevel(Math.max(0, targetIdx), true);
      });

      this.el.btnLevelSelect.addEventListener('click', () => {
        clickSfx();
        this.renderLevelsGrid();
        this.showScreen('LEVELS');
      });

      this.el.btnLevelsBack.addEventListener('click', () => {
        clickSfx();
        this.syncMenu();
        this.showScreen('MENU');
      });

      this.el.btnResetSave.addEventListener('click', () => {
        clickSfx();
        if (global.Tether.Storage) {
          global.Tether.Storage.reset();
        }
        this.renderLevelsGrid();
        this.syncMenu();
      });

      this.el.btnStartLevel.addEventListener('click', () => {
        clickSfx();
        this.game.beginGameplay();
      });

      this.el.btnRestart.addEventListener('click', () => {
        clickSfx();
        this.game.loadLevel(this.game.currentLevelIndex, false);
      });

      this.el.btnPause.addEventListener('click', () => {
        clickSfx();
        this.game.pause();
      });

      this.el.btnResume.addEventListener('click', () => {
        clickSfx();
        this.game.resume();
      });

      this.el.btnPauseRestart.addEventListener('click', () => {
        clickSfx();
        this.game.loadLevel(this.game.currentLevelIndex, false);
      });

      this.el.btnPauseLevels.addEventListener('click', () => {
        clickSfx();
        this.renderLevelsGrid();
        this.showScreen('LEVELS');
      });

      this.el.btnPauseMenu.addEventListener('click', () => {
        clickSfx();
        this.syncMenu();
        this.showScreen('MENU');
      });

      this.el.btnNextLevel.addEventListener('click', () => {
        clickSfx();
        const nextIdx = this.game.currentLevelIndex + 1;
        if (nextIdx < Levels.length) {
          this.game.loadLevel(nextIdx, true);
        } else {
          this.syncMenu();
          this.showScreen('MENU');
        }
      });

      this.el.btnCompleteReplay.addEventListener('click', () => {
        clickSfx();
        this.game.loadLevel(this.game.currentLevelIndex, false);
      });

      this.el.btnCompleteLevels.addEventListener('click', () => {
        clickSfx();
        this.renderLevelsGrid();
        this.showScreen('LEVELS');
      });

      this.el.btnRetry.addEventListener('click', () => {
        clickSfx();
        this.game.loadLevel(this.game.currentLevelIndex, false);
      });

      this.el.btnGameoverLevels.addEventListener('click', () => {
        clickSfx();
        this.renderLevelsGrid();
        this.showScreen('LEVELS');
      });

      const toggleMute = () => {
        if (global.Tether.Audio) {
          global.Tether.Audio.toggleMute();
          this.updateMuteButtons();
        }
      };
      this.el.btnMute.addEventListener('click', toggleMute);
      this.el.btnMenuMute.addEventListener('click', toggleMute);
    }

    updateMuteButtons() {
      const muted = global.Tether.Audio ? global.Tether.Audio.muted : false;
      this.el.btnMute.textContent = muted ? '🔇' : '🔊';
      this.el.btnMenuMute.textContent = muted ? 'Sound: OFF' : 'Sound: ON';
    }

    showScreen(name) {
      const screens = [
        this.el.screenMenu,
        this.el.screenLevels,
        this.el.screenObjective,
        this.el.screenPause,
        this.el.screenComplete,
        this.el.screenGameover,
      ];
      screens.forEach((s) => s.classList.add('hidden'));
      this.el.hud.classList.add('hidden');

      if (name === 'MENU') {
        this.game.state = 'MENU';
        this.el.screenMenu.classList.remove('hidden');
      } else if (name === 'LEVELS') {
        this.game.state = 'LEVELS';
        this.el.screenLevels.classList.remove('hidden');
      } else if (name === 'OBJECTIVE') {
        this.el.screenObjective.classList.remove('hidden');
      } else if (name === 'PLAYING') {
        this.el.hud.classList.remove('hidden');
      } else if (name === 'PAUSED') {
        this.el.hud.classList.remove('hidden');
        this.el.screenPause.classList.remove('hidden');
      } else if (name === 'COMPLETE') {
        this.el.screenComplete.classList.remove('hidden');
      } else if (name === 'GAMEOVER') {
        this.el.screenGameover.classList.remove('hidden');
      }
    }

    syncMenu() {
      const prog = this.getProgress();
      const completedCount = Object.keys(prog.completed || {}).length;
      this.el.menuProgress.textContent = `${completedCount} / ${Levels.length} Levels Completed`;
      this.el.btnPlay.textContent = completedCount > 0 && prog.unlockedUpTo <= Levels.length
        ? `Continue (Level ${Math.min(prog.unlockedUpTo, Levels.length)})`
        : 'Start Game';
      this.updateMuteButtons();
    }

    syncLevelInfo(def) {
      this.el.hudDiff.textContent = def.difficulty.toUpperCase();
      this.el.hudNum.textContent = `LEVEL ${def.id}`;
      this.el.hudName.textContent = def.name;
      this.el.hudObjective.textContent = def.objective;

      this.el.introDiff.textContent = def.difficulty.toUpperCase();
      this.el.introTitle.textContent = `Level ${def.id}: ${def.name}`;
      this.el.introObjective.textContent = def.objective;
      this.el.introTips.textContent = def.tips;
      this.el.pauseTitle.textContent = `Level ${def.id}: ${def.name}`;
      this.hideBanner();
      this.updateHud(this.game);
    }

    renderLevelsGrid() {
      const prog = this.getProgress();
      this.el.levelsGrid.innerHTML = '';

      Levels.forEach((lvl, idx) => {
        const unlocked = lvl.id <= prog.unlockedUpTo;
        const record = prog.completed ? prog.completed[lvl.id] : null;
        const card = document.createElement('button');
        card.className = 'level-card';
        card.disabled = !unlocked;

        const statusBadge = record
          ? `✓ ${record.bestTime.toFixed(1)}s`
          : (unlocked ? 'UNLOCKED' : 'LOCKED');

        card.innerHTML = `
          <div class="level-card-top">
            <span>LVL ${lvl.id} · ${lvl.difficulty.toUpperCase()}</span>
            <span>${statusBadge}</span>
          </div>
          <div class="level-card-title">${lvl.name}</div>
          <div class="level-card-desc">${lvl.objective}</div>
        `;

        card.addEventListener('click', () => {
          this.game.playSound('ui');
          this.game.loadLevel(idx, true);
        });

        this.el.levelsGrid.appendChild(card);
      });
    }

    showBanner(text) {
      this.el.bannerText.textContent = text;
      this.el.banner.classList.remove('hidden');
    }

    hideBanner() {
      this.el.banner.classList.add('hidden');
    }

    updateHud(game) {
      const rm = game.ropeManager;
      this.el.ropeCount.textContent = `${rm.ropes.length} / ${rm.maxRopes}`;

      // Rope slot pills
      if (this.el.ropeSlots.childElementCount !== rm.maxRopes) {
        this.el.ropeSlots.innerHTML = '';
        for (let i = 0; i < rm.maxRopes; i++) {
          const pill = document.createElement('button');
          pill.className = 'rope-slot-pill';
          pill.type = 'button';
          pill.addEventListener('click', () => rm.selectRope(i));
          this.el.ropeSlots.appendChild(pill);
        }
      }

      for (let i = 0; i < rm.maxRopes; i++) {
        const pill = this.el.ropeSlots.children[i];
        const rope = rm.ropes[i];
        pill.textContent = rope ? `R${i + 1}: ${Math.round(rope.restLength)}` : `R${i + 1}: --`;
        pill.classList.toggle('attached', Boolean(rope));
        pill.classList.toggle('selected', Boolean(rope) && i === rm.selectedIndex);
      }

      const active = rm.getSelectedRope();
      if (active) {
        const stateLabel = active.getStateLabel();
        const pct = Math.min(100, Math.round(active.tension * 100));
        this.el.ropeState.textContent = stateLabel;
        this.el.ropeState.style.color = active.getColor();
        this.el.ropeLength.textContent = `LEN: ${Math.round(active.restLength)}px`;
        this.el.tensionBar.style.width = `${pct}%`;
        this.el.tensionBar.style.backgroundColor = active.getColor();
      } else {
        this.el.ropeState.textContent = 'DETACHED';
        this.el.ropeState.style.color = '#94a3b8';
        this.el.ropeLength.textContent = 'LEN: --';
        this.el.tensionBar.style.width = '0%';
      }

      if (game.mistakesLeft !== null) {
        this.el.mistakesRow.classList.remove('hidden');
        this.el.mistakesVal.textContent = `${game.mistakesLeft} / ${game.level.maxMistakes}`;
      } else {
        this.el.mistakesRow.classList.add('hidden');
      }
    }

    showComplete(level, time, attaches) {
      const isFinal = level.id === Levels.length;
      this.el.completeTitle.textContent = isFinal ? 'All Trials Mastered!' : `Level ${level.id} Complete!`;
      this.el.completeSummary.textContent = isFinal
        ? 'You mastered every rope physics challenge from First Anchor to the Obsidian Core.'
        : `${level.name} cleared! Next trial unlocked.`;
      this.el.completeTime.textContent = `${time.toFixed(1)}s`;
      this.el.completeAttaches.textContent = `${attaches}`;
      this.el.btnNextLevel.textContent = isFinal ? 'Back to Menu' : 'Next Level';
      this.showScreen('COMPLETE');
    }

    showGameOver(reason) {
      this.el.gameoverReason.textContent = reason || 'Trial failed. Try adjusting your rope timing and length.';
      this.showScreen('GAMEOVER');
    }
  }

  global.Tether = global.Tether || {};
  global.Tether.UI = UI;
})(window);
