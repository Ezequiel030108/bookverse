/* O céu do site, mais cheio: nuvem estelar, estrelas e planetas pequenos em branco.
   É desenhado uma vez; depois só desliza com a rolagem. Cores do próprio site. */
(function () {
  "use strict";
  const longe = document.querySelector(".ceu-longe"), perto = document.querySelector(".ceu-perto"), VOLTA = Math.PI * 2;
  let sem = 7; const r = () => (sem = (sem * 16807) % 2147483647) / 2147483647, entre = (a, b) => a + r() * (b - a);   // sempre o mesmo céu
  const grade = Array.from({ length: 1024 }, r);
  function ruido(x, y) {
    const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, s = f * f * (3 - 2 * f), t = g * g * (3 - 2 * g), v = (a, b) => grade[((a * 57 + b * 131) % 1024 + 1024) % 1024];
    return (v(i, j) * (1 - s) + v(i + 1, j) * s) * (1 - t) + (v(i, j + 1) * (1 - s) + v(i + 1, j + 1) * s) * t;
  }
  const nuvens = (x, y) => ruido(x, y) * .5 + ruido(x * 2.1 + 9, y * 2.1) * .27 + ruido(x * 4.3, y * 4.3 + 5) * .15 + ruido(x * 8.7 + 3, y * 8.7) * .08;
  function nebulosa(c, W, H) {
    const w = 200, h = Math.round(w * H / W), t = document.createElement("canvas"); t.width = w; t.height = h;
    const x = t.getContext("2d"), d = x.createImageData(w, h), k = Math.min(W, 900) / w / 95;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const X = i * k, Y = j * k, n = nuvens(X + 2, Y + 4), m = nuvens(X * .7 + 30, Y * .7 + 11);
      const faixa = Math.exp(-Math.pow((j / h - .78 + i / w * .5) / .2, 2)), f = Math.max(0, n - .4) * 2.6 * (.3 + faixa * .95), p = (j * w + i) * 4, q = Math.min(1, Math.max(0, (m - .36) * 3.4));
      d.data[p] = 104 + q * 96; d.data[p + 1] = 74 + (1 - q) * 26; d.data[p + 2] = 232 - q * 22; d.data[p + 3] = Math.min(58, f * 70);
    }
    x.putImageData(d, 0, 0); c.imageSmoothingQuality = "high"; c.drawImage(t, 0, 0, W, H);
  }
  function estrelas(c, W, H, quantas, maior) {
    for (let i = 0; i < quantas; i++) {
      const x = entre(0, W), y = entre(0, H), t = .35 + Math.pow(r(), 7) * maior, cor = "255,255,255";
      c.fillStyle = `rgba(${cor},${entre(.35, .95).toFixed(2)})`; c.beginPath(); c.arc(x, y, t, 0, VOLTA); c.fill();
      if (t > maior * .85) { const g = c.createRadialGradient(x, y, 0, x, y, t * 4.5); g.addColorStop(0, `rgba(${cor},.3)`); g.addColorStop(1, `rgba(${cor},0)`); c.fillStyle = g; c.fillRect(x - t * 5, y - t * 5, t * 10, t * 10); }
    }
  }
  /* Símbolos brancos e chapados, como um desenho de logo: sem luz, sombra nem cor. */
  function simbolo(c, x, y, R, tipo, dpr) {
    const L = R * 5, t = document.createElement("canvas"); t.width = t.height = Math.ceil(L * dpr);
    const d = t.getContext("2d"); d.scale(dpr, dpr); d.translate(L / 2, L / 2); d.rotate(-.38); d.fillStyle = d.strokeStyle = "#fff";
    const bola = (X, r) => { d.beginPath(); d.arc(X, 0, r, 0, VOLTA); d.fill(); };
    const anel = (larg, a, b) => { d.lineWidth = larg; d.beginPath(); d.ellipse(0, 0, R * 1.9, R * .5, 0, a, b); d.stroke(); };
    bola(0, R);
    if (tipo === "lua") { d.globalCompositeOperation = "destination-out"; bola(R * .55, R * .88); }
    if (tipo === "anel") {
      d.globalCompositeOperation = "destination-out"; anel(R * .5, 0, Math.PI);      // respiro entre o anel e o planeta
      d.globalCompositeOperation = "source-over"; anel(R * .17, -.42, Math.PI + .42);
    }
    c.globalAlpha = .6; c.drawImage(t, x - L / 2, y - L / 2, L, L); c.globalAlpha = 1;
  }
  let larg = 0;
  function desenhar() {
    const W = innerWidth, H = longe.offsetHeight; if (!H || W === larg) return; larg = W; sem = 7 * 16807;
    const dpr = Math.min(devicePixelRatio || 1, 1.5), area = W * H / 1e5, [a, b] = [longe, perto].map(t => { t.width = W * dpr; t.height = H * dpr; const c = t.getContext("2d"); c.scale(dpr, dpr); return c; });
    nebulosa(a, W, H); estrelas(a, W, H, area * 75, .9); estrelas(b, W, H, area * 13, 1.25);
    simbolo(a, W * .88, H * .47, 11, "anel", dpr);
    simbolo(a, W * .1, H * .69, 8, "lua", dpr);
    simbolo(a, W * .7, H * .9, 4, "", dpr);
  }
  let pede = 0;
  function rolar() { pede = 0; const f = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight), s = longe.offsetHeight - innerHeight;
    longe.style.transform = `translate3d(0,${(-f * s * .5).toFixed(1)}px,0)`; perto.style.transform = `translate3d(0,${(-f * s).toFixed(1)}px,0)`; }
  addEventListener("scroll", () => { if (!pede) pede = requestAnimationFrame(rolar); }, { passive: true });
  addEventListener("resize", desenhar); desenhar();
})();
