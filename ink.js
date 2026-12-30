// Lớp mực phủ kín tờ giấy. Nét lưu theo toạ độ của tờ giấy, nên không lệch khi xoay máy.
export const PENS = { xanh: { color: '#1f49c7', w: 2 }, do: { color: '#e0331f', w: 2 }, vang: { color: '#ffe14d', w: 17 } };
export const tool = { pen: 'xanh' }; // 'xanh' | 'do' | 'vang' | 'tay'
let penSeen = false;
export class Ink {
  constructor(canvas, onChange, onTap) {
    this.onTap = onTap; this.k = 1; this.ox = 0; this.oy = 0;
    this.c = canvas; this.g = canvas.getContext('2d'); this.onChange = onChange; this.strokes = []; this.past = []; this.cur = null; this.touched = false;
    canvas.addEventListener('pointerdown', e => this.down(e));
    canvas.addEventListener('pointermove', e => this.move(e));
    canvas.addEventListener('pointerup', e => this.up(e));
    canvas.addEventListener('pointercancel', () => { this.cur = null; this.draw(); });
    canvas.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  }
  open(onChange) { this.onChange = onChange; this.strokes = []; this.past = []; this.cur = null; this.touched = false; this.draw(); }
  load(s) { if (!this.touched) { this.strokes = s || []; this.draw(); } }
  // k: tỉ lệ phóng tờ giấy; ox, oy: vị trí góc trên trái của tờ giấy trong khung.
  place(w, h, k, ox, oy) { const d = window.devicePixelRatio || 1; Object.assign(this, { d, k, ox, oy }); this.c.width = Math.round(w * d); this.c.height = Math.round(h * d); this.draw(); }
  pt(e) {
    const r = this.c.getBoundingClientRect(), f = n => Math.round(n * 10) / 10;
    return [f((e.clientX - r.left - this.ox) / this.k), f((e.clientY - r.top - this.oy) / this.k), Math.round((e.pressure || 0.5) * 100)];
  }
  down(e) {
    if (e.pointerType === 'pen') penSeen = true;
    if (this.cur || e.button > 0) return;
    this.c.setPointerCapture(e.pointerId);
    // Đã dùng Pencil thì ngón tay chỉ để chạm nút, không để lại mực.
    this.cur = { id: e.pointerId, x: e.clientX, y: e.clientY, tap: true, dry: penSeen && e.pointerType === 'touch', s: { t: tool.pen, p: [this.pt(e)] } };
  }
  move(e) {
    const c = this.cur; if (!c || e.pointerId !== c.id) return;
    if (c.tap && Math.hypot(e.clientX - c.x, e.clientY - c.y) < 5) return;
    const first = c.tap; c.tap = false; if (c.dry) return;
    if (first) this.before = this.strokes;
    const all = e.getCoalescedEvents?.() ?? [];
    for (const x of all.length ? all : [e]) {
      const p = this.pt(x);
      if (c.s.t === 'tay') this.erase(p); else { c.s.p.push(p); if (c.s.t !== 'vang') this.seg(c.s, c.s.p.length - 1); }
    }
    if (c.s.t === 'vang') { this.draw(); this.stroke(c.s); }
  }
  up(e) {
    const c = this.cur; if (!c || e.pointerId !== c.id) return; this.cur = null;
    if (c.tap) {
      if (this.press(e) || this.onTap?.()) return;
      if (c.dry || c.s.t === 'vang') return;
      this.before = this.strokes; if (c.s.t === 'tay') this.erase(c.s.p[0]);
    }
    if (c.dry) return;
    if (c.s.t !== 'tay') this.strokes = [...this.strokes, c.s];
    if (this.strokes !== this.before) { this.past.push(this.before); this.touched = true; this.draw(); this.onChange(this.strokes); }
  }
  // Chạm nhẹ lên chữ hoặc nút in trên trang: chuyển cú chạm xuống lớp dưới.
  press(e) {
    this.c.style.pointerEvents = 'none';
    const b = document.elementFromPoint(e.clientX, e.clientY)?.closest('button, a'); this.c.style.pointerEvents = '';
    b?.click(); return !!b;
  }
  erase([x, y]) {
    const left = this.strokes.filter(s => !s.p.some(q => Math.hypot(q[0] - x, q[1] - y) < (s.t === 'vang' ? 12 : 9)));
    if (left.length !== this.strokes.length) { this.strokes = left; this.draw(); }
  }
  undo() { if (!this.past.length) return false; this.strokes = this.past.pop(); this.draw(); this.onChange(this.strokes); return true; }
  seg(s, i) {
    const g = this.g, k = 1, a = s.p[Math.max(0, i - 1)], b = s.p[i], pen = PENS[s.t];
    g.strokeStyle = pen.color; g.lineCap = 'round'; g.lineWidth = pen.w * (0.55 + b[2] / 100 * 0.9) * k;
    g.beginPath(); g.moveTo(a[0] * k, a[1] * k); g.lineTo(b[0] * k + 0.01, b[1] * k); g.stroke();
  }
  stroke(s) {
    if (s.t !== 'vang') { for (let i = 0; i < s.p.length; i++) this.seg(s, i); return; }
    const g = this.g, k = 1; g.strokeStyle = PENS.vang.color; g.lineCap = 'butt'; g.lineJoin = 'round'; g.lineWidth = PENS.vang.w * k;
    g.beginPath(); s.p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0] * k, q[1] * k)); g.stroke();
  }
  draw() { const d = this.d || 1; this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.clearRect(0, 0, this.c.width, this.c.height); this.g.setTransform(d * this.k, 0, 0, d * this.k, d * this.ox, d * this.oy); for (const y of [true, false]) for (const s of this.strokes) if ((s.t === 'vang') === y) this.stroke(s); }
}
