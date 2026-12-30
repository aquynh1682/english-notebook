// Lịch ôn giãn cách. grade: 0 quên, 1 nhớ chậm, 2 nhớ ngay.
export const GAPS = [1, 3, 7, 14, 30, 60];
export const today = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60e3) / 864e5);
export const fresh = now => ({ step: 0, due: now + 1 });
export function grade(card, g, now) {
  const step = g === 0 ? 0 : g === 1 ? card.step : Math.min(card.step + 1, GAPS.length - 1);
  return { step, due: now + (g === 0 ? 1 : GAPS[step]) };
}
export const due = (cards, now) => Object.keys(cards).filter(k => cards[k].due <= now).sort((a, b) => cards[a].due - cards[b].due);
