// Viết chữ ra giấy từng nét, rồi làm mờ để người học đồ theo.
const { glyphs, em } = await fetch('hand.json').then(r => r.json());
const NS = 'http://www.w3.org/2000/svg', calm = matchMedia('(prefers-reduced-motion:reduce)');
const s = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); return e; };
const clean = t => t.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...');
const glyph = c => glyphs[c] || glyphs[c.normalize('NFD')[0]] || glyphs[' '];
export const canWrite = t => [...clean(t)].every(c => glyphs[c]);
export const widthOf = (t, size) => [...clean(t)].reduce((a, c) => a + glyph(c)[0], 0) * size / em;
function wrap(text, size, width) {
  const out = []; let line = '';
  for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (line && widthOf(t, size) > width) { out.push(line); line = w; } else line = t; }
  out.push(line); return out;
}
export const rows = (text, size, width) => wrap(clean(text), size, width).length;
// marks: các từ cần tô dạ quang.
export function hand(text, { size = 34, width = 900, lh = size * 1.7, rule = false, marks = [], ghost = false } = {}) {
  text = clean(text);
  const lines = wrap(text, size, width), k = size / em, svg = s('svg', { width, height: lines.length * lh, viewBox: `0 0 ${width} ${lines.length * lh}`, class: 'hand' + (ghost ? ' ghost' : ''), role: 'img', 'aria-label': text });
  const paths = [], hit = new Set();
  for (const m of marks) for (const f of text.matchAll(new RegExp(`(?<![A-Za-z])${clean(m).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z])`, 'gi'))) for (let i = 0; i < f[0].length; i++) hit.add(f.index + i);
  let at = 0;
  lines.forEach((ln, i) => {
    const base = i * lh + lh * 0.68; let x = 0, from = null;
    if (rule) svg.append(s('path', { d: `M0 ${base + 3}H${width}`, class: 'rule' }));
    const row = [], mark = to => { if (from !== null) svg.append(s('rect', { x: from - 3, y: base - size * 0.52, width: to - from + 4, height: size * 0.62, class: 'mark' })); from = null; };
    [...ln].forEach((c, j) => {
      const [adv, ...st] = glyph(c), px = x * k;
      if (hit.has(at + j)) from ??= px; else mark(px);
      for (const d of st) row.push(s('path', { d, class: 'nib', transform: `translate(${px} ${base}) scale(${k} ${-k})` }));
      x += adv;
    });
    mark(x * k); svg.append(...row); paths.push(...row.map(p => ({ p, x: +p.getAttribute('transform').match(/\(([\d.]+)/)[1], y: base }))); at += ln.length + 1;
  });
  svg.style.setProperty('--nib', (ghost ? 3 : 2.5) * Math.max(1, size / 46) / k + 'px');
  const hide = () => { svg.classList.add('wait'); for (const q of paths) { q.len ??= q.p.getTotalLength() || 1; q.p.style.strokeDasharray = `${q.len} ${q.len + 9}`; q.p.style.strokeDashoffset = q.len; q.p.style.visibility = 'hidden'; } };
  const full = () => { svg.classList.remove('wait'); for (const q of paths) q.p.removeAttribute('style'); };
  // Trả về khi viết xong. job.stop: bỏ dở; job.skip: hiện hết ngay.
  const write = (job, { pen, most = 2400 } = {}) => new Promise(res => {
    if (job.skip || job.stop || calm.matches) { full(); return res(); }
    if (!paths.length) return res();
    hide(); const total = paths.reduce((a, q) => a + q.len * k + 14, 0), speed = Math.max(0.42, total / most); let i = 0, done = 0, t0 = performance.now();
    const tick = t => {
      if (job.skip || job.stop) { full(); pen?.hide(); return res(); }
      let go = Math.min(60, Math.max(0, t - t0)) * speed; t0 = t;
      while (go > 0 && i < paths.length) {
        const q = paths[i], L = q.len * k + 14, take = Math.min(go, L - done); go -= take; done += take;
        const f = Math.min(1, done / (q.len * k || 1)); q.p.style.visibility = ''; q.p.style.strokeDashoffset = q.len * (1 - f);
        if (pen) { const o = q.p.getPointAtLength(q.len * f); pen.at(svg, q.x + o.x * k, q.y - o.y * k); }
        if (done >= L - 0.01) { q.p.style.strokeDasharray = 'none'; i++; done = 0; }
      }
      if (i < paths.length) requestAnimationFrame(tick); else { full(); pen?.hide(); res(); }
    };
    requestAnimationFrame(tick);
  });
  return { el: svg, hide, full, write };
}
