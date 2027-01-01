/* ============================================================
   ÓRBITA — os livros em 3D flutuando no espaço
   ------------------------------------------------------------
   WebGL puro, sem biblioteca: são poucas caixas com foto e alguns
   pontos de estrela, e uma biblioteca 3D pesaria mais que o site.

   Cada livro é um modelo de verdade: capa, lombada arredondada,
   verso com a sinopse e miolo de páginas.

   Cena   -> só desenha (recebe a lista de posições e pinta)
   Orbita -> gestos, movimento e carrossel
   ============================================================ */
(function () {
  "use strict";

  /* ---------- contas de matriz (coluna a coluna, como o WebGL quer) ---------- */
  function vezes(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + l] * b[c * 4 + k];
      o[c * 4 + l] = s;
    }
    return o;
  }
  const DIST = 3.2;      // distância da câmera
  const MEIA = 0.82;     // meia altura visível no plano do livro da frente
  function camera(asp) {
    const f = DIST / MEIA, n = 0.5, z = 14;
    const p = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]);
    const v = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -DIST, 1]);
    return vezes(p, v);
  }
  function modelo(x, y, z, yaw, pit, rol, e) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pit), sx = Math.sin(pit), cz = Math.cos(rol), sz = Math.sin(rol);
    // R = Rz * Rx * Ry
    const a = [cy, sx * sy, -cx * sy], b = [0, cx, sx], c = [sy, -sx * cy, cx * cy];
    const r = v => [cz * v[0] - sz * v[1], sz * v[0] + cz * v[1], v[2]];
    const A = r(a), B = r(b), C = r(c);
    return new Float32Array([A[0] * e, A[1] * e, A[2] * e, 0, B[0] * e, B[1] * e, B[2] * e, 0, C[0] * e, C[1] * e, C[2] * e, 0, x, y, z, 1]);
  }

  /* ---------- o modelo do livro ----------
     9 números por ponto: posição, direção da face, lugar na foto, material.
     Material: 0 capa · 1 verso · 2 lombada · 3 páginas · 4 cor lisa */
  const VERSO = 0.8125;   // parte da textura "sobrecapa" ocupada pelo verso; o resto é a lombada
  function malha(w, d, caixa) {
    const v = [], X = w / 2, Y = 0.5, Z = d / 2;
    const q = (a, b, c, e, n, uv, m) => {
      const p = (k, i) => v.push(k[0], k[1], k[2], n[0], n[1], n[2], uv[i][0], uv[i][1], m);
      p(a, 0); p(b, 1); p(c, 2); p(a, 0); p(c, 2); p(e, 3);
    };
    const U = (a, b) => [[a, 0], [b, 0], [b, 1], [a, 1]];
    q([-X, Y, Z], [X, Y, Z], [X, -Y, Z], [-X, -Y, Z], [0, 0, 1], U(0, 1), 0);
    q([X, Y, -Z], [-X, Y, -Z], [-X, -Y, -Z], [X, -Y, -Z], [0, 0, -1], U(0, VERSO), 1);
    const n = caixa ? 1 : 8, bojo = caixa ? 0 : Math.min(0.02, d * 0.16);
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      const x = t => -X - bojo * Math.sin(Math.PI * t), z = t => -Z + d * t;
      const nx = -d, nz = -bojo * Math.PI * Math.cos(Math.PI * (t0 + t1) / 2), l = Math.hypot(nx, nz);
      q([x(t0), Y, z(t0)], [x(t1), Y, z(t1)], [x(t1), -Y, z(t1)], [x(t0), -Y, z(t0)],
        [nx / l, 0, nz / l], U(VERSO + (1 - VERSO) * t0, VERSO + (1 - VERSO) * t1), 2);
    }
    const r = caixa ? 0 : 0.016, a = caixa ? 0 : 0.01, m = caixa ? 4 : 3, f = d * 190, zi = caixa ? Z : Z - 0.003;
    const P = [[0, 0], [f, 0], [f, 1], [0, 1]];
    q([X - r, Y - a, zi], [X - r, Y - a, -zi], [X - r, a - Y, -zi], [X - r, a - Y, zi], [1, 0, 0], P, m);
    const R = [[0, 0], [0, 1], [f, 1], [f, 0]];
    q([-X, Y - a, -zi], [X - r, Y - a, -zi], [X - r, Y - a, zi], [-X, Y - a, zi], [0, 1, 0], R, m);
    q([-X, a - Y, zi], [X - r, a - Y, zi], [X - r, a - Y, -zi], [-X, a - Y, -zi], [0, -1, 0], R, m);
    return new Float32Array(v);
  }

  const VL = `attribute vec3 aP,aN;attribute vec2 aU;attribute float aM;
uniform mat4 uVP,uM;varying vec3 vN,vP;varying vec2 vU;varying float vM;
void main(){vec4 p=uM*vec4(aP,1.);vP=p.xyz;vN=mat3(uM[0].xyz,uM[1].xyz,uM[2].xyz)*aN;vU=aU;vM=aM;gl_Position=uVP*p;}`;
  const FL = `precision mediump float;
varying vec3 vN,vP;varying vec2 vU;varying float vM;
uniform sampler2D uF,uJ;uniform vec3 uCor;uniform float uNev,uAlfa,uTF,uTJ,uBri;
void main(){
 vec3 n=normalize(vN),o=normalize(vec3(0.,0.,${DIST.toFixed(1)})-vP),c;
 bool costas=dot(n,o)<0.;
 if(costas)n=-n;
 if(vM<1.5&&costas)c=vec3(.90,.87,.80);
 else if(vM<.5)c=mix(uCor,texture2D(uF,vU).rgb,uTF);
 else if(vM<2.5)c=mix(uCor,texture2D(uJ,vU).rgb,uTJ);
 else if(vM<3.5){float l=abs(fract(vU.x)-.5)*2.;c=vec3(.93,.89,.80)*(.84+.16*l);}
 else c=uCor*.9;
 vec3 L=normalize(vec3(-.36,.46,.84));
 float dif=max(dot(n,L),0.);
 c*=.40+.72*dif;
 float s=pow(max(dot(n,normalize(L+o)),0.),42.);
 if(vM<2.5)c+=s*.20*uBri;
 c+=vec3(.72,.62,1.)*pow(1.-max(dot(n,o),0.),3.)*.16;
 c=mix(c,vec3(.075,.04,.24),uNev);
 gl_FragColor=vec4(c*uAlfa,uAlfa);
}`;
  const VE = `attribute vec3 aP;attribute vec4 aT;uniform vec2 uDes;uniform float uDpr,uT;
varying vec4 vT;varying float vA;
void main(){float z=aP.z;vec2 p=fract(aP.xy+uDes*(.12+z*.88))*2.3-1.15;
 gl_Position=vec4(p,0.,1.);gl_PointSize=aT.x*uDpr*(.55+z*.75);vT=aT;
 float borda=smoothstep(-1.02,-.55,p.y)*smoothstep(1.02,.7,p.y);
 vA=(.45+.55*z)*(.72+.28*sin(uT*1.3+aT.w))*borda;}`;
  const FE = `precision mediump float;uniform sampler2D uS;varying vec4 vT;varying float vA;
void main(){vec2 p=gl_PointCoord-.5;
 if(vT.y<.5){float a=smoothstep(.5,.12,length(p))*vA;gl_FragColor=vec4(vec3(.95,.93,1.)*a,a);}
 else{float c=cos(vT.z),s=sin(vT.z);p=mat2(c,-s,s,c)*p*1.38+.5;
  if(p.x<0.||p.y<0.||p.x>1.||p.y>1.)discard;gl_FragColor=texture2D(uS,p)*vA;}}`;

  /* Planeta: uma esfera calculada ponto a ponto, com o mapa de superfície girando.
     Anéis: um disco no mesmo plano em que os livros andam. */
  const VQ = `attribute vec2 aQ;uniform mat4 uVP;uniform vec3 uC,uU,uV;varying vec2 vQ;varying vec3 vW;
void main(){vQ=aQ;vW=uC+uU*aQ.x+uV*aQ.y;gl_Position=uVP*vec4(vW,1.);}`;
  const PREC = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;
  const FPL = PREC + `varying vec3 vW;uniform vec3 uC,uAr;uniform float uR,uGiro,uPx,uAlfa;uniform sampler2D uS;
void main(){
 vec3 o=vec3(0.,0.,${DIST.toFixed(1)}),d=normalize(vW-o),L=normalize(vec3(-.62,.5,.6));
 float b=dot(uC-o,d);vec3 m=o+d*b-uC;float h=length(m),dentro=smoothstep(uR+uPx,uR-uPx,h);
 vec3 n=normalize(m-d*sqrt(max(uR*uR-h*h,0.)));
 float l=dot(n,L),dia=smoothstep(-.2,.95,l),borda=pow(1.-max(dot(n,-d),0.),2.6);
 float c=cos(.3),s=sin(.3);vec3 q=vec3(c*n.x-s*n.y,s*n.x+c*n.y,n.z);
 vec3 t=texture2D(uS,vec2(atan(q.x,q.z)*.1591549+uGiro,.5-asin(clamp(q.y,-1.,1.))*.3183099)).rgb;
 t=t*(.05+1.08*dia)+uAr*borda*smoothstep(-.35,.6,l)*.85;
 float fora=(1.-dentro)*exp(-max(h-uR,0.)/uR*9.)*.5*smoothstep(-.75,.8,dot(m/h,L));
 fora*=smoothstep(1.48,1.2,h/uR);
 gl_FragColor=vec4(t*dentro+uAr*fora,dentro+fora*.35)*uAlfa;
}`;
  const FAN = PREC + `varying vec2 vQ;uniform vec3 uAr;uniform float uLado,uAlfa;
float f(float r,float c,float l){r=(r-c)/l;return exp(-r*r);}
void main(){if(vQ.y*uLado<0.)discard;float r=length(vQ);
 float a=f(r,.765,.010)*.5+f(r,.80,.014)*.85+f(r,.845,.018)*.7+f(r,.89,.010)*.95+f(r,.925,.007)*.5+smoothstep(.75,.79,r)*smoothstep(.93,.90,r)*.16;
 a*=.62+.38*smoothstep(-.9,.5,-vQ.x);a*=uLado<0.?.45:.8;
 gl_FragColor=vec4(mix(uAr,vec3(1.,.96,.9),.45)*a,a*.75)*uAlfa;}`;

  function programa(gl, v, f) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => {
      const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h));
      gl.attachShader(p, h);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, a = {};
    return { p, u: n => (n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n))), a: n => (n in a ? a[n] : (a[n] = gl.getAttribLocation(p, n))) };
  }

  /* ---------- CENA ---------- */
  function criarCena(gl, nEstrelas) {
    const livro = programa(gl, VL, FL), ceu = programa(gl, VE, FE), esfera = programa(gl, VQ, FPL), aneis = programa(gl, VQ, FAN);
    const aniso = gl.getExtension("EXT_texture_filter_anisotropic");

    // Estrelas: a maioria é um pontinho; umas poucas brilham em cruz, como na foto de um telescópio.
    let s = 7;
    const ac = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const e = [];
    for (let i = 0; i < nEstrelas; i++) {
      const des = i % 17 === 0, z = ac();
      e.push(ac(), ac(), des ? 0.35 + z * 0.5 : z, des ? 16 + ac() * ac() * 34 : 1.6 + ac() * ac() * 3.4, des ? 1 : 0, 0, ac() * 6.28);
    }
    const bufE = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bufE);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(e), gl.STATIC_DRAW);

    function textura(fonte, larg, alt) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !larg);
      if (larg) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, larg, alt, 0, gl.RGBA, gl.UNSIGNED_BYTE, fonte);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      return t;
    }
    const vazia = textura(new Uint8Array([0, 0, 0, 0]), 1, 1);
    let texEstrela = vazia;
    const bufQ = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bufQ);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    function mapa(img) {      // mapa do planeta: dá a volta, por isso repete na horizontal
      const t = textura(img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      return t;
    }
    function quad(prog, vp, c, u, v, cor, alfa) {
      gl.useProgram(prog.p); gl.bindBuffer(gl.ARRAY_BUFFER, bufQ); ligar(prog, [["aQ", 2]], 2);
      gl.uniformMatrix4fv(prog.u("uVP"), false, vp);
      gl.uniform3fv(prog.u("uC"), c); gl.uniform3fv(prog.u("uU"), u); gl.uniform3fv(prog.u("uV"), v);
      gl.uniform3fv(prog.u("uAr"), cor); gl.uniform1f(prog.u("uAlfa"), alfa);
    }
    /* Depois dos livros: o que está mais perto que o planeta já marcou a
       profundidade, então ele só cobre os livros que passam por trás. */
    function desenharPlaneta(pl, vp, alt) {
      const { c, r, rx, dy, dz } = pl, E = 1.5 * r, A = 1.02;
      gl.depthMask(false);
      const anel = lado => { quad(aneis, vp, c, [rx * A, 0, 0], [0, -dy * A, dz * A], pl.cor, pl.alfa); gl.uniform1f(aneis.u("uLado"), lado); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
      anel(-1);
      quad(esfera, vp, c, [E, 0, 0], [0, E, 0], pl.cor, pl.alfa);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pl.mapa); gl.uniform1i(esfera.u("uS"), 0);
      gl.uniform1f(esfera.u("uR"), r); gl.uniform1f(esfera.u("uGiro"), pl.giro); gl.uniform1f(esfera.u("uPx"), 2.2 * MEIA / alt * (DIST - c[2]) / DIST);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      anel(1);
      gl.depthMask(true);
    }

    function corpo(w, d, caixa) {
      const m = malha(w, d, caixa), b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, m, gl.STATIC_DRAW);
      return { b, n: m.length / 9 };
    }
    function ligar(prog, lista, passo) {
      let o = 0;
      for (const [n, k] of lista) {
        const l = prog.a(n);
        gl.enableVertexAttribArray(l);
        gl.vertexAttribPointer(l, k, gl.FLOAT, false, passo * 4, o * 4);
        o += k;
      }
    }

    /* itens: [{corpo, frente, sobrecapa, cor, x,y,z, yaw,pit,rol, esc, nev, alfa, tf, tj}] */
    function desenhar(larg, alt, dpr, t, des, itens, planeta) {
      gl.viewport(0, 0, larg, alt);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(ceu.p);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufE);
      ligar(ceu, [["aP", 3], ["aT", 4]], 7);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texEstrela);
      gl.uniform1i(ceu.u("uS"), 0);
      gl.uniform2f(ceu.u("uDes"), des[0], des[1]);
      gl.uniform1f(ceu.u("uDpr"), dpr); gl.uniform1f(ceu.u("uT"), t);
      gl.drawArrays(gl.POINTS, 0, nEstrelas);

      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(livro.p);
      gl.uniformMatrix4fv(livro.u("uVP"), false, camera(larg / alt));
      gl.uniform1i(livro.u("uF"), 0); gl.uniform1i(livro.u("uJ"), 1);
      itens.slice().sort((a, b) => a.z - b.z).forEach(i => {
        if (i.alfa <= 0.01) return;
        gl.bindBuffer(gl.ARRAY_BUFFER, i.corpo.b);
        ligar(livro, [["aP", 3], ["aN", 3], ["aU", 2], ["aM", 1]], 9);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, i.frente || vazia);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, i.sobrecapa || vazia);
        gl.uniformMatrix4fv(livro.u("uM"), false, modelo(i.x, i.y, i.z, i.yaw, i.pit, i.rol, i.esc));
        gl.uniform3fv(livro.u("uCor"), i.cor);
        gl.uniform1f(livro.u("uNev"), i.nev); gl.uniform1f(livro.u("uAlfa"), i.alfa);
        gl.uniform1f(livro.u("uTF"), i.tf); gl.uniform1f(livro.u("uTJ"), i.tj);
        gl.uniform1f(livro.u("uBri"), i.bri == null ? 1 : i.bri);
        gl.drawArrays(gl.TRIANGLES, 0, i.corpo.n);
      });
      if (planeta) desenharPlaneta(planeta, camera(larg / alt), alt);
      gl.activeTexture(gl.TEXTURE0);
    }
    return {
      mapa, textura, corpo, desenhar,
      estrela(t) { texEstrela = t; },
      soltar(t) { if (t && t !== vazia) gl.deleteTexture(t); }
    };
  }

  /* Onde fica cada livro no anel. o = distância até o da frente (0 = na frente). */
  const Y0 = -0.15, DY = 0.5, DZ = 2.35, ESC = 0.92;
  const raioX = meiaLarg => Math.min(1.9, Math.max(0.9, meiaLarg * 1.42));
  function lugar(o, n, meiaLarg) {
    const a = o * 2 * Math.PI / n, k = 1 - Math.cos(a);
    return { x: Math.sin(a) * raioX(meiaLarg), y: Y0 + k * DY, z: -k * DZ, fundo: k / 2 };
  }
  const corRGB = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

  /* Foto para o 3D. Passa por fetch + blob para o navegador não considerá-la
     "de outro site" (o WebGL recusa essas fotos). Se falhar, tenta direto. */
  function carregarFoto(url) {
    const abrir = u => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = u; });
    return Promise.resolve().then(() => fetch(url)).then(r => { if (!r.ok) throw r.status; return r.blob(); })
      .then(b => { const u = URL.createObjectURL(b); return abrir(u).finally(() => setTimeout(() => URL.revokeObjectURL(u), 1e4)); })
      .catch(() => abrir(url));
  }

  /* ---------- SOBRECAPA ----------
     Só entra foto de verdade do verso e da lombada. Sem foto, fica a cor lisa
     da capa: nada de texto inventado, porque o livro não é assim. */
  function desenharSobrecapa(l, verso, lombada) {
    const T = 1024, c = document.createElement("canvas"), lv = Math.round(T * VERSO);
    c.width = c.height = T;
    const g = c.getContext("2d"); g.imageSmoothingQuality = "high";
    g.fillStyle = l.cor; g.fillRect(0, 0, T, T);
    if (verso) g.drawImage(verso, 0, 0, lv, T);
    if (lombada) g.drawImage(lombada, lv, 0, T - lv, T);
    else { const s = g.createLinearGradient(lv, 0, T, 0); s.addColorStop(0, "rgba(0,0,0,.28)"); s.addColorStop(.35, "rgba(255,255,255,.07)"); s.addColorStop(1, "rgba(0,0,0,.2)"); g.fillStyle = s; g.fillRect(lv, 0, T - lv, T); }
    return c;
  }
  function desenharFrente(img) {
    const c = document.createElement("canvas"); c.width = 512; c.height = 1024;
    const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, 512, 1024); return c;
  }
  function desenharEstrela() {
    const N = 128, c = document.createElement("canvas"); c.width = c.height = N;
    const g = c.getContext("2d"), d = g.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = Math.abs(x + .5 - 64) / 64, v = Math.abs(y + .5 - 64) / 64, r = Math.hypot(u, v), f = Math.max(0, 1 - r);
      const a = Math.min(1, (Math.exp(-r * r * 420) * 1.6 + Math.exp(-r * 11) * .5 + Math.exp(-u * 75 - v * 4.5) * .9 + Math.exp(-v * 75 - u * 4.5) * .9) * Math.min(1, f * 2.5));
      d.data.set([255, 246 - 16 * r, 236 + 19 * r, a * 255], (y * N + x) * 4);
    }
    g.putImageData(d, 0, 0); return c;
  }

  /* ---------- ÓRBITA: gestos e movimento ---------- */
  const DESCANSO = 0.46;            // pose da frente: aparece a capa e um pouco da lombada
  const PI2 = Math.PI * 2;
  const suave = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  class Orbita {
    constructor(canvas, op) {
      this.cv = canvas; this.op = op;
      this.calmo = matchMedia("(prefers-reduced-motion: reduce)");
      const gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" });
      if (!gl) throw new Error("sem WebGL");
      this.gl = gl;
      this.pouca = (navigator.deviceMemory || 8) <= 3;
      this.dpr = Math.min(devicePixelRatio || 1, this.pouca ? 1.5 : 2);
      this.cache = new Map(); this.fila = []; this.livros = []; this.itens = [];
      this.pos = 0; this.alvo = 0; this.vPos = 0;
      this.yaw = DESCANSO; this.pit = 0; this.vYaw = 0; this.repouso = DESCANSO;
      this.desX = 0; this.pausas = new Set(); this.visivel = true; this.ultimoToque = -1e9; this.giro = null; this.proxGiro = 5;
      this.t = 0; this.lentos = 0; this.quadro = this.quadro.bind(this);
      this.montar();
      canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); this.perdido = true; });
      canvas.addEventListener("webglcontextrestored", () => { this.perdido = false; this.cache.clear(); this.montar(); this.definir(this.livros, this.indice()); });
      new ResizeObserver(() => this.medir()).observe(canvas);
      new IntersectionObserver(es => { this.visivel = es[es.length - 1].isIntersecting; this.acordar(); }).observe(canvas);
      document.addEventListener("visibilitychange", () => this.acordar());
      this.gestos(); this.medir(); this.acordar();
    }
    montar() {
      this.cena = criarCena(this.gl, this.pouca ? 130 : 210);
      this.mapas = {}; this.cena.estrela(this.cena.textura(desenharEstrela()));
    }
    medir() {
      const r = this.cv.getBoundingClientRect();
      if (!r.width || !r.height) return;
      this.W = r.width; this.H = r.height;
      this.cv.width = Math.round(r.width * this.dpr); this.cv.height = Math.round(r.height * this.dpr);
      this.sujo = true; this.acordar();
    }
    indice() { const n = this.livros.length; return n ? ((Math.round(this.alvo) % n) + n) % n : 0; }

    definir(livros, inicio, planeta) {
      if (planeta) this.planeta = planeta;
      const pl = this.planeta;
      if (pl && !this.mapas[pl.id]) {
        this.mapas[pl.id] = {}; const ms = this.mapas;
        carregarFoto(pl.mapa).then(img => { this.fila.unshift({ p: -1, f: () => { if (ms === this.mapas) ms[pl.id].t = this.cena.mapa(img); } }); this.acordar(); }).catch(() => {});
      }
      this.planetaT = this.calmo.matches ? 1 : 0;
      this.livros = livros; this.pos = this.alvo = inicio || 0; this.vPos = 0;
      this.yaw = this.repouso = DESCANSO; this.pit = this.vYaw = 0; this.giro = null;
      this.entrada = this.calmo.matches ? 9 : 0;
      livros.forEach((l, i) => this.preparar(l, i));
      this.itens = livros.map((l, i) => ({ l, i, fase: i * 1.7 }));
      this.op.aoMudar(livros[this.indice()], this.indice()); this.sujo = true; this.acordar();
    }
    preparar(l, i) {
      let c = this.cache.get(l.id);
      if (c) { this.cache.delete(l.id); this.cache.set(l.id, c); return; }
      c = { corpo: this.cena.corpo(l.r, l.e, l.caixa), cor: corRGB(l.cor), tf: 0, tj: 0 };
      this.cache.set(l.id, c);
      const n = this.livros.length, perto = Math.min(i, n - i), vale = () => this.cache.get(l.id) === c;
      const talvez = u => u ? carregarFoto(u).catch(() => null) : null;
      setTimeout(() => Promise.all([carregarFoto(this.op.capa(l)), talvez(l.verso), talvez(l.lombada)]).then(([img, verso, lombada]) => {
        this.fila.push({ p: perto, f: () => { if (vale()) c.frente = this.cena.textura(desenharFrente(img)); } },
                       { p: perto + 1.5, f: () => { if (vale()) c.sobrecapa = this.cena.textura(desenharSobrecapa(l, verso, lombada)); } });
        this.fila.sort((a, b) => a.p - b.p); this.acordar();
      }).catch(() => {}), perto * 90);
      // não deixa a memória do celular crescer: guarda no máximo 14 livros
      for (const [id, v] of this.cache) {
        if (this.cache.size <= 14) break;
        if (this.livros.some(x => x.id === id)) continue;
        this.cena.soltar(v.frente); this.cena.soltar(v.sobrecapa); this.gl.deleteBuffer(v.corpo.b); this.cache.delete(id);
      }
    }
    ir(d) { this.tocou(); this.girarPara(Math.round(this.alvo) + d); }
    girarPara(p) {
      const antes = this.indice(); this.alvo = p; this.solto = true;
      if (this.indice() !== antes) { this.repouso = DESCANSO; this.giro = null; this.op.aoMudar(this.livros[this.indice()], this.indice()); }
      if (this.calmo.matches) { this.pos = p; this.yaw = this.repouso; }
      this.acordar();
    }
    temVerso() { const l = this.livros[this.indice()]; return !!(l && l.verso); }
    virar() { if (!this.temVerso()) return; this.tocou(); this.repouso += Math.PI; this.solto = true; this.acordar(); }
    tocou() { this.ultimoToque = this.t; this.proxGiro = this.t + 9; this.giro = null; }
    pausar(motivo, sim) { sim ? this.pausas.add(motivo) : this.pausas.delete(motivo); this.acordar(); }

    /* Toque no livro da frente gira o livro; no resto do espaço, gira a órbita.
       touch-action: pan-y deixa o dedo na vertical rolar a página normalmente. */
    gestos() {
      const z = this.cv; let g = null;
      const noLivro = e => {
        const r = z.getBoundingClientRect(), l = this.livros[this.indice()]; if (!l) return false;
        const u = (r.height / 2) / MEIA, esc = (l.caixa ? 0.74 : 1) * ESC;
        return Math.abs(e.clientX - r.left - r.width / 2) < (Math.max(l.r, l.e) / 2 + 0.07) * u * esc &&
               Math.abs(e.clientY - r.top - r.height / 2 + Y0 * u) < 0.54 * u * esc;
      };
      z.addEventListener("pointerdown", e => {
        if (e.button || g) return;
        g = { id: e.pointerId, x: e.clientX, y: e.clientY, ux: e.clientX, uy: e.clientY, t: performance.now(), ut: performance.now(), livro: noLivro(e), andou: false, p0: this.pos };
        this.tocou(); this.pegou = true; this.solto = false; this.vYaw = this.vPos = 0; this.acordar();
      });
      const mover = e => {
        if (!g || e.pointerId !== g.id) return;
        const dx = e.clientX - g.ux, dy = e.clientY - g.uy, ag = performance.now(), dt = Math.max(8, ag - g.ut) / 1000;
        if (!g.andou) {
          if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 7) return;
          g.andou = true; try { z.setPointerCapture(g.id); } catch (_) {}
          this.op.aoArrastar && this.op.aoArrastar();
        }
        g.ux = e.clientX; g.uy = e.clientY; g.ut = ag; this.tocou();
        if (g.livro) {
          this.yaw += dx * 0.0115; if (!this.temVerso()) this.yaw = Math.max(-1.15, Math.min(1.25, this.yaw)); this.pit = Math.max(-0.7, Math.min(0.7, this.pit + dy * 0.007));
          this.vYaw = this.vYaw * 0.5 + (dx * 0.0115 / dt) * 0.5; this.desX -= dx * 0.00012;
        } else {
          const d = -dx / (this.W * 0.42); this.pos += d; this.vPos = this.vPos * 0.5 + (d / dt) * 0.5;
          const antes = this.indice(); this.alvo = this.pos;
          if (this.indice() !== antes) { this.repouso = DESCANSO; this.op.aoMudar(this.livros[this.indice()], this.indice()); }
        }
        this.acordar();
      };
      z.addEventListener("pointermove", mover);
      const soltar = e => {
        if (!g || e.pointerId !== g.id) return;
        const k = g; g = null; this.pegou = false; this.solto = true; this.tocou();
        if (!k.andou && e.type === "pointerup" && performance.now() - k.t < 450) {
          if (k.livro) this.op.aoAbrir(this.livros[this.indice()]);
          else this.tocarNoFundo(e);
        } else if (k.andou && k.livro) {
          // para onde o impulso levaria o livro: descansa de frente ou de verso
          const fim = this.yaw + this.vYaw * 0.28, v = this.temVerso() ? Math.round((fim - DESCANSO) / Math.PI) : 0;
          this.repouso = DESCANSO + v * Math.PI;
        } else if (k.andou) this.girarPara(Math.round(this.pos + Math.max(-1.2, Math.min(1.2, this.vPos * 0.22))));
        else this.girarPara(Math.round(this.pos));
        this.acordar();
      };
      z.addEventListener("pointerup", soltar); z.addEventListener("pointercancel", soltar);
    }
    tocarNoFundo(e) {
      const r = this.cv.getBoundingClientRect(), n = this.livros.length; let m = null, md = 90;
      const ml = MEIA * this.W / this.H, u = (this.H / 2) / MEIA;
      for (let i = 0; i < n; i++) {
        const o = this.volta(i - this.alvo), p = lugar(o, n, ml), k = DIST / (DIST - p.z);
        const d = Math.hypot(e.clientX - r.left - (this.W / 2 + p.x * k * u), e.clientY - r.top - (this.H / 2 - p.y * k * u));
        if (Math.abs(o) > 0.5 && d < md) { md = d; m = o; }
      }
      if (m != null) this.girarPara(Math.round(this.alvo + m));
    }
    volta(o) { const n = this.livros.length; o = ((o % n) + n) % n; return o > n / 2 ? o - n : o; }

    acordar() { if (!this.raf && this.visivel && !this.pausas.size && !document.hidden && !this.perdido) { this.ant = 0; this.raf = requestAnimationFrame(this.quadro); } }

    quadro(ag) {
      this.raf = 0;
      if (!this.visivel || this.pausas.size || document.hidden || this.perdido) return;
      const parado = !this.pegou && this.t - this.ultimoToque > 2.5 && this.entrada > 2 && !this.giro && !this.fila.length;
      if (this.ant && parado && ag - this.ant < 30) { this.raf = requestAnimationFrame(this.quadro); return; }   // parado: 30 quadros por segundo bastam
      const bruto = this.ant ? (ag - this.ant) / 1000 : 0.016, dt = Math.min(0.05, bruto);
      this.ant = ag; this.t += dt; this.entrada += dt;

      // celular sofrendo? desenha em resolução menor
      if (!parado && bruto > 0.027 && bruto < 0.3) { if (++this.lentos > 45 && this.dpr > 1) { this.dpr = Math.max(1, this.dpr - 0.35); this.lentos = 0; this.medir(); } }
      else if (this.lentos) this.lentos -= 0.5;

      if (this.fila.length) { try { this.fila.shift().f(); } catch (_) {} this.sujo = true; }
      this.mover(dt);
      if (!this.calmo.matches || this.sujo || this.pegou || this.mexendo) { this.pintar(); this.sujo = false; }
      if (!this.calmo.matches || this.pegou || this.mexendo || this.fila.length || this.surgindo) this.raf = requestAnimationFrame(this.quadro);
    }
    mover(dt) {
      const p0 = this.pos;
      if (this.solto) {
        // mola: a órbita encaixa no livro mais perto, e o livro volta à pose
        this.pos += (this.alvo - this.pos) * (1 - Math.exp(-dt * 6.5));
        this.vYaw += ((this.repouso - this.yaw) * 26 - this.vYaw * 7.5) * dt;
        this.yaw += this.vYaw * dt;
        this.pit += -this.pit * (1 - Math.exp(-dt * 4));
      }
      if (this.t - this.ultimoToque > 12 && Math.abs(this.repouso - DESCANSO) > 0.1) {   // largou de verso: depois de um tempo, volta
        this.repouso = DESCANSO + Math.round((this.repouso - DESCANSO) / PI2) * PI2;
      }
      // às vezes gira, às vezes não
      if (!this.calmo.matches && !this.pegou && !this.giro && this.temVerso() && this.t > this.proxGiro && this.entrada > 3) { this.giro = { t: 0, s: Math.random() < 0.7 ? 1 : -1 }; }
      if (this.giro) { this.giro.t += dt / 3.1; if (this.giro.t >= 1) { this.giro = null; this.proxGiro = this.t + 8 + Math.random() * 8; } }
      this.desX += (this.pos - p0) * 0.085;
      this.mexendo = Math.abs(this.alvo - this.pos) > 0.002 || Math.abs(this.repouso - this.yaw) > 0.004 || Math.abs(this.vYaw) > 0.01 || Math.abs(this.pit) > 0.004;
    }
    oPlaneta(ml, t) {
      const pl = this.planeta, m = pl && this.mapas[pl.id]; if (!m || !m.t) return null;
      if (this.planetaT < 1) { this.planetaT = Math.min(1, this.planetaT + 0.03); this.surgindo = true; }
      const e = 1 - Math.pow(1 - this.planetaT, 3), rx = raioX(ml);
      return { mapa: m.t, cor: corRGB(pl.cor), c: [0, Y0 + DY, -DZ], r: Math.min(0.92, rx * 0.64) * (0.8 + 0.2 * e), rx, dy: DY, dz: DZ, giro: t * 0.006 + this.pos * 0.05, alfa: e };
    }
    pintar() {
      const n = this.livros.length, t = this.calmo.matches ? 0 : this.t, ml = MEIA * this.W / this.H, lista = [];
      this.surgindo = false;
      this.itens.forEach(it => {
        const c = this.cache.get(it.l.id); if (!c) return;
        ["tf", "tj"].forEach(k => { const tem = k === "tf" ? c.frente : c.sobrecapa; if (tem && c[k] < 1) { c[k] = Math.min(1, c[k] + 0.09); this.surgindo = true; } });
        const o = this.volta(it.i - this.pos), p = lugar(o, n, ml), f = Math.max(0, 1 - Math.abs(o) * 1.6);   // f = quanto está na frente
        const e = suave(Math.max(0, Math.min(1, (this.entrada - Math.abs(o) * 0.13) / 0.95)));
        const giro = this.giro ? suave(this.giro.t) * PI2 * this.giro.s : 0;
        const solto = DESCANSO + Math.sin(t * 0.42 + it.fase) * 0.42 - o * 0.3;
        const frente = this.yaw + giro + Math.sin(t * 0.7) * 0.07;
        const b = Math.sin(t * 0.9 + it.fase) * (0.018 + 0.02 * p.fundo);
        lista.push({
          corpo: c.corpo, frente: c.frente, sobrecapa: c.sobrecapa, cor: c.cor, tf: c.tf, tj: c.tj,
          x: p.x + Math.sin(it.i * 2.3) * 0.16 * p.fundo, y: p.y + b + Math.sin(it.i * 4.1 + 1) * 0.2 * p.fundo - (1 - e) * 0.35, z: p.z - (1 - e) * 2.4,
          yaw: solto * (1 - f) + frente * f, pit: this.pit * f + Math.sin(t * 0.5 + it.fase) * 0.06 * (1 - f) + 0.03,
          rol: (Math.sin(it.i * 3.3) * 0.1 + Math.sin(t * 0.37 + it.fase) * 0.06) * (1 - f) + Math.sin(t * 0.6) * 0.012,
          esc: (it.l.caixa ? 0.74 : 1) * (0.9 + 0.1 * f) * ESC, nev: Math.min(0.72, p.fundo * 0.86), alfa: e, bri: 0.4 + 0.6 * f
        });
      });
      this.cena.desenhar(this.cv.width, this.cv.height, this.dpr, t, [this.desX, (this.op.rolagem ? this.op.rolagem() : 0) * 0.00045 + t * 0.0025], lista, this.oPlaneta(ml, t));
    }
  }

  const saida = { Orbita, carregarFoto, desenharSobrecapa, criarCena, lugar, corRGB, VERSO, DESCANSO };
  if (typeof module !== "undefined" && module.exports) module.exports = saida; else window.BV3D = saida;
})();
