// Girar, tocar e aproximar. Com inPage o planeta divide a tela com a página: a rolagem continua sendo dela.
export const gestures = (canvas, planet, { onTap, inPage = false }) => {
  const touches = new Map();
  let moved = 0, speed = { x: 0, y: 0 }, lastMove = 0, pinch = 0;
  const spread = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  canvas.addEventListener('pointerdown', e => {
    if (e.button) return;
    canvas.setPointerCapture(e.pointerId); touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 1) { moved = 0; pinch = 0; speed = { x: 0, y: 0 }; planet.drag(0, 0); }
    if (touches.size === 2) { pinch = spread(); moved = 99; }
  });
  canvas.addEventListener('pointermove', e => {
    const p = touches.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y, dt = Math.max(1, e.timeStamp - lastMove) / 1000;
    p.x = e.clientX; p.y = e.clientY; lastMove = e.timeStamp;
    if (touches.size === 2) { const d = spread(); planet.zoomBy(d / (pinch || d)); pinch = d; return; }
    moved += Math.hypot(dx, dy);
    if (moved > 5) { planet.drag(dx, dy); speed = { x: speed.x * 0.6 + dx / dt * 0.4, y: speed.y * 0.6 + dy / dt * 0.4 }; }
  });
  const lift = e => {
    if (!touches.delete(e.pointerId) || touches.size) return;
    if (e.type === 'pointerup' && moved <= 5) { const b = canvas.getBoundingClientRect(); onTap(planet.pick(e.clientX - b.left, e.clientY - b.top)); }
    else if (e.type === 'pointerup' && !pinch && e.timeStamp - lastMove < 60) planet.fling(speed.x, speed.y);
    pinch = 0;
  };
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  // Pinça no trackpad chega como roda + Ctrl.
  canvas.addEventListener('wheel', e => { if (inPage && !e.ctrlKey) return; e.preventDefault(); planet.zoomBy(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015))); }, { passive: false });
  canvas.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const d = { ArrowLeft: [-0.35, 0], ArrowRight: [0.35, 0], ...(inPage ? {} : { ArrowUp: [0, -0.35], ArrowDown: [0, 0.35] }) }[e.key];
    if (d) { e.preventDefault(); planet.nudge(...d); }
    if (e.key === '+' || e.key === '=') planet.zoomBy(1.15);
    if (e.key === '-') planet.zoomBy(1 / 1.15);
    if (e.key === 'Home' && !inPage) planet.goHome();
  });
};
