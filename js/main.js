(function (global) {
  'use strict';

  function bootstrap() {
    const canvas = document.getElementById('game-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (global.Tether.activeGame) {
        global.Tether.activeGame.handleResize(w, h);
      }
    };

    window.addEventListener('resize', resize);

    if (global.Tether.Game) {
      const game = new global.Tether.Game(canvas, ctx);
      global.Tether.activeGame = game;
      resize();
      game.startLoop();
    } else {
      resize();
    }
  }

  window.addEventListener('DOMContentLoaded', bootstrap);
})(window);
