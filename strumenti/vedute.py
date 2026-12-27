"""Disegna vedute/<id>.webp: il rilievo vero della località, innevato e con le sue piste, visto da valle.
Uso: python3 strumenti/vedute.py <cartella per le quote scaricate> [id ...]     (servono numpy e pillow)
Quote: Terrain Tiles su AWS. Neve, bosco e cielo sono illustrazione, non dati."""
import json, math, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

RADICE = Path(__file__).resolve().parent.parent
CACHE = Path(sys.argv[1]); CACHE.mkdir(parents=True, exist_ok=True)
W, H = 1080, 720
COL = {'novice': (46, 158, 79), 'easy': (31, 111, 214), 'intermediate': (218, 36, 44), 'advanced': (20, 22, 26), 'expert': (20, 22, 26)}

def tessera(z, x, y):
    f = CACHE / f'{z}-{x}-{y}.png'
    if not f.exists() or not f.stat().st_size:
        subprocess.run(['curl', '-sSf', '--retry', '4', '-m', '60', '-o', str(f), f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], check=True)
    a = np.asarray(Image.open(f).convert('RGB'), dtype=np.float32)
    return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768

def sfoca(a, r):
    k = np.exp(-np.arange(-3 * r, 3 * r + 1) ** 2 / (2 * r * r)); k /= k.sum(); n = 3 * r
    for asse in (0, 1):
        p = np.pad(a, [(n, n) if i == asse else (0, 0) for i in (0, 1)], mode='edge')
        a = np.apply_along_axis(lambda v: np.convolve(v, k, 'valid'), asse, p)
    return a

def veduta(id_):
    j = json.loads((RADICE / 'piste' / f'{id_}.json').read_text())
    piste = [p for p in j['piste'] if p['d'] != 'freeride']; imp = j['impianti']
    pts = np.array([q for p in piste + imp for q in p['c']])
    # Senza i pochi punti lontani (impianti di collegamento) il comprensorio riempie meglio il quadro.
    lo, hi = np.percentile(pts, 1, 0), np.percentile(pts, 99, 0)
    lat0, lon0 = (lo + hi) / 2
    kx, ky = 111320 * math.cos(math.radians(lat0)), 111195
    xy = np.c_[(pts[:, 1] - lon0) * kx, (pts[:, 0] - lat0) * ky]
    R = max(900., np.percentile(np.hypot(xy[:, 0], xy[:, 1]), 97))
    est = R * 4.2
    z = 13 if est < 9000 else 12 if est < 22000 else 11
    n = 2 ** z
    px = lambda lat, lon: ((lon + 180) / 360 * n * 256, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n * 256)
    x0, y0 = px(lat0 + est / ky, lon0 - est / kx); x1, y1 = px(lat0 - est / ky, lon0 + est / kx)
    tx, ty = range(int(x0 // 256), int(x1 // 256) + 1), range(int(y0 // 256), int(y1 // 256) + 1)
    with ThreadPoolExecutor(8) as ex: t = list(ex.map(lambda q: tessera(z, *q), [(x, y) for y in ty for x in tx]))
    dem = np.vstack([np.hstack(t[r * len(tx):(r + 1) * len(tx)]) for r in range(len(ty))])
    cx, cy = px(lat0, lon0); cx -= tx[0] * 256; cy -= ty[0] * 256
    mpp = 40075016 * math.cos(math.radians(lat0)) / n / 256

    def quota(x, y, a=dem):
        c, r = np.clip(cx + x / mpp, 0, a.shape[1] - 1.01), np.clip(cy - y / mpp, 0, a.shape[0] - 1.01)
        i, k = c.astype(int), r.astype(int); fx, fy = c - i, r - k
        return (a[k, i] * (1 - fx) + a[k, i + 1] * fx) * (1 - fy) + (a[k + 1, i] * (1 - fx) + a[k + 1, i + 1] * fx) * fy

    # Si guarda verso monte: la direzione in cui, in media, le piste salgono.
    hp = quota(xy[:, 0], xy[:, 1]); A = np.c_[xy, np.ones(len(xy))]
    g = np.linalg.lstsq(A, hp, rcond=None)[0][:2]; g = g / (np.hypot(*g) or 1)
    av, ds = g, np.array([g[1], -g[0]])                    # avanti, destra
    u, v = xy @ ds, xy @ av
    meta = (np.percentile(v, 97) - np.percentile(v, 3)) / 2; largo = np.percentile(np.abs(u - np.median(u)), 97); um = np.median(u)
    ESA = 1.35
    dist = max(largo * 2.15, meta * 2.0, 1500) + meta
    vcam = np.median(v) - dist
    base = np.percentile(hp, 5) * ESA; alto = np.percentile(hp, 95) * ESA; mezzo = (base + alto) / 2
    cam = mezzo + dist * .52
    f = W * 1.02
    pend = math.atan2(cam - mezzo, dist)

    # Piste e impianti disegnati a terra, poi stesi sul rilievo.
    T = 3600; lato = max(np.abs(u - um).max(), np.abs(v - np.median(v)).max()) * 1.08 + 200; s = T / (2 * lato); vm = np.median(v)
    tex = Image.new('RGBA', (T, T), (0, 0, 0, 0)); d = ImageDraw.Draw(tex)
    def linea(c, col, largh):
        c = np.array(c); e = np.c_[(c[:, 1] - lon0) * kx, (c[:, 0] - lat0) * ky]
        q = [((a - um + lato) * s, (lato - (b - vm)) * s) for a, b in zip(e @ ds, e @ av)]
        d.line(q, fill=col, width=max(2, round(largh * s)), joint='curve')
        for a, b in (q[0], q[-1]): r = largh * s / 2; d.ellipse((a - r, b - r, a + r, b + r), fill=col)
    b = dist / 105
    for p in imp: linea(p['c'], (52, 66, 78, 200), b * .3)
    for p in piste: linea(p['c'], (255, 255, 255, 235), b * 1.55)
    for p in sorted(piste, key=lambda p: p['d'] in ('advanced', 'expert')): linea(p['c'], COL.get(p['d'], (110, 80, 170)) + (255,), b * .85)
    tex = np.asarray(tex.filter(ImageFilter.GaussianBlur(1)), dtype=np.float32)

    # Luce radente da sinistra, più un'ombra larga che stacca le valli dalle creste.
    gy, gx = np.gradient(dem, mpp); gy = -gy
    lu = -.62 * ds + .30 * av; nz = 1 / np.sqrt(1 + (gx * 1.5) ** 2 + (gy * 1.5) ** 2)
    luce = np.clip((-gx * 1.5 * lu[0] - gy * 1.5 * lu[1] + .62) * nz / .93, 0, 1.25)
    rip = np.hypot(gx, gy); cavo = np.clip((dem - sfoca(dem, max(2, int(260 / mpp)))) / 160, -1, 1)
    rng = np.random.default_rng(3); rum = sfoca(rng.random(dem.shape), max(3, int(120 / mpp))); rum = (rum - rum.mean()) / rum.std(); grana = rng.random(dem.shape).astype(np.float32)

    img = np.zeros((H, W, 3), np.float32); yy = np.linspace(0, 1, H)[:, None]
    img[:] = (np.array([38, 96, 146]) * (1 - np.clip(yy * 2.6, 0, 1)) + np.array([214, 230, 240]) * np.clip(yy * 2.6, 0, 1))[:, None, :]
    piena = np.full(W, H); sx = (np.arange(W) - W / 2 + .5) / f
    riga = np.arange(H)[:, None]
    zz = dist * .25; fine = dist + est
    cp, sp = math.cos(pend), math.sin(pend)
    while zz < fine:
        a, bb = um + sx * zz * 1.12, np.full(W, vcam + zz)
        x, y = a * ds[0] + bb * av[0], a * ds[1] + bb * av[1]
        h = quota(x, y); dz = h * ESA - cam
        prof = zz * cp - dz * sp                              # camera inclinata verso il basso
        ys = (H * .53 - f * (zz * sp + dz * cp) / prof)
        ysi = np.clip(ys, 0, H).astype(int); vis = ysi < piena
        if vis.any():
            l = quota(x, y, luce)[:, None]; r = quota(x, y, rip); c = quota(x, y, cavo)[:, None]; rr = quota(x, y, rum) * .8 + (quota(x, y, grana) - .5) * 1.1
            neve = np.array([126, 163, 200]) * (1 - np.clip(l, 0, 1)) + np.array([255, 253, 249]) * np.clip(l, 0, 1)
            neve = neve * (1 + .07 * c)
            roccia = np.clip((r - .85) / .5, 0, 1)[:, None] * .55
            neve = neve * (1 - roccia) + np.array([92, 104, 118]) * (.55 + .6 * l) * roccia
            bosco = (np.clip((1850 - h) / 250, 0, 1) * np.clip((r - .12) / .15, 0, 1) * np.clip(.72 + rr * .28, .3, 1))[:, None] * .7
            neve = neve * (1 - bosco) + np.array([66, 100, 112]) * (.55 + .6 * l) * bosco
            ti, tk = ((a - um + lato) * s).astype(int), ((lato - (bb - vm)) * s).astype(int)
            ok = (ti >= 0) & (ti < T) & (tk >= 0) & (tk < T); q = np.zeros((W, 4), np.float32); q[ok] = tex[tk[ok], ti[ok]]
            al = q[:, 3:] / 255; neve = neve * (1 - al) + q[:, :3] * al
            foschia = np.clip((zz - dist * 1.35) / (fine * .9), 0, .8)
            neve = neve * (1 - foschia) + np.array([196, 217, 232]) * foschia
            top, bot = ysi[vis].min(), piena[vis].max()
            m = (riga[top:bot] >= ysi) & (riga[top:bot] < piena) & vis
            img[top:bot][m] = np.broadcast_to(neve, (bot - top, W, 3))[m]
            piena = np.where(vis, ysi, piena)
        zz += max(1.2, zz / f * .75)
    out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    (RADICE / 'vedute').mkdir(exist_ok=True); out.save(RADICE / 'vedute' / f'{id_}.webp', quality=74, method=6)
    return id_

if __name__ == '__main__':
    ids = sys.argv[2:] or sorted(p.stem for p in (RADICE / 'piste').glob('*.json'))
    for i in ids: print(veduta(i), (RADICE / 'vedute' / f'{i}.webp').stat().st_size // 1024, 'KB', flush=True)
