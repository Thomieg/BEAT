// What the phone itself can do: buzz and hand over a picture. Each one quietly stays away where the phone or the page can't do it.
const claudeUse = async n => { try { return await window.claude?.use?.(n) ?? null; } catch { return null; } };
// Safari has no vibration for web pages, so on an iPhone this only does something inside an app that sets window.nativeBuzz.
let lastBuzz = 0; export function buzz(ms, now = performance.now()) { if (now - lastBuzz < 45 && ms < 25) return; lastBuzz = now; try { window.nativeBuzz ? window.nativeBuzz(ms) : navigator.vibrate?.(ms); } catch { } }

let dl; export async function canSend() { dl ??= await claudeUse('downloads'); if (dl) return true; try { return !window.claude?.use && !!navigator.canShare?.({ files: [new File([''], 'a.jpg', { type: 'image/jpeg' })] }); } catch { return false; } }
export async function send(blob, filename, text) {
  if (dl) { await dl.save({ filename, data: blob }); return; }
  await navigator.share({ files: [new File([blob], filename, { type: 'image/jpeg' })], text });
}
