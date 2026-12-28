#!/usr/bin/env python3
"""Make the pictures behind the name in the Glass design: assets/img/glass/.

Works out the stress inside the letters with finite elements, as if they were cast in clear plastic, cooled
unevenly, and were each squeezed between two points. assets/js/glass.js turns the result into colour.

Only needed when the name changes. Takes about 10 seconds:

    pip install numpy scipy pillow
    ./scripts/glass-name.py MonaSans.ttf     # from https://github.com/google/fonts/tree/main/ofl/monasans
"""
import sys
from pathlib import Path

import numpy as np
import scipy.sparse as sp
import scipy.sparse.linalg as la
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd

FONT = sys.argv[1] if len(sys.argv) > 1 else sys.exit(__doc__)
OUT = Path(__file__).resolve().parent.parent / 'assets/img/glass'
LINES = ('Naphat', 'Nithisopa')  # the second one is the longer one and sets the size
W, PAD, LEAD, SCALE = 1600, 14, .965, 4  # width and margin in pixels, line height, and how much larger the letters are drawn
BASE, SPAN = 650, 900  # nm, the same as in glass.js: stress in all of the plastic, and the strongest that fits in the file


def letters(width=W, wght=780, wdth=112, round_=.012):
    f = ImageFont.truetype(FONT, 1000); axes = [a['name'] for a in f.get_variation_axes()]
    vals = {b'Weight': wght, b'Width': wdth, 'Weight': wght, 'Width': wdth}
    f.set_variation_by_axes([vals[a] for a in axes])
    def wide(size):
        g = f.font_variant(size=size); g.set_variation_by_axes([vals[a] for a in axes])
        return g
    track = -.012
    def line(g, text, size):
        x, out = 0, []
        for a, b in zip(text, text[1:] + ' '):
            out.append((x, a)); x += g.getlength(a + b) - g.getlength(b) + track * size
        return out, x
    size = 1000; g = wide(size)
    im = Image.new('L', (12000, 1400)); d = ImageDraw.Draw(im)
    for x, a in line(g, LINES[1], size)[0]: d.text((200 + x, 1000), a, font=g, fill=255, anchor='ls')
    b = im.getbbox(); full = b[2] - b[0]
    size = int(1000 * (width - 2 * PAD - 4) * SCALE / full); g = wide(size)
    masks = []
    for text in LINES:
        im = Image.new('L', ((width + 200) * SCALE, int(size * 1.4))); d = ImageDraw.Draw(im); base = int(size * 1.0)
        for x, a in line(g, text, size)[0]: d.text((x, base), a, font=g, fill=255, anchor='ls')
        m = np.asarray(im) > 127; first = np.nonzero(m.any(0))[0][0]
        masks.append((np.pad(m, ((0, 0), (PAD * SCALE, 0)))[:, first:first + width * SCALE], base))
    top = min(np.nonzero(masks[0][0].any(1))[0][0], 10**9); lead = int(size * LEAD)
    low = np.nonzero(masks[1][0].any(1))[0][-1]
    H = low - top + lead + 2 * PAD * SCALE
    H += -H % (2 * SCALE)
    full = np.zeros((H, width * SCALE), bool)
    for k, (m, _) in enumerate(masks):
        y = PAD * SCALE - top + k * lead; a = max(0, y); part = m[a - y: a - y + H - a]
        full[a:a + part.shape[0]] |= part
    # round the corners a little, inside and out, as a mould does
    r = round_ * size; far_in = nd.distance_transform_edt(full); core = far_in > r
    grown = nd.distance_transform_edt(~core) <= r
    out = nd.distance_transform_edt(~grown); hole = out > r * .8
    full = nd.distance_transform_edt(~hole) > r * .8
    sd = nd.distance_transform_edt(full) - nd.distance_transform_edt(~full)
    sd = sd.reshape(H // SCALE, SCALE, width, SCALE).mean((1, 3)) / SCALE   # pixels of the final picture, positive inside
    return sd, size / SCALE


def solve(mask, eig, pairs, nu=.38):
    """Plane stress on square elements, one per pixel of the mask. Returns s_x - s_y and 2 t_xy for each pixel."""
    h, w = mask.shape; ids = -np.ones((h + 1, w + 1), int); on = np.zeros((h + 1, w + 1), bool)
    ys, xs = np.nonzero(mask)
    for dy in (0, 1):
        for dx in (0, 1): on[ys + dy, xs + dx] = True
    ids[on] = np.arange(on.sum()); n = on.sum()
    D = 1 / (1 - nu**2) * np.array([[1, nu, 0], [nu, 1, 0], [0, 0, (1 - nu) / 2]])
    def B(x, y):
        dn = .25 * np.array([[-(1 - y), (1 - y), (1 + y), -(1 + y)], [-(1 - x), -(1 + x), (1 + x), (1 - x)]]) * 2
        b = np.zeros((3, 8)); b[0, 0::2] = dn[0]; b[1, 1::2] = dn[1]; b[2, 0::2] = dn[1]; b[2, 1::2] = dn[0]; return b
    q = 1 / 3**.5; K = sum(B(x, y).T @ D @ B(x, y) * .25 for x in (-q, q) for y in (-q, q))
    node = np.stack([ids[ys, xs], ids[ys, xs + 1], ids[ys + 1, xs + 1], ids[ys + 1, xs]], 1)
    dof = np.stack([2 * node, 2 * node + 1], 2).reshape(-1, 8)
    A = sp.coo_matrix((np.tile(K.ravel(), len(dof)), (np.repeat(dof, 8, 1).ravel(), np.tile(dof, (1, 8)).ravel())), shape=(2 * n, 2 * n)).tocsc() + 1e-6 * sp.eye(2 * n, format='csc')
    e = eig[ys, xs][:, None] * np.array([1, 1, 0.]); mid = B(0, 0)
    f1 = np.zeros(2 * n); np.add.at(f1, dof.ravel(), (e @ D @ mid).ravel())
    f2 = np.zeros(2 * n); ny, nx = np.nonzero(on)
    for (x1, y1), (x2, y2), force in pairs:
        u = np.array([x2 - x1, y2 - y1], float); u /= np.hypot(*u)
        for (x, y), s in (((x1, y1), 1), ((x2, y2), -1)):
            g = np.exp(-((nx - x)**2 + (ny - y)**2) / (2 * 2.2**2)); g[g < .01] = 0; g /= g.sum()
            f2[0::2] += s * force * g * u[0]; f2[1::2] += s * force * g * u[1]
    lu = la.splu(A, permc_spec='MMD_AT_PLUS_A', options=dict(SymmetricMode=True, DiagPivotThresh=0.)); out = []
    for f, own in ((f1, e), (f2, 0 * e)):
        u = lu.solve(f); s = (u[dof] @ mid.T - own) @ D
        a = np.zeros((h, w)); b = np.zeros((h, w)); a[ys, xs] = s[:, 0] - s[:, 1]; b[ys, xs] = 2 * s[:, 2]; out.append((a, b))
    return out


# The colours: the same physics as in assets/js/glass.js.
def tints(step=4, count=512):
    bell = lambda x, m, l, r: np.exp(-.5 * ((x - m) / np.where(x < m, l, r))**2); nm = np.arange(390, 711, 5.)
    X = 1.056 * bell(nm, 599.8, 37.9, 31) + .362 * bell(nm, 442, 16, 26.7) - .065 * bell(nm, 501.1, 20.4, 26.2)
    Y = .821 * bell(nm, 568.8, 46.9, 40.5) + .286 * bell(nm, 530.9, 16.3, 31.1); Z = 1.217 * bell(nm, 437, 11.8, 36) + .681 * bell(nm, 459, 26, 13.8)
    rgb = np.stack([3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .204 * Y + 1.057 * Z], 1)
    t = np.sin(np.pi * np.arange(count)[:, None] * step / nm)**2 @ (rgb / rgb.sum(0)); g = t @ [.2126, .7152, .0722]
    return t * .94 + g[:, None] * .06


T = tints()
enc = lambda v: np.where(v <= .0031308, 12.92 * v, 1.055 * np.clip(v, .0031308, None)**(1 / 2.4) - .055)


def look(a, b, sd, crossed=True, bright=.92):
    r = np.hypot(a, b); i = np.clip(r / 4, 0, 510); k = i.astype(int); t = T[k] * (1 - (i - k))[..., None] + T[k + 1] * (i - k)[..., None]
    c = (a / np.maximum(r, 1e-6))**2; through = c[..., None] * t * bright
    col = through + .002 if crossed else bright - through
    m = np.clip(sd + .5, 0, 1)[..., None]; bg = 0. if crossed else .9
    return (enc(np.clip(col * m + bg * (1 - m), 0, 1)) * 255).astype('uint8')


def main():
    sd, _ = letters()
    h, w = sd.shape
    small = sd.reshape(h // 2, 2, w // 2, 2).mean((1, 3)); q = 2
    mask = small > -.2; lab, n = nd.label(mask)
    rng = np.random.default_rng(7)
    noise = nd.gaussian_filter(rng.standard_normal(mask.shape), 26); noise /= noise.std()
    deep = np.clip(small / q, 0, None); soft = nd.gaussian_filter(deep, 5) / np.maximum(nd.gaussian_filter(mask * 1., 5), .2); eig = .9 * soft / soft[mask].max() + .3 * noise
    pairs = []
    for k in range(1, n + 1):
        ys, xs = np.nonzero(lab == k)
        if len(ys) < 900: continue
        for ang in rng.uniform(.25, 1.3, 1) * rng.choice([-1, 1]):
            u = np.array([np.sin(ang), np.cos(ang)]); p = xs * u[0] + ys * u[1]; i, j = p.argmin(), p.argmax()
            pairs.append(((xs[i], ys[i]), (xs[j], ys[j]), 1.))
    heat, squeeze = solve(mask, eig, pairs)
    i = nd.distance_transform_edt(~mask, return_distances=False, return_indices=True)
    near = nd.distance_transform_edt(~mask) < 5  # carry the values a little past the edge, so they can be read smoothly there
    a, b = (nd.gaussian_filter(np.where(near, (1350 * heat[k] + 3600 * squeeze[k])[i[0], i[1]], 0), .7) for k in (0, 1))

    OUT.mkdir(exist_ok=True)
    print(f'Done. In assets/css/glass.css, .name needs: aspect-ratio: {w} / {h}')
    pack = lambda v, span: np.clip(np.round(128 + v / span * 127), 0, 255).astype('uint8')
    Image.fromarray(np.dstack([pack(a, SPAN), pack(b, SPAN), np.full(a.shape, 128, 'uint8')])).save(OUT / 'stress.webp', lossless=True, quality=100, method=6)
    Image.fromarray(np.clip(np.round(128 + sd * 10), 0, 255).astype('uint8')).save(OUT / 'outline.webp', lossless=True, quality=100, method=6)
    cover = (np.clip(sd + .5, 0, 1) * 255).astype('uint8')
    for name, crossed in (('dark', True), ('light', False)):  # for browsers without WebGL
        rgb = look(nd.zoom(a, 2, order=1) + BASE, nd.zoom(b, 2, order=1), np.full(sd.shape, 9.), crossed)
        Image.fromarray(np.dstack([rgb, cover])).save(OUT / f'name-{name}.webp', quality=82, method=6, alpha_quality=90)


main()
