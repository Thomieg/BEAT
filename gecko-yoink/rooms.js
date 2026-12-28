// Five rooms. The maze lies on the floor; the wallpaper and furniture stand behind it.
import * as T from './three.module.min.js';
const cv = f => { const c = document.createElement('canvas'), n = c.width = c.height = 512; f(c.getContext('2d'), n); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const tiles = (x, n, k, a, b, g) => { const s = n / k; x.fillStyle = g; x.fillRect(0, 0, n, n); for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { x.fillStyle = (i + j) % 2 ? a : b; x.beginPath(); x.roundRect(i * s + 3, j * s + 3, s - 6, s - 6, 9); x.fill(); } };
const star = (x, X, Y, r, c) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * .45 : r; x.lineTo(X + Math.cos(a) * k, Y + Math.sin(a) * k); } x.fill(); };
export const ROOMS = [
  { name: 'Living room', light: '#ffe6c4', f: 'f0', deco: ['frame', 'frame2', 'clock', 'frame'],
    floor: () => cv((x, n) => { for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { x.fillStyle = ['#f2cd96', '#ecc288', '#f6d6a4', '#e8bb7e'][(i * 3 + j * 5 + 9) % 4]; x.fillRect(i * 171 + (j % 2) * 85, j * 64, 171, 64); x.fillStyle = 'rgba(120,60,20,.28)'; x.fillRect(i * 171 + (j % 2) * 85, j * 64, 3, 64); x.fillRect(0, j * 64, n, 3); } }),
    wall: () => cv((x, n) => { x.fillStyle = '#ee6a5f'; x.fillRect(0, 0, n, n); for (let j = -1; j < 5; j++) for (let i = -1; i < 5; i++) ['#f98d78', '#ee6a5f', '#ffb48c', '#ee6a5f', '#ffd9a0'].forEach((c, q) => { x.fillStyle = c; x.beginPath(); x.arc(i * 128 + (j % 2 ? 64 : 0), j * 128 + 64, 54 - q * 11, Math.PI, 0); x.fill(); }); }) },
  { name: 'Kitchen', light: '#fff1d8', f: 'f1', deco: ['plate', 'plate2', 'clock', 'plate'],
    floor: () => cv((x, n) => tiles(x, n, 4, '#eaf4ff', '#a9cdf5', '#d6e6f8')), wall: () => cv((x, n) => tiles(x, n, 4, '#2f6fc4', '#3f86dc', '#dcecff')) },
  { name: 'Bathroom', light: '#fff0f4', f: 'f2', deco: ['duck', 'soap', 'roll', 'duck'],
    floor: () => cv((x, n) => tiles(x, n, 4, '#ffd2e2', '#ffbcd3', '#fff3f8')), wall: () => cv((x, n) => tiles(x, n, 5, '#34b8c4', '#4acbd4', '#d8fbff')) },
  { name: 'Kids’ room', light: '#ffeedd', f: 'f3', deco: ['balloon', 'drawing', 'globe', 'balloon2'],
    floor: () => cv((x, n) => { x.fillStyle = '#b9a4f4'; x.fillRect(0, 0, n, n); for (const [a, b, r, c] of [[90, 90, 34, '#c9b8fa'], [330, 60, 22, '#a78ff0'], [430, 300, 36, '#c9b8fa'], [190, 330, 26, '#a78ff0'], [330, 450, 24, '#c9b8fa']]) star(x, a, b, r, c); }),
    wall: () => cv((x, n) => { x.fillStyle = '#7257d6'; x.fillRect(0, 0, n, n); star(x, 90, 100, 34, '#ffe14a'); star(x, 350, 60, 20, '#9d86f2'); star(x, 420, 330, 34, '#ff8fc0'); star(x, 210, 420, 22, '#ffe14a'); }) },
  { name: 'Outer space', light: '#f2dcff', f: 'f6', deco: ['panel', 'alien', 'moonrock', 'panel'],
    floor: () => cv((x, n) => { x.fillStyle = '#2b2566'; x.fillRect(0, 0, n, n); x.strokeStyle = '#4b41a0'; x.lineWidth = 5; for (let i = 0; i < 4; i++) { x.strokeRect(i * 128, -9, 128, n + 18); x.strokeRect(-9, i * 128, n + 18, 128); } for (let i = 0; i < 26; i++) { x.fillStyle = i % 3 ? '#8d84e0' : '#ffd6f4'; x.beginPath(); x.arc(i * 197 % n, i * 311 % n, 2 + i % 3, 0, 7); x.fill(); } }),
    wall: () => cv((x, n) => { x.fillStyle = '#8e6bd0'; x.fillRect(0, 0, n, n); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { x.fillStyle = ['#9c7ade', '#8763c8', '#a585e6', '#7f5cc0'][i + j * 2]; x.beginPath(); x.roundRect(i * 256 + 6, j * 256 + 6, 244, 244, 26); x.fill(); } }) },
];
