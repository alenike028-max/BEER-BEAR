"""Corpi dei personaggi, tutti d'un pezzo e già pesati sugli snodi del gioco.
Umani: MakeHuman (CC0), messi in posa e vestiti qui. Animali: scolpiti con volumi fusi tra loro.
Uso: python blender/corpi.py CARTELLA_MAKEHUMAN/makehuman/data src/assets/corpi.bin"""
import sys, json, struct, gzip, numpy as np
from scipy import sparse
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
MH, OUT = sys.argv[1:3]; rng = np.random.default_rng(5)

# ------------------------------------------------ attrezzi
def noise(p, f, seed=0):
    q = p * f + seed * 17.3; i = np.floor(q).astype(np.int64); f_ = q - i; f_ = f_ * f_ * (3 - 2 * f_); out = 0
    for c in range(8):
        o = np.array([c & 1, c >> 1 & 1, c >> 2 & 1]); k = i + o; h = (k[:, 0] * 374761393 + k[:, 1] * 668265263 + k[:, 2] * 1440662683) & 0x7fffffff; h = ((h ^ h >> 13) * 1274126177) & 0x7fffffff; h = ((h ^ h >> 16) & 0xffff) / 65535.
        out = out + h * np.prod(np.where(o, f_, 1 - f_), 1)
    return out
def normals(v, t):
    n = np.zeros_like(v); f = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); [np.add.at(n, t[:, k], f) for k in range(3)]; return n / np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]
def lap(n, t):
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); A = sparse.csr_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)); A.data[:] = 1; d = np.maximum(np.asarray(A.sum(1)).ravel(), 1); return sparse.diags(1 / d) @ A
def compact(v, t, *attrs):
    u, i = np.unique(t, return_inverse=True); return (v[u], i.reshape(-1, 3), *[a[u] for a in attrs])
def folds(p, k=1.):  # pieghe: creste allungate, non rumore qualunque
    a = noise(p * [1, 2.4, 1], 5, 1); b = noise(p * [1.2, 3, 1.2] + a[:, None] * .25, 9, 2); return ((1 - np.abs(b * 2 - 1)) ** 3 * .012 + (a - .5) * .012) * k
def cavity(v, t, n, s=4):
    L = lap(len(v), t); q = v.copy()
    for _ in range(s): q = L @ q
    return ((q - v) * n).sum(1)
chars = {}
def prim(name, mat, v, t, col, w, uv=None, n=None):
    n = normals(v, t) if n is None else n; uv = np.zeros((len(v), 2)) if uv is None else uv
    chars[name]['prims'].append(dict(mat=mat, v=v, n=n, uv=uv, c=np.clip(col, 0, 1), w=w, t=t)); print('  ', name, mat, len(v), 'v', len(t), 't', flush=True)

# ------------------------------------------------ umani
V, VT, G, g = [], [], {}, ''
for l in open(MH + '/3dobjs/base.obj'):
    a = l.split()
    if not a: continue
    if a[0] == 'v': V.append([float(x) for x in a[1:4]])
    elif a[0] == 'vt': VT.append([float(x) for x in a[1:3]])
    elif a[0] == 'g': g = a[1]
    elif a[0] == 'f': G.setdefault(g, []).append([[int(q) - 1 for q in x.split('/')[:2]] for x in a[1:]])
V = np.array(V); VT = np.array(VT); skel = json.load(open(MH + '/rigs/default.mhskel')); WJ = json.load(open(MH + '/rigs/default_weights.mhw'))['weights']; BN = list(skel['bones'])
W = np.zeros((len(V), len(BN)))
for b, l in WJ.items():
    a = np.array(l); W[a[:, 0].astype(int), BN.index(b)] = a[:, 1]
W /= np.maximum(W.sum(1), 1e-6)[:, None]; uvOf = np.zeros((len(V), 2))
for fs in G.values():
    for f in fs:
        for a in f:
            if len(a) > 1: uvOf[a[0]] = VT[a[1]]
tris = lambda g: np.array([[f[0][0], f[i][0], f[i + 1][0]] for f in G[g] for i in range(1, len(f) - 1)])
BODY = tris('body')
def target(p):
    d = np.zeros_like(V)
    for l in open(f'{MH}/targets/{p}.target'):
        if l[0] != '#' and l.strip(): a = l.split(); d[int(a[0])] += [float(x) for x in a[1:4]]
    return d
J = ['body', 'torso', 'head', 'jaw', 'aL', 'fL', 'aR', 'fR', 'lL', 'kL', 'lR', 'kR']
def jmap(b):
    s = b[-1] if b[-2:] in ('.L', '.R') else ''; r = b.split('.')[0]
    if r.startswith(('upperarm',)): return {'a' + s: 1}
    if r.startswith(('lowerarm', 'wrist', 'finger', 'metacarpal')): return {'f' + s: 1}
    if r.startswith('upperleg'): return {'l' + s: 1}
    if r.startswith(('lowerleg', 'foot', 'toe')): return {'k' + s: 1}
    if r in ('root', 'pelvis'): return {'body': 1}
    if r == 'spine05': return {'body': .7, 'torso': .3}
    if r.startswith(('spine', 'clavicle', 'breast')): return {'torso': 1}
    if r.startswith('shoulder'): return {'torso': .75, 'a' + s: .25}
    if r == 'neck01': return {'torso': .75, 'head': .25}
    if r == 'neck02': return {'torso': .35, 'head': .65}
    if r in ('jaw', 'special04') or r.startswith('tongue'): return {'jaw': 1}
    if r in ('oris04', 'oris03', 'oris06', 'oris07') : return {'jaw': .5, 'head': .5} if r in ('oris03', 'oris07') else {'jaw': 1} if r == 'oris04' or r == 'oris06' else {'head': 1}
    return {'head': 1}
JM = np.zeros((len(BN), len(J)))
for i, b in enumerate(BN):
    for k, w in jmap(b).items(): JM[i, J.index(k)] = w
def rot(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); c = np.cross(a, b); d = a @ b; K = np.array([[0, -c[2], c[1]], [c[2], 0, -c[0]], [-c[1], c[0], 0]]); return np.eye(3) + K + K @ K / (1 + d)
def axis(u, an): u = u / np.linalg.norm(u); K = np.array([[0, -u[2], u[1]], [u[2], 0, -u[0]], [-u[1], u[0], 0]]); return np.eye(3) + np.sin(an) * K + (1 - np.cos(an)) * K @ K
def human(name, targets, height, wide=1., curl=.45, headk=1.):
    v = V.copy()
    for p, k in targets.items(): v += target(p) * k
    v = v * [-1, 1, -1] / 10; jp = lambda b, e='head': v[skel['joints'][skel['bones'][b][e]]].mean(0)
    M = {}; P = {b: jp(b) for b in BN}; sg = {'L': 1, 'R': 1}
    def world(b):  # trasformazione globale: braccia lungo i fianchi, dita appena chiuse
        if b in M: return M[b]
        par = skel['bones'][b]['parent']; R, T = world(par) if par else (np.eye(3), np.zeros(3)); r = None; s = -1 if b.endswith('.L') else 1; k = b.split('.')[0]
        if k == 'upperarm01': r = rot(P['lowerarm01' + b[-2:]] - P[b], R.T @ np.array([s * .2, -1, .02]))
        elif k == 'lowerarm01': r = rot(R @ (P['wrist' + b[-2:]] - P[b]), np.array([s * .07, -1, -.16])); r = R.T @ r @ R
        elif k.startswith('finger') and curl:
            a = P['finger2-1' + b[-2:]] - P['wrist' + b[-2:]]; c = P['finger5-1' + b[-2:]] - P['wrist' + b[-2:]]; pn = np.cross(a, c); d = jp(b, 'tail') - P[b]; ax = np.cross(d, pn); an = curl * (.45 if k.startswith('finger1') else 1) * sg[b[-1]]; r = axis(ax, an)
        if r is not None: T = R @ (P[b] - r @ P[b]) + T; R = R @ r
        M[b] = (R, T); return M[b]
    pt = lambda b, q: world(b)[0] @ q + world(b)[1]
    for c in 'LR':  # il verso giusto è quello che avvicina la punta del dito al polso
        q = []
        for g_ in (1, -1): sg[c] = g_; M.clear(); q.append(np.linalg.norm(pt('finger3-3.' + c, jp('finger3-3.' + c, 'tail')) - pt('wrist.' + c, P['wrist.' + c])))
        sg[c] = 1 if q[0] < q[1] else -1
    M.clear()
    for b in BN: world(b)
    o = np.zeros_like(v)
    for i, b in enumerate(BN):
        w = W[:, i]; m = w > 0
        if m.any(): R, T = M[b]; o[m] += w[m, None] * (v[m] @ R.T + T)
    piv = lambda b: M[b][0] @ P[b] + M[b][1]
    y0 = o[np.unique(BODY)].min(0)[1]; sc = height / (o[np.unique(BODY)].max(0)[1] - y0); mul = np.array([wide, 1, wide]) * sc; fix = lambda q: (q - [0, y0, 0]) * mul
    jj = {'body': np.zeros(3), 'torso': fix(piv('spine04')), 'head': fix(piv('neck02')), 'jaw': fix(piv('jaw')), **{a + s: fix(piv(b + '.' + s)) for s in 'LR' for a, b in (('a', 'upperarm01'), ('f', 'lowerarm01'), ('l', 'upperleg01'), ('k', 'lowerleg01'))}}
    v = fix(o); w = W @ JM
    if headk != 1: h = w[:, J.index('head')] + w[:, J.index('jaw')]; v = v + (v - jj['head']) * (h * (headk - 1))[:, None]; jj['jaw'] = jj['jaw'] + (jj['jaw'] - jj['head']) * (headk - 1)
    grip = {c: fix((pt('finger3-1.' + c, P['finger3-1.' + c]) + pt('finger3-3.' + c, P['finger3-3.' + c])) / 2) for c in 'LR'}
    chars[name] = dict(grip=grip, joints=J, piv=[jj[k] for k in J], prims=[]); print(name, {k: [round(float(x), 2) for x in jj[k]] for k in ('torso', 'head', 'aR', 'fR', 'lR', 'kR')}); return v, w
ix = {k: i for i, k in enumerate(J)}
def region(m): return BODY[m[BODY].all(1)]
def cloth(name, mat, v, w, m, off, col, smooth=10, fold=1., keep=.35):
    t = region(m); a, t, wa, uv = compact(v, t, w, uvOf); L = lap(len(a), t); e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); u, c = np.unique(e, axis=0, return_counts=True); rim = np.zeros(len(a), bool); rim[u[c == 1].ravel()] = True; q = a.copy()
    for _ in range(smooth): z = L @ q; q = np.where(rim[:, None], q, q * keep + z * (1 - keep))
    E_ = u[c == 1]; RA = sparse.csr_matrix((np.ones(len(E_) * 2), (np.r_[E_[:, 0], E_[:, 1]], np.r_[E_[:, 1], E_[:, 0]])), (len(a), len(a))); dg = np.maximum(np.asarray(RA.sum(1)).ravel(), 1)
    for _ in range(14): q[rim] = (q * .4 + (RA @ q) / dg[:, None] * .6)[rim]  # orli dritti, non a denti di sega
    n = normals(q, t); q = q + n * (off + folds(q, fold))[:, None]; q[rim] -= n[rim] * off * .55; cav = cavity(q, t, n); c = np.array(col) * (.8 + .4 * noise(q, 7, 3))[:, None] * np.clip(1 - cav * 22, .45, 1.25)[:, None]; prim(name, mat, q, t, c, wa, uv * 9); return q
def skin(name, v, w, m, base, rough=1., extra=None):
    a, t, wa, uv = compact(v, region(m), w, uvOf); n = normals(a, t); cav = cavity(a, t, n, 3); fine = noise(a, 30, 4) * .5 + noise(a, 75, 5) * .5; a = a + n * ((fine - .5) * .006 * rough + (noise(a, 12, 6) - .5) * .008 * rough)[:, None]; bl = noise(a, 9, 7)
    c = np.array(base) * (.72 + .5 * noise(a, 16, 8))[:, None] * np.clip(1 - cav * 45, .3, 1.25)[:, None]; c = c * (1 - np.clip((bl - .55) * 3, 0, 1)[:, None] * [.1, .45, .4])
    if extra: c = extra(a, n, c, wa)
    prim(name, 'skin', a, t, c * .5, wa, uv)
def bits(name, v, w, eye, tooth):
    for g, c, m in (('helper-l-eye', eye, 'eye'), ('helper-r-eye', eye, 'eye'), ('helper-upper-teeth', tooth, 'gloss'), ('helper-lower-teeth', tooth, 'gloss'), ('helper-tongue', [.16, .03, .03], 'gloss')):
        a, t, wa = compact(v, tris(g), w); mid = a.mean(0); r = np.linalg.norm(a - mid, axis=1).max(); col = np.tile(np.array(c, float), (len(a), 1))
        if m == 'eye': d = np.linalg.norm((a - mid)[:, :2], axis=1) / r; f = a[:, 2] < mid[2]; col[f & (d < .52)] *= .35; col[f & (d < .3)] *= .05
        prim(name, m, a, t, col, wa)
m0, U = 'macrodetails/', 'macrodetails/universal-male-'
def both(p, k): return {p.replace('*', 'l'): k, p.replace('*', 'r'): k}
EX = 'expression/units/caucasian/'

# Mastro Birraio: enorme, vecchio, grasso; grembiule di cuoio e stivali
v, w = human('mastro', {m0 + 'caucasian-male-old': 1, U + 'old-averagemuscle-maxweight': .75, U + 'old-maxmuscle-maxweight': .35, 'head/head-fat-decr': .7, 'head/head-age-incr': 1, **both('cheek/*-cheek-inner-incr', 0), **both('cheek/*-cheek-volume-decr', .9), **both('ears/*-ear-scale-incr', .9), 'nose/nose-scale-vert-incr': .7, 'nose/nose-scale-horiz-incr': .6, **both('eyes/*-eye-bag-incr', 1), EX + 'eyebrows-left-down': 1, EX + 'eyebrows-right-down': 1, EX + 'mouth-open': .55, 'chin/chin-prominent-incr': .6}, 2.22, 1.13, .75, .97)
leg = w[:, ix['lL']] + w[:, ix['lR']] + w[:, ix['kL']] + w[:, ix['kR']]; hip = v[:, 1] < 1.16; foot = v[:, 1] < .36
arms = w[:, ix['aL']] + w[:, ix['aR']] + w[:, ix['fL']] + w[:, ix['fR']] > .5
def grime(a, n, c, wa): g = np.clip((noise(a, 6, 11) - .5) * 4, 0, 1)[:, None]; hand = np.clip((1.02 - a[:, 1]) * 5, 0, 1)[:, None]; return c * (1 - g * .4) * (1 - hand * [.35, .5, .55])
skin('mastro', v, w, ~hip | arms, [.50, .46, .37], 1.4, grime); bits('mastro', v, w, [.62, .58, .42], [.42, .34, .16])
cloth('mastro', 'cloth', v, w, (v[:, 1] < 1.22) & ~arms & (v[:, 1] > .26), .022, [.13, .115, .095], 14, 1.4)
q = v.copy(); cloth('mastro', 'leather', v, w, foot, .03, [.10, .065, .04], 26, .6, .2)
def apron(name, v, w, y0, y1, half, col):
    N, K = 34, 26; us = np.linspace(-1, 1, K); ys = np.linspace(y0, y1, N); sel = (np.abs(v[:, 0]) < .75) & (~arms) & np.isin(np.arange(len(v)), np.unique(BODY)); B = v[sel]; WB = w[sel]; P = np.zeros((N, K, 3)); Wt = np.zeros((N, K, len(J)))
    for i, y in enumerate(ys):
        band = B[np.abs(B[:, 1] - max(y, .92)) < .045]; hw = half * (1 if y < 1.42 else 1 - (y - 1.42) * 1.2)
        for j, u in enumerate(us):
            x = np.sin(u * 1.25) / np.sin(1.25) * hw; near = band[np.abs(band[:, 0] - x) < .07]; z = near[:, 2].min() if len(near) else -.1; P[i, j] = [x, y, z - .035]
    for _ in range(4): P[:, 1:-1, 2] = (P[:, :-2, 2] + P[:, 2:, 2] + P[:, 1:-1, 2] * 2) / 4; P[1:-1, :, 2] = (P[:-2, :, 2] + P[2:, :, 2] + P[1:-1, :, 2] * 2) / 4
    a = P.reshape(-1, 3); a[:, 2] -= folds(a, 1.3); d, i = cKDTree(B).query(a, 6); wa = WB[i].mean(1); lo = np.clip((1.0 - a[:, 1]) / .3, 0, 1)[:, None]; hp = np.zeros((1, len(J))); hp[0, 0] = 1; wa = wa * (1 - lo * .55) + hp * lo * .55
    I = lambda i, j: i * K + j; t = np.array([q for i in range(N - 1) for j in range(K - 1) for q in ([I(i, j), I(i + 1, j), I(i, j + 1)], [I(i, j + 1), I(i + 1, j), I(i + 1, j + 1)])]); n = normals(a, t)
    if n[:, 2].mean() > 0: t = t[:, ::-1]
    st = np.clip((noise(a, 5, 13) - .45) * 4, 0, 1)[:, None]; prim(name, 'leather', a, t, np.array(col) * (.7 + .6 * noise(a, 11, 12))[:, None] * (1 - st * [.55, .75, .8]), wa, a[:, :2] * 1.6)
apron('mastro', v, w, .5, 1.68, .44, [.24, .13, .07])
h = (w[:, ix['head']] + w[:, ix['jaw']] > .5); hp = v[h]; fz = hp[:, 2].min(); cj = np.array(chars['mastro']['piv'][3])  # barba
eyeY = v[np.unique(tris('helper-l-eye'))].mean(0)[1]; mouth = v[np.unique(tris('helper-upper-teeth'))].mean(0); bm = h & (v[:, 1] < mouth[1] - .012) & (v[:, 2] < .0) & (v[:, 1] > cj[1] - .16); mu = h & (np.abs(v[:, 1] - mouth[1] - .028) < .014) & (np.abs(v[:, 0]) < .075) & (v[:, 2] < fz + .07)
def pelt(name, v, w, m, col, lip, off=.004):
    a, t, wa = compact(v, region(m), w); n = normals(a, t); prim(name, 'fur', a + n * off, t, np.array(col) * (.7 + .6 * noise(a, 14, 15))[:, None], wa, np.repeat(np.where(a[:, 1] > lip, .34, 1.)[:, None], 2, 1))
pelt('mastro', v, w, bm | mu, [.42, .38, .31], mouth[1])

def robe(name, mat, v, w, y0, y1, flare, col, off=.03, K=56, N=30):  # sottana: anelli attorno ai fianchi che si allargano verso il basso
    ar = w[:, ix['aL']] + w[:, ix['aR']] + w[:, ix['fL']] + w[:, ix['fR']] > .3; b = np.unique(BODY); b = b[~ar[b]]; B = v[b]; WB = w[b]; an = np.linspace(-np.pi, np.pi, K, endpoint=False); P = np.zeros((N, K, 3)); hp = chars[name]['piv'][8][1]; last = None
    for i, y in enumerate(np.linspace(y1, y0, N)):
        band = B[np.abs(B[:, 1] - max(y, hp - .05)) < .04]; cz = (band[:, 2].min() + band[:, 2].max()) / 2; d = np.stack([np.sin(an), np.cos(an)], 1); r = (d @ (band[:, [0, 2]] - [0, cz]).T).max(1); k = max(0, (hp + .1 - y) / (hp + .1 - y0)); r = r + off + flare * k ** 1.2 * (1 + .22 * np.sin(an * 9 + i * .05) + .1 * np.sin(an * 17)); r = r if last is None else np.maximum(r, last * .97); last = r; P[i] = np.stack([d[:, 0] * r, np.full(K, y), cz + d[:, 1] * r], 1)
    a = P.reshape(-1, 3); I = lambda i, j: i * K + j % K; t = np.array([q for i in range(N - 1) for j in range(K) for q in ([I(i, j), I(i + 1, j), I(i, j + 1)], [I(i, j + 1), I(i + 1, j), I(i + 1, j + 1)])]); n = normals(a, t)
    if (n * (a - [0, 0, 0]))[:, [0, 2]].sum() < 0: t = t[:, ::-1]; n = -n
    a = a + n * folds(a, 1.2)[:, None]; k = np.clip((hp - a[:, 1]) / hp, 0, 1)[:, None]; W_ = np.zeros((len(a), len(J))); W_[:, 0] = 1; s = np.clip(a[:, 0] / .12 * .5 + .5, 0, 1); L_ = np.zeros_like(W_); L_[:, ix['lL']] = 1 - s; L_[:, ix['lR']] = s; up = WB[cKDTree(B).query(a, 5)[1]].mean(1); m = np.clip((a[:, 1] - hp + .02) * 6, 0, 1)[:, None]; wa = up * m + (1 - m) * (W_ * (1 - k * .55) + L_ * k * .55); prim(name, mat, a, t, np.array(col) * (np.clip(.75 - cavity(a, t, normals(a, t)) * 25, .3, 1.1) * (.75 + .5 * noise(a, 6, 61)))[:, None], wa, np.stack([np.tile(an, N) * .5, a[:, 1]], 1) * 2.5)
# Buttafuori: un armadio in completo nero; la testa di cinghiale arriva dopo
v, w = human('buttafuori', {m0 + 'caucasian-male-young': 1, U + 'young-maxmuscle-maxweight': .75, U + 'young-maxmuscle-averageweight': .35}, 2.05, 1.2, .95)
arms = w[:, ix['aL']] + w[:, ix['aR']] + w[:, ix['fL']] + w[:, ix['fR']] > .5; hd = w[:, ix['head']] + w[:, ix['jaw']]; pj = chars['buttafuori']['piv']; wr = pj[5][1] - .36; hand = arms & (v[:, 1] < wr)
skin('buttafuori', v, w, arms & (v[:, 1] < wr + .05), [.30, .2, .15], 1.2); chest = pj[2][1] - .02
open_ = (v[:, 2] < 0) & (np.abs(v[:, 0]) < np.clip((v[:, 1] - 1.18) * .42, 0, .2)) & ~arms
cloth('buttafuori', 'cloth', v, w, (v[:, 1] > .95) & (v[:, 1] < chest + .03) & (~arms | (v[:, 1] > wr)) & ~open_, .05, [.02, .02, .024], 34, 2.2, .25)
cloth('buttafuori', 'cloth', v, w, (v[:, 1] < 1.2) & ~arms & (v[:, 1] > .1), .036, [.018, .018, .022], 30, 2.2, .25)
cloth('buttafuori', 'linen', v, w, (v[:, 1] > 1.1) & (v[:, 1] < chest + .07) & ~arms, .014, [.5, .48, .43], 10, .6); cloth('buttafuori', 'leather', v, w, (v[:, 1] < .16), .022, [.03, .028, .026], 30, .2, .15)

robe('buttafuori', 'cloth', v, w, .9, 1.24, .035, [.02, .02, .024], .052)

# Boss: stessi corpi umani, stazza diversa. Le teste di tricheco e cervo le aggiunge il gioco.
def dressed(name, v, w, coat, trouser, boot, y_hand, neck, extra=0.):
    ar = w[:, ix['aL']] + w[:, ix['aR']] + w[:, ix['fL']] + w[:, ix['fR']] > .5; hp = chars[name]['piv'][8][1]
    skin(name, v, w, ar & (v[:, 1] < y_hand + .06), [.4, .33, .26], 1.4)
    cloth(name, coat[0], v, w, (v[:, 1] > hp - .16) & (v[:, 1] < neck) & (~ar | (v[:, 1] > y_hand)), .035, coat[1], 16, 1.5); cloth(name, 'cloth', v, w, (v[:, 1] < hp + .06) & ~ar & (v[:, 1] > .2), .02, trouser, 14, 1.4); cloth(name, 'leather', v, w, v[:, 1] < .34, .03, boot, 26, .5, .2)
v, w = human('re', {m0 + 'caucasian-male-old': 1, U + 'old-averagemuscle-maxweight': 1.25, 'head/head-age-incr': 1, 'head/head-fat-incr': .8, **both('eyes/*-eye-bag-incr', 1), EX + 'eyebrows-left-down': 1, EX + 'eyebrows-right-down': 1, EX + 'mouth-open': .5}, 2.25, 1.2, .7)
pv = chars['re']['piv']; hy = pv[2][1]; skin('re', v, w, v[:, 1] > hy - .12, [.5, .38, .3], 1.4); bits('re', v, w, [.6, .5, .3], [.4, .32, .14]); dressed('re', v, w, ('cloth', [.17, .035, .03]), [.09, .08, .07], [.07, .05, .035], pv[5][1] - .3, hy + .0)
h = w[:, ix['head']] + w[:, ix['jaw']] > .5; mo = v[np.unique(tris('helper-upper-teeth'))].mean(0); cj = pv[3]; fz = v[h][:, 2].min(); pelt('re', v, w, (h & (v[:, 1] < mo[1] - .012) & (v[:, 2] < 0) & (v[:, 1] > cj[1] - .18)) | (h & (np.abs(v[:, 1] - mo[1] - .028) < .014) & (np.abs(v[:, 0]) < .08) & (v[:, 2] < fz + .07)), [.45, .4, .33], mo[1])
robe('re', 'cloth', v, w, .12, 1.45, .2, [.16, .03, .028], .045)
v, w = human('capitano', {m0 + 'caucasian-male-old': 1, U + 'old-maxmuscle-maxweight': 1.05}, 2.2, 1.22, .8); pv = chars['capitano']['piv']; dressed('capitano', v, w, ('cloth', [.035, .05, .075]), [.06, .058, .055], [.035, .03, .028], pv[5][1] - .34, pv[2][1] + .05)
robe('capitano', 'cloth', v, w, .78, 1.36, .1, [.03, .043, .065], .045)
v, w = human('dj', {m0 + 'caucasian-male-young': 1, U + 'young-maxmuscle-averageweight': 1}, 2.3, 1.08, .3); pv = chars['dj']['piv']; dressed('dj', v, w, ('leather', [.04, .035, .042]), [.03, .028, .034], [.03, .025, .025], pv[5][1] - .34, pv[2][1] + .05)

# Clienti fantasma: tre persone vere, stracciate dal fondo in su dallo shader
for nm, tg, hh, wd in (('ragioniere', {m0 + 'caucasian-male-old': 1, U + 'old-minmuscle-minweight': .8, U + 'old-averagemuscle-averageweight': .2, 'head/head-age-incr': .6, EX + 'eyebrows-left-inner-up': 1, EX + 'eyebrows-right-inner-up': 1}, 1.78, 1), ('nonna', {m0 + 'caucasian-female-old': 1, 'macrodetails/universal-female-old-minmuscle-maxweight': .7, 'macrodetails/universal-female-old-averagemuscle-averageweight': .3, 'head/head-age-incr': 1, **both('eyes/*-eye-bag-incr', .7)}, 1.58, 1.05), ('facchino', {m0 + 'caucasian-male-old': .5, m0 + 'caucasian-male-young': .5, U + 'old-maxmuscle-maxweight': .5, U + 'young-maxmuscle-maxweight': .5, 'chin/chin-width-incr': .7}, 1.92, 1.12)):
    v, w = human(nm, {**tg, EX + 'mouth-open': .25}, hh, wd, .35); arms = w[:, ix['aL']] + w[:, ix['aR']] + w[:, ix['fL']] + w[:, ix['fR']] > .5; neck = chars[nm]['piv'][2][1]; wr = chars[nm]['piv'][5][1] - .2
    sk = (v[:, 1] > neck - .05) | (arms & (v[:, 1] < wr + .04)); a, t, wa = compact(v, region(sk), w); n = normals(a, t); cav = cavity(a, t, n, 3); prim(nm, 'ghost', a, t, np.repeat(np.clip(.8 - cav * 60, .15, 1.2)[:, None], 3, 1), wa)
    y = v[:, 1]; body = (y < neck + .02) & (~arms | (y > wr)) & (y > chars[nm]['piv'][8][1] + (0 if nm != 'facchino' else -2)); a, t, wa = compact(v, region(body), w); L = lap(len(a), t); q = a.copy()
    for _ in range(14): q = q * .35 + (L @ q) * .65
    n = normals(q, t); q = q + n * (.028 + folds(q, 1.6))[:, None]; c = np.clip(.55 - cavity(q, t, n) * 24, .2, .9); prim(nm, 'shroud', q, t, np.repeat(c[:, None], 3, 1), wa)
    if nm != 'facchino': robe(nm, 'shroud', v, w, .1, chars[nm]['piv'][8][1] + .14, .16 if nm == 'nonna' else .07, [.75, .75, .75], .035)
    for g in ('helper-l-eye', 'helper-r-eye'): a, t, wa = compact(v, tris(g), w); prim(nm, 'orb', a, t, np.ones((len(a), 3)), wa)

# ------------------------------------------------ animali: volumi fusi
def ell(c, r, ry=0, rx=0, rz=0):
    c, r = np.array(c, float), np.array(r, float); R = axis(np.array([0, 1., 0]), ry) @ axis(np.array([1., 0, 0]), rx) @ axis(np.array([0, 0, 1.]), rz)
    def f(p): q = (p - c) @ R; k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / r ** 2, axis=1); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
    return f
def cone(a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float); ab = b - a; L = ab @ ab
    def f(p): h = np.clip((p - a) @ ab / L, 0, 1); return np.linalg.norm(p - a - h[:, None] * ab, axis=1) - (ra + (rb - ra) * h)
    return f
smin = lambda a, b, k: np.minimum(a, b) - np.maximum(k - np.abs(a - b), 0) ** 2 / (4 * k)
def field(prims, p, k):
    d = None
    for _, f in prims: q = f(p); d = q if d is None else smin(d, q, k)
    return d
def carve(fn, lo, hi, h):
    ax = [np.arange(a, b + h, h) for a, b in zip(lo, hi)]; g = np.stack(np.meshgrid(*ax, indexing='ij'), -1); d = fn(g.reshape(-1, 3)).reshape(g.shape[:3]); v, t, _, _ = marching_cubes(d, 0, spacing=(h,) * 3); v = v + np.array(lo); v = v.astype(float)
    e = .004; n = np.stack([fn(v + np.eye(3)[i] * e) - fn(v - np.eye(3)[i] * e) for i in range(3)], 1); n /= np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]
    if ((np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])) * n[t[:, 0]]).sum() < 0: t = t[:, ::-1]
    return v, t, n
TH = .95  # le braccia si scolpiscono aperte e poi si richiudono: così le mani non si attaccano alla pancia
def spin(p, piv, s, an): c, q = np.cos(an * s), np.sin(an * s); d = p - piv; o = d.copy(); o[:, 0] = d[:, 0] * c - d[:, 1] * q; o[:, 1] = d[:, 0] * q + d[:, 1] * c; return o + piv
def opened(prims, joints): return [(b, (lambda f, P_, s: lambda p: f(spin(p, P_, s, -TH)))(f, np.array(joints['a' + b[1]], float), -1 if b[1] == 'L' else 1)) if b[0] in 'af' and len(b) == 2 else (b, f) for b, f in prims]
def closed(a, w, names, joints):
    o = a.copy()
    for c, s in (('L', -1), ('R', 1)): k = (w[:, names.index('a' + c)] + w[:, names.index('f' + c)])[:, None]; o += k * (spin(a, np.array(joints['a' + c], float), s, -TH) - a)
    return o
def bones(prims, names, p, k=.045):
    w = np.zeros((len(p), len(names)))
    for b, f in prims: i = names.index(b); w[:, i] = np.maximum(w[:, i], np.exp(-np.maximum(f(p) + .02, -.12) / k))
    w[w < w.max(1)[:, None] * .04] = 0; return w / w.sum(1)[:, None]
BJ = {'torso': (0, 0, 0), 'head': (0, 1.6, -.02), 'aL': (-.43, 1.33, 0), 'fL': (-.43, .99, 0), 'aR': (.43, 1.33, 0), 'fR': (.43, .99, 0), 'lL': (-.25, .46, 0), 'tL': (-.25, .13, 0), 'lR': (.25, .46, 0), 'tR': (.25, .13, 0)}
two = lambda f: [q for s, c in ((-1, 'L'), (1, 'R')) for q in f(s, c)]
trunk = [('torso', ell((0, .74, -.04), (.58, .47, .57))), ('torso', ell((0, 1.1, .02), (.47, .40, .41), rx=-.1)), ('torso', ell((0, 1.36, .03), (.36, .2, .28)))]
headp = [('head', cone((0, 1.42, .03), (0, 1.62, 0), .27, .25)), ('head', ell((0, 1.72, .02), (.315, .275, .3))), ('head', ell((0, 1.80, -.12), (.2, .13, .17))), ('head', cone((0, 1.655, -.2), (0, 1.62, -.43), .15, .095)), ('head', cone((0, 1.72, -.2), (0, 1.668, -.43), .1, .066)), ('head', ell((0, 1.545, -.27), (.105, .05, .15), rx=.1))] + two(lambda s, c: [('head', ell((s * .19, 1.6, -.1), (.13, .15, .16))), ('head', ell((s * .24, 1.965, .05), (.085, .095, .05), ry=s * -.3))])
limbs = two(lambda s, c: [('a' + c, cone((s * .37, 1.31, .01), (s * .45, 1.0, .01), .185, .145)), ('f' + c, cone((s * .45, 1.0, .01), (s * .45, .77, -.03), .145, .115)), ('f' + c, ell((s * .45, .69, -.05), (.125, .125, .15))), *[('f' + c, ell((s * .45 + i * .065, .61, -.11), (.036, .06, .05))) for i in (-1, 0, 1)], ('l' + c, cone((s * .24, .46, 0), (s * .25, .24, 0), .235, .17)), ('t' + c, cone((s * .25, .2, .03), (s * .25, .11, .02), .15, .13)), ('t' + c, ell((s * .255, .09, -.13), (.15, .09, .24))), *[('t' + c, ell((s * .255 + i * .085, .075, -.33), (.05, .05, .055))) for i in (-1, 0, 1)]])
limbs = opened(limbs, BJ); bear = trunk + headp + limbs + [('torso', ell((0, .72, .56), (.09, .08, .08)))]
def bearf(p, k=.09):  # le braccia restano staccate dalla pancia
    core = field(trunk + headp + [q for q in limbs if q[0][0] in 'lt'], p, k); arm = field([q for q in limbs if q[0][0] in 'af'], p, .05); kk = np.clip((p[:, 1] - 1.0) * .35, .004, .09); d = smin(core, arm, kk); tail = bear[-1][1](p); return np.maximum(smin(d, tail, .05), -p[:, 1])
names = list(BJ); chars['orso'] = dict(joints=names, piv=[np.array(BJ[k], float) for k in names], prims=[]); print('orso')
a, t, n = carve(bearf, (-1.2, -.03, -.75), (1.2, 2.12, .72), .032); w = bones(bear, names, a); a = closed(a, w, names, BJ); n = normals(a, t)
cr = np.clip(1 - np.abs(np.arctan2(a[:, 0], -a[:, 2])) / .62, 0, 1) * (a[:, 1] > .75) * (a[:, 1] < 1.48); muz = np.clip((-a[:, 2] - .24) * 7, 0, 1) * np.clip((1.74 - a[:, 1]) * 12, 0, 1) * (a[:, 1] > 1.45); pad = np.clip((.1 - a[:, 1]) * 9, 0, 1)
dress = bearf(a) ; under = (a[:, 1] < .84) & (a[:, 1] > .27) & (w[:, [names.index(x) for x in ('aL', 'fL', 'aR', 'fR')]].sum(1) < .3)
col = np.stack([np.maximum(cr ** .6, muz), pad, .75 + .25 * np.clip(1 - cavity(a, t, n, 6) * 20, 0, 1.2)], 1); keep = ~under; tt = t[keep[t].any(1)]; b = compact(a, tt, n, w, col); q = b[0]; hd = np.clip((q[:, 1] - 1.5) * 8, 0, 1); ey = np.minimum(*[np.linalg.norm(q - [s * .114, 1.765, -.27], axis=1) for s in (-1, 1)]); mz = np.clip((-q[:, 2] - .2) * 6, 0, 1) * hd
fl = 1 - .45 * hd - .33 * mz; fl *= np.clip((ey - .035) * 9, .06, 1); fl *= np.clip((np.linalg.norm(q - [0, 1.675, -.5], axis=1) - .06) * 9, .06, 1); fl[q[:, 1] < .06] *= .3; prim('orso', 'fur', q, b[1], b[4], b[3], np.stack([fl, fl], 1), n=b[2])
def overall(p):  # salopette: un guscio attorno al corpo, con pettorina e bretelle
    d = field(trunk + [q for q in limbs if q[0][0] == 'l'], p, .08) - .036 - folds(p, .7); x, y, z = p.T; an = np.arctan2(x, -z); fr = np.abs(an)
    low_ = np.maximum(y - .93 - .02 * np.cos(an * 2), .22 - y); bib = np.maximum(np.maximum(fr * .5 - .27, y - 1.24), .8 - y); st = np.where(z < 0, np.abs(x - np.sign(x) * (.21 + (y - 1.2) * -.1)), np.abs(x - np.sign(x) * (.05 + (y - .9) * .32))) - .043; st = np.maximum(st, .85 - y); reg = np.minimum(np.minimum(low_, bib), st); inn = d + .03; return np.maximum(np.maximum(d, -inn), reg * .7)
a, t, n = carve(overall, (-.72, .18, -.75), (.72, 1.62, .72), .029); LL = lap(len(a), t)
for _ in range(3): a = a * .5 + (LL @ a) * .5
n = normals(a, t); lw = [q for q in trunk + limbs if q[0][0] in 'tl' and len(q[0]) != 2 or q[0][0] == 'l']; w = bones(lw, names, a, .05); an = np.arctan2(a[:, 0], -a[:, 2]); hem = np.exp(-((a[:, 1] - .93) / .012) ** 2) * .4
prim('orso', 'denim', a, t, np.repeat((np.clip(1 - cavity(a, t, n, 4) * 28, .45, 1.2) * (.75 + .4 * noise(a, 6, 21)) * (1 - hem))[:, None], 3, 1), w, np.stack([an * .5, a[:, 1]], 1) * 2.6, n)

# testa del cinghiale, sulle spalle del Buttafuori
P = np.array(chars['buttafuori']['piv'][ix['head']]); y = P[1] + .06; z = P[2]
boar = [('head', cone((0, y - .12, z + .06), (0, y + .1, z), .235, .22)), ('head', ell((0, y + .16, z - .02), (.215, .22, .25))), ('head', cone((0, y + .12, z - .16), (0, y + .02, z - .45), .165, .1)), ('head', cone((0, y + .0, z - .14), (0, y - .05, z - .38), .12, .07)), ('head', ell((0, y + .26, z - .1), (.13, .1, .15)))] + two(lambda s, c: [('head', ell((s * .15, y + .06, z - .08), (.11, .13, .14))), ('head', ell((s * .2, y + .38, z + .05), (.075, .14, .035), rz=s * -.5, ry=s * .3))])
f = lambda p: field(boar, p, .07); a, t, n = carve(f, (-.45, y - .4, z - .65), (.45, y + .6, z + .4), .021); w = np.zeros((len(a), len(J))); w[:, ix['head']] = np.clip((a[:, 1] - y + .3) * 5, 0, 1); w[:, ix['torso']] = 1 - w[:, ix['head']]
c = np.array([.115, .08, .06]) * (.6 + .8 * noise(a, 8, 31))[:, None]; sn = np.clip((z - .33 - a[:, 2]) * 9, 0, 1)[:, None]; c = c * (1 - sn) + np.array([.2, .12, .1]) * sn; ey = np.minimum(*[np.linalg.norm(a - [s * .13, y + .185, z - .235], axis=1) for s in (-1, 1)]); mane = np.exp(-(a[:, 0] / .07) ** 2) * (a[:, 2] > z - .2) * (a[:, 1] > y); fl = (.42 + mane * 1.5) * np.clip(1.15 + (a[:, 2] - z + .2) * 2.2, .12, 1) * np.clip((ey - .03) * 10, .05, 1); prim('buttafuori', 'fur', a, t, c * .7, w, np.stack([fl, fl], 1), n=n)
chars['buttafuori']['head'] = [0., float(y - P[1]), 0.]

# procione: gobbo, con le mani lunghe
RJ = {'body': (0, 0, 0), 'spine': (0, .55, .05), 'head': (0, .99, -.01), 'aL': (-.2, .8, 0), 'fL': (-.23, .58, -.02), 'aR': (.2, .8, 0), 'fR': (.23, .58, -.02), 'lL': (-.15, .32, .1), 'lR': (.15, .32, .1)}
rac = [('spine', ell((0, .42, .08), (.25, .25, .24))), ('spine', ell((0, .64, .05), (.2, .24, .19), rx=.15)), ('spine', ell((0, .83, .02), (.15, .13, .14))), ('head', ell((0, 1.05, -.02), (.2, .155, .165))), ('head', cone((0, 1.01, -.13), (0, .985, -.3), .085, .034)), ('head', ell((0, 1.1, -.08), (.12, .08, .1)))] + two(lambda s, c: [('head', ell((s * .14, 1.01, -.04), (.09, .09, .1))), ('head', ell((s * .145, 1.21, .02), (.05, .075, .028), rz=s * -.3)), ('a' + c, cone((s * .15, .82, 0), (s * .23, .58, -.02), .075, .052)), ('f' + c, cone((s * .23, .58, -.02), (s * .23, .38, -.08), .05, .034)), ('f' + c, ell((s * .23, .33, -.1), (.042, .05, .03))), *[('f' + c, cone((s * .23 + i * .022, .31, -.11), (s * .23 + i * .035, .235, -.14), .014, .009)) for i in (-1.5, -.5, .5, 1.5)], ('l' + c, cone((s * .16, .33, .09), (s * .18, .12, .1), .125, .06)), ('l' + c, ell((s * .18, .04, .0), (.06, .04, .15)))])
rn = list(RJ); chars['procione'] = dict(joints=rn, piv=[np.array(RJ[k], float) for k in rn], prims=[]); print('procione')
rac = opened(rac, RJ)
def racf(p): core = field([q for q in rac if q[0][0] not in 'af'], p, .05); ar = field([q for q in rac if q[0][0] in 'af'], p, .025); return smin(core, ar, np.clip((p[:, 1] - .62) * .3, .003, .05))
a, t, n = carve(racf, (-.85, -.02, -.4), (.85, 1.34, .4), .0165); w = bones(rac, rn, a, .03); a = closed(a, w, rn, RJ); n = normals(a, t); x, y, z = a.T; ax_ = np.abs(x); G_, K_, W_ = np.array([.105, .098, .088]), np.array([.014, .012, .012]), np.array([.36, .33, .27]); c = np.tile(G_, (len(a), 1)) * (.6 + .8 * noise(a, 12, 41))[:, None]
def paint(m, q): global c; m = np.clip(m, 0, 1)[:, None]; c = c * (1 - m) + q * m
paint(((z < -.1) & (y > .5) & (y < .8) & (ax_ < .12)) * .7, W_); fc = (y > .9) & (z < -.05); paint(fc * np.clip((1.02 - y) * 20, 0, 1), W_); paint(fc * np.exp(-((y - 1.055 + ax_ * .25) / .03) ** 2) * (ax_ > .022) * 1.3, K_); paint(fc * np.exp(-((y - 1.115 + ax_ * .2) / .016) ** 2) * 1., W_); paint((z < -.24) * (y > 1.0) * .9, K_); paint((y > 1.24) * .8, W_); hx = w[:, [rn.index('fL'), rn.index('fR')]].sum(1); paint(hx * np.clip((.5 - y) * 9, 0, 1), K_); paint((y < .12) * .9, K_)
ey = np.minimum(*[np.linalg.norm(a - [s * .082, 1.062, -.17], axis=1) for s in (-1, 1)]); fl = np.where(y > .92, .6, 1) * np.clip((ey - .02) * 14, .05, 1) * (1 - .7 * np.clip(hx * (.5 - y) * 8, 0, 1)) * np.where(z < -.2, .4, 1); prim('procione', 'fur', a, t, c, w, np.stack([fl, fl], 1), n=n)

# ------------------------------------------------ scrittura compatta
bin_, head = bytearray(), {}
def put(a):
    while len(bin_) % 4: bin_.append(0)
    o = len(bin_); bin_.extend(a.tobytes()); return o
for nm, ch in chars.items():
    ps = []
    for p in ch['prims']:
        v = p['v']; lo, hi = v.min(0), v.max(0); s = np.maximum(hi - lo, 1e-6); w = p['w']; idx = np.argsort(-w, 1)[:, :4]; ww = np.take_along_axis(w, idx, 1); ww = ww / ww.sum(1)[:, None]; wb = np.round(ww * 255).astype(int); wb[:, 0] += 255 - wb.sum(1); n = len(v)
        ps.append(dict(m=p['mat'], n=n, t=len(p['t']) * 3, lo=[round(float(x), 5) for x in lo], s=[round(float(x), 5) for x in s], p=put(np.c_[np.round((v - lo) / s * 65535), np.zeros(n)].astype('<u2')), r=put(np.c_[np.round(p['n'] * 127), np.zeros(n)].astype('i1')), u=put(p['uv'].astype('<f2')), c=put(np.c_[np.round(np.sqrt(p['c']) * 255), np.zeros(n)].astype('u1')), j=put(idx.astype('u1')), w=put(wb.astype('u1')), i=put(p['t'].astype('<u2'))))
        assert n < 65536
    head[nm] = dict(grip={k: [round(float(x), 4) for x in q] for k, q in ch.get('grip', {}).items()}, j=ch['joints'], piv=[[round(float(x), 4) for x in q] for q in ch['piv']], prims=ps)
h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); z = gzip.compress(struct.pack('<I', len(h)) + h + bytes(bin_), 9, mtime=0); open(OUT, 'wb').write(z); print('SCRITTO', len(z) >> 10, 'KB')
