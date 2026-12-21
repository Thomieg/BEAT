// The stick-figure snowboarder shared by the strip games (Sinus Surfer's 3-streak bonus, Strip Shredder).
// Poses are joint coordinates relative to the board's centre; feet stay fixed on the board.

export type Pose = number[][];
export type PoseName = 'ride' | 'crouch' | 'grab' | 'float';

export const POSE: Record<PoseName, Pose> = {
  ride: [[-5, -9], [5, -9], [0, -13], [1, -24], [2, -29.5], [-6, -20], [-12, -18], [7, -22], [13, -23]],
  crouch: [[-7, -6], [7, -6], [0, -8], [3, -17], [5, -22], [-3, -13], [-9, -9], [8, -13], [13, -10]],
  grab: [[-8, -11], [7, -12], [0, -11], [-1, -21], [-1, -26.5], [-8, -26], [-13, -33], [6, -12], [3, -1]],
  float: [[-9, -9], [9, -10], [0, -14], [1, -25], [2, -30.5], [-9, -13], [-15, -1], [10, -28], [17, -27]],
};
export const clonePose = (k: PoseName): Pose => POSE[k].map((p) => p.slice());

/** Eases a pose toward a target pose; k is 0..1 per frame */
export function blendPose(p: Pose, target: PoseName, k: number) {
  const tp = POSE[target];
  p.forEach((q, i) => { q[0] += (tp[i][0] - q[0]) * k; q[1] += (tp[i][1] - q[1]) * k; });
}

export function drawRider(ctx: CanvasRenderingContext2D, x: number, y: number, ang: number, P: Pose, glow: boolean) {
  const [kL, kR, hip, ch, hd, eL, hL, eR, hR] = P;
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (glow) { ctx.fillStyle = 'rgba(255,215,64,.35)'; ctx.beginPath(); ctx.ellipse(0, -14, 22, 24, 0, 0, Math.PI * 2); ctx.fill(); }
  const board = () => { ctx.beginPath(); ctx.moveTo(-17, -3); ctx.quadraticCurveTo(-15, 0, -10, 0); ctx.lineTo(10, 0); ctx.quadraticCurveTo(15, 0, 17, -3); };
  ctx.strokeStyle = '#fffdf8'; ctx.lineWidth = 7.5; board(); ctx.stroke();
  ctx.strokeStyle = '#c41e2c'; ctx.lineWidth = 4.5; board(); ctx.stroke();
  const limbs = () => {
    ctx.beginPath();
    ctx.moveTo(-6, -2); ctx.lineTo(kL[0], kL[1]); ctx.lineTo(hip[0], hip[1]);
    ctx.moveTo(6, -2); ctx.lineTo(kR[0], kR[1]); ctx.lineTo(hip[0], hip[1]);
    ctx.lineTo(ch[0], ch[1]);
    ctx.moveTo(ch[0], ch[1] + 2); ctx.lineTo(eL[0], eL[1]); ctx.lineTo(hL[0], hL[1]);
    ctx.moveTo(ch[0], ch[1] + 2); ctx.lineTo(eR[0], eR[1]); ctx.lineTo(hR[0], hR[1]);
  };
  ctx.strokeStyle = '#fffdf8'; ctx.lineWidth = 6; limbs(); ctx.stroke();
  ctx.beginPath(); ctx.arc(hd[0], hd[1], 5.6, 0, Math.PI * 2); ctx.fillStyle = '#fffdf8'; ctx.fill();
  ctx.strokeStyle = '#1d1a18'; ctx.lineWidth = 2.6; limbs(); ctx.stroke();
  ctx.fillStyle = '#1d1a18'; ctx.beginPath(); ctx.arc(hd[0], hd[1], 4, 0, Math.PI * 2); ctx.fill();
  for (const h of [hL, hR]) { ctx.beginPath(); ctx.arc(h[0], h[1], 1.9, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
