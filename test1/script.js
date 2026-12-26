// Popups for road stops and papers. CSS already shows them on hover and keyboard focus.
// This adds: a tap or click pins one open (aria-expanded) and closes the others.
for (const li of document.querySelectorAll('.stop, .paper')) {
  const tap = li.querySelector('.tap');
  tap.addEventListener('click', () => {
    const on = !li.classList.contains('open');
    for (const o of li.parentElement.querySelectorAll('.open')) {
      o.classList.remove('open');
      o.querySelector('.tap').setAttribute('aria-expanded', 'false');
    }
    li.classList.toggle('open', on);
    tap.setAttribute('aria-expanded', on);
  });
}

// Road glow: stop i of n shows its share of the moving blue band (see .glow in style.css).
const stops = document.querySelectorAll('.stop');
stops.forEach((s, i) => s.style.cssText = `--i: ${i}; --n: ${stops.length}`);

// Papers: each popup goes to the nearest spot (at most 160px from its label) that covers the least text,
// trying four widths. Wide screens only; narrow ones show it inline. "mid" papers open beside their title (24px from its text, on the far side from the leader),
// 28rem wide (22rem if that does not fit in the section, else the normal search): "up" ones top-aligned with the title, "down" ones bottom-aligned with the label's last line.
function place() {
  const lis = [...document.querySelectorAll('.paper')], pops = lis.map(li => li.querySelector('.pop'));
  pops.forEach(p => p.removeAttribute('style'));
  if (innerWidth < 900) return;
  const rect = e => e.getBoundingClientRect(), sec = rect(document.getElementById('publications'));
  const text = [...document.querySelectorAll('#publications :is(h2, .sub, .end, .tap, .earlier-h, .earlier li)')].map(rect);
  const taps = lis.map(li => rect(li.querySelector('.tap'))), boxes = lis.map(rect);
  const cover = (x, y, w, h, r) => Math.max(0, Math.min(x + w, r.right + 8) - Math.max(x, r.left - 8)) * Math.max(0, Math.min(y + h, r.bottom + 8) - Math.max(y, r.top - 8));
  const widths = [44, 36, 28, 22]; // rem
  const sizes = widths.map(rem => { // popups are absolute, so sizing them moves nothing else
    pops.forEach(p => p.style.cssText = `display: block; width: ${rem}rem`);
    return pops.map(p => [p.offsetWidth, p.offsetHeight]);
  });
  lis.forEach((li, i) => {
    if (li.classList.contains('mid')) {
      const range = document.createRange(); // the title's text, not its full-width block
      range.selectNodeContents(li.querySelector('.t'));
      const t = rect(range), r = li.classList.contains('r'), room = r ? t.left - 24 - sec.left : sec.right - t.right - 24;
      const k = [2, 3].find(k => sizes[k][i][0] <= room);
      if (k) {
        const [w, h] = sizes[k][i];
        const x = r ? t.left - 24 - w : t.right + 24, y = Math.max(sec.top + 8, li.classList.contains('up') ? t.top : taps[i].bottom - h);
        pops[i].style.cssText = `width: ${widths[k]}rem; left: ${x - boxes[i].left}px; top: ${y - boxes[i].top}px`;
        return;
      } // no room beside the title (narrow wide screens): nearest-spot search below
    }
    const t = taps[i];
    let best = { cost: Infinity };
    widths.forEach((rem, k) => {
      const [w, h] = sizes[k][i];
      for (let x = Math.max(8, t.left - w - 160); x <= Math.min(innerWidth - w - 24, t.right + 160); x += 24)
        for (let y = Math.max(sec.top + 8, t.top - h - 160); y <= Math.min(sec.bottom - h - 8, t.bottom + 160); y += 12) {
          const gap = Math.hypot(Math.max(0, t.left - x - w, x - t.right), Math.max(0, t.top - y - h, y - t.bottom));
          if (gap > 160 || gap >= best.cost) continue; // cost is never below gap
          const cost = text.reduce((s, r) => s + cover(x, y, w, h, r), 0) * 100 + cover(x, y, w, h, t) * 1e6 + gap; // never over its own title
          if (cost < best.cost) best = { cost, x, y, rem };
        }
    });
    console.assert(best.rem, 'no popup spot found', li);
    pops[i].style.cssText = `width: ${best.rem}rem; left: ${best.x - boxes[i].left}px; top: ${best.y - boxes[i].top}px`;
  });
}
place();
document.fonts.ready.then(place); // label sizes change when the bundled fonts arrive
let queued = 0; // place() takes ~50 ms, so run it at most once per frame while the window is resized
addEventListener('resize', () => queued ||= requestAnimationFrame(() => { queued = 0; place(); }));

// Landing waves lean with the pointer: --mx, --my in -1..1, written at most once per frame.
// style.css uses them only on wide hover screens without reduced motion; it moves the wave layers, never the text, photo or cat.
const land = document.querySelector('.land');
let mx = 0, my = 0, leaned = 0;
const lean = (x, y) => {
  mx = x; my = y;
  leaned ||= requestAnimationFrame(() => { leaned = 0; land.style.setProperty('--mx', mx.toFixed(3)); land.style.setProperty('--my', my.toFixed(3)); });
};
land.addEventListener('pointermove', e => lean(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1), { passive: true });
land.addEventListener('pointerleave', () => lean(0, 0));
