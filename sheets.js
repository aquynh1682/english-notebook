// Mỗi bài là một chuỗi tờ giấy trắng rộng 900, cao 640 (đơn vị logic).
import { hand, widthOf, rows, canWrite } from './hand.js';
import { say } from './speech.js';
export const PAPER = { w: 900, h: 640 };
export const h = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(9).filter(x => x != null && x !== false)); return e;
};
export const btn = (label, onclick, cls = '', extra = {}) => h('button', { type: 'button', class: cls, onclick, ...extra }, label);
const fitSize = (t, max, width) => Math.min(max, Math.floor(max * width / widthOf(t, max)));
const viet = (t, cls = '') => h('p', { class: 'viet ' + cls }, t);

// play: các bước hiện ra lần lượt. Bước là nét viết {write} hoặc phần tử HTML.
function wordSheet(x) {
  const big = hand(x.en, { size: fitSize(x.en, 118, 780), lh: 150 }), ex = hand(x.ex, { size: fitSize(x.ex, 38, 880), lh: 56 }), g = fitSize(x.en, 62, 780);
  const reps = Math.max(1, Math.min(3, Math.floor(900 / (widthOf(x.en, g) + 70)))), cell = 900 / reps;
  const trace = n => Array.from({ length: reps }, (_, i) => i < n ? hand(x.en, { size: g, width: cell - 40, lh: 92, ghost: true }) : null);
  const r1 = trace(reps), r2 = trace(1), row = (r, label) => h('div', { class: 'row' }, r.map(q => h('div', { style: `width:${cell}px` }, q?.el)), label && h('small', {}, label));
  const mean = viet([h('span', { class: 'ipa' }, x.ipa), ' ', x.vi], 'mean'), exv = viet(x.exVi, 'sub'), a = row(r1), b = row(r2), last = row([], 'Viết lại, không nhìn');
  return { sec: 0, el: h('div', {}, btn(big.el, () => say(x.en), 'tap'), mean, btn(ex.el, () => say(x.ex), 'tap'), exv, h('div', { class: 'practice' }, a, b, last)),
    play: [big, () => say(x.en), mean, ex, exv, a, ...r1, b, r2[0], last] };
}
function readSheets(r, words, caption) {
  const size = 34, lh = 57, out = []; let cur = [], used = 82;
  const flush = () => { if (cur.length) out.push(cur); cur = []; used = 0; };
  for (const l of r.lines) { const n = rows(l.en, size, 900) * lh; if (used + n > 560) flush(); cur.push(l); used += n; }
  flush();
  return out.map((ls, i) => {
    const title = i === 0 && (canWrite(r.title) ? hand(r.title, { size: fitSize(r.title, 50, 880), lh: 82 }) : viet(r.title, 'head')), hs = ls.map(l => hand(l.en, { size, lh, marks: words }));
    const cap = viet('Chạm vào câu để nghe và xem nghĩa.', 'cap');
    return { sec: 1, trace: true, el: h('div', {}, title && (title.el || title), ls.map((l, j) => btn(hs[j].el, () => { say(l.en); cap.textContent = l.vi; cap.classList.add('red'); }, 'tap')), cap), play: [title, ...hs, cap].filter(Boolean), most: 9000 / (hs.length + 1) };
  });
}
function askSheet(r) {
  const hints = r.questions.map(q => hand(q.a, { size: 34, lh: 60, ghost: true }));
  return { sec: 1, hints, el: h('div', { class: 'ask' }, r.questions.map((q, i) => h('div', {}, viet(q.q), h('div', { class: 'lines two' }, hints[i].el)))), play: [] };
}
function patternSheet(d) {
  const hs = d.patterns.map(p => hand(p.en, { size: fitSize(p.en, 38, 880), lh: 62 }));
  const title = viet(d.note.title, 'title'), note = viet(d.note.text, 'note');
  return { sec: 2, trace: true, el: h('div', {}, title, note, d.patterns.map((p, i) => [btn(hs[i].el, () => say(p.en), 'tap'), viet(p.vi, 'sub')])), play: [title, note, ...hs], most: 1900 };
}
const writeSheet = (t, n) => ({ sec: 2, el: h('div', {}, viet(t, 'task'), h('div', { class: 'lines', style: `--n:${t.length > 200 ? n - 1 : n}` })), play: [] });
function recallSheets(W) {
  const all = W.days.flatMap(d => d.words), out = [];
  for (let i = 0; i < all.length; i += 12) {
    const part = all.slice(i, i + 12), hints = part.map(x => hand(x.en, { size: fitSize(x.en, 38, 380), width: 400, lh: 58, ghost: true }));
    out.push({ sec: 0, hints, el: h('div', { class: 'recall' }, part.map((x, j) => h('div', {}, h('div', { class: 'lines one' }, hints[j].el), viet(x.vi, 'sub')))), play: [] });
  }
  return out;
}
export const NAMES = ['Từ vựng', 'Đọc', 'Viết'];
export function sheets(W, d) {
  if (d === 7) return [...recallSheets(W), ...readSheets(W.review.reading, []), askSheet(W.review.reading), writeSheet(W.review.write, 8), { sec: 2, play: [], el: h('div', {}, viet('Tự chấm, khoanh vào ô bạn làm được', 'title'), W.review.pass.map(t => viet(t, 'pass'))) }];
  const D = W.days[d - 1];
  return [...D.words.map(wordSheet), ...readSheets(D.reading, D.words.map(x => x.en)), askSheet(D.reading), patternSheet(D), writeSheet(D.write[0], 8), writeSheet(D.write[1], 8)];
}
