import * as db from './store.js';
import { today, fresh, grade, due } from './srs.js';
import { say, stop } from './speech.js';
import { Ink, tool } from './ink.js';
import { h, btn, sheets, NAMES, PAPER } from './sheets.js';

const root = document.getElementById('app');
const PREVIEW = window.name === 'xem-truoc'; // bản xem trước trên web: không tải file, không offline
const { plan, books, weeks } = await fetch('content.json').then(r => r.json());
const S = Object.assign({ done: {}, cards: {}, log: {} }, await db.get('state'));
const save = () => db.set('state', S).catch(() => toast('Không lưu được. Kiểm tra dung lượng trống của iPad.'));
const key = (w, d) => `${w}-${d}`, bookOf = w => Math.floor((w - 1) / 4);
const word = id => { const [w, d, i] = id.split('-').map(Number); return weeks[w]?.days[d - 1]?.words[i]; };
const dueNow = () => due(S.cards, today()).filter(word);
const dayTitle = (w, d) => d === 7 ? (plan[w - 1].test ? 'Kiểm tra cuối quyển' : 'Ôn cuối tuần') : weeks[w].days[d - 1].title;
function nextDay() { for (const p of plan) if (weeks[p.week]) for (let d = 1; d <= 7; d++) if (!S.done[key(p.week, d)]) return [p.week, d]; return null; }
function toast(msg) {
  document.querySelector('.toast')?.remove();
  const t = h('div', { class: 'toast', role: 'status' }, msg); document.body.append(t); setTimeout(() => t.remove(), 3500);
}
let leave = null;
function show(cls, ...kids) { stop(); leave?.(); leave = null; root.className = cls; root.replaceChildren(...kids); window.scrollTo(0, 0); }

/* ---------- Kệ vở ---------- */
let openBook = null;
const cover = (i, big) => [h('span', { class: 'glyph', 'aria-hidden': 'true' }, books[i].letter), h('span', { class: 'label' }, h('b', {}, `Quyển ${books[i].letter}`), h('span', {}, books[i].name), big && h('span', { class: 'who' }, `Tuần ${i * 4 + 1} đến ${i * 4 + 4}`))];
function home() {
  const n = nextDay(), nd = dueNow().length, cur = n ? bookOf(n[0]) : 5, b = openBook ?? cur;
  show('shelf',
    h('section', { class: 'today' },
      btn(cover(cur, true), () => n && lesson(...n), `book big b${cur}`, { 'aria-label': `Mở quyển ${books[cur].letter}` }),
      h('div', { class: 'now' },
        n ? [h('p', {}, `Tuần ${n[0]}, ngày ${n[1]}`), h('h1', {}, dayTitle(...n)), btn(Object.keys(S.done).length ? 'Mở vở học tiếp' : 'Mở vở', () => lesson(...n), 'go')] : h('h1', {}, 'Bạn đã học hết các bài hiện có'),
        nd > 0 && btn([h('b', {}, nd), h('span', {}, 'từ cần ôn hôm nay')], cards, 'deck'),
        nd > 60 && h('p', {}, 'Từ cần ôn đang dồn lại. Hôm nay nên ôn trước, để bài mới sang mai.'))),
    h('nav', { class: 'books', 'aria-label': 'Sáu quyển vở' }, books.map((_, i) => btn(cover(i), () => { openBook = i; home(); document.querySelector('.toc').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, `book b${i}${i === b ? ' on' : ''}`, { 'aria-pressed': i === b }))),
    h('section', { class: 'toc' }, h('h2', {}, `Mục lục quyển ${books[b].letter}`), h('ol', {}, plan.slice(b * 4, b * 4 + 4).map(p => h('li', {},
      h('div', {}, h('h3', {}, `Tuần ${p.week}. ${p.topic}`), h('p', {}, weeks[p.week] ? weeks[p.week].canDo : 'Bài đang được soạn.')),
      weeks[p.week] && h('div', { class: 'days' }, [1, 2, 3, 4, 5, 6, 7].map(d => { const ok = S.done[key(p.week, d)]; return btn(d === 7 ? (p.test ? 'Thi' : 'Ôn') : d, () => lesson(p.week, d), ok ? 'done' : n && n[0] === p.week && n[1] === d ? 'next' : '', { 'aria-label': `Tuần ${p.week}, ngày ${d}: ${dayTitle(p.week, d)}${ok ? ', đã học' : ''}` }); })))))),
    h('footer', {}, btn('Lưu bản sao vở', backup), btn('Khôi phục', restore), h('p', {}, 'Vở nằm trên iPad này. Nên lưu một bản sao mỗi tuần.')));
}
async function backup() {
  if (PREVIEW) return toast('Bản xem trước không lưu file được. App thật trên iPad thì có.');
  const data = { app: 'vo-tieng-anh', v: 2, state: S, ink: {} };
  for (const k of await db.keys()) if (String(k).startsWith('giay:')) data.ink[k] = await db.get(k);
  const f = new File([JSON.stringify(data)], `vo-tieng-anh-${new Date().toLocaleDateString('sv')}.json`, { type: 'application/json' });
  if (navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] }).catch(() => {});
  h('a', { href: URL.createObjectURL(f), download: f.name }).click();
}
function restore() {
  const i = h('input', { type: 'file', accept: 'application/json,.json' });
  i.onchange = async () => {
    try {
      const d = JSON.parse(await i.files[0].text());
      if (d.app !== 'vo-tieng-anh' || d.v !== 2 || !d.state?.done || !d.state?.cards) throw 0;
      for (const [k, v] of Object.entries(d.ink || {})) if (k.startsWith('giay:') && Array.isArray(v)) await db.set(k, v);
      Object.assign(S, { done: d.state.done, cards: d.state.cards, log: d.state.log || {} }); await save(); home(); toast('Đã khôi phục vở.');
    } catch { toast('File này không phải bản sao của Vở tiếng Anh.'); }
  };
  i.click();
}

/* ---------- Tờ giấy trắng: chữ tự viết ra, rồi mờ đi để đồ theo ---------- */
function lesson(w, d) {
  const id = key(w, d), all = sheets(weeks[w], d), seen = new Set();
  let at = 0, job = {};
  const canvas = h('canvas', { 'aria-hidden': 'true' }), paper = h('div', { class: 'paper' }), nib = h('div', { class: 'nibpen', hidden: true }), stage = h('main', { class: 'stage' }, paper, canvas, nib);
  const tabs = h('nav', { class: 'tabs', 'aria-label': 'Các phần trong bài' }), foot = h('div', { class: 'turn' }), tray = h('div', { class: 'tray', role: 'group', 'aria-label': 'Hộp bút' }), tools = h('div', { class: 'tools' });
  // Chạm vào chỗ trống khi chữ đang viết: hiện hết ngay.
  const ink = new Ink(canvas, null, () => { if (job.busy) { job.skip = true; return true; } return false; });
  const pen = { at(svg, x, y) { const a = svg.getBoundingClientRect(), b = stage.getBoundingClientRect(); nib.hidden = false; nib.style.transform = `translate(${a.left - b.left + x * ink.k}px,${a.top - b.top + y * ink.k}px)`; }, hide() { nib.hidden = true; } };
  const run = async sh => {
    job.stop = true; const me = job = { busy: true, stop: false, skip: false };
    for (const q of sh.play) if (q.hide) q.hide(); else if (q.classList) q.classList.add('soon');
    for (const q of sh.play) {
      if (me.stop) return;
      if (q.write) await q.write(me, { pen, most: sh.most }); else if (q.classList) { q.classList.remove('soon'); if (!me.skip) await new Promise(r => setTimeout(r, 260)); } else if (!me.stop) q();
    }
    me.busy = false; pen.hide();
  };
  const go = n => {
    stop(); at = n; const sh = all[at], k = `giay:${id}:${at + 1}`; pen.hide();
    paper.replaceChildren(sh.el); paper.classList.remove('faint');
    ink.open(st => db.set(k, st).catch(() => toast('Không lưu được nét viết. Kiểm tra dung lượng iPad.')));
    db.get(k).then(st => { if (at === n) ink.load(st); });
    tabs.replaceChildren(...NAMES.map((t, i) => btn(t, () => go(all.findIndex(x => x.sec === i)), sh.sec === i ? 'on' : '', { 'aria-current': sh.sec === i ? 'step' : null })), h('span', {}, `${at + 1}/${all.length}`));
    foot.replaceChildren(btn('Quay lại', () => go(at - 1), '', { disabled: at === 0 }), at === all.length - 1 ? btn('Học xong', finish, 'go') : btn('Tiếp', () => go(at + 1), 'go'));
    const extra = [];
    if (sh.trace) { const b = btn('Mờ đi để tôi viết theo', () => { job.skip = true; b.textContent = paper.classList.toggle('faint') ? 'Hiện chữ đậm' : 'Mờ đi để tôi viết theo'; }); extra.push(b); }
    if (sh.hints) {
      let on = false; sh.hints.forEach(q => q.hide());
      const b = btn('Gợi ý bằng chữ mờ', async () => { on = !on; b.textContent = on ? 'Giấu gợi ý' : 'Gợi ý bằng chữ mờ'; job.stop = true; const me = job = { busy: on }; if (!on) return sh.hints.forEach(q => q.hide()); for (const q of sh.hints) if (!me.stop) await q.write(me, { pen, most: 700 }); me.busy = false; }); extra.push(b);
    }
    if (sh.play.some(q => q.write)) extra.push(btn('Xem viết lại', () => { paper.classList.remove('faint'); go(at); run(sh); }));
    tools.replaceChildren(...extra);
    if (seen.has(at)) { job.stop = true; job = {}; } else { seen.add(at); run(sh); }
  };
  const fit = () => {
    const w_ = stage.clientWidth, h_ = stage.clientHeight, k = Math.min((w_ - 32) / PAPER.w, (h_ - 12) / PAPER.h), ox = (w_ - PAPER.w * k) / 2, oy = Math.min(70, (h_ - PAPER.h * k) / 2);
    paper.style.transform = `translate(${ox}px,${oy}px) scale(${k})`; ink.place(w_, h_, k, ox, oy);
  };
  const names = { xanh: 'Bút bi xanh', do: 'Bút đỏ', vang: 'Bút dạ quang', tay: 'Cục tẩy' };
  const pens = () => tray.replaceChildren(...Object.keys(names).map(t => btn(h('i', {}), () => { tool.pen = t; pens(); }, `pen ${t}${tool.pen === t ? ' on' : ''}`, { 'aria-label': names[t], 'aria-pressed': tool.pen === t })), btn('Hoàn tác', () => ink.undo(), 'undo'));
  const finish = async () => {
    const now = today();
    if (!S.done[id]) { S.done[id] = now; if (d < 7) weeks[w].days[d - 1].words.forEach((_, i) => { S.cards[`${id}-${i}`] ??= fresh(now); }); }
    S.log[now] = 1; await save(); openBook = null; done(w, d);
  };
  pens();
  show('desk', h('header', { class: 'bar' }, btn('Kệ vở', home), h('h1', {}, dayTitle(w, d)), tabs), stage, h('div', { class: 'under' }, tray, tools, foot));
  const ro = new ResizeObserver(fit); ro.observe(stage); leave = () => { ro.disconnect(); job.stop = true; }; fit(); go(0);
}

/* ---------- Học xong: mang bài sang Claude để luyện nói ---------- */
function talk(w, d) {
  const W = weeks[w], days = d === 7 ? W.days : [W.days[d - 1]], words = days.flatMap(x => x.words.map(y => y.en)), pats = days.flatMap(x => x.patterns.map(y => y.en)).slice(0, 8);
  return `Hãy luyện nói tiếng Anh với tôi. Tôi là người Việt, mới học đến tuần ${w} trên 24, trình độ ${w <= 4 ? 'mới bắt đầu' : w <= 12 ? 'A1' : 'A2'}.
Chủ đề hôm nay: ${plan[w - 1].topic}.
Từ tôi vừa học: ${words.join(', ')}.
Mẫu câu: ${pats.join(' / ')}

Cách luyện:
- Đóng vai trong một tình huống đời thường dùng các từ trên. Mỗi lượt chỉ nói 1 đến 2 câu ngắn rồi hỏi tôi một câu.
- Chỉ dùng tiếng Anh đơn giản. Khi tôi bí, gợi ý bằng tiếng Việt.
- Tôi nói sai thì cho tôi câu đúng, để tôi nói lại, rồi đi tiếp.
- Sau khoảng 10 lượt, tóm tắt bằng tiếng Việt 3 lỗi tôi cần sửa.
Bắt đầu đi.`;
}
function done(w, d) {
  const text = talk(w, d), box = h('textarea', { readonly: true, 'aria-label': 'Lời nhắn cho Claude', rows: 9 }); box.value = text;
  show('after', h('section', { class: 'slip' }, h('h1', {}, 'Xong bài hôm nay'), h('p', {}, 'Giờ mang những từ vừa học đi nói. Chép lời nhắn này, dán vào Claude, rồi bật chế độ giọng nói.'), box,
    h('div', { class: 'acts' }, btn('Chép lời nhắn', async () => { try { await navigator.clipboard.writeText(text); toast('Đã chép. Mở Claude và dán vào.'); } catch { box.select(); toast('Hãy giữ vào phần chữ để chép.'); } }, 'go'), h('a', { href: 'https://claude.ai/new', target: '_blank', rel: 'noopener' }, 'Mở Claude'), btn('Về kệ vở', home))));
}

/* ---------- Ôn từ bằng thẻ ---------- */
function cards() {
  const queue = dueNow().slice(0, 40), total = queue.length, again = new Set(); let left = total;
  const spot = h('div', { class: 'spot' }), count = h('p', {});
  const next = () => {
    if (!queue.length) { count.textContent = ''; return spot.replaceChildren(h('div', { class: 'card' }, h('p', { class: 'q' }, `Đã ôn ${total} từ`), btn('Về kệ vở', home, 'go'))); }
    const id = queue[0], x = word(id); count.textContent = `Còn ${left} từ`;
    const front = h('div', { class: 'card' }, h('p', { class: 'q' }, x.vi), h('p', {}, 'Nói hoặc viết ra từ tiếng Anh trước khi lật.'), btn('Lật thẻ', () => { say(x.en); spot.replaceChildren(back); }, 'go'));
    const mark = g => { if (!again.has(id)) { S.cards[id] = grade(S.cards[id], g, today()); save(); } queue.shift(); if (g === 0) { again.add(id); queue.push(id); } else left--; next(); };
    const back = h('div', { class: 'card back' }, btn(x.en, () => say(x.en), 'q en'), h('p', { class: 'ipa' }, x.ipa), h('p', { class: 'ex' }, x.ex), h('p', {}, x.exVi), h('div', { class: 'grades' }, btn('Quên', () => mark(0), 'g0'), btn('Nhớ chậm', () => mark(1), 'g1'), btn('Nhớ ngay', () => mark(2), 'g2')));
    spot.replaceChildren(front);
  };
  show('review', h('header', { class: 'bar' }, btn('Kệ vở', home), h('h1', {}, 'Ôn từ'), count), spot); next();
}

navigator.storage?.persist?.();
if (!PREVIEW && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
home();
if (!PREVIEW && db.temporary()) toast('Máy không cho lưu dữ liệu. Vở sẽ mất khi đóng app.');
