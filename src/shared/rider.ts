// The rider shared by the strip games: a surfer in Sinus Surfer's 3-streak ride, a snowboarder in Strip Shredder.
// Poses are joint coordinates relative to the board's centre; feet stay fixed on the board.

export type Pose = number[][];
export type PoseName = 'ride' | 'crouch' | 'grab' | 'float';
export type Outfit = 'surf' | 'snow';

export const POSE: Record<PoseName, Pose> = {
  ride: [[-7, -8], [7, -9], [-1, -13], [1, -24], [3, -31], [-7, -21], [-13, -17], [8, -21], [14, -25]],
  crouch: [[-9, -6], [8, -7], [-2, -8], [3, -18], [6, -24], [-5, -14], [-12, -11], [10, -14], [15, -12]],
  grab: [[-9, -11], [8, -12], [0, -11], [-1, -22], [0, -29], [-9, -26], [-14, -33], [7, -13], [4, -1]],
  float: [[-10, -9], [10, -10], [0, -14], [1, -25], [3, -32], [-10, -13], [-16, -1], [10, -28], [17, -28]],
};
export const clonePose = (k: PoseName): Pose => POSE[k].map((p) => p.slice());

/** Eases a pose toward a target pose; k is 0..1 per frame */
export function blendPose(p: Pose, target: PoseName, k: number) {
  const tp = POSE[target];
  p.forEach((q, i) => { q[0] += (tp[i][0] - q[0]) * k; q[1] += (tp[i][1] - q[1]) * k; });
}

const INK = '#1d1216';
const KIT = {
  surf: { torso: '#ffc93c', sleeve: '#ffc93c', legs: '#1f7f86', boot: '#d9915f', skin: '#d9915f', board: '#fffaf0', stripe: '#e8412c', scarf: '', len: 25 },
  snow: { torso: '#e8412c', sleeve: '#e8412c', legs: '#26356b', boot: '#1d1216', skin: '#e9ae82', board: '#ffc93c', stripe: '#1f7f86', scarf: '#ffc93c', len: 20 },
};

export interface RiderLook { outfit: Outfit; scale?: number; glow?: boolean; now?: number }

export function drawRider(ctx: CanvasRenderingContext2D, x: number, y: number, ang: number, P: Pose, look: RiderLook) {
  const [kL, kR, hip, ch, hd, eL, hL, eR, hR] = P, K = KIT[look.outfit], now = look.now ?? performance.now(), s = look.scale ?? 1.3, L = K.len;
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (look.glow) { ctx.fillStyle = 'rgba(255,214,70,.4)'; ctx.beginPath(); ctx.ellipse(0, -15, 26, 27, 0, 0, Math.PI * 2); ctx.fill(); }
  const line = (pts: number[][], w: number, col: string) => {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    if (pts.length === 3) ctx.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]); else for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]);
    ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke();
  };
  const limb = (pts: number[][], w: number, col: string) => { line(pts, w + 3, INK); line(pts, w, col); };
  // Knees and elbows are curve handles, so push them out a little to keep the bend visible.
  const bend = (a: number[], m: number[], b: number[]) => [a, [m[0] * 2 - (a[0] + b[0]) / 2, m[1] * 2 - (a[1] + b[1]) / 2], b];
  const neck = [ch[0], ch[1] + 1];

  limb(bend(neck, eL, hL), 4, K.sleeve);
  // board
  const board = () => { ctx.beginPath(); ctx.moveTo(-L, -5); ctx.quadraticCurveTo(-L + 4, 0, -L + 11, 0); ctx.lineTo(L - 11, 0); ctx.quadraticCurveTo(L - 4, 0, L, -5); };
  board(); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
  board(); ctx.lineWidth = 5; ctx.strokeStyle = K.board; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-L + 12, .6); ctx.lineTo(L - 12, .6); ctx.lineWidth = 1.8; ctx.strokeStyle = K.stripe; ctx.stroke();
  // legs, then boots or feet
  limb(bend(hip, kL, [-7, -4]), 5.4, K.legs); limb(bend(hip, kR, [7, -4]), 5.4, K.legs);
  limb([[-8.5, -3], [-5, -3]], 3.4, K.boot); limb([[5.5, -3], [9, -3]], 3.4, K.boot);
  if (K.scarf) {
    const w = Math.sin(now * .014) * 3, w2 = Math.sin(now * .014 + 1.4) * 4;
    limb([[ch[0], ch[1] - 1], [ch[0] - 9, ch[1] - 7 + w], [ch[0] - 17, ch[1] + 3 + w2]], 3.2, K.scarf);
  }
  limb([hip, ch], 8.4, K.torso);
  limb(bend(neck, eR, hR), 4, K.sleeve);
  for (const h of [hL, hR]) { ctx.beginPath(); ctx.arc(h[0], h[1], 2.5, 0, Math.PI * 2); ctx.fillStyle = K.skin; ctx.fill(); ctx.lineWidth = 1.3; ctx.strokeStyle = INK; ctx.stroke(); }
  // head
  ctx.save(); ctx.translate(hd[0], hd[1]);
  const disc = (r: number, col: string) => { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); };
  disc(7.4, INK); disc(5.9, K.skin);
  if (look.outfit === 'snow') {
    ctx.beginPath(); ctx.arc(0, 0, 6.4, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath(); ctx.fillStyle = '#26356b'; ctx.fill();
    ctx.fillStyle = '#fffaf0'; ctx.fillRect(-6.4, -1.8, 12.8, 2.2);
    ctx.beginPath(); ctx.arc(-1.5, -8.4 + Math.sin(now * .012) * .5, 2.6, 0, Math.PI * 2); ctx.fillStyle = '#fffaf0'; ctx.fill(); ctx.lineWidth = 1.3; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = INK; ctx.fillRect(-6, .3, 7, 1.8); ctx.beginPath(); ctx.roundRect(-.4, -1, 6.2, 4.2, 1.9); ctx.fillStyle = '#62cdf2'; ctx.fill(); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(-.6, -.8, 6.6, Math.PI * .72, Math.PI * 1.9); ctx.closePath(); ctx.fillStyle = '#3a1c14'; ctx.fill();
    line([[-5, -2], [-9.5, Math.sin(now * .013) * 1.5], [-12, 2 + Math.sin(now * .013 + 1) * 2]], 3, '#3a1c14');
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(3.2, .2, 1, 0, Math.PI * 2); ctx.fill();
    line([[2.4, 3], [4, 3.6], [5, 2.4]], 1, INK);
  }
  ctx.restore();
  ctx.restore();
}
