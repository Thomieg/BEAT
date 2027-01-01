// Feedback and ratings go to Tyler's Google Sheet through a Google Form: one new row per send, no names, no sign-in (player: a random code made on the phone).
// Google gives no answer we may read (no-cors), but it does fail when there is no connection, and then it's sent again later.
export const FORM = { url: 'https://docs.google.com/forms/d/e/1FAIpQLSd7R5xN-1tvXOa4LWtGxMKg8WSobxyGa6bmbNnSeeHpfIJiRQ/formResponse', say: 'entry.660138825', level: 'entry.1947704971', rate: 'entry.118057567', tries: 'entry.1144831883', drops: 'entry.723596029', from: 'entry.737326663', result: 'entry.1040726280', player: 'entry.109269583' }; // the form's formResponse address and its entry.123 names
const local = /^(localhost|127\.|\[::1)/.test(location.hostname);
export const sheet = () => !!FORM.url && (!local || !!FORM.test);
export async function post(row) { // { say, level, rate, tries, drops, from, result, player }
  if (!sheet()) return false; const b = new URLSearchParams(); for (const [k, v] of Object.entries(row)) if (v != null && v !== '') b.set(FORM[k], v);
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 8000);
  try { await fetch(FORM.url, { method: 'POST', mode: 'no-cors', body: b, keepalive: true, signal: stop.signal }); return true; } catch { return false; } finally { clearTimeout(t); }
}
