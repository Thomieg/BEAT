// What the phone itself can do: buzz, tilt and hand over a picture. Each one quietly stays away where the phone or the page can't do it.
const ua = navigator.userAgent, apple = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1), claudeUse = async n => { try { return await window.claude?.use?.(n) ?? null; } catch { return null; } };
// Safari has no vibration for web pages, so on an iPhone this only does something inside an app that sets window.nativeBuzz.
let lastBuzz = 0; export function buzz(ms, now = performance.now()) { if (now - lastBuzz < 45 && ms < 25) return; lastBuzz = now; try { window.nativeBuzz ? window.nativeBuzz(ms) : navigator.vibrate?.(ms); } catch { } }

let perms = null, raw = 0, seen = 0, listening = false; export const tilt = { x: 0, on: false, can: false };
function heard(e) { const a = e.accelerationIncludingGravity; if (!a || a.x === null) return; seen++; const s = apple ? 1 : -1, x = a.x * s / 9.81; raw = Math.abs(x) < .05 ? 0 : Math.max(-.85, Math.min(.85, (x - Math.sign(x) * .05) * 1.25)); }
export const tiltStep = dt => { tilt.x += ((tilt.on ? raw : 0) - tilt.x) * (1 - Math.exp(-dt * 9)); return tilt.x; };
export async function tiltReady() {
  if (typeof DeviceMotionEvent === 'undefined' || !('ontouchstart' in window)) return false;
  if (window.claude?.use) { perms = await claudeUse('permissions'); if (perms) { try { if (await perms.state('motion') === 'unavailable') return false; } catch { return false; } } }
  return tilt.can = true;
}
// Must be called from a tap: iPhones only ask for motion then. Resolves false when nothing arrives.
export async function tiltOn() {
  if (tilt.on && seen) return true;
  try {
    if (perms && await perms.state('motion') !== 'granted') await perms.request(['motion']);
    if (DeviceMotionEvent.requestPermission && await DeviceMotionEvent.requestPermission() !== 'granted') return false;
  } catch { return false; }
  if (!listening) { listening = true; addEventListener('devicemotion', heard); } tilt.on = true; const n = seen; await new Promise(r => setTimeout(r, 1200)); return seen > n || (tilt.on = false);
}
export const tiltOff = () => { tilt.on = false; };

let dl; export async function canSend() { dl ??= await claudeUse('downloads'); if (dl) return true; try { return !window.claude?.use && !!navigator.canShare?.({ files: [new File([''], 'a.jpg', { type: 'image/jpeg' })] }); } catch { return false; } }
export async function send(blob, filename, text) {
  if (dl) { await dl.save({ filename, data: blob }); return; }
  await navigator.share({ files: [new File([blob], filename, { type: 'image/jpeg' })], text });
}
