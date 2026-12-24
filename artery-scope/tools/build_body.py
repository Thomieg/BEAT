#!/usr/bin/env python3
"""Pose the CC0 MakeHuman base body like the Vitruvian man and pack it for the page.

Input: the mpfb2 data folder from the `anny` PyPI wheel (MakeHuman assets, CC0 1.0).
  pip download anny --no-deps && unzip anny*.whl -d anny
  python3 -I tools/build_body.py anny/anny/data/mpfb2 body.json
Output: two poses that share one index list, int16 vertices, plus joint positions (for fitting the arteries).
Body space matches the artery map: x = patient's left, y = up, z = front, in cm.
"""
import base64, gzip, json, sys
import numpy as np

root, out = sys.argv[1], sys.argv[2]
V, F, groups, cur = [], [], {}, None
for ln in open(f'{root}/3dobjs/base.obj'):
    p = ln.split()
    if not p: continue
    if p[0] == 'v': V.append([float(x) for x in p[1:4]])
    elif p[0] == 'g': cur = p[1]
    elif p[0] == 'f': groups.setdefault(cur, []).append([int(q.split('/')[0]) - 1 for q in p[1:]])
V = np.array(V)

def target(name, w):
    for ln in gzip.open(f'{root}/targets/macrodetails/{name}.target.gz', 'rt'):
        p = ln.split()
        if len(p) == 4 and p[0].isdigit(): V[int(p[0])] += w * np.array([float(x) for x in p[1:]])

old = 0.35
target('caucasian-male-young', 1 - old); target('caucasian-male-old', old)
for age, a in (('young', 1 - old), ('old', old)):
    target(f'universal-male-{age}-maxmuscle-averageweight', a * .75)
    target(f'universal-male-{age}-averagemuscle-averageweight', a * .25)
    target(f'proportions/male-{age}-maxmuscle-averageweight-idealproportions', a * .6)

joint = lambda n: V[np.unique(np.array(groups[n]).ravel())].mean(0)
rig = json.load(open(f'{root}/rigs/standard/rig.default.json')); bones = rig.get('bones', rig)
W = json.load(open(f'{root}/rigs/standard/weights.default.json'))['weights']
def end(b, e):
    d = bones[b][e]
    if d['strategy'] == 'CUBE': return joint(d['cube_name'])
    if d['strategy'] == 'VERTEX': return V[d['vertex_index']]
    if d['strategy'] == 'MEAN': return V[d['vertex_indices']].mean(0)
    raise SystemExit(d)
head = {b: end(b, 'head') for b in bones}; tail = {b: end(b, 'tail') for b in bones}

def rot(a, b):  # smallest rotation a -> b
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K / (1 + c)
def about(axis, deg):
    k = axis / np.linalg.norm(axis); t = np.radians(deg)
    K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K

def pose(arm, leg, clav, foot_out):
    """arm = degrees above horizontal, leg = degrees out from vertical."""
    M = {}  # bone -> (R, t)
    want = {}
    for s, sx in (('L', 1), ('R', -1)):
        a, l = np.radians(arm), np.radians(leg)
        want[f'clavicle.{s}'] = ('spin', about(np.array([0, 0, 1.]), sx * clav))
        d = np.array([sx * np.cos(a), np.sin(a), -.02]); h = np.array([sx * np.cos(a), np.sin(a), .10])
        for b in ('upperarm01', 'upperarm02'): want[f'{b}.{s}'] = ('aim', d, 'upperarm01', 'lowerarm01', s)
        for b in ('lowerarm01', 'lowerarm02'): want[f'{b}.{s}'] = ('aim', h, 'lowerarm01', 'wrist', s)
        want[f'wrist.{s}'] = ('aim', h, 'wrist', 'finger3-1', s)
        L = np.array([sx * np.sin(l), -np.cos(l), 0])
        for b in ('upperleg01', 'upperleg02', 'lowerleg01', 'lowerleg02'):
            want[f'{b}.{s}'] = ('aim', L, 'upperleg01', 'foot', s)
        want[f'foot.{s}'] = ('spin', about(np.array([0, 1., 0]), sx * foot_out))
    def mat(b):
        if b in M: return M[b]
        par = bones[b].get('parent')
        R0, t0 = mat(par) if par else (np.eye(3), np.zeros(3))
        w = want.get(b)
        if w is None: R = R0
        elif w[0] == 'spin': R = w[1] if not b.startswith('foot') else w[1]
        else:
            _, d, x, y, s = w
            R = rot(head[f'{y}.{s}'] - head[f'{x}.{s}'], d)
            if b.startswith(('lowerarm', 'wrist')): R = about(d, twist * (1 if s == 'L' else -1) * (1 if b.startswith(('lowerarm02', 'wrist')) else .5)) @ R
        t = R0 @ head[b] + t0 - R @ head[b]
        M[b] = (R, t); return M[b]
    acc = np.zeros_like(V); ws = np.zeros(len(V))
    for b, lst in W.items():
        if b not in bones or not lst: continue
        R, t = mat(b); i = np.array([q[0] for q in lst]); w = np.array([q[1] for q in lst])
        acc[i] += w[:, None] * (V[i] @ R.T + t); ws[i] += w
    ok = ws > 1e-6; P = V.copy(); P[ok] = acc[ok] / ws[ok, None]
    J = {b: (mat(b)[0] @ head[b] + mat(b)[1]) for b in bones}
    return P, J

twist = float(sys.argv[3]) if len(sys.argv) > 3 else 0
quads = [f for g in ('body', 'helper-l-eye', 'helper-r-eye') for f in groups[g]]
used = np.unique(np.array([i for f in quads for i in f])); remap = -np.ones(len(V), int); remap[used] = np.arange(len(used))
tri = []
for f in quads:
    f = [int(remap[i]) for i in f]; tri += [f[0], f[1], f[2]]
    if len(f) == 4: tri += [f[0], f[2], f[3]]

A, JA = pose(0, 3, 8, 12); B, JB = pose(27, 24, 14, 25)
h = np.ptp(A[used][:, 1]); k = 175 / h
floor = A[used][:, 1].min(); 
def fit(P): return (P - [0, floor, 0]) * k
res = {'scale': 100, 'poses': [], 'joints': {b: [round(float(x), 2) for x in fit(p)] for b, p in JA.items()}}
for P in (A, B):
    q = np.round(fit(P)[used] * 100).astype('<i2'); res['poses'].append(base64.b64encode(q.tobytes()).decode())
res['index'] = base64.b64encode(np.array(tri, '<u2').tobytes()).decode()
json.dump(res, open(out, 'w'))
q = fit(A)[used]; print(len(used), len(tri) // 3, q.min(0), q.max(0), len(json.dumps(res)))
