// Feedback and ratings go to Tyler's Google Sheet through a Google Form: one new row per send, no names, no sign-in.
// Google gives no answer we may read (no-cors), but it does fail when there is no connection, and then it's sent again later.
export const FORM = { url: '', say: '', level: '', rate: '', from: '' }; // the form's formResponse address and its entry.123 names
const local = /^(localhost|127\.|\[::1)/.test(location.hostname);
export const sheet = () => !!FORM.url && (!local || !!FORM.test);
export async function post({ say = '', level = '', rate = '', from = '' }) {
  if (!sheet()) return false; const b = new URLSearchParams(); for (const [k, v] of Object.entries({ say, level, rate, from })) if (v !== '') b.set(FORM[k], v);
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 8000);
  try { await fetch(FORM.url, { method: 'POST', mode: 'no-cors', body: b, keepalive: true, signal: stop.signal }); return true; } catch { return false; } finally { clearTimeout(t); }
}
