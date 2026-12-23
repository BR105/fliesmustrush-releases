// Demo corta de Flies Must Rush: mueve al pelotón, rescata ixaris, mejora el arma y enfrenta a Sedora.
// Fondo: video de la calle del juego (67.2 m en bucle). Personajes: hojas hechas con sus modelos y la misma cámara (FMR-Promo/fuente/demo_render.py).
(function () {
  var dlg = document.getElementById('demo-juego'); if (!dlg || !dlg.showModal) return;
  var W = 720, H = 1280, cv = dlg.querySelector('canvas'), g = cv.getContext('2d'), vid = dlg.querySelector('video'), fin = dlg.querySelector('.demo-fin'), aviso = dlg.querySelector('.demo-aviso');
  var LARGO = 67.2, V = 4.8, BORDE = 3.1;   // metros que mide el video, avance por segundo, medio ancho de la calle
  // cámara del juego: a 6 m de alto, 10.8 m atrás, 15 grados hacia abajo, 58 de campo
  var CY = 6, CZ = -10.8, SI = Math.sin(15 * Math.PI / 180), CO = Math.cos(15 * Math.PI / 180), F = H / 2 / Math.tan(29 * Math.PI / 180);
  function pr(x, y, z) { var a = y - CY, b = z - CZ, d = b * CO - a * SI; return { x: W / 2 + x * F / d, y: H / 2 - (a * CO + b * SI) * F / d, k: F / d, d: d }; }
  // hoja: cuadros, columnas, metros que mide cada cuadro, altura del centro
  var SPR = { lider: [12, 6, 2.9, .95], sol1: [12, 6, 2.7, .9], sol2: [12, 6, 2.7, .9], sol3: [12, 6, 2.7, .9], ayuda: [12, 6, 2.7, 1], mordisca: [12, 6, 2.4, .75], kamikaze: [12, 6, 2.3, .8], glotona: [12, 6, 4.2, 1], sedora: [28, 7, 14.5, 5.6], atrapado: [1, 1, 2.7, 1.05], arma: [1, 1, 1.7, .4] };
  var MOS = { mordisca: { hp: 2, v: 3.6, r: .55, y: .5, e: 1 }, kamikaze: { hp: 2, v: 6, r: .55, y: .55, e: 1, mata: 2 }, glotona: { hp: 46, v: 1.6, r: 1.15, y: 0, e: 1.1, mata: 6 } };
  var img = {}, listo = null;
  function carga() {
    return listo || (listo = Promise.all(Object.keys(SPR).concat('mancha').map(function (k) { return new Promise(function (ok, no) { var i = img[k] = new Image(); i.onload = ok; i.onerror = no; i.src = k === 'mancha' ? 'img/mosca-mancha.webp' : 'img/demo/' + k + '.webp'; }); })).catch(function (e) { listo = null; throw e; }));
  }
  // guion: segundo, qué pasa
  var GUION = [
    [1.5, 'horda', 'mordisca', 5], [5, 'elige', 3, 0], [8.5, 'horda', 'mordisca', 9], [12.5, 'baba', -1.7, 14, 3], [13.5, 'horda', 'kamikaze', 4], [17, 'horda', 'mordisca', 12],
    [20.5, 'elige', 5, 1], [24, 'horda', 'mordisca', 15], [26, 'horda', 'kamikaze', 5], [28, 'horda', 'glotona', 1], [31.5, 'baba', 1.7, 30, 4], [33, 'baba', -1.7, 30, 4], [35, 'horda', 'mordisca', 18], [37, 'horda', 'kamikaze', 7],
    [41, 'horda', 'glotona', 2], [44, 'elige', 6, 0], [47, 'horda', 'mordisca', 16], [53, 'jefa']];
  var e, ant = 0, activo = false, tecla = 0;

  function nuevo() {
    e = { t: 0, x: 0, meta: 0, z: 0, v: V, pel: [], mos: [], bal: [], cos: [], fx: [], man: [], mar: [], arma: 1, g: 0, jefa: null, fin: 0, muertas: 0, rescate: 0, movio: false, sacude: 0 };
    for (var i = 0; i < 6; i++) recluta(0, 0);
    e.pel.forEach(function (s) { s.inv = 0; });
  }
  function recluta(x, z) { if (e.pel.length < 26) e.pel.push({ x: x, z: z, f: Math.random() * 12, c: 1 + Math.floor(Math.random() * 3), cad: Math.random() * .4, inv: 1 }); }
  function puesto(i) { if (!i) return [0, 1.85]; i--; var f = 0, n = 2; while (i >= n) { i -= n; f++; n = f === 1 ? 3 : 4; } return [(i - (n - 1) / 2) * .74 + (f < 2 ? 0 : f % 2 ? -.2 : .2), .05 - f * .84]; }
  function texto(s, x, y, z, c) { e.fx.push({ k: 'texto', s: s, x: x, y: y, z: z, c: c || '#fff', t: 0, d: 1.1 }); }
  function mosca(k, x, z) { var m = MOS[k]; e.mos.push({ k: k, x: x, z: z, hp: m.hp, f: Math.random() * 12, dx: 0, golpe: 0, fase: Math.random() * 6 }); }
  function suceso(a) {
    if (a[1] === 'horda') for (var i = 0, c = (Math.random() - .5) * 3; i < a[3]; i++) mosca(a[2], Math.max(-2.8, Math.min(2.8, c + (Math.random() - .5) * 3.4)), 27 + Math.random() * 7);
    if (a[1] === 'baba') e.cos.push({ k: 'baba', x: a[2], z: 27, hp: a[3], max: a[3], n: a[4], golpe: 0 });
    if (a[1] === 'elige') { var l = a[3] ? 1 : -1, par = {}; e.cos.push({ k: 'grupo', x: 1.75 * l, z: 27, n: a[2], par: par }, { k: 'arma', x: -1.75 * l, z: 27, par: par }); }
    if (a[1] === 'jefa') { var hp = Math.max(240, e.pel.length * (1 + .55 * (e.arma - 1)) / .42 * 15); e.jefa = { x: 0, z: 34, hp: hp, max: hp, f: 0, golpe: 0, prox: 2.6, tira: 0, t: 0 }; }
  }
  function muere(s) { e.pel.splice(e.pel.indexOf(s), 1); e.fx.push({ k: 'salpica', x: s.x, y: .9, z: s.z, t: 0, d: .4, r: 1.1 }); if (!e.pel.length && !e.fin) termina(false); }
  function mata(m) { e.mos.splice(e.mos.indexOf(m), 1); e.muertas++; e.fx.push({ k: 'salpica', x: m.x, y: .7, z: m.z, t: 0, d: .4, r: m.k === 'glotona' ? 2.6 : 1.2 }); e.man.push({ x: m.x, z: m.z, r: m.k === 'glotona' ? 1.5 : .75, a: Math.random() * 6 }); if (e.man.length > 40) e.man.shift(); }
  function termina(gana) {
    e.fin = gana ? 1 : -1; e.tfin = 0; vid.pause();
    setTimeout(function () { if (!dlg.open || !e.fin) return; fin.querySelector('h3').textContent = gana ? '¡Ganaste!' : 'Te quedaste sin ixaris'; fin.querySelector('p').textContent = (gana ? 'Terminaste con ' + e.pel.length + ' ixaris. ' : '') + 'Mataste ' + e.muertas + ' moscas y rescataste a ' + e.rescate + ' ixaris.'; fin.hidden = false; fin.querySelector('button').focus(); }, gana ? 1500 : 900);
  }

  function avanza(dt) {
    e.t += dt; var i, j, m, s, c, p;
    if (tecla) { e.meta += tecla * 7 * dt; e.movio = true; }
    var ancho = e.pel.length < 4 ? .5 : e.pel.length < 7 ? .95 : e.pel.length < 11 ? 1.2 : 1.5; e.meta = Math.max(ancho - BORDE - .3, Math.min(BORDE + .3 - ancho, e.meta)); e.x += (e.meta - e.x) * Math.min(1, dt * 11);
    while (!e.fin && e.g < GUION.length && e.t > GUION[e.g][0]) suceso(GUION[e.g++]);
    e.v += ((e.jefa && e.jefa.z < 24 ? 0 : V) - e.v) * Math.min(1, dt * 1.6); var av = e.v * dt; e.z += av;
    if (!vid.paused && vid.readyState > 2) { var falta = (vid.currentTime / vid.duration * LARGO - e.z) % LARGO; if (falta > LARGO / 2) falta -= LARGO; if (falta < -LARGO / 2) falta += LARGO; if (Math.abs(falta) > 3) e.z += falta; else e.z += falta * Math.min(1, dt * 3); vid.playbackRate = Math.max(.1, e.v / V); if (e.v < .5) vid.pause(); }
    // pelotón
    for (i = 0; i < e.pel.length; i++) {
      s = e.pel[i]; p = puesto(i); s.x += (e.x + p[0] - s.x) * Math.min(1, dt * 9); s.z += (p[1] - s.z) * Math.min(1, dt * 5); s.f += dt * 17; s.inv -= dt; s.cad -= dt;
      if (s.cad <= 0 && !e.fin) {
        var mejor = null, md = 1e9; e.mos.forEach(function (q) { var d = q.z - s.z + Math.abs(q.x - s.x) * 5; if (q.z > s.z && q.z < 24 && Math.abs(q.x - s.x) < 1.5 && d < md) { md = d; mejor = q; } });
        if (!mejor) e.cos.forEach(function (q) { if (q.k === 'baba' && q.z < 22 && q.z > s.z && Math.abs(q.x - s.x) < 1.6) mejor = q; });
        if (!mejor && e.jefa && e.jefa.z < 24) mejor = e.jefa;
        if (mejor) { s.cad = .42 - .05 * Math.random(); e.bal.push({ x: s.x, y: .95, z: s.z + .6, o: mejor, d: 1 + .55 * (e.arma - 1) }); s.fogo = .06; }
      }
      s.fogo = (s.fogo || 0) - dt;
    }
    // balas
    for (i = e.bal.length - 1; i >= 0; i--) {
      c = e.bal[i]; m = c.o; c.z += 34 * dt; c.x += (m.x - c.x) * Math.min(1, dt * 9);
      if (c.z > m.z) { e.bal.splice(i, 1); if (m.hp > 0) { m.hp -= c.d; m.golpe = .08; if (m === e.jefa) { if (m.hp <= 0 && !e.fin) { e.sacude = .8; for (j = 0; j < 14; j++) e.fx.push({ k: 'salpica', x: m.x + (Math.random() - .5) * 6, y: 2 + Math.random() * 6, z: m.z - 2 - Math.random() * 6, t: -Math.random() * .5, d: 1.6, r: 5 + Math.random() * 6 }); termina(true); } } else if (m.hp <= 0) { if (m.k === 'baba') libera(m); else mata(m); } } }
      else if (c.z > 30) e.bal.splice(i, 1);
    }
    // moscas
    for (i = e.mos.length - 1; i >= 0; i--) {
      m = e.mos[i]; var d = MOS[m.k]; m.f += dt * 24; m.golpe -= dt; var obj = null, od = 1e9; e.pel.forEach(function (q) { var h = Math.abs(q.x - m.x) + Math.abs(q.z - m.z); if (h < od) { od = h; obj = q; } });
      m.z -= (d.v + e.v * .75) * dt; if (obj) m.x += Math.max(-2.2, Math.min(2.2, (obj.x - m.x) * (m.z < 12 ? 1.6 : .35))) * dt; m.x += Math.sin(e.t * 3 + m.fase) * .5 * dt;
      if (obj && !e.fin && Math.hypot(obj.x - m.x, obj.z - m.z) < d.r + .25 && obj.inv <= 0) { var n = d.mata || 1; if (n > 1) { e.sacude = .3; e.fx.push({ k: 'salpica', x: m.x, y: .8, z: m.z, t: 0, d: .5, r: 3 }); } while (n-- && e.pel.length > 0) muere(e.pel.reduce(function (a, b) { return Math.hypot(a.x - m.x, a.z - m.z) < Math.hypot(b.x - m.x, b.z - m.z) ? a : b; })); mata(m); }
      else if (m.z < -7) e.mos.splice(i, 1);
    }
    // cosas de la calle
    for (i = e.cos.length - 1; i >= 0; i--) {
      c = e.cos[i]; c.z -= av; c.golpe = (c.golpe || 0) - dt;
      if (c.k !== 'baba' && c.z < 2.2 && !c.par.ya && Math.abs(c.x - e.x) < 1.75 && c.z > 0) {
        c.par.ya = c; e.cos.splice(i, 1); if (c.k === 'grupo') { for (j = 0; j < c.n; j++) recluta(c.x + (Math.random() - .5), c.z + Math.random()); texto('+' + c.n + ' ixaris', c.x, 2.2, c.z, '#8dff4f'); } else { e.arma++; texto('Arma NV ' + e.arma, c.x, 2.2, c.z, '#5fe0ff'); }
      } else if (c.z < -8) e.cos.splice(i, 1);
    }
    e.man.forEach(function (q) { q.z -= av; }); e.man = e.man.filter(function (q) { return q.z > -8; });
    // Sedora: marca el piso y luego cae la baba
    if ((c = e.jefa) && c.hp > 0) {
      c.t += dt; c.golpe -= dt; if (c.z > 15) c.z -= (c.z > 24 ? e.v + 4 : 5) * dt; else if (!e.fin) {
        c.prox -= dt; if (c.tira > 0) c.tira -= dt;
        if (c.prox <= 0) {
          c.prox = 2.5; c.tira = 1.15; var modo = Math.random(), xs = modo < .45 ? [e.x] : modo < .75 ? [-2.4, 0] : modo < .9 ? [0, 2.4] : [-2.4, 2.4];
          xs.forEach(function (x) { for (j = 0; j < 3; j++) e.mar.push({ x: x, z: 2.2 - j * 2, r: 1.05, t: 0, d: 1.25 + j * .08 }); });
          if (Math.random() < .5) for (j = 0; j < 4; j++) mosca('mordisca', (Math.random() - .5) * 5, 20 + Math.random() * 3);
        }
      }
    }
    for (i = e.mar.length - 1; i >= 0; i--) { c = e.mar[i]; c.t += dt; if (c.t > c.d) { e.mar.splice(i, 1); e.sacude = Math.max(e.sacude, .2); e.fx.push({ k: 'salpica', x: c.x, y: .4, z: c.z, t: 0, d: .5, r: 2.6 }); e.man.push({ x: c.x, z: c.z, r: 1.2, a: Math.random() * 6 }); var caen = 0; if (!e.fin) e.pel.slice().forEach(function (q) { if (caen < 2 && Math.hypot(q.x - c.x, q.z - c.z) < c.r * .8) { caen++; muere(q); } }); } }
    e.fx = e.fx.filter(function (q) { q.t += dt; return q.t < q.d; }); e.sacude -= dt;
  }
  function libera(c) { e.cos.splice(e.cos.indexOf(c), 1); e.rescate += c.n; for (var j = 0; j < c.n; j++) recluta(c.x + (Math.random() - .5), c.z); e.fx.push({ k: 'salpica', x: c.x, y: 1, z: c.z, t: 0, d: .5, r: 3 }); texto('¡Rescatados! +' + c.n, c.x, 2.4, c.z, '#8dff4f'); }

  function spr(k, n, x, y, z, esc, blanco) {
    var s = SPR[k], i = img[k], c = s[1], w = i.width / c, h = i.height / Math.ceil(s[0] / c), p = pr(x, y + s[3] * esc, z), t = s[2] * esc * p.k; n = Math.floor(n) % s[0];
    if (blanco) g.filter = k === 'sedora' ? 'brightness(1.2)' : 'brightness(1.9)'; g.drawImage(i, n % c * w, Math.floor(n / c) * h, w, h, p.x - t / 2, p.y - t / 2, t, t); if (blanco) g.filter = 'none';
  }
  function piso(x, z, r, c, ry) { var p = pr(x, 0, z), q = pr(x, 0, z + r); g.fillStyle = c; g.beginPath(); g.ellipse(p.x, p.y, r * p.k, Math.max(1, (ry || Math.abs(p.y - q.y))), 0, 0, 7); g.fill(); return p; }
  function letra(s, x, y, t, c, al) { g.font = '800 ' + t + 'px Titulos,system-ui,sans-serif'; g.textAlign = al || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = t * .2; g.strokeStyle = 'rgba(4,10,22,.85)'; g.strokeText(s, x, y); g.fillStyle = c || '#fff'; g.fillText(s, x, y); }
  function caja(x, y, w, h, r, c) { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }
  function mancha(x, y, t, a, giro) { g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(giro || 0); g.drawImage(img.mancha, -t / 2, -t / 2, t, t); g.restore(); }

  function pinta() {
    g.save(); if (e.sacude > 0) g.translate((Math.random() - .5) * 16 * e.sacude, (Math.random() - .5) * 16 * e.sacude);
    if (vid.readyState > 1) g.drawImage(vid, 0, 0, W, H); else { g.fillStyle = '#0b1626'; g.fillRect(0, 0, W, H); }
    e.man.forEach(function (q) { var p = pr(q.x, 0, q.z); if (p.d < 1) return; g.save(); g.translate(p.x, p.y); g.scale(1, .42); g.rotate(q.a); g.globalAlpha = .85; var t = q.r * 2.2 * p.k; g.drawImage(img.mancha, -t / 2, -t / 2, t, t); g.restore(); });
    e.mar.forEach(function (q) { var k = q.t / q.d, p = piso(q.x, q.z, q.r, 'rgba(255,90,20,' + (.22 + .2 * Math.abs(Math.sin(q.t * 9))) + ')'), r = pr(q.x, 0, q.z + q.r); g.strokeStyle = '#ff7a2a'; g.lineWidth = 5; g.stroke(); piso(q.x, q.z, q.r * k, 'rgba(255,120,30,.55)'); if (k > .55 && e.jefa) { var b = (k - .55) / .45, a = pr(q.x * b + e.jefa.x * (1 - b), 5 * (1 - b) + Math.sin(b * Math.PI) * 4, q.z * b + (e.jefa.z - 2) * (1 - b)), t = .55 * a.k; g.fillStyle = '#7ce01c'; g.strokeStyle = '#2f6a08'; g.lineWidth = t * .16; g.beginPath(); g.arc(a.x, a.y, t, 0, 7); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(a.x - t * .35, a.y - t * .4, t * .2, 0, 7); g.fill(); } });
    // de lejos a cerca
    var L = []; e.mos.forEach(function (m) { L.push([m.z, 'm', m]); }); e.cos.forEach(function (c) { L.push([c.z, 'c', c]); }); e.pel.forEach(function (s, i) { L.push([s.z, 's', s, i]); }); if (e.jefa && e.jefa.hp > 0) L.push([e.jefa.z, 'j', e.jefa]); L.sort(function (a, b) { return b[0] - a[0]; });
    L.forEach(function (q) {
      var o = q[2]; if (o.z < -7.5) return; g.globalAlpha = Math.min(1, Math.max(0, (36 - o.z) / 6));
      if (q[1] === 'm') { var d = MOS[o.k]; piso(o.x, o.z, d.r * .8, 'rgba(0,0,0,.35)'); spr(o.k, o.f, o.x, d.y + (d.y ? Math.sin(e.t * 5 + o.fase) * .12 : 0), o.z, d.e, o.golpe > 0); }
      else if (q[1] === 's') { piso(o.x, o.z, .42, 'rgba(0,0,0,.38)'); if (o.inv > 0 && Math.sin(e.t * 26) > .3) g.globalAlpha = .55; spr(q[3] ? 'sol' + o.c : 'lider', o.f, o.x, 0, o.z, .92); if (o.fogo > 0) { var p = pr(o.x + .34, .8, o.z + .3); g.fillStyle = '#fff6c0'; g.beginPath(); g.arc(p.x, p.y, .13 * p.k, 0, 7); g.fill(); } }
      else if (q[1] === 'j') { piso(o.x, o.z, 2.6, 'rgba(0,0,0,.4)'); var f = o.tira > 0 ? 12 + (1.15 - o.tira) / 1.15 * 15.9 : o.t * 12 % 12; spr('sedora', f, o.x + Math.sin(e.t * .9) * .4, 0, o.z, 1, o.golpe > 0); }
      else if (o.k === 'baba') { piso(o.x, o.z, .8, 'rgba(0,0,0,.4)'); spr('atrapado', 0, o.x + (o.golpe > 0 ? (Math.random() - .5) * .08 : 0), 0, o.z, 1.15); var a = pr(o.x, 3, o.z), t = Math.max(70, a.k * 1.6); caja(a.x - t / 2, a.y, t, 12, 6, 'rgba(4,10,22,.8)'); caja(a.x - t / 2 + 2, a.y + 2, (t - 4) * Math.max(0, o.hp / o.max), 8, 4, '#8dff4f'); letra('+' + o.n, a.x, a.y - 24, 34, '#8dff4f'); }
      else if (o.k === 'grupo') { for (var i = 0; i < Math.min(o.n, 5); i++) { var x = o.x + (i % 3 - 1) * .85 + (i > 2 ? .4 : 0), z = o.z + (i > 2 ? -.5 : .4); piso(x, z, .4, 'rgba(0,0,0,.38)'); spr('ayuda', e.t * 15 + i * 4, x, 0, z, .92); } var b = pr(o.x, 2.7, o.z); letra('+' + o.n + ' ixaris', b.x, b.y, Math.max(26, b.k * .55), '#8dff4f'); }
      else { piso(o.x, o.z, .8, 'rgba(60,210,255,.35)'); spr('arma', 0, o.x, .25 + Math.sin(e.t * 3) * .1, o.z, 1.3); var h = pr(o.x, 2.3, o.z); letra('Mejor arma', h.x, h.y, Math.max(26, h.k * .55), '#5fe0ff'); }
      g.globalAlpha = 1;
    });
    g.lineCap = 'round'; e.bal.forEach(function (b) { var a = pr(b.x, b.y, b.z), c = pr(b.x, b.y, b.z + .9); g.strokeStyle = e.arma > 1 ? '#7fe9ff' : '#ffd23c'; g.lineWidth = Math.max(2, .1 * a.k); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(c.x, c.y); g.stroke(); });
    e.fx.forEach(function (q) { if (q.t < 0) return; var p = pr(q.x, q.y, q.z), k = q.t / q.d; if (p.d < 1) return; if (q.k === 'salpica') mancha(p.x, p.y, q.r * p.k * (.4 + .8 * Math.min(1, k * 3)), 1 - k * k, q.x * 7); else { g.globalAlpha = 1 - k * k * k; letra(q.s, p.x, p.y - k * 70, 46, q.c); g.globalAlpha = 1; } });
    g.restore();
    // marcador
    caja(24, 24, 150, 58, 16, 'rgba(6,14,28,.78)'); g.drawImage(img.ayuda, 180 * .36, 180 * .2, 180 * .28, 180 * .28, 32, 28, 50, 50); letra(e.pel.length, 122, 54, 36);
    caja(188, 24, 120, 58, 16, 'rgba(6,14,28,.78)'); letra('NV ' + e.arma, 248, 54, 30, '#5fe0ff');
    if (e.jefa && e.jefa.hp > 0) { letra('SEDORA', W / 2, 122, 34, '#ff9df0'); caja(90, 146, W - 180, 22, 11, 'rgba(6,14,28,.85)'); caja(94, 150, (W - 188) * Math.max(0, e.jefa.hp / e.jefa.max), 14, 7, '#d23cf0'); if (e.jefa.z <= 16 && e.jefa.t < 9) letra('Muévete o te pega con baba', W / 2, 200, 32); }
    else if (!e.fin) { caja(90, 112, W - 180, 12, 6, 'rgba(6,14,28,.8)'); caja(90, 112, (W - 180) * Math.min(1, e.t / 53), 12, 6, '#5fe0ff'); }
    if (!e.movio && e.t > .4) letra('Desliza para mover a tu pelotón', W / 2, 1130, 36); else if (e.t > 6.5 && e.t < 10) letra('Elige tu carril', W / 2, 220, 44); else if (e.t > 13 && e.t < 17) letra('Rompe la baba para rescatarlos', W / 2, 220, 38);
  }
  function paso(t) { if (!activo) return; requestAnimationFrame(paso); var dt = Math.min(.05, (t - ant) / 1000); ant = t; if (document.hidden) return; avanza(dt); if (activo) pinta(); }

  function empieza() {
    fin.hidden = true; aviso.hidden = false; aviso.textContent = 'Cargando…'; if (!dlg.open) dlg.showModal(); document.documentElement.style.overflow = 'hidden'; activo = false;
    vid.currentTime = 0; vid.playbackRate = 1; var v = vid.play(); if (v) v.catch(function () {});
    carga().then(function () { if (!dlg.open) return; aviso.hidden = true; nuevo(); activo = true; ant = performance.now(); cv.focus(); requestAnimationFrame(paso); }, function () { aviso.textContent = 'No se pudo cargar. Cierra y vuelve a intentarlo.'; });
  }
  function cierra() { activo = false; vid.pause(); document.documentElement.style.overflow = ''; tecla = 0; }
  // con el dedo se arrastra; con el mouse basta moverlo
  var ultimo = null;
  cv.addEventListener('pointerdown', function (q) { cv.setPointerCapture(q.pointerId); ultimo = q.clientX; });
  cv.addEventListener('pointermove', function (q) { if (!e) return; var b = cv.getBoundingClientRect(); if (q.pointerType === 'mouse') { e.meta = ((q.clientX - b.left) / b.width - .5) * 7.6; if (Math.abs(q.movementX) > 1) e.movio = true; } else if (ultimo !== null) { e.meta += (q.clientX - ultimo) / b.width * 9; ultimo = q.clientX; e.movio = true; } });
  ['pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { ultimo = null; }); });
  var T = { ArrowLeft: -1, a: -1, A: -1, ArrowRight: 1, d: 1, D: 1 };
  dlg.addEventListener('keydown', function (q) { if (T[q.key]) { tecla = T[q.key]; q.preventDefault(); } }); dlg.addEventListener('keyup', function (q) { if (T[q.key] === tecla) tecla = 0; });
  dlg.addEventListener('close', cierra); dlg.querySelector('.demo-cerrar').addEventListener('click', function () { dlg.close(); });
  fin.querySelector('button').addEventListener('click', empieza); fin.querySelector('a').addEventListener('click', function () { dlg.close(); });
  document.querySelectorAll('[data-demo]').forEach(function (b) { b.hidden = false; b.addEventListener('click', empieza); });
  dlg.demo = { estado: function () { return e; }, corre: function (s) { for (var i = 0; i < s * 30 && !e.fin; i++) avanza(1 / 30); pinta(); } };   // para probarla sin esperar
})();
