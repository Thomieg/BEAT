// Every edible thing in the game, modelled from simple shapes.
// Each model is scaled so its footprint radius is 1; `size` is its real radius in world units.
import * as THREE from './three.module.min.js';

const C = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S1 = new THREE.Vector3();

function part(geo, color, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S1.set(sx, sy, sz));
  geo.applyMatrix4(M);
  return { geo, color, glow: 0 };
}
// Box with a soft bevel. y is the bottom.
function b(color, w, h, d, x = 0, y = 0, z = 0, rx, ry, rz, bev) {
  const r = Math.min(w, h, d) * (bev ?? .22), g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal;
  const H = [w / 2, h / 2, d / 2];
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)], inn = [], dir = [];
    for (let k = 0; k < 3; k++) {
      const outer = Math.abs(v[k]) > .4, s = Math.sign(v[k]);
      inn[k] = s * (H[k] - r); dir[k] = outer ? s : 0;
    }
    const L = Math.hypot(...dir) || 1;
    p.setXYZ(i, inn[0] + dir[0] / L * r, inn[1] + dir[1] / L * r, inn[2] + dir[2] / L * r);
    n.setXYZ(i, dir[0] / L, dir[1] / L, dir[2] / L);
  }
  return part(g, color, x, y + h / 2, z, rx, ry, rz);
}
// Cylinder or cone (rt = top radius). y is the bottom.
const c = (color, rt, rb, h, x = 0, y = 0, z = 0, rx, ry, rz, seg = 14) => part(new THREE.CylinderGeometry(rt, rb, h, seg), color, x, y + h / 2, z, rx, ry, rz);
// Sphere, y is the centre.
const s = (color, r, x = 0, y = r, z = 0, sx = 1, sy = 1, sz = 1, seg = 14) => part(new THREE.SphereGeometry(r, seg, Math.max(6, seg * .7 | 0)), color, x, y, z, 0, 0, 0, sx, sy, sz);
const t = (color, R, r, x = 0, y = r, z = 0, rx = Math.PI / 2, ry, rz, arc = Math.PI * 2, seg = 20) => part(new THREE.TorusGeometry(R, r, 8, seg, arc), color, x, y, z, rx, ry, rz);
const rock = (color, r, x = 0, y = r * .7, z = 0, sx = 1, sy = 1, sz = 1, d = 0) => part(new THREE.IcosahedronGeometry(r, d).toNonIndexed(), color, x, y, z, .4, .7, .2, sx, sy, sz);
const lathe = (color, pts, y = 0, seg = 20) => part(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), color, 0, y, 0);
const glow = (p, v = 1) => { (Array.isArray(p) ? p : [p]).forEach(q => q.glow = v); return p; };
const ring = (n, R, f, off = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832 + off; return f(Math.cos(a) * R, Math.sin(a) * R, a, i); });

export function build(parts) {
  parts = parts.flat(3);
  let nv = 0, ni = 0;
  for (const p of parts) { nv += p.geo.attributes.position.count; ni += p.geo.index ? p.geo.index.count : p.geo.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), glo = new Float32Array(nv), idx = new Uint16Array(ni);
  let v = 0, i = 0;
  for (const p of parts) {
    const g = p.geo, P = g.attributes.position;
    if (!g.index) g.computeVertexNormals();
    pos.set(P.array, v * 3); nor.set(g.attributes.normal.array, v * 3); C.set(p.color);
    for (let k = 0; k < P.count; k++) { col[(v + k) * 3] = C.r; col[(v + k) * 3 + 1] = C.g; col[(v + k) * 3 + 2] = C.b; glo[v + k] = p.glow; }
    if (g.index) for (let k = 0; k < g.index.count; k++) idx[i++] = g.index.array[k] + v; else for (let k = 0; k < P.count; k++) idx[i++] = v + k;
    v += P.count;
  }
  let R = 0, h = 0;
  for (let k = 0; k < nv; k++) { R = Math.max(R, Math.hypot(pos[k * 3], pos[k * 3 + 2])); }
  for (let k = 0; k < nv * 3; k++) pos[k] /= R;
  for (let k = 0; k < nv; k++) h = Math.max(h, pos[k * 3 + 1]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('glow', new THREE.BufferAttribute(glo, 1));
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.userData.h = h;
  return g;
}

const wheels = (w, d, r, col = '#2b2433') => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => c(col, r, r, .22, i * w, r - .11, j * d, Math.PI / 2));
const windows = (col, w, h, d, nx, ny, y0 = .25) => { // lit window grid on four sides
  const o = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const u = ((i + .5) / nx - .5) * w * .86, y = y0 + j * (h - y0 * 1.4) / ny, ww = w / nx * .5, hh = (h - y0) / ny * .52;
    if ((i * 7 + j * 3) % 5 === 0) continue;
    for (const [x, z, a] of [[u, d / 2 + .005, 0], [u, -d / 2 - .005, Math.PI], [w / 2 + .005, u * d / w, Math.PI / 2], [-w / 2 - .005, u * d / w, -Math.PI / 2]]) {
      const g = new THREE.PlaneGeometry(ww, hh); o.push(glow(part(g, col, x, y + hh / 2, z, 0, a, 0), .85));
    }
  }
  return o;
};
const galaxy = (core, a1, a2, arms, turns) => {
  const o = [glow(s(core, .3, 0, .3, 0, 1, .7, 1), 1)];
  for (let k = 0; k < arms; k++) for (let i = 2; i < 20; i++) { const u = i / 20, a = u * turns + k / arms * 6.283; o.push(glow(s(i % 3 ? a1 : a2, .13 * (1.25 - u) + .03, Math.cos(a) * u, .26 + Math.sin(i * 5) * .03, Math.sin(a) * u, 1, .8, 1, 7), .8)); }
  return o;
};

// [name, plural, size, height above ground, mover, parts]
const W = [];
W[0] = [ // Picnic
  ['Pea', 'peas', .2, '', () => [s('#6fcf3f', .5)]],
  ['Blueberry', 'blueberries', .27, '', () => [s('#4a62d8', .5), c('#2c3a99', .2, .12, .1, 0, .93, 0, 0, 0, 0, 5)]],
  ['Ant', 'ants', .3, 'march', () => [s('#5a2418', .2, -.35, .25), s('#6e2d1e', .15, 0, .25), s('#5a2418', .18, .3, .28), [-.15, 0, .15].map(x => c('#3b150e', .025, .025, .75, x, -.15, 0, 1.2, 0, 0, 5)), s('#fff', .05, .42, .36, .08), s('#fff', .05, .42, .36, -.08)]],
  ['Cherry', 'cherries', .37, '', () => [s('#e3173e', .34, -.3), s('#c80f35', .34, .32), c('#4d8a2a', .03, .03, .75, -.13, .55, 0, 0, 0, -.45, 6), c('#4d8a2a', .03, .03, .75, .18, .55, 0, 0, 0, .3, 6), s('#5fb336', .2, .2, 1.27, 0, 1.4, .3, .7)]],
  ['Strawberry', 'strawberries', .47, '', () => [lathe('#ff3350', [[0, 0], [.2, .06], [.42, .4], [.46, .65], [.3, .85], [0, .9]]), ring(6, .24, (x, z, a) => s('#4fae34', .14, x, .88, z, 1, .35, 1, 7)), ring(8, .43, (x, z, a, i) => s('#ffe08a', .035, x, .45 + (i % 2) * .2, z, 1, 1, 1, 5))]],
  ['Cookie', 'cookies', .62, '', () => [c('#d9964c', .95, 1, .26, 0, 0, 0, 0, 0, 0, 22), s('#e2a45c', .94, 0, .2, 0, 1, .16, 1), [[.3, .3], [-.4, .2], [.1, -.45], [-.2, .6], [.6, -.2], [-.55, -.35], [0, .02]].map(([x, z]) => s('#58301b', .13, x, .33, z, 1, .6, 1, 8))]],
  ['Cupcake', 'cupcakes', .78, '', () => [c('#4fc3d9', .72, .5, .6), ring(12, .63, (x, z) => c('#3aa6bd', .05, .04, .58, x, .01, z, 0, 0, 0, 5)), t('#ffd1e3', .5, .26, 0, .7), t('#ffb7d3', .3, .23, 0, .98), s('#ffd1e3', .28, 0, 1.2), s('#e3173e', .16, 0, 1.52)]],
  ['Donut', 'donuts', 1.02, '', () => [t('#d9964c', .62, .36, 0, .36), t('#ff7fb2', .62, .34, 0, .44), ring(16, .62, (x, z, a, i) => b(['#fff', '#ffd23f', '#4fc3d9', '#7ed957'][i % 4], .16, .06, .06, x * (1 + .3 * Math.sin(i * 9)), .75, z * (1 + .3 * Math.sin(i * 9)), 0, i, 0))]],
  ['Apple', 'apples', 1.2, '', () => [lathe('#e8352e', [[0, .12], [.3, 0], [.7, .2], [.9, .7], [.8, 1.2], [.45, 1.42], [0, 1.25]]), c('#6b3d1e', .05, .06, .45, 0, 1.25, 0, 0, 0, .2, 6), s('#5fb336', .26, .28, 1.6, 0, 1.4, .3, .7)]],
  ['Burger', 'burgers', 1.55, '', () => [c('#d98a3a', .95, .85, .3), c('#5d2e1a', 1, 1, .24, 0, .3), b('#ffc93c', 1.5, .08, 1.5, 0, .52, 0, 0, .6), t('#6fcf3f', .85, .16, 0, .66), c('#e8352e', .85, .85, .12, 0, .72), s('#e29a48', .98, 0, .84, 0, 1, .62, 1), ring(9, .5, (x, z, a, i) => s('#fff1cf', .07, x * (i % 2 ? 1 : .5), i % 2 ? 1.36 : 1.42, z * (i % 2 ? 1 : .5), 1, .6, 1.4, 6))]],
  ['Mug', 'mugs', 1.95, '', () => [c('#3f7de8', .8, .72, 1.45, 0, 0, 0, 0, 0, 0, 22), t('#6ea2ff', .8, .07, 0, 1.45), c('#5a2f1a', .72, .72, .02, 0, 1.4), t('#3f7de8', .42, .11, .85, .75, 0, 0), [0, 1, 2].map(i => s('#fff', .14, Math.cos(i * .8 + .7) * .76, .75, Math.sin(i * .8 + .7) * .76))]],
  ['Teapot', 'teapots', 2.7, '', () => [s('#23b5a8', .8, 0, .78, 0, 1, .9, 1, 20), c('#1d9a8f', .4, .55, .12), s('#23b5a8', .42, 0, 1.4, 0, 1, .4, 1), s('#ffd23f', .13, 0, 1.62), c('#23b5a8', .1, .2, .75, .92, .72, 0, 0, 0, -.8), t('#ffd23f', .36, .08, -.86, .85, 0, 0), ring(8, .79, (x, z) => s('#fff6e0', .1, x, .8, z))]],
  ['Watermelon', 'watermelons', 3.6, '', () => [s('#2f9e44', .95, 0, .8, 0, 1.12, .85, .9, 24), ring(9, .3, (x, z, a) => part(new THREE.TorusGeometry(.95, .035, 6, 24), '#1c6b2d', 0, .8, 0, 0, a, 0, 1.03, .87, .93))]],
  ['Birthday cake', 'birthday cakes', 4.8, '', () => [c('#fff', 1, 1, .1, 0, 0, 0, 0, 0, 0, 28), c('#ff9ec4', .85, .85, .55, 0, .1, 0, 0, 0, 0, 28), c('#fff6e0', .55, .55, .45, 0, .65, 0, 0, 0, 0, 24), ring(16, .85, (x, z) => s('#fff', .1, x, .64, z)), ring(12, .55, (x, z) => s('#ff5c93', .08, x, 1.1, z)), ring(6, .32, (x, z, a, i) => [c(['#4fc3d9', '#ffd23f', '#7ed957'][i % 3], .04, .04, .34, x, 1.1, z), glow(s('#ffb020', .06, x, 1.5, z, 1, 1.6, 1, 8), 1)])]],
  ['Picnic basket', 'picnic baskets', 6.2, '', () => [b('#c98a45', 1.9, .85, 1.3), [0, 1, 2].map(i => b('#a86c2e', 1.96, .1, 1.36, 0, .12 + i * .25)), b('#e0a55c', 1.0, .1, 1.4, -.5, .85, 0, 0, 0, .12), b('#e0a55c', 1.0, .1, 1.4, .5, .85, 0, 0, 0, -.12), t('#8a5524', .72, .07, 0, .85, 0, 0, Math.PI / 2, 0, Math.PI), b('#e8413c', .5, .03, .7, .1, .98, .55)]],
];
W[1] = [ // Garden
  ['Daisy', 'daisies', .21, '', () => [c('#4fae34', .05, .05, .5), ring(7, .28, (x, z) => s('#fff', .17, x, .52, z, 1, .4, 1, 7)), s('#ffc93c', .17, 0, .56, 0, 1, .7, 1)]],
  ['Mushroom', 'mushrooms', .28, '', () => [c('#fff1dc', .16, .22, .45), s('#ff5340', .5, 0, .42, 0, 1, .7, 1), ring(5, .32, (x, z) => s('#fff', .09, x, .66, z))]],
  ['Snail', 'snails', .36, 'wander', () => [s('#f0c27a', .3, .1, .12, 0, 2, .45, .8), t('#b0552e', .22, .15, -.08, .42, 0, 0), s('#d97a45', .2, -.08, .42, 0, 1, 1, .8), c('#f0c27a', .03, .03, .4, .55, .2, .1, 0, 0, -.2, 5), c('#f0c27a', .03, .03, .4, .55, .2, -.1, 0, 0, -.2, 5), s('#fff', .06, .6, .62, .1), s('#fff', .06, .6, .62, -.1)]],
  ['Tulip', 'tulips', .42, '', () => [c('#4fae34', .05, .06, .9), s('#4fae34', .3, .2, .35, 0, .5, 1, .25), lathe('#c44df0', [[0, 0], [.25, .06], [.32, .3], [.24, .55], [.3, .62]], .85, 8)]],
  ['Carrot', 'carrots', .48, '', () => [c('#ff8a24', .34, .05, 1, 0, 0, 0, 0, 0, 0, 12), t('#e87414', .27, .03, 0, .7), ring(4, .12, (x, z, a) => c('#4fae34', .02, .07, .6, x, .95, z, z * 3, 0, -x * 3, 6))]],
  ['Chicken', 'chickens', .62, 'flee', () => [s('#fff', .42, 0, .5, 0, 1.15, .95, .9), s('#fff', .24, .36, .95), c('#ff9a24', 0, .09, .2, .62, .85, 0, 0, 0, -1.57, 6), s('#ff3340', .09, .34, 1.2, 0, 1.4, 1, .5), s('#201626', .035, .53, 1.02, .13), s('#201626', .035, .53, 1.02, -.13), s('#f1e6ea', .22, -.42, .72, 0, 1, 1.2, .5), c('#ff9a24', .03, .03, .2, 0, 0, .12), c('#ff9a24', .03, .03, .2, 0, 0, -.12)]],
  ['Gnome', 'gnomes', .8, '', () => [c('#3f7de8', .38, .5, .75), s('#ffcfae', .3, 0, .92), s('#fff', .34, 0, .74, .16, 1, 1.1, .7), c('#e8352e', 0, .38, .95, 0, 1.02), s('#ffb08a', .1, 0, .94, .32), b('#5b3520', .3, .2, .4, -.2, 0, .1), b('#5b3520', .3, .2, .4, .2, 0, .1)]],
  ['Flower pot', 'flower pots', .98, '', () => [c('#d9703f', .6, .42, .75), t('#e8834f', .6, .1, 0, .75), c('#5b3520', .55, .55, .04, 0, .72), [[-.25, .1, '#ffd23f'], [.25, .15, '#ff5c93'], [0, -.25, '#fff']].map(([x, z, k]) => [c('#4fae34', .04, .04, .6, x, .7, z), ring(5, .15, (u, v) => s(k, .12, x + u, 1.35, z + v, 1, .6, 1, 7)), s('#ffb020', .1, x, 1.4, z)])]],
  ['Pumpkin', 'pumpkins', 1.25, '', () => [ring(9, .48, (x, z) => s('#ff8a24', .46, x, .6, z, .9, 1.25, .9, 10)), c('#4d8a2a', .08, .13, .4, 0, 1.1, 0, .2)]],
  ['Watering can', 'watering cans', 1.6, '', () => [c('#4fc3d9', .55, .62, .95), t('#3aa6bd', .55, .06, 0, .95), c('#4fc3d9', .09, .13, 1.05, .82, .3, 0, 0, 0, -.8), c('#ffd23f', .26, .12, .16, 1.22, 1.05, 0, 0, 0, -.8), t('#3aa6bd', .42, .07, -.45, .8, 0, 0)]],
  ['Bush', 'bushes', 2.05, '', () => [s('#3f9e3a', .65, 0, .5), ring(6, .52, (x, z, a, i) => s(i % 2 ? '#4db546' : '#378c33', .42, x, .4 + (i % 3) * .1, z)), ring(8, .75, (x, z, a, i) => s('#ff5c93', .08, x, .55 + (i % 3) * .14, z))]],
  ['Wheelbarrow', 'wheelbarrows', 2.45, '', () => [b('#e8413c', 1.2, .5, .85, 0, .5), s('#5b3520', .5, 0, .98, 0, 1.05, .5, .75), c('#2b2433', .28, .28, .16, .85, .2, 0, Math.PI / 2), b('#8a5524', 1.3, .08, .08, -.6, .6, .36), b('#8a5524', 1.3, .08, .08, -.6, .6, -.36), b('#8a5524', .08, .5, .08, -.4, 0, .36), b('#8a5524', .08, .5, .08, -.4, 0, -.36), ring(3, .22, (x, z) => s('#7ed957', .16, x, 1.3, z))]],
  ['Doghouse', 'doghouses', 3.2, '', () => [b('#f0b45c', 1.3, .95, 1.4), b('#e8413c', 1.15, .12, 1.7, -.38, 1.1, 0, 0, 0, .75), b('#e8413c', 1.15, .12, 1.7, .38, 1.1, 0, 0, 0, -.75), c('#f0b45c', .01, .8, .7, 0, .92, 0, 0, Math.PI / 4, 0, 4), b('#43241a', .55, .65, .06, 0, 0, .69), c('#43241a', .275, .275, .06, 0, .62, .69, Math.PI / 2), b('#fff', .5, .2, .06, 0, 1.0, .72)]],
  ['Apple tree', 'apple trees', 4.3, '', () => [c('#7a4a26', .16, .24, 1), s('#4db546', .7, 0, 1.55), ring(5, .48, (x, z, a, i) => s(i % 2 ? '#3f9e3a' : '#5bc452', .46, x, 1.35 + (i % 2) * .3, z)), ring(9, .8, (x, z, a, i) => s('#e8352e', .1, x, 1.2 + (i % 3) * .3, z))]],
  ['Garden shed', 'garden sheds', 5.7, '', () => [b('#5fa8d9', 1.7, 1.2, 1.5, 0, 0, 0, 0, 0, 0, .05), b('#fff', .5, .85, .08, -.35, 0, .76), b('#fff6b0', .42, .4, .08, .42, .5, .76), b('#3c5a78', 1.25, .12, 1.8, -.5, 1.35, 0, 0, 0, .55), b('#3c5a78', 1.25, .12, 1.8, .5, 1.35, 0, 0, 0, -.55), c('#5fa8d9', .02, 1.13, .62, 0, 1.18, 0, 0, Math.PI / 4, 0, 4)]],
];
W[2] = [ // Town
  ['Traffic cone', 'traffic cones', .2, '', () => [b('#ff7a1f', .8, .12, .8), c('#ff7a1f', .08, .3, .9, 0, .1), c('#fff', .17, .22, .2, 0, .42)]],
  ['Hydrant', 'hydrants', .26, '', () => [c('#e8352e', .26, .3, .8), s('#e8352e', .27, 0, .8), c('#ffd23f', .1, .1, .75, 0, .1, 0, 0, 0, 1.57), c('#c4231f', .38, .38, .1)]],
  ['Mailbox', 'mailboxes', .33, '', () => [b('#8a5524', .14, .8, .14), b('#3f7de8', .8, .42, .5, 0, .78), c('#3f7de8', .25, .25, .8, 0, .8, 0, 0, 0, 1.57), b('#e8352e', .06, .35, .06, .2, 1.1, .3)]],
  ['Park bench', 'park benches', .44, '', () => [b('#c97a3a', 1.6, .1, .24, 0, .4, .15), b('#c97a3a', 1.6, .1, .24, 0, .4, -.15), b('#c97a3a', 1.6, .3, .08, 0, .6, -.35), b('#3a3345', .1, .42, .6, -.6), b('#3a3345', .1, .42, .6, .6)]],
  ['Car', 'cars', .72, 'drive', () => [b('#ff5340', 1.9, .42, .95, 0, .2), b('#ff7a68', 1.05, .4, .82, -.1, .58), b('#bfe8ff', 1.1, .26, .7, -.1, .63), b('#bfe8ff', .9, .26, .86, -.1, .63), wheels(.58, .46, .22), glow(s('#fff3b0', .09, .95, .42, .3)), glow(s('#fff3b0', .09, .95, .42, -.3))]],
  ['Ice cream truck', 'ice cream trucks', .98, 'drive', () => [b('#fff', 1.5, .95, 1, -.2, .25), b('#ff9ec4', 1.52, .3, 1.02, -.2, .25), b('#ff9ec4', .55, .6, .95, .78, .25), b('#bfe8ff', .4, .28, .97, .86, .55), b('#4fc3d9', .8, .4, 1.04, -.25, .65), c('#e0a55c', .26, .04, .5, -.2, 1.2), s('#ffd1e3', .3, -.2, 1.8), s('#e3173e', .1, -.2, 2.1), wheels(.6, .48, .24)]],
  ['Bus', 'buses', 1.35, 'drive', () => [b('#ffc02e', 2.6, .95, .95, 0, .25, 0, 0, 0, 0, .15), b('#3b4a66', 2.3, .32, .97, .05, .72, 0, 0, 0, 0, .1), b('#e8961a', 2.62, .1, .97, 0, .5), wheels(.85, .46, .25)]],
  ['Fountain', 'fountains', 1.7, '', () => [c('#d8cfe0', 1, 1, .25, 0, 0, 0, 0, 0, 0, 24), c('#53c7f0', .88, .88, .04, 0, .24, 0, 0, 0, 0, 24), c('#d8cfe0', .12, .2, .8, 0, .2), c('#d8cfe0', .5, .2, .16, 0, .85), c('#53c7f0', .43, .43, .03, 0, 1), s('#d6f5ff', .16, 0, 1.15, 0, .7, 1.8, .7), ring(6, .42, (x, z) => s('#d6f5ff', .07, x, .75, z, 1, 2.4, 1, 7))]],
  ['House', 'houses', 2.2, '', () => [b('#fff1dc', 1.5, 1, 1.3, 0, 0, 0, 0, 0, 0, .05), b('#e8604c', 1.25, .13, 1.6, -.46, 1.17, 0, 0, 0, .7), b('#e8604c', 1.25, .13, 1.6, .46, 1.17, 0, 0, 0, -.7), c('#fff1dc', .02, 1, .72, 0, .98, 0, 0, Math.PI / 4, 0, 4), b('#23807a', .34, .62, .06, 0, 0, .65), b('#8fd8ff', .3, .3, .06, -.48, .42, .65), b('#8fd8ff', .3, .3, .06, .48, .42, .65), b('#b3452f', .22, .6, .22, .45, 1.2, -.3)]],
  ['Corner shop', 'corner shops', 2.75, '', () => [b('#7a5cc9', 1.7, 1.5, 1.4, 0, 0, 0, 0, 0, 0, .04), b('#8fd8ff', 1.3, .55, .06, 0, .22, .7), [0, 1, 2, 3, 4].map(i => b(i % 2 ? '#fff' : '#ff5340', .33, .08, .5, -.66 + i * .33, .92, .86, .5)), b('#ffd23f', 1.2, .3, .08, 0, 1.12, .72), windows('#fff3b0', 1.7, 1.5, 1.4, 3, 1, 1.02), b('#5d44a3', 1.8, .12, 1.5, 0, 1.5)]],
  ['Church', 'churches', 3.6, '', () => [b('#f7efe6', 1.1, 1, 1.6, 0, 0, -.1, 0, 0, 0, .04), c('#5a7fa8', .02, 1.02, .6, 0, 1, -.1, 0, Math.PI / 4, 0, 4), b('#f7efe6', .6, 1.7, .6, 0, 0, .8, 0, 0, 0, .05), c('#5a7fa8', 0, .5, 1, 0, 1.7, .8, 0, Math.PI / 4, 0, 4), b('#ffd23f', .06, .36, .06, 0, 2.65, .8), b('#ffd23f', .22, .06, .06, 0, 2.85, .8), glow(s('#ffd98a', .16, 0, 1.3, 1.08, 1, 1, .3), .6), b('#8a5524', .3, .5, .06, 0, 0, 1.1)]],
  ['Windmill', 'windmills', 4.4, '', () => [c('#fff1dc', .5, .78, 1.9), s('#e8604c', .52, 0, 1.95), [0, 1, 2, 3].map(i => [b('#8a5524', .08, 1.5, .06, Math.sin(i * 1.57 + .5) * .75, 1.2 + Math.cos(i * 1.57 + .5) * .75, .72, 0, 0, -(i * 1.57 + .5)), b('#fff', .3, 1.1, .03, Math.sin(i * 1.57 + .62) * .85, 1.4 + Math.cos(i * 1.57 + .62) * .85, .73, 0, 0, -(i * 1.57 + .5))]), s('#ffd23f', .12, 0, 1.95, .75), b('#8a5524', .36, .6, .1, 0, 0, .74)]],
  ['Ferris wheel', 'Ferris wheels', 5.8, '', () => [t('#ff5c93', .95, .06, 0, 1.25, 0, 0, 0, 0, 6.2832, 28), t('#ff9ec4', .5, .04, 0, 1.25, 0, 0), ring(8, .95, (x, y, a, i) => [b(['#ffd23f', '#4fc3d9', '#7ed957', '#fff'][i % 4], .24, .24, .3, x, 1.1 + y, 0), c('#e6dcef', .02, .02, .95, x / 2, .775 + y / 2, 0, 0, 0, a - Math.PI / 2, 5)]), b('#7a5cc9', .1, 1.5, .1, -.32, -.05, .22, 0, 0, -.42), b('#7a5cc9', .1, 1.5, .1, .32, -.05, .22, 0, 0, .42), b('#7a5cc9', .1, 1.5, .1, -.32, -.05, -.22, 0, 0, -.42), b('#7a5cc9', .1, 1.5, .1, .32, -.05, -.22, 0, 0, .42), glow(s('#ffd23f', .14, 0, 1.25), .5)]],
];
W[3] = [ // City
  ['Taxi', 'taxis', .21, 'drive', () => [b('#ffc02e', 1.9, .45, .9, 0, .18), b('#ffd95e', 1, .4, .8, -.1, .58), b('#3b4a66', 1.04, .24, .82, -.1, .62), glow(b('#fff', .3, .16, .3, -.1, .98), .8), wheels(.58, .43, .2)]],
  ['Street tree', 'street trees', .28, '', () => [c('#7a4a26', .1, .13, .7), s('#3fbf7a', .5, 0, 1.05), s('#57d692', .32, .2, 1.4, .1)]],
  ['Billboard', 'billboards', .38, '', () => [b('#5d5470', .1, .8, .1, -.4), b('#5d5470', .1, .8, .1, .4), glow(b('#ff5c93', 1.7, .85, .12, 0, .75), .35), glow(s('#fff', .24, 0, 1.18, .08, 1, 1, .3), .7)]],
  ['Water tower', 'water towers', .5, '', () => [ring(4, .38, (x, z) => c('#5d5470', .05, .05, 1, x, 0, z, 0, 0, 0, 6)), c('#c9753f', .55, .55, .75, 0, .95), c('#7c4a73', 0, .65, .42, 0, 1.7)]],
  ['Subway train', 'subway trains', .64, 'drive', () => [b('#e6ecf5', 2.6, .62, .62, 0, .12, 0, 0, 0, 0, .2), b('#3b4a66', 2.3, .22, .64, 0, .42, 0, 0, 0, 0, .1), b('#ff5340', 2.62, .08, .64, 0, .26), glow(s('#fff3b0', .07, 1.3, .3, .16)), glow(s('#fff3b0', .07, 1.3, .3, -.16))]],
  ['Blimp', 'blimps', .85, 'wander', () => [s('#ff8a5c', .5, 0, 1.3, 0, 2, .95, .95, 18), t('#fff', .47, .04, 0, 1.3, 0, 0, Math.PI / 2), b('#5d5470', .5, .2, .24, 0, .7), b('#fff', .4, .7, .05, -.88, .95), b('#fff', .4, .05, .7, -.88, 1.28)]],
  ['Apartment block', 'apartment blocks', 1.1, '', () => [b('#e8735c', 1.3, 1.9, 1.3, 0, 0, 0, 0, 0, 0, .04), windows('#ffe9a0', 1.3, 1.9, 1.3, 4, 5), b('#b8503d', 1.4, .1, 1.4, 0, 1.9), b('#b8503d', .3, .35, .3, .3, 2, .2)]],
  ['Office tower', 'office towers', 1.5, '', () => [b('#3f8fbf', 1.3, 2.7, 1.3, 0, 0, 0, 0, 0, 0, .04), windows('#d6f5ff', 1.3, 2.7, 1.3, 5, 8), b('#2f6d94', .9, .25, .9, 0, 2.7), c('#e6ecf5', .02, .03, .7, .2, 2.9)]],
  ['Stadium', 'stadiums', 2.3, '', () => [c('#e6dcef', 1, .85, .5, 0, 0, 0, 0, 0, 0, 28), t('#ff5c93', .95, .09, 0, .5, 0, Math.PI / 2, 0, 0, 6.2832, 28), c('#4db546', .68, .68, .03, 0, .5, 0, 0, 0, 0, 24), ring(4, .95, (x, z) => [c('#5d5470', .03, .03, .6, x, .5, z), glow(b('#fff', .2, .14, .1, x, 1.05, z, 0, Math.atan2(x, z)))]), b('#fff', .03, .02, 1.1, 0, .52), t('#fff', .16, .012, 0, .54)]],
  ['Skyscraper', 'skyscrapers', 2.7, '', () => [b('#a45cd9', 1.3, 2, 1.3, 0, 0, 0, 0, 0, 0, .03), b('#b875e8', 1, 1.3, 1, 0, 2, 0, 0, 0, 0, .03), b('#cc92f5', .65, .8, .65, 0, 3.3, 0, 0, 0, 0, .04), c('#ffd23f', 0, .3, 1, 0, 4.1, 0, 0, 0, 0, 8), windows('#ffe9a0', 1.3, 2, 1.3, 5, 6), windows('#ffe9a0', 1, 3.3, 1, 4, 10, 2.1)]],
  ['Twin towers bridge', 'tower bridges', 3.5, '', () => [b('#e8413c', .24, 1.4, .3, -.5), b('#e8413c', .24, 1.4, .3, .5), b('#c4312d', 2, .12, .5, 0, .42), t('#ff8a7a', .5, .03, 0, 1.38, 0, Math.PI, 0, 0, Math.PI), t('#ff8a7a', .5, .03, -1, 1.38, 0, Math.PI, 0, 0, Math.PI / 2), t('#ff8a7a', .5, .03, 1, 1.38, 0, Math.PI, 0, Math.PI / 2, Math.PI / 2)]],
  ['Space tower', 'space towers', 4.4, '', () => [ring(3, .5, (x, z, a) => c('#e6ecf5', .05, .1, 2.8, x * .5, 0, z * .5, -z * .32, 0, x * .32)), c('#e6ecf5', .1, .14, 3), c('#ff8a24', .95, .45, .28, 0, 2.7, 0, 0, 0, 0, 24), glow(c('#fff3b0', .9, .92, .12, 0, 2.95, 0, 0, 0, 0, 24), .7), c('#ff8a24', .2, .92, .3, 0, 3.07, 0, 0, 0, 0, 24), c('#fff', .01, .05, 1, 0, 3.3)]],
  ['Giant dome', 'giant domes', 5.8, '', () => [c('#e6dcef', 1, 1, .3, 0, 0, 0, 0, 0, 0, 28), s('#4fd0c0', .92, 0, .28, 0, 1, .85, 1, 24), ring(6, .3, (x, z, a) => part(new THREE.TorusGeometry(.93, .03, 6, 20, Math.PI), '#fff', 0, .28, 0, 0, a / 2, 0, 1, .86, 1)), glow(s('#ffd23f', .12, 0, 1.1), .6)]],
];
W[4] = [ // Planet
  ['Sailboat', 'sailboats', .21, 'wander', () => [s('#c9753f', .5, 0, .2, 0, 1.5, .5, .6), c('#8a5524', .03, .03, 1.2, 0, .2), c('#fff', 0, .5, 1, .1, .4, 0, 0, 0, 0, 3), c('#ff5340', 0, .3, .7, -.25, .4, 0, 0, 0, 0, 3)]],
  ['Iceberg', 'icebergs', .29, '', () => [rock('#e8fbff', .6, 0, .35, 0, 1, 1.2, 1), rock('#bfeaff', .4, .45, .2, .2), rock('#d6f5ff', .3, -.4, .15, .3)]],
  ['Whale', 'whales', .4, 'wander', () => [s('#3a78c9', .5, 0, .35, 0, 1.6, .85, .95), s('#dff1ff', .42, .12, .2, 0, 1.5, .6, .9), b('#3a78c9', .3, .1, .9, -.95, .5, 0, 0, 0, .5), s('#fff', .06, .6, .42, .36), s('#fff', .06, .6, .42, -.36), s('#d6f5ff', .1, .15, 1.0, 0, .8, 2), s('#d6f5ff', .13, .15, 1.25, 0, 1.6, .7)]],
  ['Desert island', 'desert islands', .53, '', () => [s('#ffe19a', .9, 0, 0, 0, 1, .3, 1), c('#a86c2e', .06, .09, 1, .05, .15, 0, 0, 0, -.2, 7), ring(6, .3, (x, z, a) => part(new THREE.SphereGeometry(.3, 8, 5), '#3fbf5a', .15 + x, 1.15, z, 0, -a, -.35, 1.2, .18, .45)), s('#7a4a26', .08, .05, 1.05, .1)]],
  ['Lighthouse', 'lighthouses', .68, '', () => [rock('#9a8f9e', .75, 0, .1, 0, 1, .5, 1), c('#fff', .26, .38, .6, 0, .3), c('#ff5340', .22, .29, .4, 0, .85), c('#fff', .18, .23, .35, 0, 1.22), glow(c('#ffe066', .16, .16, .25, 0, 1.57)), c('#ff5340', 0, .26, .3, 0, 1.8)]],
  ['Cargo ship', 'cargo ships', .85, 'wander', () => [b('#c4312d', 2.4, .35, .7, 0, 0), b('#3a3345', 2.44, .1, .74, 0, .33), [0, 1, 2, 3, 4, 5].map(i => b(['#4fc3d9', '#ffc02e', '#7ed957', '#ff8a24', '#fff', '#7a5cc9'][i], .42, .28 + (i % 3) * .2, .55, .85 - (i % 4) * .46, .43, 0)), b('#fff', .35, .75, .6, -.95, .43)]],
  ['Pyramid', 'pyramids', 1.12, '', () => [c('#f0c65c', 0, 1, 1.15, 0, 0, 0, 0, .78, 0, 4), c('#e0b045', 0, .5, .6, .75, 0, .5, 0, .78, 0, 4), c('#ffe19a', 0, .22, .25, 0, .92, 0, 0, .78, 0, 4)]],
  ['Volcano', 'volcanoes', 1.5, '', () => [c('#7c4a4a', .3, 1, 1.1, 0, 0, 0, 0, 0, 0, 11), glow(c('#ff7a1f', .27, .24, .06, 0, 1.08), 1), glow(ring(3, .42, (x, z, a) => s('#ff5a1f', .11, x, .82, z, 1, 2.6, 1, 7)), .9), s('#f2dfe0', .2, .05, 1.5), s('#e6cfd2', .28, -.1, 1.85), s('#fff', .2, .2, 2.05)]],
  ['Castle', 'castles', 2, '', () => [b('#d8c9e0', 1.2, .8, 1.2, 0, 0, 0, 0, 0, 0, .04), [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => [c('#e8dcef', .26, .28, 1.2, x * .6, 0, z * .6), c('#ff5c93', 0, .36, .6, x * .6, 1.2, z * .6)]), c('#e8dcef', .3, .32, 1.6, 0, .2, -.1), c('#4a62d8', 0, .42, .8, 0, 1.8, -.1), b('#5b3520', .34, .5, .06, 0, 0, .6)]],
  ['Mountain', 'mountains', 2.7, '', () => [c('#6f7fae', 0, .85, 1.6, 0, 0, 0, 0, .3, 0, 7), c('#fff', 0, .33, .63, 0, .98, 0, 0, .3, 0, 7), c('#5c6a96', 0, .6, 1, .55, 0, .25, 0, 1, 0, 6), c('#fff', 0, .2, .34, .55, .67, .25, 0, 1, 0, 6), c('#7d8dbd', 0, .5, .8, -.55, 0, .3, 0, 2, 0, 6)]],
  ['Rainforest', 'rainforests', 3.6, '', () => [c('#2f8a46', .98, 1, .12, 0, 0, 0, 0, 0, 0, 18), [...Array(17)].map((_, i) => { const a = i * 2.4, r = Math.sqrt(i / 17) * .85; return [s(['#3fae52', '#2f9947', '#5bc452'][i % 3], .24, Math.cos(a) * r, .5 + (i % 4) * .07, Math.sin(a) * r, 1, .8, 1, 9), c('#7a4a26', .04, .05, .4, Math.cos(a) * r, .1, Math.sin(a) * r, 0, 0, 0, 5)]; })]],
  ['Canyon', 'canyons', 4.6, '', () => [[[0, 0, .5, 1.2], [.6, .3, .32, .8], [-.55, .35, .36, .95], [.15, -.6, .34, .7], [-.4, -.45, .25, .5]].map(([x, z, r, h]) => [c('#d9703f', r, r * 1.1, h * .4, x, 0, z, 0, 0, 0, 9), c('#f0a05c', r * .94, r, h * .25, x, h * .4, z, 0, 0, 0, 9), c('#c4572f', r * .9, r * .94, h * .35, x, h * .65, z, 0, 0, 0, 9)])]],
  ['Fallen moon', 'fallen moons', 5.8, '', () => [s('#e6e1ee', .98, 0, .85, 0, 1, 1, 1, 24), [[.5, 1.5, .5], [-.5, 1.4, .55], [0, 1.75, .1], [.1, 1, .93], [-.8, .9, .4], [.8, .8, .4]].map(([x, y, z]) => s('#bfb6cf', .2, x, y, z, 1, 1, 1, 10))]],
];
const planet = (col, extra = []) => [s(col, .8, 0, .82, 0, 1, 1, 1, 22), extra];
const band = (col, y, R, w = .05) => part(new THREE.TorusGeometry(R, w, 6, 26), col, 0, y, 0, Math.PI / 2, 0, 0, 1, 1, 1.6);
W[5] = [ // Solar system
  ['Satellite', 'satellites', .21, 'wander', () => [b('#e6ecf5', .4, .4, .4, 0, .3), b('#3f7de8', .75, .04, .42, .62, .48), b('#3f7de8', .75, .04, .42, -.62, .48), c('#ffd23f', .25, .05, .15, 0, .72)]],
  ['Asteroid', 'asteroids', .3, '', () => [rock('#a88c98', .6, 0, .55, 0, 1.2, .9, 1, 1), s('#7c6472', .16, .2, .95, .25, 1, .6, 1, 8), s('#7c6472', .12, -.4, .75, .25, 1, 1, 1, 8)]],
  ['Comet', 'comets', .38, 'drive', () => [glow(s('#d6f5ff', .32, .6, .45), .8), glow(c('#6fd0ff', .28, .02, 1.3, -.1, -.2, 0, 0, 0, -1.57), .6), glow(c('#fff', .14, .01, 1.0, .1, -.05, 0, 0, 0, -1.57), .8)]],
  ['Rocket', 'rockets', .48, 'drive', () => [c('#fff', .26, .26, .9, 0, 0, 0, 0, 0, -1.57), c('#ff5340', .01, .26, .45, .67, .22, 0, 0, 0, -1.57), s('#6fd0ff', .13, .15, .66, .1), b('#ff5340', .35, .06, .9, -.4, .42), b('#ff5340', .35, .5, .06, -.4, .42), glow(c('#ffb020', .2, .01, .5, -.7, .2, 0, 0, 0, -1.57))]],
  ['Space station', 'space stations', .63, '', () => [t('#e6ecf5', .8, .13, 0, .45, 0, Math.PI / 2, 0, 0, 6.2832, 24), s('#bfc9dd', .28, 0, .45), [0, 1].map(i => b('#bfc9dd', 1.5, .1, .1, 0, .4, 0, 0, i * 1.57)), ring(10, .8, (x, z) => glow(s('#ffe066', .06, x, .57, z)))]],
  ['Flying saucer', 'flying saucers', .8, 'wander', () => [s('#b9c4d9', .9, 0, .5, 0, 1, .28, 1, 20), glow(s('#7dff9e', .42, 0, .68, 0, 1, .9, 1), .35), ring(9, .72, (x, z, a, i) => glow(s(i % 2 ? '#ff5c93' : '#ffd23f', .09, x, .52, z)))]],
  ['Moon', 'moons', 1.02, '', () => planet('#dcd6e6', [[.4, 1.4, .35], [-.35, 1.35, .45], [.05, 1.6, 0], [-.1, .95, .78]].map(([x, y, z]) => s('#b8b0c9', .15, x, y, z, 1, 1, 1, 9)))],
  ['Red planet', 'red planets', 1.4, '', () => planet('#e8613c', [band('#c4452a', .95, .77), band('#f08a5c', 1.25, .66), s('#fff', .22, 0, 1.56, 0, 1, .35, 1)])],
  ['Ice planet', 'ice planets', 1.9, '', () => planet('#5cd0f0', [band('#aef0ff', .7, .78), band('#aef0ff', 1.2, .69), t('#e8fbff', .95, .03, 0, .82, 0, 1.3)])],
  ['Ringed planet', 'ringed planets', 2.6, '', () => [s('#f5c46b', .62, 0, .72, 0, 1, 1, 1, 22), band('#e0a045', .85, .59, .04), part(new THREE.TorusGeometry(.86, .13, 4, 36), '#ff9e7a', 0, .72, 0, 1.3, .15, 0, 1, 1, .12), part(new THREE.TorusGeometry(1.05, .05, 4, 36), '#ffe3b8', 0, .72, 0, 1.3, .15, 0, 1, 1, .2)]],
  ['Gas giant', 'gas giants', 3.5, '', () => planet('#e8a06b', [band('#fff1dc', .82, .79, .06), band('#c4683c', 1.02, .76), band('#fff1dc', 1.22, .68), band('#c4683c', .58, .76), s('#e8413c', .2, .25, .72, .66, 1.5, .8, .6)])],
  ['Blue star', 'blue stars', 4.5, '', () => [glow(s('#4f9dff', .8, 0, .85, 0, 1, 1, 1, 22), .75), ring(9, .82, (x, z, a) => glow(s('#c4e6ff', .16, x, .85 + Math.sin(a * 3) * .3, z), 1))]],
  ['Sun', 'suns', 5.9, '', () => [glow(s('#ffb020', .78, 0, .85, 0, 1, 1, 1, 24), .8), ring(12, .84, (x, z, a) => glow(c('#ff7a1f', 0, .15, .34, x, .7, z, z * 1.8, 0, -x * 1.8, 6), .9))]],
];
W[6] = [ // Deep space
  ['Baby star', 'baby stars', .21, '', () => [glow(part(new THREE.OctahedronGeometry(.5).toNonIndexed(), '#ffe066', 0, .55, 0, 0, 0, 0, 1, 1.2, 1), .8), glow(b('#fff6b0', 1.5, .1, .1, 0, .5), .9), glow(b('#fff6b0', .1, .1, 1.5, 0, .5), .9)]],
  ['Pulsar', 'pulsars', .3, '', () => [glow(s('#7df0ff', .4, 0, .6), .8), glow(t('#fff', .75, .05, 0, .6, 0, 1.2), .8), glow(c('#c4faff', .04, .04, 2, 0, -.3, 0, .3), .9)]],
  ['Space jelly', 'space jellies', .42, 'wander', () => [glow(s('#ff7fd0', .6, 0, .95, 0, 1, .75, 1), .3), ring(6, .36, (x, z, a, i) => glow(c('#ffc4ec', .05, .02, .75, x, .1 + (i % 2) * .1, z, 0, 0, 0, 6), .5)), s('#2a1238', .07, -.18, .95, .54), s('#2a1238', .07, .18, .95, .54)]],
  ['Star cluster', 'star clusters', .56, '', () => [[...Array(15)].map((_, i) => glow(s(['#fff', '#ffe066', '#8fd8ff', '#ff9ec4'][i % 4], .11 + (i % 3) * .05, Math.cos(i * 2.4) * Math.sqrt(i / 15) * .9, .4 + (i * 7 % 5) * .13, Math.sin(i * 2.4) * Math.sqrt(i / 15) * .9, 1, 1, 1, 8), .8))]],
  ['Wormhole', 'wormholes', .76, '', () => [0, 1, 2, 3].map(i => glow(t(['#7a4dff', '#a45cff', '#d98aff', '#fff'][i], .85 - i * .19, .09, 0, .85 - i * .02, .2 - i * .14, .25), .6))],
  ['Space whale', 'space whales', 1.02, 'wander', () => [s('#5c4de0', .55, 0, .7, 0, 1.6, .85, .95), s('#c9b8ff', .45, .12, .55, 0, 1.5, .6, .9), b('#5c4de0', .35, .1, 1, -1, .85, 0, 0, 0, .5), glow([...Array(9)].map((_, i) => s('#fff6b0', .05, -.5 + i * .13, 1.1 - Math.abs(i - 4) * .03, Math.sin(i * 4) * .25, 1, 1, 1, 6))), s('#fff', .08, .62, .8, .38), s('#fff', .08, .62, .8, -.38), b('#4a3cc4', .4, .06, .45, .1, .4, .6, .4), b('#4a3cc4', .4, .06, .45, .1, .4, -.6, -.4)]],
  ['Spiral galaxy', 'spiral galaxies', 1.42, '', () => galaxy('#fff1b8', '#8fb4ff', '#ff9ec4', 2, 5.2)],
  ['Ring galaxy', 'ring galaxies', 1.9, '', () => [glow(s('#ffd98a', .3, 0, .4, 0, 1, .8, 1), .9), ring(22, .85, (x, z, a, i) => glow(s(i % 3 ? '#6fd0ff' : '#fff', .13, x, .4, z, 1, .8, 1, 7), .7))]],
  ['Quasar', 'quasars', 2.6, '', () => [glow(t('#ff8a24', .72, .2, 0, .8, 0, 1.45, 0, 0, 6.2832, 26), .7), glow(t('#ffe066', .42, .13, 0, .8, 0, 1.45), .9), s('#1a0a24', .32, 0, .8), glow(c('#c4e6ff', .2, .02, 1.5, 0, .9), .8), glow(c('#c4e6ff', .02, .14, .75), .8)]],
  ['Galaxy cluster', 'galaxy clusters', 3.5, '', () => [[...Array(8)].map((_, i) => { const a = i * 2.4, r = Math.sqrt(i / 8) * .78; return [glow(s('#fff1b8', .1, Math.cos(a) * r, .4 + (i % 3) * .2, Math.sin(a) * r)), glow(t(['#ff7fd0', '#8fb4ff', '#9effc8'][i % 3], .2, .05, Math.cos(a) * r, .4 + (i % 3) * .2, Math.sin(a) * r, 1.2 + (i % 2) * .5), .6)]; })]],
  ['Cosmic web', 'cosmic webs', 4.6, '', () => [[...Array(12)].map((_, i) => { const a = i * 2.4, r = Math.sqrt((i + .5) / 12) * .85, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .5 + (i % 3) * .25; return [glow(s('#ffc4ec', .11, x, h, z), .8), glow(c('#a45cff', .03, .03, r, x / 2, .5 + h * .2 - r / 2 + .1, z / 2, 0, -a, 1.57 - .2, 5), .6)]; }), glow(s('#fff', .2, 0, .7), .9)]],
  ['Baby universe', 'baby universes', 5.9, '', () => [glow(s('#ff5cb8', .55, 0, .85, 0, 1, 1, 1, 20), .5), ring(3, .1, (x, z, a, i) => glow(t(['#ffe066', '#7df0ff', '#fff'][i], .82, .045, 0, .85, 0, 1.2 + i * .5, i * .7, 0, 6.2832, 30), .8)), ring(10, .7, (x, z, a, i) => glow(s('#fff', .06, x, .85 + Math.sin(i * 3) * .45, z)))]],
];

const bombParts = () => [s('#2a2233', .75, 0, .75, 0, 1, 1, 1, 18), c('#4a3f5c', .22, .26, .2, 0, 1.42), c('#d8c9a0', .05, .05, .4, .08, 1.55, 0, 0, 0, -.4, 6), glow(s('#ff5a1f', .15, .17, 1.95, 0, 1, 1.2, 1, 8), 1.2), t('#ff2e4a', .77, .07, 0, .75), glow(s('#ff2e4a', .1, -.25, 1.0, .64), .8), glow(s('#ff2e4a', .1, .25, 1.0, .64), .8)];

export const TYPES = []; // flat list over all worlds
W.forEach((list, w) => list.forEach(([name, plural, size, move, make], i) => TYPES.push({ id: w + '.' + i, w, name, plural, size, move, make })));
TYPES.push({ id: 'bomb', w: -1, name: 'Bomb', plural: 'bombs', size: .4, move: '', make: bombParts });
TYPES.forEach((T, i) => T.i = i);
export const BOMB = TYPES.length - 1;
export const geoOf = T => T.geo || (T.geo = build(T.make()));
