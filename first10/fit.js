window.LAY = { k: 1, H: 844, dy: 0 };
(() => {
  const R = document.documentElement.style, B = document.body;
  window.fit = () => {
    const w = innerWidth, h = innerHeight, a = h / w * 390; let H, k, wide = false;
    if (a < 560) { wide = true; H = h >= 760 ? 844 : 700; k = h / H; } else if (a < 640) { H = 640; k = h / 640; } else { H = Math.min(a, 930); k = w / 390; }
    const d = Math.max(0, 844 - H), dy = Math.min(62, d), room = H - 654 + dy, set = (n, v) => R.setProperty('--' + n, v);
    Object.assign(LAY, { k, H, dy, d, room }); set('k', k.toFixed(5)); set('H', H.toFixed(1)); set('d', d.toFixed(1)); set('dy', dy.toFixed(1)); set('ws', Math.max(.74, 1 - d / 700).toFixed(4)); set('x', ((w - 390 * k) / 2).toFixed(1) + 'px'); set('y', Math.max(0, (h - H * k) / 2).toFixed(1) + 'px'); set('cs', Math.min(1, Math.max(.5, (room - 12) / 158)).toFixed(3));
    B.classList.toggle('wide', wide); B.classList.toggle('tight', room < 128); B.classList.toggle('short', d > 40); window.refit && refit();
  };
  fit(); addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250));
  document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());
})();
