(function (global) {
  'use strict';

  const STORAGE_KEY = 'tether_rope_physics_save_v1';

  const Storage = {
    memoryFallback: { unlockedUpTo: 1, completed: {} },

    load() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return { unlockedUpTo: 1, completed: {} };
        const parsed = JSON.parse(raw);
        return {
          unlockedUpTo: Math.max(1, Number(parsed.unlockedUpTo) || 1),
          completed: parsed.completed && typeof parsed.completed === 'object' ? parsed.completed : {},
        };
      } catch (_err) {
        return {
          unlockedUpTo: this.memoryFallback.unlockedUpTo,
          completed: { ...this.memoryFallback.completed },
        };
      }
    },

    save(data) {
      this.memoryFallback = {
        unlockedUpTo: data.unlockedUpTo,
        completed: { ...data.completed },
      };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch (_err) {
        // Fallback already stored in memory
      }
    },

    recordCompletion(levelId, time, attaches) {
      const data = this.load();
      const prev = data.completed[levelId];
      if (!prev) {
        data.completed[levelId] = { bestTime: time, bestAttaches: attaches };
      } else {
        data.completed[levelId] = {
          bestTime: Math.min(prev.bestTime, time),
          bestAttaches: Math.min(prev.bestAttaches, attaches),
        };
      }
      if (levelId + 1 > data.unlockedUpTo) {
        data.unlockedUpTo = levelId + 1;
      }
      this.save(data);
      return data;
    },

    reset() {
      const fresh = { unlockedUpTo: 1, completed: {} };
      this.save(fresh);
      return fresh;
    },
  };

  global.Tether = global.Tether || {};
  global.Tether.Storage = Storage;
})(window);
