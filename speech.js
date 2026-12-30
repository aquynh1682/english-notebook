// Phát âm từ và câu bằng giọng tiếng Anh có sẵn trên máy, chạy được khi offline.
let voice = null;
const has = 'speechSynthesis' in window;
const load = () => {
  const score = v => (/premium|enhanced/i.test(v.name) ? 4 : 0) + (/samantha|ava|allison|evan|nathan|tom|joelle/i.test(v.name) ? 2 : 0) + (v.localService ? 1 : 0);
  voice = speechSynthesis.getVoices().filter(v => v.lang.replace('_', '-') === 'en-US').sort((a, b) => score(b) - score(a))[0] || null;
};
if (has) { load(); speechSynthesis.addEventListener?.('voiceschanged', load); }
export const stop = () => { if (has) speechSynthesis.cancel(); };
export function say(text) {
  if (!has) return;
  stop(); const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = 0.8; if (voice) u.voice = voice; speechSynthesis.speak(u);
}
