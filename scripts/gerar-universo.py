#!/usr/bin/env python3
"""Desenha o céu e os planetas do protótipo (prototipo/arte/universo/).

Tudo é calculado com ruído (nada é foto nem imagem de terceiros).
Precisa de numpy e Pillow. Uso: python3 scripts/gerar-universo.py
"""
import os
import numpy as np
from PIL import Image

SAIDA = os.path.join(os.path.dirname(__file__), "..", "prototipo", "arte", "universo")
os.makedirs(SAIDA, exist_ok=True)
LUZ = np.array([-0.62, 0.5, 0.6]); LUZ = LUZ / np.linalg.norm(LUZ)


def ruido(p, semente):
    """Ruído de gradiente 3D, -1..1. p: (..., 3)"""
    g = np.random.default_rng(semente)
    perm = np.tile(g.permutation(256), 3)
    grad = g.normal(size=(256, 3)); grad /= np.linalg.norm(grad, axis=1, keepdims=True)
    i = np.floor(p).astype(int); f = p - i; i &= 255
    u = f * f * f * (f * (f * 6 - 15) + 10)
    s = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                h = perm[perm[perm[i[..., 0] + a] + i[..., 1] + b] + i[..., 2] + c]
                d = (grad[h] * (f - np.array([a, b, c]))).sum(-1)
                w = (u[..., 0] if a else 1 - u[..., 0]) * (u[..., 1] if b else 1 - u[..., 1]) * (u[..., 2] if c else 1 - u[..., 2])
                s = s + d * w
    return s * 1.5


def nuvem(p, semente, oitavas=6):
    s, a = 0, 0.5
    for o in range(oitavas):
        s = s + a * ruido(p * 2 ** o + o * 17.3, semente + o); a *= 0.52
    return s


def cor(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255.0


def rampa(v, paradas):
    xs = [p[0] for p in paradas]; cs = np.array([cor(p[1]) for p in paradas])
    return np.stack([np.interp(v, xs, cs[:, k]) for k in range(3)], -1)


def suave(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)


# ---------- superfície dos planetas: recebe pontos da esfera, devolve a cor ----------
def gasoso(p, s, paradas, faixas, turb):
    q = np.stack([nuvem(p * 1.6 + k * 9.1, s + k * 20, 4) for k in range(3)], -1)
    lat = p[..., 1] + turb * q[..., 0] + turb * 0.35 * nuvem(p * np.array([3, 9, 3]) + q * 1.5, s + 70, 5)
    v = 0.5 + 0.5 * np.sin(lat * faixas + 1.2 * np.sin(lat * faixas * 0.37 + s))
    v = np.clip(v * 0.72 + 0.14 + 0.5 * nuvem(p * np.array([2.5, 22, 2.5]) + q * 2, s + 90, 5), 0, 1)
    return rampa(v, paradas)


def rochoso(p, s, terra, mar, nuvens):
    q = np.stack([nuvem(p * 1.5 + k * 7.7, s + k * 20, 4) for k in range(3)], -1)
    h = nuvem(p * 1.7 + q * 0.9, s + 60, 8)
    c = np.where((h > 0.03)[..., None], rampa(np.clip((h - 0.03) * 2.6, 0, 1), terra), rampa(np.clip(1 + h * 2.4, 0, 1), mar))
    n = suave(0.02, 0.42, nuvem(p * np.array([2.2, 4.2, 2.2]) + q * 2.2, s + 80, 7)) * nuvens
    return c * (1 - n[..., None]) + np.array([1.0, .97, 1.0]) * n[..., None]


def crateras(p, s):
    h = nuvem(p * 2.0, s, 8); g = np.random.default_rng(s)
    for _ in range(190):
        c = g.normal(size=3); c /= np.linalg.norm(c); r = 0.035 + 0.24 * g.random() ** 4
        d = np.linalg.norm(p - c, axis=-1) / r
        h = h + np.where(d < 1.5, (-0.34 * (1 - suave(0.55, 1.0, d)) + 0.24 * np.exp(-((d - 1) / 0.13) ** 2)) * (0.35 + r * 3), 0)
    return rampa(np.clip(0.5 + h * 0.95, 0, 1), [(0, "#1c2a55"), (.35, "#4a66a0"), (.6, "#8fb2d8"), (.82, "#cfe4f5"), (1, "#ffffff")])


PLANETAS = {
    "novidades": lambda p: gasoso(p, 11, [(0, "#2b1570"), (.3, "#5a35c4"), (.55, "#9673ee"), (.75, "#d3bcff"), (.9, "#ffd9ec"), (1, "#fff2d8")], 11, .20),
    "classicos": lambda p: gasoso(p, 42, [(0, "#4a1f16"), (.28, "#94502a"), (.52, "#d08f45"), (.75, "#f0c983"), (1, "#fff0cf")], 15, .13),
    "romance": lambda p: gasoso(p, 7, [(0, "#4b0c3a"), (.3, "#a3245f"), (.55, "#e0587f"), (.78, "#ff9fa8"), (1, "#ffe2d6")], 6, .42),
    "autoajuda": lambda p: rochoso(p, 27, [(0, "#3f8f5a"), (.4, "#8fbf63"), (.75, "#d9c983"), (1, "#f5ead0")], [(0, "#07285c"), (.6, "#0f6a8f"), (1, "#35c3bf")], .85),
    "ciencia": lambda p: crateras(p, 55),
}


def salvar(nome, a, q):
    a = a + (np.random.default_rng(1).random(a.shape[:2] + (1,)) - 0.5) / 128 * np.array([1, 1, 1, 0][:a.shape[2]])
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype("uint8")).save(os.path.join(SAIDA, nome + ".webp"), quality=q, method=6, alpha_quality=90)


def mapas():
    L, A = 1024, 512
    lon, lat = np.meshgrid((np.arange(L) + .5) / L * 2 * np.pi, np.pi / 2 - (np.arange(A) + .5) / A * np.pi)
    p = np.stack([np.cos(lat) * np.sin(lon), np.sin(lat), np.cos(lat) * np.cos(lon)], -1)
    for n, f in PLANETAS.items(): salvar(n + "-mapa", f(p), 78)


def iluminar(c, n):
    d = (n * LUZ).sum(-1); dia = suave(-.18, .95, d)
    borda = (1 - np.clip(n[..., 2], 0, 1)) ** 2.6
    return c * (0.05 + 1.16 * dia)[..., None] + np.array([.62, .5, 1.]) * (borda * suave(-.35, .6, d) * .75)[..., None]


def icones():
    T, S = 144, 3; N = T * S
    y, x = np.mgrid[0:N, 0:N]; x = (x + .5) / N * 2 - 1; y = 1 - (y + .5) / N * 2
    for n, f in PLANETAS.items():
        r = .62; X, Y = x / r, y / r; d2 = X * X + Y * Y; z = np.sqrt(np.clip(1 - d2, 0, 1))
        c = iluminar(f(np.stack([X, Y, z], -1)), np.stack([X, Y, z], -1)); a = (d2 < 1).astype(float)
        im = np.concatenate([c, a[..., None]], -1); im[..., :3] = np.clip(im[..., :3], 0, 1)
        m = im[..., :3] * im[..., 3:]
        m = np.concatenate([m, im[..., 3:]], -1).reshape(T, S, T, S, 4).mean((1, 3))
        m[..., :3] /= np.maximum(m[..., 3:], 1e-4); salvar(n, m, 88)


def horizonte():
    L, A = 1400, 520
    y, x = np.mgrid[0:A, 0:L].astype(float); R = 1500.0; cx, cy = L / 2, 130 + R
    X, Y = (x - cx) / R, (cy - y) / R; d = np.sqrt(X * X + Y * Y); z = np.sqrt(np.clip(1 - d * d, 0, 1))
    n = np.stack([X, Y, z], -1)
    c = PLANETAS["novidades"](n * np.array([2.3, 2.6, 2.3]) + .3)
    luz = suave(.0, 1.05, .55 - X * .9 + (1 - z) * .25) * (.16 + .84 * np.exp(-(1 - d) * 9))
    c = c * luz[..., None] * .9 + np.array([.72, .55, 1.]) * (np.exp(-np.clip(1 - d, 0, 1) * 75) * .7 * suave(.75, -.5, X * 1.4))[..., None]
    fora = np.exp(-np.clip(d - 1, 0, 1) * 62) * .55 * suave(.75, -.5, X * 1.4)
    k = suave(R * 1 + .8, R - .8, d * R)
    a = k + (1 - k) * fora; rgb = c * k[..., None] + np.array([.62, .4, 1.]) * (1 - k)[..., None]
    salvar("horizonte", np.concatenate([rgb, a[..., None]], -1), 74)


def nebulosa():
    L, A = 1200, 1800
    y, x = np.mgrid[0:A, 0:L] / 1000.0
    p = np.stack([x, y, np.zeros_like(x) + .4], -1)
    q = np.stack([nuvem(p * 1.5 + k * 11.3, 300 + k * 20, 5) for k in range(3)], -1)
    eixo = (x - .6) * .80 + (y - .85) * .52 + q[..., 0] * .55          # faixa da galáxia, em diagonal
    faixa = np.exp(-(eixo / .34) ** 2)
    d1 = suave(-.25, .6, nuvem(p * 2.0 + q * 1.7, 400, 8)); d2 = suave(-.2, .6, nuvem(p * 1.6 - q * 1.5 + 5, 430, 8))
    po = suave(-.02, .5, nuvem(p * 2.7 + q * 2.4 + 9, 460, 8))         # poeira escura
    c = rampa(y / 1.8, [(0, "#0a0524"), (.45, "#120735"), (1, "#1a0f52")])
    c = c + cor("#5a2bd0") * (faixa * d1 * .5)[..., None] + cor("#ff6fcf") * (faixa * d1 ** 1.6 * d2 * 1.5)[..., None]
    c = c + cor("#4fc4ff") * (d2 ** 2 * (1 - faixa * .6) * suave(-.15, .7, np.abs(eixo)) * .62)[..., None]
    c = c + cor("#ffe0b0") * (np.exp(-(eixo / .13) ** 2) * d1 ** 2 * .22)[..., None]
    c = c * (1 - po * faixa * .72)[..., None]
    # estrelinhas: mais juntas dentro da faixa
    g = np.random.default_rng(5); luz = np.zeros((A, L, 3))
    for _ in range(5200):
        i, j = g.integers(0, A), g.integers(0, L)
        if g.random() > .25 + .75 * faixa[i, j]: continue
        b = .12 + .75 * g.random() ** 5; t = [cor("#ffffff"), cor("#cfe0ff"), cor("#ffe2c0"), cor("#e6d2ff")][g.integers(0, 4)]
        luz[i, j] += b * t
        if b > .45:
            for di, dj in ((0, 1), (1, 0), (0, -1), (-1, 0)): luz[(i + di) % A, (j + dj) % L] += b * .35 * t
    salvar("nebulosa", 1 - np.exp(-(c * 1.05)) * (1 - np.clip(luz, 0, 1)) if False else c + luz, 72)


if __name__ == "__main__":
    mapas(); icones(); horizonte(); nebulosa()
