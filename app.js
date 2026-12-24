/* Plataforma del árbol familiar. Sin dependencias. Los datos los carga y los vigila vivo.js */
const A = window.ARBOL, P = A.personas, D = A.docs, L = A.lugares, EV = A.eventos, M = window.MAPA;
const NS = "http://www.w3.org/2000/svg", $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const vista = $("#vista"), panel = $("#panel"), globo = $("#globo"), zoom = $("#zoom"), sub = $("#sub"), regla = $("#regla"), epoca = $("#epoca");
const HOY = 2026, INICIO = 1500;
const E = { linea: null, anio: null, modo: "ramas", pistas: true, rama: null, tipo: null, reciente: true };

const NIV = { confirmado: "Confirmado con documentos", probable: "Probable: encaja, pero falta el papel que lo demuestre", familia: "Lo cuenta la familia. Aún no hay documento que lo pruebe", hipotesis: "Solo sabemos los apellidos, deducidos por su orden", posible: "Posible: hay indicios, pero nada lo prueba", pista: "Pista sin demostrar: solo sale en un árbol público hecho por otras personas" };
const SELLO = { confirmado: "✓ Confirmado", probable: "◐ Probable", posible: "○ Posible", pista: "Pista sin demostrar" };
const TIPO = { familia: "Nuestra familia", pista: "Pista sin demostrar", contexto: "Historia del lugar" };
const LEE = { original: "Página original leída", indice: "Solo se ha visto el índice", auto: "Lectura automática, puede tener errores", estudio: "Estudio publicado", web: "Página web", sin: "Todavía sin leer", nd: "Citado en el informe de la rama" };
const TONO = { 4: [199,184,152], 5: [178,211,176], 6: [172,196,212], 7: [214,180,182] }, RAMA = { aguilar: 4, zarauza: 5, marcos: 6, fuente: 7 };
const RN = { aguilar: "Aguilar y Galiano", zarauza: "Zarauza y Airabella", marcos: "Marcos y Piriz", fuente: "De la Fuente y García" };
const GEN = ["Los hijos", "Los padres", "Los abuelos", "Los bisabuelos", "Los tatarabuelos", "Los trastatarabuelos"];

/* ---------- Lo que se recuerda en este navegador ---------- */
const guarda = (k, x, d = localStorage) => { try { d.setItem("familia." + k, JSON.stringify(x)) } catch {} }, guardado = (k, d = localStorage) => { try { return JSON.parse(d.getItem("familia." + k)) } catch { return null } };
let NOV = guardado("novedades2") || []; const nuevo = q => NOV.some(x => !x.v && quien(x.k) === q);
const visto = q => { const l = NOV.filter(x => !x.v && quien(x.k) === q); if (!l.length) return; l.forEach(x => x.v = 1); guarda("novedades2", NOV); $$("[data-nv]").forEach(e => e.dataset.nv === q && e.remove()) };

/* ---------- Utilidades ---------- */
const h = (t, a = {}, ...c) => { const e = document.createElement(t); for (const k in a) k.startsWith("on") ? e[k] = a[k] : a[k] != null && (k.startsWith("aria") || a[k] !== false) && e.setAttribute(k, a[k] === true && !k.startsWith("aria") ? "" : a[k]); e.append(...c.flat(9).filter(x => x != null && x !== false).map(x => typeof x === "string" && x.includes("[[") && !/^(p|li|dd)$/.test(t) ? ENL.plano(x) : x)); return e };
const s = (t, a, p, x) => { const e = document.createElementNS(NS, t); for (const k in a) a[k] != null && e.setAttribute(k, a[k]); if (x != null) e.textContent = x; p && p.append(e); return e };
/* un móvil de lado es ancho pero muy bajo: también es móvil. La misma medida que en estilo.css */
const movil = () => innerWidth < 820 || innerHeight <= 500 && innerWidth <= 1100, vertical = () => innerHeight > innerWidth, calma = () => document.hidden || matchMedia("(prefers-reduced-motion:reduce)").matches;
const gen = n => Math.floor(Math.log2(n)), raiz = n => { while (n > 7) n >>= 1; return n }, ramaDe = n => Object.keys(RAMA).find(r => RAMA[r] === raiz(n));
const nom = n => { const p = P[n]; return p ? [p.nombre, p.apellidos].filter(Boolean).join(" ") : "Por descubrir" };
const mezcla = (c, k) => `rgb(${c.map(x => Math.round(x + (250 - x) * k))})`;
const color = (n, k = 0) => mezcla(n === 1 ? [236,237,229] : n < 4 ? TONO[n === 2 ? 4 : 6] : TONO[raiz(n)], k);
const tinta = n => `rgb(${(TONO[n < 4 ? (n === 3 ? 6 : 4) : raiz(n)]).map(x => Math.round(x * .6))})`;
const inic = n => { const p = P[n] || {}; return p.nombre ? p.nombre[0] + (p.apellidos || "").replace(/^de (la )?/, "")[0] : (p.apellidos || "?").replace(/^de (la )?/, "")[0] };
const sello = (n, m) => h("span", { class: "sello" + (m ? " m" : ""), style: "background:" + color(n, .35), "aria-hidden": "true" }, inic(n), n > 7 && nuevo("p:" + n) && h("i", { class: "punto", "data-nv": "p:" + n }));
const bolas = r => h("i", { class: "bola", style: `background:${color(RAMA[r])}`, "aria-hidden": "true" });
/* Antonio es el único de los vivos con historia propia: su carrera en publicaciones oficiales. Sale solo si está vidas/antonio.js */
const conHistoria = n => n === 6 && [].concat((window.VIDAS || {})[6]?.vida || []).length > 0;
const vivo = n => n < 8 && !conHistoria(n) && !P[n]?.fallecida, reserva = n => vivo(n) || !!P[n]?.reserva, nace = g => g < 3 ? null : 1914 - 30 * (g - 3); // cálculo: 30 años por generación
/* siempre dice de quién: «Tatarabuelo de Gabriel y Miranda». Con el lado de la familia, solo donde la vista entera cuenta desde los hijos */
function rel(n, corto) { const g = gen(n), f = n % 2, de = corto ? "" : " de " + P[1].nombre; if (n === 1) return "Los hijos"; if (g === 1) return (f ? "Madre" : "Padre") + de; const lado = corto ? " por parte de " + (n >> (g - 1) & 1 ? "madre" : "padre") : ""; return g > 5 ? (floja(n) ? "Posible antepasad" : "Antepasad") + (f ? "a" : "o") + de + `${corto ? "" : ","} de hace ${g} generaciones` + lado : ["", "", "Abuel", "Bisabuel", "Tatarabuel", "Trastatarabuel"][g] + (f ? "a" : "o") + de + lado }
const floja = n => /^(pista|posible)$/.test(P[n]?.nivel); // no cuenta como antepasado: solo es posible, o sale en un árbol ajeno
const norm = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const sube = (a, b) => { while (a > b) a >>= 1; return a === b }; // ¿a desciende hacia arriba de b?
const toca = (e, n) => e.s && (sube(e.s, n) || sube(n, e.s));
/* pistas de una persona: solo las que llevan alguno de sus apellidos */
const raices = t => norm(t || "").replace(/v/g, "b").split(/[^a-zñ]+/).filter(x => x.length > 3);
const pistasDe = n => { const ap = raices((P[n]?.apellidos || "") + " " + (P[n]?.quiza || "")); return EV.filter(e => e.tipo === "pista" && (e.yo ? e.s === n : toca(e, n) && raices(e.q).some(x => ap.includes(x)))) };
/* qué se sabe, qué se busca y qué falta de quien no tiene nombre */
function hueco(n) {
  const c = n >> 1, C = P[c], m = n % 2, H = A.huecos[n], hijo = c % 2 ? "hija" : "hijo", par = (C?.apellidos || "").match(/^((?:de la |de )?\S+)(?: (.+))?$/) || [], ap = P[n]?.apellidos || par[m + 1];
  const sab = ap && (P[n]?.apellidos || gen(n) < 8) ? `se apellidaba ${ap}, por los apellidos de su ${hijo}${C?.nombre ? " " + C.nombre : ""}` : null, una = m ? "a la madre" : "al padre";
  const [est, bus, fal] = H ? [H.est === "buscando" ? "Se está buscando" : "Buscado y aún sin encontrar", `Buscamos ${H.b}.`, H.f] : C?.nombre
    ? ["Aún sin encontrar", C.nivel === "probable" ? `Ahora no se busca: antes hay que confirmar que ${C.nombre} es de la familia.` : C.nivel === "pista" ? `Ahora no se busca: ${C.nombre} es solo una pista.` : "Ahora no hay ninguna búsqueda en marcha.", `un documento que nombre ${una} de ${C.nombre}`]
    : ["Todavía no se puede buscar", `Antes hay que encontrar el nombre de su ${hijo}.`, `ese nombre y, después, un documento que diga quiénes eran sus padres`];
  return h("div", { class: "aviso hueco" }, h("b", {}, est), h("p", {}, sab ? `Creemos que ${sab}. ` : gen(n) < 8 ? "Todavía no sabemos ni sus apellidos. " : "", bus, ` Falta ${fal}.`))
}
const anioDoc = k => +(D[k].a.match(/\d{4}/) || [0])[0];
const cuando = e => e.cu || (e.aprox ? "Hacia " : "") + e.a, siglo = a => a >= 2000 ? "Siglo XXI" : "Siglo " + ["XV","XVI","XVII","XVIII","XIX","XX"][Math.max(0, Math.floor(a / 100) - 14)];
const conNombre = () => Object.keys(P).filter(n => n > 1 && P[n].nombre && !P[n].porDecidir && !floja(n)).length;
const cuantosNiv = v => Object.values(P).filter(p => p.nivel === v).length, maxG = () => Math.max(...Object.keys(P).map(gen));
const pruebas = () => `${cuantosNiv("confirmado")} están confirmados con documentos y otros ${cuantosNiv("probable")} son probables: falta el papel que lo demuestre. El resto es lo que cuenta la familia.`;
const sueltos = () => { const n = Object.keys(P).filter(n => P[n].nombre && floja(n)).length; return n ? ` Aparte, ${n} nombres solo posibles, que no cuentan.` : "" };
const pulsa = (e, f) => { e.addEventListener("click", f); e.addEventListener("keydown", k => { if (k.key === "Enter" || k.key === " ") { k.preventDefault(); f() } }) };
const rotulo = (e, t) => { e.addEventListener("pointermove", v => { if (v.pointerType === "touch") return; globo.hidden = false; globo.textContent = t; const w = globo.offsetWidth / 2 + 8; globo.style.left = Math.min(innerWidth - w, Math.max(w, v.clientX)) + "px"; globo.style.top = v.clientY + "px" }); e.addEventListener("pointerleave", () => globo.hidden = true) };

/* ---------- Lienzo con zoom y arrastre ---------- */
let cam = null;
function lienzo(vb, al) {
  const svg = s("svg", { class: "lienzo", role: "group", "aria-label": al }); vista.replaceChildren(svg);
  const c = cam = { svg, b: [...vb], v: [...vb], on: null };
  c.pinta = () => { svg.setAttribute("viewBox", c.v.join(" ")); $("#pct").textContent = Math.round(c.b[2] / c.v[2] * 100) + "%"; svg.classList.toggle("cerca", c.b[2] / c.v[2] > 1.25); c.on && c.on(c.b[2] / c.v[2]) };
  c.z = (k, x = c.v[0] + c.v[2] / 2, y = c.v[1] + c.v[3] / 2) => { cancelAnimationFrame(c.id); c.meta = null; const w = Math.min(c.b[2] * 1.4, Math.max(c.b[2] / (c.tope || 9), c.v[2] / k)), r = w / c.v[2]; c.v = [x - (x - c.v[0]) * r, y - (y - c.v[1]) * r, w, c.v[3] * r]; c.pinta() };
  c.va = v => { cancelAnimationFrame(c.id); c.meta = v; /* adónde va, por si se abre otra ficha a medio camino */ if (calma()) { c.v = v; return c.pinta() } const a = [...c.v], t0 = performance.now(); const paso = t => { const k = Math.min(1, Math.max(0, (t - t0) / 420)), q = 1 - (1 - k) ** 3; c.v = a.map((x, i) => x + (v[i] - x) * q); c.pinta(); if (k < 1 && cam === c) c.id = requestAnimationFrame(paso) }; c.id = requestAnimationFrame(paso) };
  c.pt = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  svg.addEventListener("wheel", e => { e.preventDefault(); const p = c.pt(e); c.z(Math.exp(-e.deltaY * .0022), p.x, p.y) }, { passive: false });
  const ps = new Map(); let mov = 0;
  svg.addEventListener("pointerdown", e => { cancelAnimationFrame(c.id); if (c.meta) { c.v = [...c.meta]; c.meta = null; c.pinta() } ps.set(e.pointerId, e); mov = 0 });
  svg.addEventListener("pointermove", e => {
    const o = ps.get(e.pointerId); if (!o) return; const k = svg.getScreenCTM().a;
    if (ps.size === 2) { const q = [...ps.values()].find(x => x.pointerId !== e.pointerId), d = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), p = c.pt({ clientX: (e.clientX + q.clientX) / 2, clientY: (e.clientY + q.clientY) / 2 }); c.z(d(e, q) / (d(o, q) || 1), p.x, p.y); mov = 99 }
    else { const dx = e.clientX - o.clientX, dy = e.clientY - o.clientY; mov += Math.abs(dx) + Math.abs(dy); if (mov > 4) { svg.classList.add("arr"); c.v[0] -= dx / k; c.v[1] -= dy / k; c.pinta() } }
    ps.set(e.pointerId, e)
  });
  const fin = e => { ps.delete(e.pointerId); svg.classList.remove("arr") }; ["pointerup", "pointercancel", "pointerleave"].forEach(t => svg.addEventListener(t, fin));
  svg.addEventListener("click", e => { if (mov > 4) { e.stopPropagation(); e.preventDefault() } }, true);
  c.pinta(); return c
}
zoom.append(h("button", { id: "opc", "aria-expanded": "false", onclick: e => { e.stopPropagation(); e.currentTarget.setAttribute("aria-expanded", String(document.body.classList.toggle("conmandos"))) } }, "Opciones"));
zoom.onclick = e => { const z = e.target.dataset.z; if (!cam || z == null) return; +z ? cam.z(+z > 0 ? 1.4 : 1 / 1.4) : cam.va([...cam.b]) };

/* ---------- Regla del tiempo: la misma en todas las vistas ---------- */
let alAnio = null;
const anios = () => [...new Set(EV.map(e => e.a))].sort((a, b) => a - b);
function ponAnio(y) { E.anio = y == null || y >= HOY ? null : Math.max(INICIO, y); pintaRegla(); alAnio && alAnio(E.anio) }
function salta(d) { const y = E.anio ?? HOY, l = anios(), z = d < 0 ? l.filter(a => a < y).at(-1) : l.find(a => a > y); ponAnio(z ?? (d < 0 ? l[0] : null)) }
function montaRegla() {
  const W = 530, g = s("svg", { viewBox: `0 0 ${W} 34`, preserveAspectRatio: "none", "aria-hidden": "true" });
  for (let d = 0; d < 53; d++) { let y = 34; for (const t of ["familia", "pista", "contexto"]) { const n = EV.filter(e => e.tipo === t && Math.floor((e.a - INICIO) / 10) === d).length, al = Math.min(y, n * 4.2); if (n) s("rect", { x: d * 10 + 1, width: 8, y: y - al, height: al, class: "b-" + t }, g); y -= al } }
  const r = h("input", { type: "range", min: INICIO, max: HOY, step: 1, "aria-label": "Año", oninput: e => ponAnio(+e.target.value) });
  regla.replaceChildren(h("button", { "aria-label": "Ir al momento anterior", onclick: () => salta(-1) }, "‹"), h("div", { class: "carril" }, g, r, h("output", { "aria-hidden": "true" }), h("div", { class: "marcas", "aria-hidden": "true" }, [1500, 1600, 1700, 1800, 1900, 2000].map(a => h("span", { style: `left:${(a - INICIO) / (HOY - INICIO) * 100}%` }, a)))), h("button", { "aria-label": "Ir al momento siguiente", onclick: () => salta(1) }, "›"));
  pintaRegla()
}
function pintaRegla() { const r = regla.querySelector("input"), o = regla.querySelector("output"), y = E.anio ?? HOY; r.value = y; r.setAttribute("aria-valuetext", E.anio ? String(y) : "Hoy"); o.textContent = E.anio ? y : "Hoy"; const p = (y - INICIO) / (HOY - INICIO); o.style.left = p * 100 + "%"; o.style.transform = `translateX(${-p * 100}%)`; regla.style.setProperty("--p", p * 100 + "%"); regla.classList.toggle("activa", !!E.anio) }

/* ---------- Tarjeta de época (sobre el árbol y el mapa) ---------- */
function cerca(y, l = EV, n = 4, max = 30) { return l.filter(e => Math.abs(e.a - y) <= max).sort((a, b) => Math.abs(a.a - y) - Math.abs(b.a - y)).slice(0, n).sort((a, b) => a.a - b.a) }
function generacionDe(y) { for (let g = 3; g < 15; g++) if (y >= nace(g) - 15) return g; return 15 }
const abreEvento = e => e.p ? persona(e.p) : pista(e);
function tarjetaEpoca(y, nota) {
  epoca.hidden = false;
  if (!y) { epoca.className = "inicio"; const c = conNombre(), sol = cuantosNiv("hipotesis"), dec = Object.values(P).filter(p => p.porDecidir).length;
    epoca.replaceChildren(h("p", { class: "grande" }, h("b", {}, c), " antepasados con nombre"), h("p", {}, `${pruebas()}${dec ? ` Otras ${dec} mujeres tienen el nombre por decidir.` : ""} De otros ${sol} solo sabemos los apellidos.${sueltos()}`), h("button", { class: "enlace", onclick: () => ir("avance") }, "Ver qué falta"), ultimas(innerHeight < 880 ? 2 : 3) || ""); return }
  epoca.className = "";
  epoca.replaceChildren(h("button", { class: "enlace vuelve", onclick: () => ponAnio(null) }, "Volver a hoy"), h("p", { class: "anio" }, y), h("p", {}, nota), ...cerca(y).map(e => h("button", { class: "mini " + e.tipo, onclick: () => abreEvento(e) }, h("b", {}, cuando(e)), " ", e.t)))
}
function notaGen(y) { if (y >= 1945) return "La época de los bisabuelos en Euskadi."; const g = generacionDe(y); const n = GEN[g] ? GEN[g].toLowerCase() : `los antepasados de hace ${g} generaciones`; return g === 3 ? "Juventud de los bisabuelos." : `Por entonces nacerían ${n}. Es un cálculo de 30 años por generación.` }

/* ---------- Árbol en abanico ---------- */
const pestArbol = a => pestanas(["Abanico", "Generaciones", "Línea", "Personas"], a, i => ir(["arbol/abanico", "arbol/generaciones", "arbol/linea", "arbol/personas"][i]));
/* cuántas generaciones con nombre hay por encima, y por qué padre sigue la línea más larga */
const hondo = k => Math.max(0, ...[2 * k, 2 * k + 1].map(q => P[q]?.nombre ? 1 + hondo(q) : 0));
const sigueA = k => [2 * k, 2 * k + 1].filter(q => P[q]?.nombre).sort((a, b) => hondo(b) - hondo(a) || (P[a].cadena || 0) - (P[b].cadena || 0) || a - b)[0];
const R = [0, 84, 146, 210, 284, 382, 450, 570, 690, 810], INI = 165, TOT = 210, rA = a => 490 + (1950 - a) * .5;
const pt = (r, a) => { a *= Math.PI / 180; return (r * Math.cos(a)).toFixed(2) + " " + (r * Math.sin(a)).toFixed(2) };
const relleno = (k, g) => { const p = P[k]; if (E.modo === "certeza") return !p ? "#f3f3ec" : { confirmado: "#5f9c86", probable: "#a5cbb9", familia: "#c3d6e4", hipotesis: "url(#rayas)", posible: "#ebf0e4", pista: "#fdfdfa" }[p.nivel]; return !p ? "#f1f2ea" : p.nivel === "pista" ? "#fdfdfa" : p.nivel === "posible" ? color(k, .68) : p.nivel === "confirmado" ? color(k, 0) : color(k, p.nombre ? Math.min(.35, g * .07) : .55 + Math.min(5, g) * .03) };
function arbol(x) {
  if (/^linea/.test(x || "")) return linea1500(+x.split("-")[1] || 0); if (x === "personas") return personas(); if (x === "generaciones" || (!x && movil())) return generaciones();
  const desde = /^desde-(\d+)$/.exec(x || ""), r = desde && (+desde[1] < 64 || P[desde[1]]) ? +desde[1] : 1, g0 = gen(r);
  pestArbol(0);
  const c = lienzo(movil() ? [-490, -860, 980, 1500] : [-880, -735, 1760, 1035], "Árbol familiar en abanico. Usa las flechas para moverte por él"), svg = c.svg;
  const defs = s("defs", {}, svg), ry = s("pattern", { id: "rayas", width: 7, height: 7, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs); s("rect", { width: 7, height: 7, fill: "#f6efdf" }, ry); s("rect", { width: 2.2, height: 7, fill: "#e6d6b2" }, ry);
  /* franja del tiempo, fuera del árbol: aquí van las pistas */
  const fr = s("g", { class: "franja" }, svg);
  for (const a of [1900, 1800, 1700, 1600]) { s("path", { d: `M${pt(rA(a), INI)}A${rA(a)} ${rA(a)} 0 1 1 ${pt(rA(a), INI + TOT)}`, class: "arco" }, fr); const [tx, ty] = pt(rA(a), 302).split(" "); s("text", { x: tx, y: +ty + 4 }, fr, a) }
  const arcoY = s("path", { class: "ahora" }, fr);
  /* gajos */
  /* cada gajo ocupa según lo que tiene detrás: las ramas que llegan más lejos reciben más sitio */
  R[6] = r > 1 && Object.keys(P).some(k => gen(k) === g0 + 5 && sube(+k, r) && P[k].nombre) ? 505 : 450;
  const pa = !!window.PAPEL, mn = pa ? .8 : .45; if (pa) { R[6] = 496; R[7] = 610; R[8] = 724; R[9] = 838 } // en papel no se puede acercar: más sitio para los nombres de fuera
  const SE = {}, sigue = k => P[2 * k] || P[2 * k + 1], peso = (k, g) => g < 5 ? peso(2 * k, g + 1) + peso(2 * k + 1, g + 1) : sigue(k) && g < 8 ? Math.max(g === 5 ? 1 : mn, peso(2 * k, g + 1) + peso(2 * k + 1, g + 1)) : g === 5 ? P[k >> 1] ? 1 : .4 : mn;
  const reparte = (k, g, a0, w) => { SE[k] = { a0, w, g }; if (g >= 5 && (!sigue(k) || g > 7)) return; if (g >= 5 && r === 1 && !pa && Math.cos((a0 + w / 2) * Math.PI / 180) < -.72) return; /* a la izquierda está el resumen: se abren aparte */ const a = peso(2 * k, g + 1), b = peso(2 * k + 1, g + 1); if (g > 5 && w * Math.min(a, b) / (a + b) * Math.PI / 180 * R[g + 1] < 17) return; /* no caben sin apretar: se abren aparte */ reparte(2 * k, g + 1, a0, w * a / (a + b)); reparte(2 * k + 1, g + 1, a0 + w * a / (a + b), w * b / (a + b)) };
  reparte(r, 0, INI, TOT);
  const alcance = a => Math.max(R[5], ...Object.values(SE).filter(q => !q.r0 && a >= q.a0 && a <= q.a0 + q.w).map(q => R[q.g + 1]));
  /* de lo que queda fuera se abre una línea cada vez, como un pasillo que sale del borde */
  const oculto = k => sigue(k) && !SE[2 * k] && !SE[2 * k + 1], puntas = Object.keys(SE).map(Number).filter(oculto), punta = E.linea && puntas.find(t => sube(E.linea, t)), PAS = [];
  if (punta) {
    let q = punta, m = SE[q].a0 + SE[q].w / 2, r0 = Math.max(...[-3.5, -1.7, 0, 1.7, 3.5].map(d => alcance(m + d)));
    while (q) { const an = 46 / r0 * 180 / Math.PI; [2 * q, 2 * q + 1].forEach((k, i) => { if (P[k]) { SE[k] = { a0: m - an + i * an, w: an, g: SE[q].g + 1, r0, r1: r0 + 124 }; PAS.push(k) } }); const n = [2 * q, 2 * q + 1].filter(k => P[k] && sigue(k)).sort((a, b) => sube(E.linea, b) - sube(E.linea, a) || hondo(b) - hondo(a))[0]; if (n) m = SE[n].a0 + an / 2; q = n; r0 += 124 }
  }
  const gajo = k => {
    const p = P[k], { a0, w, g } = SE[k], a1 = a0 + w, m = (a0 + a1) / 2, r0 = SE[k].r0 ?? R[g], r1 = SE[k].r1 ?? R[g + 1];
    const e = s("g", { class: "gajo" + (p ? (p.nombre ? "" : " hip") + " n-" + p.nivel : " nada"), tabindex: p ? 0 : -1, role: "button", "data-n": k, "data-g": g0 + g, "aria-label": rel(k) + ": " + nom(k) + (p && k > 7 ? ". " + NIV[p.nivel] : "") }, svg);
    s("path", { class: "f", d: `M${pt(r0, a0)}A${r0} ${r0} 0 0 1 ${pt(r0, a1)}L${pt(r1, a1)}A${r1} ${r1} 0 0 0 ${pt(r1, a0)}Z` }, e);
    if (p && /confirmado|probable/.test(p.nivel)) { const q = r1 - 3.5, d = 130 / q; s("path", { class: "canto", stroke: tinta(k), d: `M${pt(q, a0 + d)}A${q} ${q} 0 0 1 ${pt(q, a1 - d)}` }, e) }
    const ap = (p?.apellidos || "").split(" "), li = p ? pa && g === 3 && p.nombre && ap.length === 2 && w * Math.PI / 180 * (r0 + r1) / 2 < p.apellidos.length * 7.2 ? [p.nombre, ...ap] : [p.nombre, p.apellidos].filter(Boolean) : ["?"], lar = Math.max(...li.map(x => x.length)) * .49, base = [0, 19, 17, 13.5, 14, 13, 12, 12, 12][g] || 12, rm = (r0 + r1) / 2;
    const enArco = Math.min(base, w * Math.PI / 180 * rm * .92 / lar, (r1 - r0) / 2.6), enRadio = Math.min(base, (r1 - r0 - 10) / lar, w * Math.PI / 180 * r0 / (li.length * 1.2));
    if (g <= 3 || (p?.nombre && enArco > enRadio + .5)) { const fs = g <= 3 ? Math.max(11, Math.min(base, r > 1 ? enArco * .92 : enArco * 1.08)) : enArco; li.forEach((t, j) => { const q = rm - (j - (li.length - 1) / 2) * (fs + 4) - fs * .34, id = "a" + k + j; s("path", { id, d: `M${pt(q, a0)}A${q} ${q} 0 0 1 ${pt(q, a1)}`, fill: "none" }, e); s("textPath", { href: "#" + id, startOffset: "50%" }, s("text", { "font-size": j && g <= 3 && !pa ? fs - 2 : fs }, e), t) }) }
    else { const f = Math.cos(m * Math.PI / 180) < 0, [tx, ty] = pt(rm, m).split(" "), fs = p?.nombre ? enRadio : Math.min(base, Math.max(11, enRadio)); li.forEach((t, j) => s("text", { "font-size": fs, transform: `translate(${tx} ${ty}) rotate(${f ? m + 180 : m})`, y: (j - (li.length - 1) / 2) * fs * 1.15, dy: ".35em" }, e, t)) }
    if (k > 7 && nuevo("p:" + k)) { const [cx, cy] = pt(r1 - 11, a0 + Math.min(w / 2, 900 / r1)).split(" "); s("circle", { cx, cy, r: 5, class: "pn", "data-nv": "p:" + k }, e); e.setAttribute("aria-label", e.getAttribute("aria-label") + ". Con novedades") }
    rotulo(e, p ? nom(k) : rel(k) + ": por descubrir"); pulsa(e, () => persona(k))
  };
  Object.keys(SE).map(Number).filter(k => k !== r && (SE[k].g < 6 || P[k])).sort((a, b) => b - a).forEach(gajo);
  for (let g = 1; g <= 5; g++) { const n = nace(g0 + g); if (n) { const [tx, ty] = pt((R[g] + R[g + 1]) / 2, INI - 3).split(" "); s("text", { class: "epg", x: tx, y: +ty + 8, transform: `rotate(-15 ${tx} ${ty})` }, svg, "h. " + n) } }
  /* mandos de las líneas que siguen fuera del dibujo */
  const abreLinea = k => { const v = cam.v; panel.hidden || cierra(); E.linea = k; arbol(x); cam.v = v; cam.pinta(); const p = cam.pasillo; cam.va(p || [...cam.b]); (k ? $(`[data-abre="${k}"]`) || $(".gajo.pas") : $(`[data-abre="${punta}"]`))?.focus({ preventScroll: true }) };
  const asa = (k, cierraLa) => { const q = SE[k], [px, py] = pt((q.r1 ?? R[q.g + 1]) + (cierraLa ? -13 : 15), q.a0 + q.w * (cierraLa ? .14 : .5)).split(" "), n = hondo(k), e = s("g", { class: "asa", tabindex: 0, role: "button", "data-abre": k, transform: `translate(${px} ${py})`, "aria-label": cierraLa ? `Cerrar la línea de ${nom(k)}` : `Abrir la línea de ${nom(k)}: ${n} ${n === 1 ? "generación" : "generaciones"} más` }, svg); s("circle", { r: 11 }, e); s("text", { dy: ".35em" }, e, cierraLa ? "−" : "+" + n); rotulo(e, e.getAttribute("aria-label")); pulsa(e, () => abreLinea(cierraLa ? null : k)) };
  PAS.forEach(k => $(`.gajo[data-n="${k}"]`).classList.add("pas")); Object.keys(SE).map(Number).filter(k => P[k]?.nombre && hondo(k) && !SE[2 * k] && !SE[2 * k + 1]).forEach(k => asa(k)); if (punta) asa(punta, 1);
  if (PAS.length) { const ps = [punta, ...PAS].flatMap(k => { const q = SE[k]; return [q.r0 ?? R[q.g], q.r1 ?? R[q.g + 1]].map(r => pt(r, q.a0 + q.w / 2).split(" ").map(Number)) }), xs = ps.map(p => p[0]), ys = ps.map(p => p[1]), caja = (x0, y0, x1, y1) => { const raz = c.b[2] / c.b[3], w = Math.max(x1 - x0, (y1 - y0) * raz), a = w / raz; return [(x0 + x1 - w) / 2, (y0 + y1 - a) / 2, w, a] }, x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys); c.pasillo = caja(x0 - 110, y0 - 90, x1 + 110, y1 + 110); c.b = caja(Math.min(c.b[0], x0 - 80), Math.min(c.b[1], y0 - 90), Math.max(c.b[0] + c.b[2], x1 + 80), c.b[1] + c.b[3]) }
  svg.classList.toggle("conpasillo", PAS.length > 0);
  /* centro */
  const e = s("g", { class: "gajo centro", tabindex: 0, role: "button", "data-n": r, "aria-label": rel(r) + ": " + nom(r) }, svg); s("circle", { r: 77 }, e);
  const lin = r === 1 ? ["Gabriel", "y Miranda"] : [P[r]?.nombre || "?"]; lin.forEach((t, j) => s("text", { y: j * 23 - 4, "font-size": lin.length > 1 ? 21 : 20 }, e, t)); s("text", { class: "s", y: lin.length > 1 ? 42 : 18, "font-size": 11 }, e, P[r]?.apellidos || ""); pulsa(e, () => persona(r));
  /* pistas: círculos huecos, siempre fuera del árbol */
  const gp = s("g", { class: "pistas" }, svg), PI = EV.filter(e => e.tipo === "pista" && toca(e, r)), cu = {};
  PI.sort((a, b) => a.s - b.s || a.a - b.a).forEach(ev => {
    const dentro = sube(ev.s, r), g = dentro ? gen(ev.s) - g0 : 0, { w, a0 } = SE[ev.s] || SE[r], i = cu[ev.s] = (cu[ev.s] ?? -1) + 1, t = PI.filter(q => q.s === ev.s).length;
    const an0 = a0 + w * (t === 1 ? .5 : .08 + .84 * ((i * .618 + .3) % 1)), pm = PAS.length ? SE[punta].a0 + SE[punta].w / 2 : null, ang = pm != null && Math.abs(an0 - pm) < 6 ? pm + (an0 < pm ? -7 : 7) : an0, tope = Math.max(...[-1.3, 0, 1.3].map(d => alcance(ang + d))), [px, py] = pt(tope > 450 ? Math.max(rA(ev.a), tope + 18) : rA(ev.a), ang).split(" "), f = Math.cos(ang * Math.PI / 180) < 0;
    const el = s("g", { class: "pista", tabindex: 0, role: "button", "data-a": ev.a, transform: `translate(${px} ${py})`, "aria-label": `Pista sin demostrar, ${ev.a}: ${ev.q}` }, gp);
    s("circle", { r: 13, class: "toque" }, el); s("circle", { r: 7, stroke: tinta(ev.s), fill: color(ev.s, .55) }, el);
    s("text", { transform: `rotate(${f ? ang + 180 : ang})`, x: f ? -12 : 12, dy: ".35em", "text-anchor": f ? "end" : "start" }, el, ev.q + " · " + ev.a);
    rotulo(el, `${ev.a} · ${ev.q} · pista`); pulsa(el, () => pista(ev))
  });
  /* mandos */
  const clave = h("div", { class: "clave" }), mandos = h("div", { class: "mandos pill" });
  const pinta = () => {
    $$(".gajo[data-g]").forEach(e => e.firstChild.setAttribute("fill", relleno(+e.dataset.n, +e.dataset.g)));
    svg.classList.toggle("sinpistas", !E.pistas);
    clave.replaceChildren(...(E.modo === "certeza" ? [["ce1", "Confirmado con documento"], ["ce4", "Probable, sin demostrar"], ["ce2", "Lo cuenta la familia"], ["ce3", "Solo apellidos, deducidos"], cuantosNiv("posible") && ["ps", "Solo posible"], ["pg", "Pista: nombre sin comprobar"], ["c", "Por descubrir"]] : [["l1", "Borde continuo: confirmado"], ["l2", "Borde a rayas: probable"], ["", "Lo cuenta la familia"], ["b", "Solo apellidos"], cuantosNiv("posible") && ["ps", "Muy claro, a puntos: solo posible"], ["pg", "En blanco: pista sin demostrar"], ["c", "Por descubrir"]]).concat(E.pistas ? [["pi", "Círculo: mismo apellido, sin parentesco demostrado"]] : []).filter(Boolean).map(([k, t]) => h("span", {}, h("i", { class: k }), t)));
    mandos.replaceChildren(h("button", { "aria-pressed": E.modo === "certeza", onclick: () => { E.modo = E.modo === "certeza" ? "ramas" : "certeza"; pinta(); mandos.children[0].focus() } }, "Qué está probado"), h("button", { "aria-pressed": E.pistas, onclick: () => { E.pistas = !E.pistas; pinta(); mandos.children[1].focus() } }, "Pistas"))
  };
  vista.append(clave, mandos); pinta(); c.on = z => svg.classList.toggle("lejos", z < (movil() ? 2.6 : 1.7));
  /* en el móvil, «ver entero» enseña hasta la última persona. De pie se empieza más cerca, por el centro */
  if (movil() && !window.PAPEL) { const l = $$(".gajo,.asa").map(e => e.getBBox()), x0 = Math.min(...l.map(b => b.x)) - 14, y0 = Math.min(...l.map(b => b.y)) - 14, w = Math.max(...l.map(b => b.x + b.width)) + 14 - x0, a = Math.max(...l.map(b => b.y + b.height)) + 14 - y0; c.b = [x0, y0, w, a]; (c.gira = () => { const q = Math.min(w, 1000); c.v = vertical() && w > q ? [-q / 2, y0, q, a] : [...c.b]; c.pinta() })() }
  c.pinta();
  if (r > 1) { const m = []; for (let k = r; k; k >>= 1) m.unshift(k); vista.append(h("div", { class: "migas pill", role: "navigation", "aria-label": "Camino hasta aquí" }, m.map((k, i) => [i ? h("span", { "aria-hidden": "true" }, "›") : null, h("button", { "aria-current": k === r, onclick: () => ir(k === 1 ? "arbol/abanico" : "arbol/desde-" + k) }, k === 1 ? "Los hijos" : P[k]?.nombre || P[k]?.apellidos || "?")]))) }
  alAnio = y => {
    svg.classList.toggle("conanio", !!y); tarjetaEpoca(y, y && notaGen(y)); if (!y) { if (r > 1) { const l = bajo(r).filter(k => k !== r); epoca.replaceChildren(h("p", { class: "grande" }, "Los antepasados de " + (P[r]?.nombre || "esta persona")), h("p", {}, `Hasta donde llega el árbol: ${l.filter(k => P[k]?.nombre && !floja(k)).length} con nombre` + (l.some(k => P[k] && !P[k].nombre) ? `, ${l.filter(k => P[k] && !P[k].nombre).length} solo con apellidos` : "") + (l.some(floja) ? ` y ${l.filter(floja).length} que son solo posibles.` : ".")), h("button", { class: "enlace", onclick: () => ir("arbol/abanico") }, "Volver al árbol entero")) } arcoY.removeAttribute("d"); return }
    const q = Math.min(715, Math.max(466, rA(y))); arcoY.setAttribute("d", `M${pt(q, INI)}A${q} ${q} 0 1 1 ${pt(q, INI + TOT)}`);
    $$(".gajo[data-g]").forEach(e => { const n = nace(+e.dataset.g); e.classList.toggle("luz", !!n && y >= n - 15 && y <= n + 60) }); $$(".pista").forEach(e => e.classList.toggle("luz", Math.abs(e.dataset.a - y) <= 15))
  };
  alAnio(E.anio); const n = +x; if (n && P[n]) persona(n)
}
vista.addEventListener("keydown", e => { const g = e.target.closest?.(".gajo"); if (!g || !/^Arrow/.test(e.key)) return; const n = +g.dataset.n, k = e.key === "ArrowUp" ? 2 * n : e.key === "ArrowDown" ? n >> 1 : e.key === "ArrowRight" ? n + 1 : n - 1, t = $(`.gajo[data-n="${k}"]`); e.preventDefault(); if (t && (/Up|Down/.test(e.key) || gen(k) === gen(n))) t.focus() });

/* Árbol por generaciones: bajar es ir hacia atrás */
function generaciones() {
  pestArbol(1); vista.className = "scroll"; cam = null;
  const caja = h("div", { class: "gens" }, h("h1", {}, "Hacia atrás, generación a generación"), h("div", { class: "nov-gen" }, ultimas(3)));
  for (let g = 0; g <= maxG(); g++) {
    const ks = Object.keys(P).map(Number).filter(k => gen(k) === g), T = 2 ** g, con = ks.filter(k => P[k].nombre && !floja(k)).length, solo = ks.filter(floja).length, falta = T - ks.length, n = nace(g);
    caja.append(h("section", { class: "gen", "data-a": n || HOY }, h("div", { class: "gt" }, h("h2", {}, GEN[g] || `Hace ${g} generaciones`), h("p", {}, n && `Nacidos hacia ${n}${g > 3 ? " (cálculo)" : ""}`), g > 1 && h("p", { class: con === T ? "hecho" : "pend" }, con === T ? "Todos con nombre" : con ? `${con} de ${T} con nombre` : solo ? `${solo} nombres sin comprobar` : `Falta el nombre de los ${T}`)),
      h("div", { class: "gc" }, ks.filter(k => P[k]).map(k => h("button", { class: "pers" + (P[k].nombre ? "" : " hip") + " n-" + P[k].nivel, style: `--c:${color(k, .1)}`, onclick: () => persona(k) }, h("b", {}, P[k].nombre || "Nombre por descubrir"), h("span", {}, P[k].apellidos), g > 1 && h("small", {}, rel(k, 1)), g > 2 && SELLO[P[k].nivel] && h("small", { class: "niv" }, SELLO[P[k].nivel]))), falta > 0 && g < 8 && h("p", { class: "resto" }, `Y otros ${falta} de los que no sabemos ni los apellidos.`))))
  }
  const PI = EV.filter(e => e.tipo === "pista").sort((a, b) => b.a - a.a), sg = [...new Set(PI.map(e => siglo(e.a)))];
  caja.append(h("h1", { class: "masatras" }, "Más atrás: las pistas"), h("p", { class: "intro" }, "Personas con nuestros apellidos en los mismos pueblos. No sabemos si son familia: falta el documento que las una."), ...sg.map(z => h("section", { class: "gen", "data-a": PI.filter(e => siglo(e.a) === z).at(-1).a }, h("div", { class: "gt" }, h("h2", {}, z)), h("div", { class: "gc" }, PI.filter(e => siglo(e.a) === z).map(e => h("button", { class: "pers pis", "data-a": e.a, style: `--c:${color(e.s)}`, onclick: () => pista(e) }, h("b", {}, e.q), h("span", {}, [cuando(e), e.l && L[e.l].n].filter(Boolean).join(" · "))))))));
  vista.replaceChildren(caja); epoca.hidden = true;
  alAnio = y => { $$(".pers.luz").forEach(e => e.classList.remove("luz")); if (!y) return vista.scrollTo({ top: 0 }); const ps = $$(".pers.pis"), el = y >= 1900 && y < 2000 ? $$(".gen")[3] : y >= 2000 ? $$(".gen")[0] : ps.reduce((a, b) => Math.abs(a.dataset.a - y) <= Math.abs(b.dataset.a - y) ? a : b); el.classList.contains("pers") && el.classList.add("luz"); el.scrollIntoView({ block: "center", behavior: calma() ? "auto" : "smooth" }) }; if (E.anio) alAnio(E.anio)
}

/* ---------- Línea: de hoy hacia 1500, paso a paso ---------- */
const GRADO = { A: "Documentado", B: "Probable", C: "Posible", D: "Solo en un árbol ajeno" };
/* cómo sabemos que `n` era padre o madre del siguiente */
function union(n) {
  const p = P[n], u = p.union, g = GRADO[u?.g] && u.g, ant = P[n >> 1]?.cadena || 0, su = "ABCD".indexOf(g);
  return h("div", { class: "union c-" + (p.cadena || 0) }, h("p", { class: "gr" }, g ? [h("b", { class: "letra", "aria-hidden": "true" }, g), GRADO[g]] : NIV[p.nivel]), u?.por && h("p", {}, u.por), g && ant > su && h("p", { class: "nota" }, `Este paso está mejor probado, pero un paso anterior era ${["", "solo probable", "solo posible", "de un árbol ajeno"][ant]}, y la línea vale lo que su paso más débil.`), lista0(u?.docs).filter(k => D[k]).map(k => h("button", { class: "enlace", onclick: () => visor(k) }, D[k].t)))
}
const anioDe = n => anioTx(P[n]?.nace);
/* sin fecha propia, unos 30 años antes que su hijo */
const calculo = n => { const c = n >> 1; return c > 7 ? (anioDe(c) || calculo(c)) - 30 : nace(gen(n)) };
function linea1500(n) {
  pestArbol(2); vista.className = "scroll"; cam = null; epoca.hidden = true;
  const sube1 = k => { const l = [k]; while (sigueA(l.at(-1))) l.push(sigueA(l.at(-1))); return l }, bis = [8, 9, 10, 11, 12, 13, 14, 15].map(k => [k, sube1(k)]), mejor = [...bis].sort((a, b) => b[1].length - a[1].length)[0][0]; if (!P[n]?.nombre || reserva(n) && n > 7) n = mejor;
  const abajo = []; for (let k = n; k; k >>= 1) abajo.unshift(k); const l = [...abajo, ...sube1(n).slice(1)], fin = l.at(-1), con = l.filter(k => k > 7 && anioDe(k)), y0 = con.length ? Math.min(...con.map(anioDe)) : null, seg = l.filter(k => k > 7 && !floja(k)).length, flo = l.filter(floja).length, raya = l[3];
  const paso = (k, i) => { const p = P[k], v = k < 8, a = !v && anioDe(k), otro = i && k > 1 && P[k ^ 1]?.nombre && k > 7 ? k ^ 1 : 0; return [i > 0 && k > 7 && union(k), h("article", { class: "paso c-" + (p.cadena || 0), "data-a": a || calculo(k) || HOY, style: `--c:${color(k, .1)}` }, h("div", { class: "cu" }, v ? k === 1 && "Hoy" : a ? /quiz/i.test(p.nace) ? [h("small", {}, "quizá"), a] : /baut/i.test(p.nace) || /^\d{4}$|^\d+ \w+/.test(p.nace) ? a : ["Hacia ", a] : [h("small", {}, "quizá hacia"), calculo(k)]), h("div", {}, h("button", { class: "nm", onclick: () => persona(k) }, sello(k, 1), h("span", {}, h("b", {}, nom(k)), h("small", {}, rel(k)))), !v && !reserva(k) && [p.lugar, p.oficio].some(Boolean) && h("p", {}, [p.lugar, p.oficio].filter(Boolean).join(" · ")), otro > 0 && h("button", { class: "enlace", onclick: () => ir("arbol/linea-" + otro) }, `Seguir por ${P[k].pareja || (otro % 2 ? "su mujer" : "su marido")}, ${nom(otro)}`)))] };
  const ra = l.flatMap(k => raices(P[k].apellidos)), ap = lista0(A.apellidosAntiguos).filter(x => raices(x.ap).some(q => ra.includes(q))).sort((a, b) => b.a - a.a);
  vista.replaceChildren(h("div", { class: "l1500" }, h("h1", {}, "De hoy hacia 1500"), h("p", { class: "intro" }, "Una línea cada vez, paso a paso. Entre cada persona y la siguiente se dice cómo sabemos que eran padre o madre e hijo. Cuanto más débil es la prueba, más tenue se ve."),
    h("div", { class: "elige-l", role: "group", "aria-label": "Qué línea ver" }, bis.map(([k, s]) => h("button", { "aria-pressed": k === raya, style: `--c:${color(k)}`, onclick: () => ir("arbol/linea-" + k) }, h("b", {}, nom(k)), h("small", {}, s.length > 1 ? `${s.length - 1} ${s.length === 2 ? "generación" : "generaciones"} más` : "Sin padres conocidos")))),
    h("p", { class: "resumen-l" }, `Esta línea llega hasta ${nom(fin)}.${y0 ? ` La fecha más antigua${l.some(k => anioDe(k) === y0 && (/quiz|pista/i.test(P[k].nace) || floja(k))) ? ", solo posible," : ""} es de ${y0}: quedan unos ${y0 - INICIO} años para llegar a 1500.` : ""} `, `${seg} ${seg === 1 ? "paso confirmado, probable o contado" : "pasos confirmados, probables o contados"} por la familia${flo ? ` y ${flo} solo ${flo === 1 ? "posible" : "posibles"}` : ""}.`),
    y0 && h("div", { class: "barra-l", "aria-hidden": "true" }, h("i", { style: `width:${(HOY - y0) / (HOY - INICIO) * 100}%;background:${color(raya)}` }), h("span", {}, "Hoy"), h("span", {}, "1500")),
    h("div", { class: "pasos" }, l.map(paso), h("div", { class: "hasta" }, h("h2", {}, "Hasta aquí llega"), lista0(A.lineas).filter(x => x.para && sube(fin, x.raiz)).map(x => h("p", {}, x.para)), hueco(2 * fin))),
    ap.length > 0 && h("section", { class: "ape" }, h("h2", {}, "La historia de sus apellidos"), h("p", { class: "aviso pis" }, "Estas personas no son antepasados. Llevaban el mismo apellido en los mismos pueblos, y nada las une a la línea."), ap.map(x => h("article", { class: "momento contexto" }, h("small", {}, [x.a, x.lugar, x.ap].filter(Boolean).join(" · ")), h("b", {}, x.t), h("p", {}, x.d), D[x.f] && h("div", { class: "pies" }, h("button", { class: "enlace", onclick: () => visor(x.f) }, leer(x.f))))))));
  alAnio = y => { if (!y) return vista.scrollTo({ top: 0 }); const ps = $$(".paso"), el = ps.reduce((a, b) => Math.abs(a.dataset.a - y) <= Math.abs(b.dataset.a - y) ? a : b); ps.forEach(e => e.classList.toggle("luz", e === el)); el.scrollIntoView({ block: "center", behavior: calma() ? "auto" : "smooth" }) }; if (E.anio) alAnio(E.anio)
}

/* ---------- Personas: todas las que tienen nombre, para buscarlas o leer su vida ---------- */
let ordenP = "gen";
const frase1 = n => { const v = vidaDe(n), x = lista0(v.vida)[0] || P[n].nota || ""; return v.frase || (x.match(/^.+?[a-záéíóúñ»)\d]{3,}\.(?=\s|$)/) || [x])[0] };
const fechasP = n => [P[n].nace && !/^sin fecha/i.test(P[n].nace) && "Nació: " + P[n].nace, P[n].muere && !/^sin fecha/i.test(P[n].muere) && "Murió: " + P[n].muere].filter(Boolean);
function gruposP(o) {
  const l = Object.keys(P).map(Number).filter(n => n > 0 && P[n].nombre), ap = n => norm((P[n].apellidos || "").replace(/^(de|del) (la |los |las )?/i, "")), abc = (a, b) => ap(a).localeCompare(ap(b), "es") || a - b, g = new Map(), pon = (k, n) => g.has(k) ? g.get(k).push(n) : g.set(k, [n]);
  if (o === "ap") l.sort(abc).forEach(n => pon((ap(n)[0] || "?").toUpperCase(), n)); else if (o === "rama") { l.filter(n => n < 4).forEach(n => pon("La casa", n)); Object.keys(RAMA).forEach(r => l.filter(n => n > 3 && ramaDe(n) === r).forEach(n => pon(RN[r], n))) } else l.forEach(n => pon(GEN[gen(n)] || `Hace ${gen(n)} generaciones`, n)); return [...g]
}
function personas() {
  pestArbol(3); vista.className = "scroll"; cam = null; epoca.hidden = true; const caja = h("div", { class: "grupos-p" });
  const pinta = () => caja.replaceChildren(...gruposP(ordenP).map(([t, l]) => h("section", { class: "grupo-p" }, h("h2", {}, t, " ", h("small", {}, l.length)), h("div", { class: "lista-p" }, l.map(n => { const v = reserva(n), p = P[n]; return h("button", { class: "per-p", style: `--c:${color(n, .1)}`, onclick: () => persona(n) }, sello(n), h("span", {}, h("b", {}, nom(n)), h("small", {}, rel(n)), !v && [h("small", {}, [...fechasP(n), p.lugar].filter(Boolean).join(" · ")), frase1(n) && h("span", { class: "fr" }, frase1(n))], !v && h("small", { class: "niv" }, SELLO[p.nivel] || "Lo cuenta la familia"))) })))));
  const el = h("div", { class: "filtros", role: "group", "aria-label": "Ordenar por" }, [["gen", "Por generación"], ["rama", "Por rama"], ["ap", "Por apellido"]].map(([k, x]) => h("button", { "aria-pressed": ordenP === k, onclick: e => { ordenP = k; [...el.children].forEach(b => b.setAttribute("aria-pressed", b === e.currentTarget)); pinta() } }, x)));
  pinta(); vista.replaceChildren(h("div", { class: "personas" }, h("h1", {}, "Todas las personas"), h("p", { class: "intro" }, `${gruposP("ap").reduce((s, x) => s + x[1].length, 0)} personas con nombre. Pulsa en una para leer su vida. El PDF reúne todas las biografías.`), el, caja))
}

/* «Exportar PDF»: arriba a la derecha en la vista, en la ficha y en el documento. Lo hace papel.js */
const botonPDF = () => h("button", { class: "pdf", "aria-label": "Exportar PDF", onclick: () => window.exportaPDF?.() }, h("span", {}, "Exportar "), "PDF");

/* ---------- Ficha lateral ---------- */
let antes = null;
let PA = null; // qué enseña la ficha, para volver a pintarla
const abre = (...c) => { if (panel.hidden) antes = document.activeElement; const x = h("button", { class: "x", "aria-label": "Cerrar", onclick: cierra }, "×"); panel.replaceChildren(...[x, botonPDF(), ENL.volver(), ...c.flat()].filter(Boolean)); panel.hidden = false; panel.scrollTop = 0; document.body.classList.add("conficha"); x.focus({ preventScroll: true }) };
function cierra() { if (panel.hidden) return; panel.hidden = true; panel.classList.remove("pagina"); if (pendiente) setTimeout(() => pendiente && !leyendo() && repinta()); if (cam?.antesF) { cam.va(cam.antesF); cam.antesF = null } document.body.classList.remove("conficha", "apartado"); $$(".sel").forEach(e => e.classList.remove("sel")); antes?.isConnected && antes.focus({ preventScroll: true }) }
const filaP = (n, t) => h("button", { class: "fila", onclick: () => persona(n) }, sello(n, 1), h("span", {}, h("b", {}, nom(n)), h("small", {}, t || rel(n))));
const filaD = k => h("button", { class: "fila", onclick: () => visor(k) }, imgs(k)[0] && miniatura(imgs(k)[0]), h("span", {}, h("b", {}, D[k].t), h("small", {}, [D[k].k, D[k].a, imgs(k).length ? "Imagen original" : sinImagen(k)[1]].join(" · ")), h("small", { class: "leer" }, leer(k))));
const filaE = (e, sinMapa) => h("article", { class: "momento " + e.tipo }, h("small", {}, [cuando(e), e.l && L[e.l].n].filter(Boolean).join(" · ")), h("b", {}, e.t), h("p", {}, e.d), h("div", { class: "pies" }, e.tipo !== "familia" && h("em", {}, TIPO[e.tipo]), e.f && h("button", { class: "enlace", onclick: () => visor(e.f) }, leer(e.f)), sinMapa !== true && e.l && h("button", { class: "enlace", onclick: () => ir("lugares/" + e.l) }, "Ver en el mapa")));
const camino = n => h("div", { class: "camino" }, n > 1 && h("button", { onclick: () => persona(n >> 1) }, "↓ " + (n > 3 ? (n >> 1) % 2 ? "Hija" : "Hijo" : "Hijos")), (n < 32 || P[2 * n]) && h("button", { onclick: () => persona(2 * n) }, "↑ Padre"), (n < 32 || P[2 * n + 1]) && h("button", { onclick: () => persona(2 * n + 1) }, "↑ Madre"));
/* con la ficha abierta, el árbol se mueve o encoge para dejar a la vista a la persona y a sus antepasados; al cerrar vuelve */
function aparta(n) {
  if (!cam || movil() || !$(`.gajo[data-n="${n}"]`)) return;
  const v = cam.antesF || cam.meta || cam.v, W = innerWidth, H = cam.svg.clientHeight, k = Math.min(W / v[2], H / v[3]), ox = (W - v[2] * k) / 2, oy = (H - v[3] * k) / 2, iz = 24, de = W - panel.offsetWidth - 36, ar = 76, ab = H - 84;
  const mide = es => { const b = es.map(e => e.getBBox()), x = Math.min(...b.map(q => q.x)), y = Math.min(...b.map(q => q.y)), w = Math.max(...b.map(q => q.x + q.width)) - x, a = Math.max(...b.map(q => q.y + q.height)) - y; return { x, y, w, a, f: Math.min(1, (de - iz) / (w * k), (ab - ar) / (a * k)) } };
  const todos = $$(".gajo").filter(e => sube(+e.dataset.n, n));
  let q = mide(todos.filter(e => +e.dataset.n === n || P[e.dataset.n] || +e.dataset.n >> 1 === n)); if (q.f < .6) q = mide(todos.filter(e => +e.dataset.n >> 1 <= n));
  const K = k * q.f, sx = ox + (q.x - v[0]) * k, sy = oy + (q.y - v[1]) * k, nx = Math.max(iz, Math.min(sx, de - q.w * K)), ny = Math.max(ar, Math.min(sy, ab - q.a * K));
  const mueve = q.f < 1 || nx !== sx; document.body.classList.toggle("apartado", mueve);
  if (!mueve) { if (cam.antesF) { cam.va(cam.antesF); cam.antesF = null } return }
  cam.antesF ??= [...v]; cam.va([q.x - (nx - ox) / K, q.y - (ny - oy) / K, v[2] / q.f, v[3] / q.f])
}
function persona(n, tab) { ficha(n, tab); aparta(n) }
/* ---------- Todo lo que hay de una persona: su vida (vidas/<rama>.js) y lo que ya está en datos.js ---------- */
const vidaDe = n => ((n > 7 || conHistoria(n)) && !reserva(n) && (window.VIDAS || {})[n]) || {}, muertos = l => l.filter(n => n > 7 && P[n]?.nombre && !floja(n) && !reserva(n));
/* `otro`: habla de un hermano suyo, así que no dice dónde estaba esa persona. `ajeno`: es de alguien que solo comparte el apellido */
const evDe = n => EV.filter(e => e.p === n).sort((a, b) => a.a - b.a);
/* ---------- Quién sale en cada papel ----------
   La única función que une papeles y personas. De aquí salen la ficha, la tarjeta, el visor, los filtros y el buscador, así que las dos direcciones siempre dicen lo mismo.
   habla: trata de ella. pasa: la nombra de paso, o es de sus hijos, padres o hermanos. pista: sin demostrar; nunca cuenta como prueba. amb: solo su tierra o su época.
   Lo que no se puede deducir está escrito en `lazos`, en datos.js. */
const GRUPOS = ["habla", "pasa", "pista", "amb"], enlazable = n => (n > 7 || conHistoria(n)) && !reserva(n) && !!(P[n]?.nombre || P[n]?.apellidos);
const GRUPO_F = { habla: x => "Hablan de " + x, pasa: x => `Nombran a ${x} de paso o son de su familia cercana`, pista: () => "Pistas sin demostrar", amb: () => "De su tierra y de su época" };
const GRUPO_D = { habla: "Personas de la familia", pasa: "De paso, o por ser de su familia cercana", pista: "Pista sin demostrar: a quién podría tocar", amb: "Con quién tiene que ver" };
const GRUPO_N = { pista: "Coinciden un nombre, un apellido o un lugar. Falta el papel que lo demuestre, así que no cuentan como prueba.", amb: "Enseñan su pueblo, su oficio o aquellos años. No nombran a nadie de la familia." };
const claveDe = a => a.replace(/^originales\//, "").replace(/(_(detalle|pagina|recorte|privada))*\.\w+$/, "");
/* ¿el título lleva su nombre seguido de su apellido? «Carmen Airabella Llorente» no es Carmen Llorente, ni «José de la Fuente Gimeno» es José de la Fuente Trapote */
const seLlama = (n, t) => { const q = x => (x || "").split(/[^\p{L}]+/u).filter(y => y && !/^(de|del|la|las|los)$/.test(y)), a = q(P[n]?.apellidos).map(norm), m = q(P[n]?.nombre).map(norm), w = q(t); return m.length > 0 && w.some((x, i) => { if (norm(x) !== m[0]) return false; let j = i + 1; while (m.slice(1).includes(norm(w[j] || ""))) j++; const y = norm(w[j] || ""), z = w[j + 1] || ""; return a.includes(y) && !(y === a[0] && a[1] && /^\p{Lu}/u.test(z) && norm(z) !== a[1]) }) };
function gente(k, fs) {
  const d = D[k], o = new Map(), lejos = new Set(), pon = (n, g) => { n = +n; if (enlazable(n) && (!o.has(n) || GRUPOS.indexOf(g) < GRUPOS.indexOf(o.get(n)))) o.set(n, g) }, l = new Set(), manda = [k, ...fs.map(m => claveDe(m.src))].map(x => A.lazos?.[x]).filter(Boolean);
  const dec = k ? Object.keys(P).map(Number).filter(n => P[n].docs?.includes(k)) : [], ev = k ? EV.filter(e => e.f === k) : [], suyos = ev.filter(e => e.p && e.tipo !== "pista").map(e => e.p), mom = k ? Object.keys(window.VIDAS || {}).map(Number).filter(n => lista0(vidaDe(n).momentos).some(m => m[2] === k)) : [];
  [...dec, ...suyos, ...mom].forEach(n => l.add(n)); let tit = d?.t || "";
  fs.forEach(m => { const e = catalogo().get(m.src); if (deCasa(e)) return; const q = [...lista0(m.p), ...lista0(e?.personas || e?.p)].map(Number); if (ambDe(m)) return q.forEach(n => pon(n, "amb")); q.forEach(n => l.add(n)); if (!k) tit += " . " + [e?.titulo, ...lista0(m.marcas ?? e?.marcas).map(x => x?.que)].join(" . ") });
  if (d?.tipo === "pista") { l.forEach(n => pon(n, "pista")); ev.forEach(e => e.p && pon(e.p, "pista")); if (!o.size) ev.forEach(e => { if (e.s) { pon(e.s, "pista"); if (!e.yo) lejos.add(e.s) } }) }
  else if (d?.tipo === "contexto") l.forEach(n => pon(n, "amb"));
  else {
    /* trata de quien sale en la cronología o en el título, y de su pareja si está apuntada. Al padre que solo firma o consta en el papel de un hijo se le nombra de paso */
    const c = new Set([...l].filter(n => suyos.includes(n) || seLlama(n, tit))); [...c].forEach(n => dec.includes(n ^ 1) && seLlama(n, tit) && c.add(n ^ 1));
    const iglesia = /^(bautismo|boda)/i.test(d?.t || ""), hijos = n => [...l].some(m => m !== n && sube(m, n) === false && sube(n, m) && (iglesia || dec.includes(m) || c.has(m)));
    l.forEach(n => pon(n, c.has(n) || !hijos(n) && (dec.includes(n) || mom.includes(n) && !c.size && (iglesia || !dec.length)) ? "habla" : "pasa")); ev.forEach(e => e.p && e.tipo === "pista" && pon(e.p, "pista"))
  }
  manda.forEach(x => GRUPOS.forEach(g => lista0(x[g]).forEach(n => { o.delete(n); pon(n, g) })));
  const s = new Map([...o].sort((a, b) => GRUPOS.indexOf(a[1]) - GRUPOS.indexOf(b[1]) || a[0] - b[0])); s.lejos = lejos; return s
}
/* las dos direcciones: de cada persona a sus papeles y de cada documento a sus personas. Se rehace cuando cambian los datos */
let LAZOS = null, genteR = {}; // y de quién es cada historia
const lazos = () => { if (LAZOS) return LAZOS; const per = new Map(), doc = new Map(); fondo().forEach(o => { if (o.k) doc.set(o.k, o.lz); o.lz.forEach((g, n) => (per.get(n) || per.set(n, []).get(n)).push({ o, g })) }); per.forEach(l => l.sort((a, b) => GRUPOS.indexOf(a.g) - GRUPOS.indexOf(b.g))); return LAZOS = { per, doc } };
const papelesP = n => lazos().per.get(+n) || [], genteDe = k => lazos().doc.get(k) || new Map();
/* de un papel, de quién habla sobre todo */
const principal = m => { const l = g => [...m].filter(([n, x]) => x === g && !m.lejos?.has(n)).map(x => x[0]); return [l("habla"), l("pista"), l("pasa")].find(x => x.length) || [] };
/* documentos que la nombran, los suyos primero */
const docsP = n => { const l = papelesP(n).filter(x => x.o.k && x.g !== "amb" && !x.o.lz.lejos.has(+n)).map(x => x.o.k), s = P[n]?.docs || []; return [...s.filter(k => l.includes(k)), ...l.filter(k => !s.includes(k))] };
/* [lugar, por qué] */
const lugaresP = n => { const o = new Map(), p = P[n] || {}, pon = (l, q) => L[l] && !o.has(l) && o.set(l, q); lista0(vidaDe(n).lugares).forEach(x => pon([].concat(x)[0], [].concat(x)[1])); evDe(n).filter(e => !e.otro).forEach(e => pon(e.l, `${cuando(e)}: ${e.t}`)); const tx = norm(p.lugar || ""); if (tx) Object.keys(L).forEach(k => { const q = norm(L[k].n); if (q.length > 4 && new RegExp("(^|[^a-z])" + q.replace(/[^a-z ]/g, ".") + "([^a-z]|$)").test(tx)) pon(k, p.lugar) }); return [...o] };
const relatosP = n => [...new Set([...lista0(vidaDe(n).relatos).filter(id => A.relatos.some(q => q.id === id)), ...relatosDe(n), ...A.relatos.filter(q => q.nombra?.includes(n)).map(q => q.id)])];
/* momentos: los escritos en su vida y, de los demás años, los de la cronología */
const momentosP = n => { const v = lista0(vidaDe(n).momentos).filter(Array.isArray).map(([a, x, k]) => ({ a: anioTx(a), cu: String(a), t: x, f: D[k] ? k : null })), ya = new Set(v.map(m => m.a)); return [...v, ...evDe(n).filter(e => !ya.has(e.a))].sort((a, b) => a.a - b.a) };
const alAnioDe = y => { const f = Math.max(INICIO, y); E.rama = null; E.anio = f >= HOY ? null : f; pintaRegla(); ir("tiempo") };
const filaM = (m, extra) => h("article", { class: "momento familia" }, h("small", {}, [cuando(m), m.l && L[m.l]?.n].filter(Boolean).join(" · ")), h("b", {}, m.t), m.d && h("p", {}, m.d), h("div", { class: "pies" }, extra, m.f && h("button", { class: "enlace", onclick: () => visor(m.f) }, "Abrir el documento"), m.a > 0 && h("button", { class: "enlace", onclick: () => alAnioDe(m.a) }, `Ver ${m.a} en la cronología`)));
const filaL = (id, porque) => h("button", { class: "fila", onclick: () => ir("lugares/" + id) }, h("span", {}, h("b", {}, L[id].n), h("small", {}, L[id].z), porque && h("span", { class: "pq" }, porque)));
/* parentesco visto desde una persona del árbol: «bisabuelo Juan» */
const parentesco = (de, n) => { const d = gen(n) - gen(de), f = n % 2; return d === 1 ? f ? "madre" : "padre" : d > 5 ? `antepasad${f ? "a" : "o"} de hace ${d} generaciones` : ["", "", "abuel", "bisabuel", "tatarabuel", "trastatarabuel"][d] + (f ? "a" : "o") };
/* foto de su lugar; si no hay, el recorte de uno de sus documentos */
const imagenP = (n, ls = lugaresP(n)) => { const am = [...catalogo().values()].filter(e => ambDe(e) && !oculta(e.archivo) && !/\.pdf$/i.test(e.archivo)), suya = am.find(e => lista0(e.personas || e.p).map(Number).includes(n)); if (suya) return deFicha(suya); for (const [l] of ls) { const e = am.find(e => lugaresDe(e).includes(l)); if (e) return deFicha(e) } for (const k of docsP(n)) { const m = imgs(k).find(m => esRecorte(m) && (!m.p || [].concat(m.p).includes(n))); if (m) return m } };
const OFICIOS = { molin: "molinero", miner: "minero", zapater: "zapatero", labrador: "labrador", jornaler: "jornalero", "cine": "el cine", carreter: "carretero", panader: "panadero", peon: "peón", pellej: "pellejero", curtid: "curtidor", alcald: "alcalde" };
const oficiosP = n => { const x = norm(P[n]?.oficio || ""); return Object.keys(OFICIOS).filter(o => new RegExp("(^|[^a-z])" + o).test(x)) };
/* con quién comparte pueblo, documento, oficio o relato */
function conexiones(n) {
  const li = lugaresP(n).map(x => x[0]), di = docsP(n), re = relatosP(n), of = oficiosP(n), suyos = new Map(lista0(vidaDe(n).relacionados).filter(x => P[x[0]] && x[0] > 7 && !reserva(x[0])).map(x => [+x[0], x[1]])), comun = (a, b) => a.filter(x => b.includes(x));
  return muertos(Object.keys(P).map(Number)).filter(m => m !== n).map(m => { const r = [], l = comun(lugaresP(m).map(x => x[0]), li), d = comun(docsP(m), di), o = comun(oficiosP(m), of), q = comun(relatosP(m), re);
    d.length && r.push(["Los dos salen en", d.map(k => [D[k].t, () => visor(k)])]); l.length && r.push(["Tienen que ver con", l.map(k => [L[k].n, () => ir("lugares/" + k)])]); o.length && r.push(["Mismo oficio: " + o.map(x => OFICIOS[x]).join(", "), []]); q.length && r.push(["Comparten la historia", q.map(k => [relato(k).t, () => ir("historias/" + k)])]);
    return { m, dicho: suyos.get(m), r, peso: (suyos.has(m) ? 20 : 0) + d.length * 3 + o.length * 2 + l.length + q.length } }).filter(x => x.r.length || x.dicho).sort((a, b) => b.peso - a.peso)
}
const filaC = x => h("article", { class: "conexion" }, filaP(x.m, x.dicho || rel(x.m)), x.r.length > 0 && h("ul", {}, x.r.map(([t, l]) => h("li", {}, t, l.length > 0 && ": ", l.slice(0, 4).map(([q, f], i) => [i > 0 && ", ", h("button", { class: "enlace", onclick: f }, q)]), l.length > 4 && ` y ${l.length - 4} más`))));
/* antepasados con nombre, por generaciones */
const linea = n => { const g = {}; muertos(bajo(n).filter(k => k !== n)).forEach(k => (g[gen(k) - gen(n)] ??= []).push(k)); return Object.entries(g).map(([d, l]) => h("div", { class: "linea-f" }, h("small", {}, d === "1" ? "Sus padres" : +d > 5 ? `Hace ${d} generaciones` : "Sus " + ["", "", "abuelos", "bisabuelos", "tatarabuelos", "trastatarabuelos"][d]), h("div", { class: "enlaces" }, l.map(k => h("button", { class: "quien", onclick: () => persona(k) }, sello(k, 1), nom(k)))))) };
const mapaP = ls => { const l = ls.map(x => x[0]).filter(k => L[k].lat); return l.length > 0 && h("div", { class: "mapa-f" }, mapaRelato(l)) };

function ficha(n, tab) {
  PA = { t: "persona", n, tab }; visto("p:" + n);
  const p = P[n] || {}, r = n > 3 && ramaDe(n); $$(".gajo").forEach(e => e.classList.toggle("sel", +e.dataset.n === n));
  const viene = n < 8 && !conHistoria(n), solo = reserva(n) && !viene, v = vidaDe(n), pis = n < 8 || solo ? [] : pistasDe(n).sort((a, b) => b.a - a.a), n0 = n > 7 ? calculo(n) : nace(gen(n)), dato = (t, x) => x && h("div", {}, h("dt", {}, t), h("dd", {}, x));
  const familia = () => { const f = [P[2 * n] && filaP(2 * n, "Padre"), P[2 * n + 1] && filaP(2 * n + 1, "Madre"), n > 1 && P[n ^ 1] && filaP(n ^ 1, "Pareja"), n > 1 && filaP(n >> 1, n > 3 ? (n >> 1) % 2 ? "Hija" : "Hijo" : "Hijos")], l = solo ? [] : linea(n);
    return [f, !P[2 * n] && P[n] && h("p", { class: "nota" }, "Sus padres están por descubrir."), !viene && p.hermanos && [h("h3", {}, "Sus hermanos"), h("p", {}, p.hermanos)], lista0(v.familia).length > 0 && [h("h3", {}, "Lo que se cuenta en casa"), h("ul", { class: "dudas" }, lista0(v.familia).map(x => h("li", {}, x)))], l.length > 0 && [h("h3", {}, "Su línea"), l], n > 1 && (n < 32 || P[2 * n]) && h("button", { class: "boton", onclick: () => ir("arbol/desde-" + n) }, "Ver solo sus antepasados"), !solo && hondo(n) > 0 && h("button", { class: "enlace alalinea", onclick: () => ir("arbol/linea-" + n) }, "Ver su línea, hacia 1500")] };
  const cab = [h("div", { class: "cabeza" }, sello(n), h("div", {}, h("h2", {}, nom(n)), h("p", {}, rel(n)))), camino(n)];
  if (solo) { abre(cab, h("p", { class: "aviso n-" + p.nivel }, NIV[p.nivel]), familia(), h("p", { class: "nota" }, "No nos consta su fallecimiento, así que mostramos solo el nombre y el parentesco.")); return }
  let T;
  if (viene) { // personas vivas: nada suyo; de dónde vienen, a través de sus antepasados
    const an = muertos(bajo(n)), su = k => `su ${parentesco(n, k)} ${P[k].nombre}`, rs = [...new Map(an.flatMap(k => relatosDe(k).map(id => [id, k])).reverse())].reverse(), ls = [...new Map(an.flatMap(k => lugaresP(k).map(([l]) => [l, k])).reverse())].reverse(), mo = an.flatMap(k => evDe(k).map(e => ({ ...e, k }))).sort((a, b) => a.a - b.a), pu = [...new Set(ls.map(x => L[x[0]].n))].slice(0, 4), im = imagenP(0, ls);
    const May = x => x[0].toUpperCase() + x.slice(1);
    T = {
      "De dónde viene": () => [an.length > 0 && h("p", { class: "frase" }, `Conocemos el nombre de ${cuantas(an.length, "antepasado suyo", "antepasados suyos")}.`, pu.length > 1 && ` Sus historias pasan por ${pu.slice(0, -1).join(", ")} y ${pu.at(-1)}.`), im && lamina(im, "Un lugar de sus antepasados"), rs.length > 0 && h("h3", {}, "Las historias de los suyos"), rs.slice(0, 4).map(([id, k]) => h("button", { class: "ir-relato", onclick: () => ir("historias/" + id) }, h("small", {}, "La historia de " + su(k)), h("b", {}, relato(id).t), h("span", { "aria-hidden": "true" }, "→"))), rs.length > 4 && h("button", { class: "enlace", onclick: () => pon("Historias") }, `Ver las ${rs.length}`), an.length > 0 && h("h3", {}, "Quiénes eran"), an.slice(0, 8).map(k => filaP(k, May(parentesco(n, k)) + (vidaDe(k).frase ? ". " + vidaDe(k).frase : P[k].oficio ? ". " + P[k].oficio : "")))],
      Momentos: () => mo.length && mo.map(e => filaM(e, h("button", { class: "quien", onclick: () => persona(e.k) }, sello(e.k, 1), May(parentesco(n, e.k)) + " " + P[e.k].nombre))),
      Lugares: () => ls.length && [mapaP(ls), ls.map(([l, k]) => filaL(l, "Por " + su(k)))],
      Historias: () => rs.length && h("div", { class: "portadas" }, rs.map(([id, k]) => h("div", {}, h("p", { class: "nota" }, "La historia de " + su(k)), portada(id)))),
      Familia: familia }
  } else {
    const ls = lugaresP(n), mo = momentosP(n), rs = relatosP(n), ds = docsP(n).sort((a, b) => !!imgs(b).length - !!imgs(a).length), otras = [...new Set(pis.filter(e => D[e.f] && e.s !== n && Math.abs(gen(e.s) - gen(n)) < 3).map(e => e.s))].filter(m => papelesP(m).some(x => x.g === "pista")), im = imagenP(n, ls), cx = p.nombre ? conexiones(n) : [];
    const mientras = gen(n) < 5 && r ? EV.filter(e => e.tipo === "contexto" && !e.ajeno && e.r === r && e.a >= n0 - 25 && e.a <= n0 + 65 && (r !== "zarauza" || (sube(n, 11) ? ["gallarta", "arboleda", "reineta"] : ["trascastro", "incio", "courel", "quiroga"]).includes(e.l))).slice(0, 5) : [];
    const cuentan = ds.map(k => [k, texto(k)]).filter(([, x]) => x?.familia || x?.resumen).slice(0, 3);
    T = {
      Vida: () => [v.frase && h("p", { class: "frase" }, v.frase), p.nombre ? h("p", { class: "nivel n-" + p.nivel }, h("i", { class: "z" }), p.porDecidir ? "Nombre por decidir. Lo cuenta la familia y falta un papel que lo aclare" : p.nivelTx || NIV[p.nivel]) : hueco(n), p.testimonio && h("div", { class: "aviso testimonio" }, h("b", {}, p.testimonio[0]), h("p", {}, p.testimonio[1])), h("div", { class: "relato-f" }, ...(lista0(v.vida).length ? lista0(v.vida) : [p.nota]).filter(Boolean).flatMap((q, i, a) => [h("p", { class: "par" }, q), i === Math.min(1, a.length - 1) && im && lamina(im, nom(n))]), !lista0(v.vida).length && !p.nota && im && lamina(im, nom(n))),
        !lista0(v.vida).length && cuentan.length > 0 && [h("h3", {}, "Lo que cuentan sus papeles"), cuentan.map(([k, x]) => h("article", { class: "papel-f" }, h("p", {}, [].concat(x.resumen || x.familia)[0]), h("button", { class: "enlace", onclick: () => visor(k) }, `${D[k].t} (${D[k].a})`)))],
        !P[n] && h("p", {}, `Por las fechas, pudo nacer hacia ${n0}. Es un cálculo de 30 años por generación.`),
        P[n] && h("dl", {}, dato("Nació", p.nace), dato("Murió", p.muere), dato("Lugar", p.lugar), dato("Oficio", p.oficio), !p.nace && n0 && dato("Época", `Pudo nacer hacia ${n0} (cálculo)`)), papelesP(n).length > 0 && h("button", { class: "enlace a-papeles", onclick: () => pon("Pruebas") }, `Ver ${papelesP(n).length === 1 ? "su único papel" : `sus ${papelesP(n).length} papeles e imágenes`}`), rs.map(filaR), lista0(v.faltan).length > 0 && [h("h3", {}, "Lo que no se sabe"), h("ul", { class: "dudas" }, lista0(v.faltan).map(x => h("li", {}, x)))]],
      Momentos: () => (mo.length || mientras.length) && [mo.map(m => filaM(m)), mientras.length > 0 && [h("h3", {}, "Mientras tanto, en su tierra"), h("p", { class: "nota" }, "Pasó allí en su época. No quiere decir que lo viviera."), mientras.map(e => filaE(e))]],
      Lugares: () => ls.length && [mapaP(ls), ls.map(([l, q]) => filaL(l, q)), ambienteDe(e => lugaresDe(e).some(l => ls.some(x => x[0] === l)) || lista0(e.personas || e.p).map(Number).includes(n))],
      Historias: () => rs.length && [h("div", { class: "portadas" }, rs.map(portada)), h("button", { class: "boton", onclick: () => ir("historias/persona-" + n) }, "Todas sus historias")],
      Familia: () => familia(),
      Pruebas: () => (papelesP(n).length || p.duda || pis.length || p.posibles || p.nombre) && [p.union && h("div", { class: "union-f" }, h("h3", {}, `Por qué creemos que era ${n % 2 ? "la madre" : "el padre"} de ${nom(n >> 1)}`), union(n)),papelesDe(n), p.duda && [h("h3", {}, "Lo que no es seguro"), h("ul", { class: "dudas" }, p.duda.map(d => h("li", {}, d)))], p.nombre && A.huecos[n] && [h("h3", {}, "Qué se busca"), h("p", {}, `Buscamos ${A.huecos[n].b}. Falta ${A.huecos[n].f}.`)],
        p.posibles && [h("h3", {}, "¿Podría ser alguno de estos?"), h("p", { class: "aviso" }, "Son posibilidades. Ninguna está demostrada."), p.posibles.map(q => h("article", { class: "momento pista" }, h("b", {}, q.t), h("p", {}, q.d), q.f && h("div", { class: "pies" }, h("button", { class: "enlace", onclick: () => visor(q.f) }, leer(q.f)))))],
        pis.some(e => !D[e.f]) && h("details", { class: "pistas-f" }, h("summary", {}, `${pis.filter(e => !D[e.f]).length === 1 ? "Un apunte" : pis.filter(e => !D[e.f]).length + " apuntes"} de un índice con sus apellidos, sin demostrar`), h("p", { class: "aviso" }, "Personas con alguno de sus apellidos. No sabemos si son parientes: falta el documento que las una a la familia."), pis.filter(e => !D[e.f]).map(e => filaE(e))),
        otras.length > 0 && h("div", { class: "otras-p" }, h("h3", {}, "Más pistas con sus apellidos"), h("p", { class: "nota" }, "Están en la ficha de quien podrían tocar."), otras.map(m => filaP(m, cuantas(papelesP(m).filter(x => x.g === "pista").length, "pista sin demostrar", "pistas sin demostrar"))))],
      Conexiones: () => cx.length && [h("p", { class: "nota" }, "Con quién se cruza en el árbol y por qué. Toca un nombre para saltar a esa persona."), cx.slice(0, 12).map(filaC), cx.length > 12 && h("details", {}, h("summary", {}, `Y otras ${cx.length - 12} personas`), cx.slice(12).map(filaC))]
    }
  }
  const lleno = Object.keys(T).filter(t => { const x = T[t](); return x && [].concat(x).flat(9).some(y => y) }), cu = h("div", { role: "tabpanel", tabindex: -1 }), tb = h("div", { class: "tabs", role: "tablist", "aria-label": "Apartados de la ficha" });
  const pon = t => { PA.tab = t; [...tb.children].forEach(b => { const si = b.dataset.t === t; b.setAttribute("aria-selected", si); b.tabIndex = si ? 0 : -1 }); cu.className = "hoja-f f-" + norm(t).replace(/ /g, "-"); cu.replaceChildren(...[].concat(T[t]()).flat(9).filter(Boolean)); if (P[n]) ENL.en(cu, ENL.contexto({ yo: "p:" + n, r, ps: viene ? [] : [n, ...lista0(v.relacionados).map(x => +x[0]).filter(m => !floja(m))], docs: viene ? [] : docsP(n), todo: [...lista0(v.vida), p.nota, p.hermanos, ...lista0(p.duda), ...lista0(v.familia)].filter(Boolean) })); if (t === lleno[0] && !reserva(n) && P[n]?.nombre) cu.append(...[ENL.donde("p:" + n)].filter(Boolean)); if (panel.scrollTop > tb.offsetTop) panel.scrollTop = 0 };
  lleno.forEach(t => tb.append(h("button", { role: "tab", "data-t": t, onclick: () => pon(t) }, t)));
  tb.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const l = [...tb.children], b = l[(l.indexOf(document.activeElement) + d + l.length) % l.length]; e.preventDefault(); pon(b.dataset.t); b.focus() };
  const pag = panel.classList.contains("pagina") && !panel.hidden, amp = h("button", { class: "amplia", onclick: () => { const g = panel.classList.toggle("pagina"); amp.textContent = g ? "Reducir" : "Ampliar"; amp.setAttribute("aria-pressed", g); panel.scrollTop = 0 }, "aria-pressed": pag }, pag ? "Reducir" : "Ampliar");
  abre(amp, cab, tb, cu, viene ? h("p", { class: "nota viva" }, p.fallecida || "De las personas vivas guardamos solo el nombre y el parentesco.") : n === 6 && h("p", { class: "nota viva" }, "De Antonio solo contamos su carrera y lo que ha publicado.")); pon(lleno.includes(tab) ? tab : lleno[0])
}
function pista(e) {
  PA = { t: "evento", a: e.a, e: e.t };
  const d = e.f && D[e.f]; abre(h("div", { class: "cabeza" }, h("div", {}, h("p", {}, [cuando(e), e.l && L[e.l].n].filter(Boolean).join(" · ")), h("h2", {}, e.q || e.t))),
    e.tipo === "pista" && h("p", { class: "aviso pis" }, "Pista. Coinciden el apellido o el lugar, pero no está demostrado que sea de la familia."), e.tipo === "contexto" && h("p", { class: "aviso" }, "Historia del lugar. No habla de la familia."), h("p", {}, e.d),
    e.s && [h("h3", {}, "A qué parte del árbol podría tocar"), filaP(e.s)], d ? [h("h3", {}, "De dónde sale"), filaD(e.f)] : h("p", { class: "nota" }, e.tipo === "familia" ? "Lo cuenta la familia. No hay documento." : "Leído en el índice de FamilySearch; aún no tenemos el enlace a la página."), e.l && h("button", { class: "boton", onclick: () => ir("lugares/" + e.l) }, "Ver en el mapa")); ENL.en(panel, ENL.contexto({ ps: e.tipo === "familia" && e.p ? [e.p] : [], sinGente: e.tipo === "pista", r: e.r }))
}

/* ---------- Filtros por rama ---------- */
const filtros = (f, extra) => h("div", { class: "filtros" }, h("button", { "aria-pressed": !E.rama, onclick: () => { E.rama = null; f() } }, "Todas las ramas"), Object.keys(RAMA).map(r => h("button", { "aria-pressed": E.rama === r, onclick: () => { E.rama = E.rama === r ? null : r; f() } }, bolas(r), RN[r])), extra);
const irA = el => { $$(".cerca").forEach(e => e.classList.remove("cerca")); if (!el) return; el.classList.add("cerca"); el.scrollIntoView({ block: "center", behavior: calma() ? "auto" : "smooth" }) };
const masCerca = (l, y) => l.length ? l.reduce((a, b) => Math.abs(a.dataset.a - y) <= Math.abs(b.dataset.a - y) ? a : b) : null;

/* ---------- Documentos ---------- */
const orden = Object.keys(D).sort((a, b) => (anioDoc(a) || 9999) - (anioDoc(b) || 9999));
let lista = orden;
const TEXTOS_DE = { aguilar: ["jaen"], zarauza: ["lugo", "airabella"], marcos: ["zamora"], fuente: ["valladolid"] };
const texto = k => { const x = (window.TEXTOS || {})[k]; return x && (x.resumen || x.historia) ? x : null };
const leer = k => texto(k) ? "Leer la historia completa" : "Abrir el documento";
/* ---------- Imágenes originales ----------
   Las guarda cada rama en originales/<rama>/ y las declara en `imagenes`, en textos/<rama>.js.
   Aquí solo se muestran: el recuadro se pinta por encima y el archivo no se toca. */
/* Catálogo de la biblioteca: originales/<rama>/catalogo.js, una ficha por archivo. Si un archivo sale dos veces, vale la última */
const ARCH = /^originales\/[^:]+\.(jpe?g|png|webp|pdf)$/i, HN = { antiguos: "Antepasados antiguos", jaen: "Aguilar y Galiano", lugo: "Zarauza", airabella: "Airabella", zamora: "Marcos y Piriz", valladolid: "De la Fuente y García", aportados: "Copias de la familia" };
const AMB = { lugar: "Así era el lugar", oficio: "Así era el oficio", epoca: "Así era la época", momento: "Así fue aquel momento" }, recorteDe = a => /_(detalle|recorte)/i.test(a);
let catN = -1, cat = new Map(), catDoc = {};
function catalogo() {
  const l = Object.entries(window.BIBLIOTECA || {}).flatMap(([i, x]) => lista0(x).map(e => [i, typeof e === "string" ? { archivo: e } : e])); if (l.length === catN) return cat;
  catN = l.length; cat = new Map(); catDoc = {}; l.forEach(([i, e]) => { if (ARCH.test(e.archivo || "") && !e.archivo.includes("..")) cat.set(e.archivo, { hilo: i, ...(i === "aportados" ? delNombre(e.archivo) : {}), ...e }) });
  cat.forEach(e => D[e.doc] && (catDoc[e.doc] ??= []).push(e)); return cat
}
/* copias de la familia: 1969_valladolid_esquela-de-jose_el-norte-de-castilla.jpg. Ver LEEME.md */
function delNombre(a) {
  const q = a.split("/").pop().replace(/\.\w+$/, "").split("_").filter(Boolean), o = {}, frase = x => { x = x.replace(/-/g, " ").trim(); return x && x[0].toUpperCase() + x.slice(1) };
  const resto = q.filter(x => { if (/^\d{4}(-\d\d){0,2}$/.test(x) && !o.fecha) return void (o.fecha = x.split("-").reverse().map((n, i, l) => l.length === 3 && i === 1 ? ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"][n - 1] : +n || n).join(" ")); if (HN[x]) return void (o.hilo = x); if (D[x]) return void (o.doc = x); if (/^(privada|pagina|recorte|detalle|p?\d{1,2})$/i.test(x)) { if (/privada/i.test(x)) o.privada = true; return } return true });
  if (resto[0]) o.titulo = frase(resto[0]); if (resto[1]) o.origen = frase(resto[1]); return o
}
/* las páginas enteras privadas (esquelas, con familiares que pueden vivir) se guardan pero no se enseñan: solo su recorte */
const oculta = (a, k) => { const e = catalogo().get(a), d = D[k || e?.doc]; return !recorteDe(a) && !!(e?.privada || d?.k === "Esquela" || /esquela|necrologica/i.test(norm(a + " " + (e?.titulo || "")))) };
/* lo que es de los abuelos, los padres o los hijos no sale en la biblioteca ni en el buscador. Antonio tiene su propia historia */
const deCasa = e => lista0(e?.personas).some(n => n < 8 && n !== 6);
/* las de ambiente enseñan cómo era un lugar o un oficio: no son prueba de nadie */
const ambDe = m => { const e = catalogo().get(m.src || m.archivo) || {}, v = m.ambiente ?? e.ambiente ?? esFoto(m), x = [m.rotulo, m.pie, e.rotulo, e.pie, e.titulo].join(" ").match(/así era (el lugar|el oficio|la época)|así fue aquel momento/i); return AMB[v] || (x ? x[0][0].toUpperCase() + x[0].slice(1).toLowerCase() : v ? AMB.lugar : null) };
/* fotografías históricas: tema «foto» en el catálogo */
const esFoto = m => (m.tema || catalogo().get(m.src || m.archivo)?.tema) === "foto", sinRotulo = x => (x || "").replace(/^\s*[«"]?(así era (el lugar|el oficio|la época)|así fue aquel momento)[»"]?\s*[.:·,–-]*\s*/i, "");
const lugaresDe = e => lista0(e.lugar).map(x => L[x] ? x : Object.keys(L).find(k => norm(L[k].n) === norm(String(x))) || x);
/* dónde, cuándo, quién la hizo, qué archivo la guarda y con qué licencia */
const creditos = m => { const e = { ...catalogo().get(m.src), ...m }, ya = norm(m.pie || ""), li = [...lugaresDe(e).map(x => L[x]?.n || x), e.fecha].filter(x => x && !ya.includes(norm(String(x)))); return [li.join(", "), e.autor ? "Foto: " + e.autor : "Autor no indicado", e.origen, e.licencia].filter(Boolean).join(" · ") };
const deFicha = e => ({ src: e.archivo, pie: e.tema === "foto" ? sinRotulo(e.pie || e.titulo) : [e.titulo, e.fecha].filter(Boolean).join(", "), p: e.personas, ambiente: e.ambiente });
const validas = (x, k) => { const l = [].concat(x || []).filter(m => /^originales\/[^:]+\.(jpe?g|png|webp)$/i.test(m?.src || "") && !oculta(m.src, k)); return [...l.filter(esRecorte), ...l.filter(m => !esRecorte(m))] };
const todasDe = k => { const a = lista0((window.TEXTOS || {})[k]?.imagenes), s = new Set(a.map(m => m.src)); catalogo(); return [...a, ...(catDoc[k] || []).filter(e => !s.has(e.archivo)).map(deFicha)].filter(m => ARCH.test(m?.src || "")) };
const imgs = k => validas(todasDe(k), k).filter(m => !ambDe(m)), copias = k => todasDe(k).filter(m => !ambDe(m));
const esRecorte = m => !!(m.lee || m.prueba) || recorteDe(m.src);
/* por qué un documento no tiene imagen: [clase, frase corta, explicación]. «falta» es que aún puede llegar */
function sinImagen(k) {
  const d = D[k], x = (window.TEXTOS || {})[k]?.sinimagen, fs = /familysearch\.org/.test(d.u || "");
  if (copias(k).length) return ["si", "Guardado, sin enseñar entero", "La página completa está guardada en la biblioteca, pero aquí no se enseña porque puede nombrar a personas vivas."];
  if (x) return ["no", "No se puede copiar", x];
  if (d.v) return ["no", "Es un vídeo", "Es un vídeo. Se ve aquí mismo, pero hace falta internet."];
  if (d.lee === "sin") return ["no", "Aún sin leer", "Todavía no se ha leído, así que no hay nada que enseñar."];
  if (d.lee === "indice") return ["no", "Solo se ha visto el índice", "Solo se ha visto el índice, no la página original."];
  if (fs) return ["no", "Está en FamilySearch", "Está en FamilySearch. Solo se guarda si su visor deja descargar esa imagen. Contamos lo que se leyó."];
  if (d.lee === "estudio") return ["no", "Es un estudio con derechos", "Es un estudio con derechos de autor. Lo contamos con nuestras palabras, sin copiar sus páginas. Si la familia guarda su propia copia, se verá aquí."];
  if (d.lee === "web") return d.k === "Esquela" || d.k === "Prensa" ? ["no", "Es prensa actual con derechos", "Es de un periódico actual y tiene derechos de autor. Contamos lo que dice, sin copiarla. Si la familia guarda su propia copia, se verá aquí."] : ["no", "Es una página web", "Es una página web, no un papel antiguo. Contamos lo que dice con nuestras palabras. Si la familia guarda su propia copia, se verá aquí."];
  return ["falta", "Imagen por guardar", "La imagen original se puede guardar aquí, pero todavía no está."];
}
const conImagen = l => l.filter(k => copias(k).length).length, porGuardar = l => l.filter(k => !copias(k).length && sinImagen(k)[0] === "falta").length;
const marcaDe = m => Array.isArray(m.marca) && m.marca.length === 4 && m.marca.every(v => typeof v === "number" && isFinite(v)) ? h("i", { class: "recuadro", "aria-hidden": "true", style: ["left", "top", "width", "height"].map((q, i) => `${q}:${m.marca[i]}%`).join(";") }) : null;
/* en qué fijarse: `marcas: [{ en: [x, y, ancho, alto] en %, tipo: "nombre" | "dato", que }]`. Se pintan encima; el archivo no se toca */
const caja4 = x => Array.isArray(x) && x.length === 4 && x.every(v => typeof v === "number" && isFinite(v));
const marcasDe = m => lista0(m.marcas ?? catalogo().get(m.src)?.marcas).filter(x => caja4(x?.en)).map(x => h("i", { class: x.tipo === "dato" ? "m-dato" : "m-nombre", "data-que": x.que || null, style: ["left", "top", "width", "height"].map((q, i) => `${q}:${x.en[i]}%`).join(";") }));
const conMarcas = m => marcasDe(m).length > 0 || !!marcaDe(m);
/* en una página entera, el resto se atenúa un poco para que se vea dónde mirar */
const velo = m => { const l = lista0(m.marcas ?? catalogo().get(m.src)?.marcas).filter(x => caja4(x?.en)); if (!l.length || recorteDe(m.src) || esFoto(m)) return null; const R = l.map(({ en: [x, y, w, a] }) => [Math.max(0, x - .5), Math.max(0, y - .35), Math.min(100, x + w + .5), Math.min(100, y + a + .35)]), cor = (i, j) => [...new Set([0, 100, ...R.flatMap(r => [r[i], r[j]])])].sort((a, b) => a - b), X = cor(0, 2), Y = cor(1, 3), g = s("svg", { class: "velo", viewBox: "0 0 100 100", preserveAspectRatio: "none", "aria-hidden": "true" });
  /* todo menos los huecos de las marcas, en un solo trazo */
  let d = ""; for (let b = 0; b < Y.length - 1; b++) for (let a = 0; a < X.length - 1; a++) { const x = (X[a] + X[a + 1]) / 2, y = (Y[b] + Y[b + 1]) / 2; if (!R.some(r => x > r[0] && x < r[2] && y > r[1] && y < r[3])) d += `M${X[a]} ${Y[b]}H${X[a + 1]}V${Y[b + 1]}H${X[a]}Z` } s("path", { d }, g); return g };
/* un solo botón para todas: quien quiere el original limpio lo quiere en todas partes */
const txMarcas = () => document.body.classList.contains("sinmarcas") ? "Poner marcas" : "Quitar marcas";
const quitaMarcas = () => { document.body.classList.toggle("sinmarcas"); ENL.esconde(); $$(".qm").forEach(b => b.textContent = txMarcas()) };
const botonMarcas = m => conMarcas(m) && h("button", { class: "qm", onclick: quitaMarcas }, txMarcas());
/* el letrero de cada marca, al pasar o al tocar. En la ficha ampliada también */
document.addEventListener("pointerover", e => { const i = e.target.closest?.("[data-que]"); if (i && e.pointerType !== "touch") ENL.junto(i, "tarjeta-e corta", i.dataset.que) });
document.addEventListener("pointerout", e => { if (e.target.closest?.("[data-que]") && e.pointerType !== "touch") ENL.esconde() });
document.addEventListener("click", e => { const i = e.target.closest?.("[data-que]"); if (!i || !matchMedia("(hover:none)").matches) return; e.preventDefault(); e.stopPropagation(); ENL.junto(i, "tarjeta-e corta", i.dataset.que) }, true);
const fallo = e => { const c = e.target.closest(".marco,.mini-img"); c && c.classList.add("rota") };
/* imagen con su recuadro. Las apaisadas ocupan todo el ancho; las altas se limitan para que quepan */
const marco = (m, t) => h("button", { class: "marco", "aria-label": "Ampliar la imagen: " + (m.pie || t), onclick: () => amplia(m, t) }, h("span", { class: "hoja" }, h("img", { src: m.src, alt: m.pie || t, onload: e => { const i = e.target, c = i.closest(".marco"), q = i.naturalWidth / i.naturalHeight; c.classList.toggle("ancha", q > 1.2); c.classList.toggle("tira", q > 6); if (marcaDe(m)) c.scrollLeft = m.marca[0] / 100 * i.clientWidth - 12 }, onerror: fallo }), velo(m), marcaDe(m), marcasDe(m)), h("span", { class: "ver" }, "Ampliar"));
/* miniatura: centrada en el recuadro; si el recorte es una tira fina, el hueco es más bajo */
const miniatura = m => h("span", { class: "mini-img" }, h("img", { src: m.src, alt: "", loading: "lazy", style: marcaDe(m) ? `object-position:${Math.min(100, m.marca[0] + m.marca[2] / 2)}% ${Math.min(100, m.marca[1] + m.marca[3] / 2)}%` : null, onload: e => e.target.classList.toggle("tira", e.target.naturalWidth > e.target.naturalHeight * 2.4), onerror: fallo }));
const loQueDice = m => [m.lee && h("div", { class: "dice" }, h("small", {}, "Lo que pone"), h("q", {}, m.lee)), !m.lee && catalogo().get(m.src)?.texto && h("div", { class: "dice" }, h("small", {}, "Transcripción"), h("p", {}, catalogo().get(m.src).texto)), m.prueba && h("div", { class: "dice" }, h("small", {}, "Lo que demuestra"), h("p", {}, m.prueba))];
/* una fotografía nunca se enseña más grande de lo que es, ni recortada, ni con filtros */
const foto = (m, t) => h("figure", { class: "lamina foto" }, h("button", { class: "marco", "aria-label": "Ampliar la fotografía: " + (sinRotulo(m.pie) || t), onclick: () => amplia({ ...m, pie: [ambDe(m), sinRotulo(m.pie)].filter(Boolean).join(". ") }, t) }, h("span", { class: "hoja" }, h("img", { src: m.src, alt: sinRotulo(m.pie) || t, onload: e => { const i = e.target, f = i.closest(".foto"); f.style.setProperty("--w", i.naturalWidth + "px"); f.style.setProperty("--q", i.naturalWidth / i.naturalHeight) }, onerror: fallo }), marcasDe(m).map(i => (i.dataset.que && i.append(h("b", {}, i.dataset.que)), i.removeAttribute("data-que"), i.classList.add("m-foto"), parseFloat(i.style.top) + parseFloat(i.style.height) > 86 && i.classList.add("alto"), parseFloat(i.style.left) + parseFloat(i.style.width) > 90 && i.classList.add("dcha"), i)))),
  h("figcaption", {}, h("p", { class: "rotulo" }, ambDe(m) || AMB.lugar, h("small", {}, "No es una foto de la familia")), m.pie && h("p", { class: "pie" }, sinRotulo(m.pie)), botonMarcas(m), h("p", { class: "credito" }, creditos(m))));
const lamina = (m, t) => esFoto(m) ? foto(m, t) : h("figure", { class: "lamina" + (esRecorte(m) ? " recorte" : "") }, marco(m, t), h("figcaption", {}, botonMarcas(m), ambDe(m) && h("p", { class: "ambiente" }, ambDe(m), h("small", {}, "No es una prueba sobre la familia")), m.pie && h("p", { class: "pie" }, m.pie), loQueDice(m)));
/* «Las pruebas» de una persona. Si una imagen lleva `p: [números]`, solo sale en esas personas */
const pruebaDe = (k, n) => { const d = D[k], l = imgs(k).filter(m => !m.p || [].concat(m.p).includes(n)), re = l.filter(esRecorte), ver = re.length ? re : l.slice(0, 1), tit = h("button", { class: "enlace", onclick: () => visor(k) }, [d.t, d.a].join(" · "));
  return ver.length ? ver.map((m, i) => h("article", { class: "prueba" }, h("p", { class: "que" }, m.prueba || m.pie || d.t), marco(m, d.t), botonMarcas(m), m.lee && h("p", { class: "lee-aqui" }, "Pone: ", h("q", {}, m.lee)), d.tipo === "pista" && h("em", {}, TIPO.pista), i === ver.length - 1 && [texto(k)?.resumen && h("p", { class: "resu" }, texto(k).resumen), tit]))
    : h("article", { class: "prueba sin" }, h("p", { class: "que" }, texto(k)?.resumen || d.d), h("small", {}, sinImagen(k)[2]), tit) };

/* lo mismo para una imagen suelta de la biblioteca */
const pruebaPz = o => { const m = o.im[0], tit = h("button", { class: "enlace", onclick: () => pieza(o) }, [o.t, o.ca].filter(Boolean).join(" · ")); return m ? h("article", { class: "prueba" }, h("p", { class: "que" }, m.prueba || o.t), marco(m, o.t), botonMarcas(m), m.lee && h("p", { class: "lee-aqui" }, "Pone: ", h("q", {}, m.lee)), tit) : h("article", { class: "prueba sin" }, h("p", { class: "que" }, o.t), h("small", {}, "Está guardada, pero no se enseña entera."), tit) };
const filaO = o => o.k ? filaD(o.k) : h("button", { class: "fila", onclick: () => pieza(o) }, o.im[0] && miniatura(o.im[0]), h("span", {}, h("b", {}, o.t), h("small", {}, [o.clase, o.ca].filter(Boolean).join(" · ")), h("small", { class: "leer" }, "Ver la imagen")));
/* todos los papeles e imágenes de una persona, por grupos */
function papelesDe(n) {
  const l = papelesP(n), x = P[n]?.nombre || "esta persona", de = g => l.filter(q => q.g === g), t = de("habla").length + de("pasa").length; if (!l.length) return h("p", {}, `Ningún documento ${n % 2 ? "la" : "lo"} nombra todavía: lo que sabemos lo cuenta la familia o sale del orden de los apellidos.`);
  const cu = { habla: a => `${a} ${a > 1 ? "hablan" : "habla"} de ${x}`, pasa: a => `${a} de paso o de su familia cercana`, pista: a => cuantas(a, "pista sin demostrar", "pistas sin demostrar"), amb: a => `${a} de su tierra y de su época` };
  return [h("div", { class: "cuenta-l" }, h("p", {}, h("b", {}, cuantas(l.length, "papel o imagen", "papeles e imágenes")), ". ", GRUPOS.map(g => de(g).length && cu[g](de(g).length)).filter(Boolean).join(", ") + "."), h("button", { class: "boton", onclick: () => { B = { ...VACIO(), p: n }; ir("documentos/galeria") } }, l.length === 1 ? "Verlo en la biblioteca" : "Verlos en la biblioteca")), !t && h("p", {}, `Ningún papel seguro ${n % 2 ? "la" : "lo"} nombra todavía.`),
    GRUPOS.map(g => { const q = de(g).sort((a, b) => !!b.o.im.length - !!a.o.im.length); if (!q.length) return null; const cab = [GRUPO_F[g](x), h("small", {}, q.length)], filas = q.map(({ o }) => h("div", { "data-o": o.id }, g === "amb" || o.lz.lejos.has(n) ? filaO(o) : o.k ? pruebaDe(o.k, n) : pruebaPz(o))), nota = GRUPO_N[g] && h("p", { class: g === "pista" ? "aviso pis" : "nota" }, GRUPO_N[g]);
      return g === "amb" ? h("details", { class: "grupo-l", "data-g": g }, h("summary", {}, ...cab), nota, filas) : h("section", { class: "grupo-l", "data-g": g }, h("h3", {}, ...cab), nota, filas) })]
}

/* los nombres de un papel, como botones que abren su ficha. En la tarjeta van fuera del botón del documento */
const nombre1 = (n, f) => h("button", { class: "quien", "data-p": n, onclick: () => { f?.(); persona(n) } }, sello(n, 1), nom(n));
const genteV = (m, f) => GRUPOS.map(g => { const l = [...m].filter(x => x[1] === g); return l.length > 0 && h("section", { class: "gente-v", "data-g": g }, h("h3", {}, GRUPO_D[g]), g === "amb" && h("p", { class: "nota" }, "No habla de ellos: enseña su tierra, su oficio o su época."), h("div", { class: "enlaces" }, l.map(x => nombre1(x[0], f)))) });
const conGente = (m, b) => { const l = [...m], c = h("div", { class: "gente-c" }), rot = { pasa: "De paso", pista: "Pista", amb: "Tiene que ver con" }, pon = todo => { const v = todo || l.length < 5 ? l : l.slice(0, 3); c.replaceChildren(...GRUPOS.flatMap(g => { const q = v.filter(x => x[1] === g); return q.length ? [h("span", { class: "g-" + g }, rot[g] && h("i", {}, rot[g] + ": "), q.map(([n]) => h("button", { "data-p": n, onclick: () => persona(n) }, nom(n))))] : [] }), ...(v.length < l.length ? [h("button", { class: "mas", onclick: e => { e.stopPropagation(); pon(1); c.querySelectorAll("[data-p]")[3]?.focus() } }, `y ${l.length - v.length} más`)] : [])) }; pon(); return h("div", { class: "con-g" }, b, l.length > 0 && c) };
const carta = k => { const d = D[k], m = imgs(k)[0]; return h("button", { class: "carta k-" + d.tipo + (m ? " conimg" : " sinimg s-" + sinImagen(k)[0]) + (d.v ? " v" : ""), "data-a": anioDoc(k) || null, style: `--c:${color(RAMA[d.r])}`, onclick: () => visor(k) }, nuevo("d:" + k) && h("i", { class: "punto", "data-nv": "d:" + k }), m && miniatura(m), h("em", {}, d.k), h("strong", {}, d.t), h("span", { class: "ca" }, d.a), h("span", {}, d.o), h("span", { class: "lee" }, m ? (copias(k).length > 1 ? `Guardado: ${copias(k).length} imágenes` : "Imagen guardada") : sinImagen(k)[1])) };
const cuentaImg = l => { const c = conImagen(l), g = porGuardar(l), n = l.length - c - g; return [c ? `${c} ${c > 1 ? "están guardados" : "está guardado"} aquí.` : "Ninguno está guardado todavía.", g && `${g} ${g > 1 ? "están" : "está"} por guardar.`, n && `${n} no se ${n > 1 ? "pueden" : "puede"} copiar o ${n > 1 ? "están" : "está"} sin leer.`].filter(Boolean).join(" ") };
/* ---------- Biblioteca ---------- */
const TEMAS = { familia: "La familia", cines: "Los cines", guerra: "La guerra", pajarillo: "El Pajarillo", minas: "Las minas", pueblo: "Los pueblos" }, TEMA_REL = { juan_guerra: "guerra", pajarillo: "pajarillo", cines: "cines", oceano: "minas" };
const temaN = x => TEMAS[x] || x[0].toUpperCase() + x.slice(1);
const hiloDe = k => HILOS.find(i => docsDe(i).includes(k)), cuantas = (n, a, b) => n + " " + (n === 1 ? a : b), anioTx = x => +(String(x || "").match(/\d{4}/) || [0])[0];
/* todo lo que hay: los documentos del árbol y las piezas sueltas del catálogo o de los relatos. `n`, imágenes que son prueba; `na`, de ambiente */
function fondo() {
  const RE = A.relatos.map(q => { const x = relato(q.id), im = lista0((window.RELATOS || {})[q.id]?.capitulos).flatMap(c => lista0(c.imagenes)); return { id: q.id, docs: x.docs, src: im.map(m => m?.src), im } }), vistos = new Set();
  const rels = (k, as, te, suyo) => RE.filter(x => k && x.docs.includes(k) || as.some(a => x.src.includes(a)) || te.some(y => TEMA_REL[x.id] === y) || suyo.includes(x.id)).map(x => x.id);
  const hace = (id, k, fs, extra) => { const as = fs.map(m => m.src), ca = as.map(a => catalogo().get(a)).filter(Boolean), e = ca[0] || {}, d = D[k]; as.forEach(a => vistos.add(a)); let te = [...new Set(ca.map(q => q.tema).filter(x => x && x !== "foto"))]; const re = rels(k, as, te, ca.map(q => q.relato).filter(Boolean)); if (!te.length) te = [...new Set(re.map(x => TEMA_REL[x]).filter(Boolean))]; if (!te.length) te = [d?.tipo === "contexto" || fs.some(ambDe) ? "pueblo" : "familia"];
    const am = fs.filter(ambDe), o = { id, k, fs, im: validas(fs, k), t: d?.t || sinRotulo(e.titulo).replace(/\s*\((detalle|página( entera| completa)?)\)$/, "") || fs[0]?.pie || "Sin título", ca: d?.a || e.fecha || "", o: d?.o || e.origen || "", clase: d?.k || (am.length ? ambDe(am[0]) : "Imagen"), foto: fs.some(esFoto), hilo: k ? hiloDe(k) : HILOS.includes(e.hilo) ? e.hilo : as[0].split("/")[1], aporta: as.some(a => a.includes("/aportados/")), te, re, lz: gente(k, fs), n: fs.length - am.length, na: am.length, amb: !k && am.length > 0 && ambDe(am[0]), ...extra }; o.ps = [...o.lz.keys()];
    o.a = anioTx(o.ca); o.tx = norm([o.t, o.ca, o.o, o.clase, d?.d, ...(d?.g || []).flat(), ...(k ? [texto(k)?.resumen, ...[].concat(texto(k)?.historia || [])] : []), ...ca.filter(q => !oculta(q.archivo)).map(q => q.texto), ...fs.filter(m => !oculta(m.src, k)).flatMap(m => [m.pie, m.lee]), ...te.map(temaN), o.foto && "fotografía foto", ...ca.flatMap(q => [q.autor, ...lugaresDe(q).map(x => L[x]?.n || x)]), HN[o.hilo], ...o.ps.map(nom)].filter(Boolean).join(" ")); return o };
  const l = orden.map(k => hace(k, k, todasDe(k))), g = {}; catalogo().forEach(e => { if (!vistos.has(e.archivo) && !deCasa(e)) (g[[e.hilo, e.doc || claveDe(e.archivo), e.fecha].join("|")] ??= []).push(deFicha(e)) });
  Object.entries(g).forEach(([id, fs]) => l.push(hace(id, null, fs))); RE.forEach(x => x.im.forEach(m => { if (ARCH.test(m?.src || "") && !vistos.has(m.src)) l.push(hace(m.src, null, [m])) })); return l.sort((a, b) => (a.a || 9999) - (b.a || 9999))
}
const abreP = o => o.k ? visor(o.k) : pieza(o);
const tarjeta = o => { const m = o.im[0]; return conGente(o.lz, o.k ? carta(o.k) : h("button", { class: "carta" + (m ? " conimg" : " sinimg") + (o.amb ? " amb" : ""), "data-a": o.a || null, style: `--c:${color(RAIZ[o.hilo] || 1)}`, onclick: () => abreP(o) }, m && miniatura(m), h("em", {}, o.clase), h("strong", {}, o.t), o.ca && h("span", { class: "ca" }, o.ca), h("span", {}, o.o), h("span", { class: "lee" }, !m ? "Guardado" : o.fs.length > 1 ? `Guardado: ${o.fs.length} imágenes` : "Imagen guardada"))) };
const VACIO = () => ({ q: "", p: "", te: "", hilo: "", si: "", o: "", cl: "", re: "" }); let B = VACIO();
const filtraB = l => { const q = norm(B.q).split(/\s+/).filter(Boolean); return l.filter(o => q.every(x => o.tx.includes(x)) && (!B.p || o.ps.includes(+B.p)) && (!B.te || o.te.includes(B.te)) && (!B.hilo || (B.hilo === "aportados" ? o.aporta : o.hilo === B.hilo)) && (!B.si || (o.a ? siglo(o.a) : "Sin año") === B.si) && (!B.o || o.o === B.o) && (!B.re || o.re.includes(B.re)) && (!B.cl || (B.cl === "amb" ? o.na > 0 : B.cl === "foto" ? o.foto : B.cl === "falta" ? !o.fs.length : D[o.k]?.tipo === B.cl))) };
/* en el selector están todas las personas; de las que viven no se guardan papeles */
const sinPapeles = n => n < 8 && !P[n]?.fallecida ? `De ${nom(n)} no hay documentos aquí: de las personas vivas solo se enseñan el nombre y el parentesco.` : `De ${nom(n)} no hay ningún documento aquí todavía.`;
function documentos(m) {
  const T = ["", "galeria", "indice"], j = Math.max(0, T.indexOf(m || "")); if (E.rama) { B = VACIO(); B.hilo = TEXTOS_DE[E.rama].length > 1 ? "" : TEXTOS_DE[E.rama][0]; E.rama = null }
  pestanas(["Portada", "Galería", "Índice"], j, i => { if (i !== j) ir(i ? "documentos/" + T[i] : "documentos") }); const todo = fondo(); if (!j) return portadaB(todo);
  const base = j === 1 ? todo.filter(o => o.fs.length) : todo, res = h("div", {}), cu = h("p", { class: "intro", role: "status" }), ops = (f, n = x => x, de = base) => [...new Set(de.flatMap(f).filter(Boolean))].map(v => [v, n(v)]).sort((a, b) => String(a[1]).localeCompare(b[1], "es"));
  /* con una persona elegida salen todos sus papeles, también los que no tienen imagen, en los mismos grupos que en su ficha */
  const pinta = () => { const l = filtraB(B.p ? todo : base); lista = l.filter(o => o.k).map(o => o.k); if (!lista.length) lista = orden; const g = {}, x = +B.p && (P[B.p]?.nombre || "esta persona"); if (x) GRUPOS.forEach(y => { const q = l.filter(o => o.lz.get(+B.p) === y); if (q.length) g[GRUPO_F[y](x)] = q }); else l.forEach(o => (g[o.a ? siglo(o.a) : "Sin año concreto"] ??= []).push(o)); const activo = Object.values(B).some(Boolean); quita.hidden = !activo;
    cu.textContent = activo ? (x ? cuantas(l.length, "papel o imagen", "papeles e imágenes") + " de " + nom(+B.p) : cuantas(l.length, "resultado", "resultados")) : j === 1 ? `${cuantas(l.length, "documento guardado", "documentos guardados")}, con ${l.reduce((s, o) => s + o.fs.length, 0)} imágenes.` : `${orden.length} documentos. ${cuentaImg(orden)}`;
    res.replaceChildren(...(l.length ? Object.entries(g).map(([t, os]) => h("section", {}, h("h2", { class: "siglo" }, t, h("small", {}, os.length)), j === 2 ? h("div", { class: "indice" }, os.map(o => h("button", { class: "fila", "data-a": o.a || null, onclick: () => abreP(o) }, h("span", {}, o.ca), h("span", {}, h("b", {}, o.t), h("small", {}, o.clase + " · " + (o.fs.length ? cuantas(o.fs.length, "imagen guardada", "imágenes guardadas") : sinImagen(o.k)[1]))), h("small", {}, HN[o.hilo])))) : h("div", { class: "galeria" }, os.map(tarjeta)))) : [h("p", { class: "intro" }, x && !todo.some(o => o.ps.includes(+B.p)) ? sinPapeles(+B.p) : "Nada con esos filtros."), x && h("button", { class: "enlace", onclick: () => persona(+B.p) }, "Ver la ficha de " + x)].filter(Boolean))) };
  const elige = (k, t, l) => l.length > 0 && h("label", {}, h("span", {}, t), h("select", { "data-f": k, onchange: e => { B[k] = e.target.value; pinta() } }, h("option", { value: "" }, "Todo"), l.map(([v, n]) => h("option", { value: v, selected: String(B[k]) === String(v) }, n))));
  const quita = h("button", { class: "enlace", onclick: () => { B = VACIO(); documentos(m) } }, "Quitar filtros");
  vista.replaceChildren(h("div", { class: "docs" }, h("h1", {}, j === 1 ? "Todo lo guardado" : "Todos los documentos"), cu, h("div", { class: "busca-b" }, h("input", { type: "search", value: B.q, placeholder: "Buscar por nombre, pueblo o palabra", "aria-label": "Buscar en la biblioteca", oninput: e => { B.q = e.target.value; pinta() } }),
    h("div", { class: "elige" }, elige("hilo", "Rama", [...HILOS, "aportados"].filter(i => i !== "aportados" || base.some(o => o.aporta)).map(i => [i, HN[i]])), elige("p", "Persona", Object.keys(P).filter(n => P[n].nombre || todo.some(o => o.ps.includes(+n))).map(n => [n, nom(+n)]).sort((a, b) => a[1].localeCompare(b[1], "es"))), elige("te", "Tema", ops(o => o.te, temaN)), elige("re", "Historia", A.relatos.map(q => [q.id, relato(q.id).t])), elige("si", "Año", [...new Set(base.map(o => o.a ? siglo(o.a) : "Sin año"))].map(x => [x, x])), elige("o", "Origen", ops(o => o.o)), elige("cl", "Qué es", [["familia", "Habla de la familia"], ["pista", "Pista sin demostrar"], ["contexto", "Historia del lugar"], ...(base.some(o => o.foto) || B.cl === "foto" ? [["foto", "Fotografías"]] : []), ...(base.some(o => o.na && !o.foto) ? [["amb", "Imagen de ambiente"]] : []), ...(j === 2 ? [["falta", "Sin guardar"]] : [])])), quita), res)); pinta();
  alAnio = y => y ? irA(masCerca($$(".docs [data-a]"), y)) : (irA(null), vista.scrollTo({ top: 0 }))
}
function portadaB(todo) {
  regla.hidden = true; alAnio = () => {}; const suma = (l, q) => l.reduce((s, o) => s + o[q], 0), con = todo.filter(o => o.fs.length), va = f => () => { B = { ...VACIO(), ...f }; ir("documentos/galeria") }, fotos = l => { const u = new Set(); return l.flatMap(o => { const im = o.im.filter(m => !ambDe(m)); return im[0] ? [im.find(m => !marcaDe(m) && esTira(m)) || im.find(m => !esTira(m)) || im[0]] : [] }).sort((a, b) => !!marcaDe(a) - !!marcaDe(b) || esTira(b) - esTira(a)).filter(m => !u.has(m.src) && u.add(m.src)).slice(0, 3) };
  const R = HILOS.map(i => { const l = con.filter(o => o.hilo === i), ds = docsDe(i), ge = bajo(RAIZ[i]).filter(n => n > 7 && P[n]?.nombre && !floja(n)), sin = ge.filter(n => !l.some(o => o.ps.includes(n))); return { i, l, n: suma(l, "n"), na: suma(l, "na"), g: conImagen(ds), ds, ge, sin } }), mx = Math.max(1, ...R.map(x => x.n));
  const H = A.relatos.map(q => { const l = con.filter(o => o.re.includes(q.id)); return { q, l, n: suma(l, "n"), na: suma(l, "na") } }), mh = Math.max(1, ...H.map(x => x.n)), flojo = (n, m) => !n ? "Sin imágenes todavía" : n < m * .25 ? "Va floja" : null, ap = con.filter(o => o.aporta), fo = con.filter(o => o.foto);
  const pie = (n, na) => h("span", { class: "nums" }, h("b", {}, n), n === 1 ? " imagen" : " imágenes", na > 0 && h("small", {}, ` y ${na} de ambiente`)), barra = (n, m, c) => h("span", { class: "medidor", "aria-hidden": "true" }, n > 0 && h("i", { style: `flex:${n};background:${c}` }), h("i", { class: "nada", style: `flex:${Math.max(0, m - n)}` }));
  vista.replaceChildren(h("div", { class: "docs biblio" }, h("h1", {}, "Nuestra biblioteca"), h("p", { class: "intro" }, `${cuantas(suma(con, "n") + suma(con, "na"), "imagen guardada", "imágenes guardadas")} en este ordenador. Se ven sin internet.`),
    h("form", { class: "busca-b", onsubmit: e => { e.preventDefault(); va({ q: e.target.q.value })() } }, h("input", { type: "search", name: "q", placeholder: "Buscar por nombre, pueblo o palabra", "aria-label": "Buscar en la biblioteca" }), h("button", { class: "boton" }, "Buscar")),
    h("section", {}, h("h2", {}, "Por ramas"), h("div", { class: "estantes" }, R.map(x => { const f = fotos(x.l), fl = !x.n && x.na ? "Solo imágenes de ambiente" : flojo(x.n, mx); return h("button", { class: "estante", onclick: va({ hilo: x.i }) }, h("span", { class: "tapas t" + f.length, style: `background:${color(RAIZ[x.i], .2)}` }, f.map(miniatura)), h("span", { class: "tit" }, HN[x.i]), pie(x.n, x.na), barra(x.n, mx, tinta(RAIZ[x.i])), fl && h("em", {}, fl), h("small", {}, `${x.g} de ${x.ds.length} documentos guardados`), h("small", {}, x.sin.length ? `Sin imagen: ${x.sin.slice(0, 4).map(n => P[n].nombre).join(" · ")}${x.sin.length > 4 ? ` y ${x.sin.length - 4} más` : ""}` : "Todos sus antepasados tienen imagen")) }))),
    h("section", {}, h("h2", {}, "Por historias"), H.map(x => { const fl = !x.n && x.na ? "Solo imágenes de ambiente" : flojo(x.n, mh); return h("button", { class: "balda", onclick: x.l.length ? va({ re: x.q.id }) : () => ir("historias/" + x.q.id) }, fotos(x.l)[0] ? miniatura(fotos(x.l)[0]) : h("span", { class: "mini-img vacia" }), h("span", { class: "tit" }, relato(x.q.id).t), barra(x.n, mh, tinta(RAMA[x.q.r])), pie(x.n, x.na), fl && h("em", {}, fl)) })),
    fo.length > 0 && h("section", {}, h("h2", {}, "Fotografías históricas"), h("p", { class: "nota" }, "Enseñan cómo eran los pueblos, los oficios y aquellos años. No son fotos de la familia."), h("div", { class: "galeria" }, fo.slice(0, 4).map(tarjeta)), fo.length > 4 && h("button", { class: "boton", onclick: va({ cl: "foto" }) }, `Ver las ${fo.length} fotografías`)),
    h("section", {}, h("h2", {}, "Copias de la familia"), ap.length ? h("button", { class: "boton", onclick: va({ hilo: "aportados" }) }, `Ver ${cuantas(ap.length, "copia", "copias")}`) : h("p", { class: "nota" }, "Aquí saldrán las fotos y recortes que guardéis en la carpeta «aportados» de la biblioteca."))))
}
/* En la copia publicada (window.COPIA) la lee cualquiera: en vez de «Tu abuelo» dice de quién es abuelo. */
/* «Quién es para ti»: de la persona del documento, arriba, hasta quien mira, abajo. En la rama de su mujer se baja hasta ella. */
const May1 = x => x[0].toUpperCase() + x.slice(1), YO = 2, ELLA = 3, deYo = () => window.COPIA ? " de " + P[YO].nombre : "", ANCHO = matchMedia("(min-width:1240px)"); let yoAb = null;
const FLOJO = { probable: 1, hipotesis: 1, posible: 2, pista: 3 }, paso = n => FLOJO[P[n]?.nivel] || 0, hastaYo = n => { const l = []; while (n > 3) { l.push(n); n >>= 1 } return l };
/* a quién nombra un documento, para la línea de «Quién es para ti». Los de contexto no hablan de nadie */
const delDoc = k => D[k].tipo === "contexto" ? [] : principal(genteDe(k)).filter(n => n > 3);
function quienEs(l, pista) {
  l = [...new Set(l)].filter(n => n > 3 && P[n]); if (!l.length) return null;
  const pareja = a => [a & ~1, a | 1].filter(x => x === a || l.includes(x)), tapa = (a, b) => hastaYo(b).some(x => x >> 1 === a >> 1), li = [...new Map(l.filter(a => !l.some(b => gen(b) > gen(a) && tapa(a, b))).sort((a, b) => b - a).map(n => [n >> 1, n])).values()].reverse(), corto = n => P[n].nombre || P[n].apellidos, y = a => a.join(" y ");
  const base = n => n >> (gen(n) - 1), flojo = n => Math.max(...hastaYo(n).map(paso)), que = (n, varios) => { const b = base(n), x = parentesco(b, varios ? n & ~1 : n).replace(/^[^ ]+/, w => varios ? w + "s" : w), f = flojo(n), de = b === ELLA ? " de " + P[ELLA].nombre : deYo(); return f === 3 ? `Sin demostrar: sería${varios ? "n" : ""} ${b === YO && !deYo() ? (varios ? "tus " : "tu ") : ""}${x}${de}` : f ? `${f === 1 ? "Probable" : "Posible"}${varios ? "s" : ""} ${x}${de}` : b === YO && !deYo() ? `${varios ? "Tus" : "Tu"} ${x}` : May1(x) + de };
  const peld = (n, t, k = "") => h("button", { class: "peld" + k, onclick: () => { $("#visor").close(); persona(n) } }, sello(n, 1), h("span", {}, h("b", {}, nom(n)), h("small", {}, t)));
  const cuerpo = h("div", { class: "yo-c" }), pon = (n, foco) => { const c = hastaYo(n);
    cuerpo.replaceChildren(...[li.length > 1 && h("div", { class: "yo-v", role: "group", "aria-label": "Elegir línea" }, li.map(a => h("button", { "aria-pressed": String(a === n), onclick: () => pon(a, 1) }, y(pareja(a).map(corto))))),
      h("ol", {}, c.map(a => { const g = pareja(a); return h("li", { class: "f" + (a === n ? Math.max(...g.map(paso)) : paso(a)) }, (a === n ? g : [a, ...g.filter(x => x !== a)]).map(x => peld(x, gen(x) > 6 ? ["Hace", "Probable, hace", "Posible, hace", "Sin demostrar, hace"][flojo(x)] + ` ${gen(x) - 1} generaciones` : que(x), (l.includes(x) ? " sale" : "") + (a !== n && x !== a ? " con" : "")))) }), base(n) === ELLA && h("li", { class: "junto" }, peld(ELLA, deYo() ? "Mujer" + deYo() : "Tu mujer")), h("li", { class: "yo" }, peld(YO, deYo() ? ENL.tuyo(YO) : "Tú"))),
      pista ? h("p", { class: "nota" }, "El documento es una pista: falta probar que hable de " + (l.length > 1 ? "estas personas." : "esta persona.")) : c.some(paso) && h("p", { class: "nota" }, "A rayas, los pasos sin demostrar.")].filter(Boolean)); foco && cuerpo.querySelector("[aria-pressed=true]")?.focus({ preventScroll: true }) };
  pon(li[0]); const g = pareja(li[0]);
  return h("details", { class: "yo-l", open: yoAb ?? ANCHO.matches }, h("summary", { onclick: e => yoAb = !e.currentTarget.parentNode.open }, h("b", {}, deYo() ? "Qué parentesco tiene" : "Quién es para ti"), h("small", {}, y(g.map(corto)) + ". " + que(li[0], g.length > 1))), cuerpo)
}
ANCHO.addEventListener("change", () => { yoAb = null; $$(".yo-l").forEach(e => e.open = ANCHO.matches) });
/* pieza suelta: algo guardado que no es un documento del árbol */
function pieza(o) {
  const v = $("#visor"), ca = o.fs.map(m => catalogo().get(m.src)).filter(Boolean), e = ca[0] || {}, dat = [["Lugar", lugaresDe(e).map(x => L[x]?.n || x).join(", ")], ["Fecha", o.ca], ["Origen", o.o], ["Página", e.pagina], ["Licencia", e.licencia], ["Autor", e.autor], ["Guardado", fechaL(e.guardado)]].filter(x => x[1]), yo = o.amb ? null : quienEs(principal(o.lz), principal(o.lz).every(n => o.lz.get(n) === "pista")), sale = f => () => { v.close(); f() }, sit = [...new Set(ca.flatMap(lugaresDe))].filter(x => L[x]); v.dataset.k = ""; v.dataset.o = o.id; v.setAttribute("aria-label", o.t);
  v.replaceChildren(h("div", { class: "barra" }, ENL.volver() || h("span", {}, "Biblioteca"), h("span", {}, botonPDF(), h("button", { "aria-label": "Cerrar", onclick: () => v.close() }, "×"))), h("div", { class: "pagina" + (o.im.length ? " conimagen" : "") + (yo ? " conyo" : "") }, h("div", { class: "titular" }, h("p", { class: "cap" }, [HN[o.hilo], o.ca].filter(Boolean).join(" · ")), h("h1", {}, o.t)), yo, o.im.length > 0 && h("div", { class: "original" }, o.im.map(m => lamina(m, o.t))),
    h("article", { class: "lectura" }, o.amb && h("p", { class: "aviso" }, h("b", {}, o.amb + ". "), o.foto ? "Enseña cómo era aquello. No es una foto de la familia." : "Es una imagen de ambiente: no prueba nada sobre la familia."), reservadas(o.fs, null), h("h3", {}, "Los datos"), h("dl", {}, dat.map(([a, b]) => h("div", {}, h("dt", {}, a), h("dd", {}, b)))), genteV(o.lz, () => v.close()), sit.length > 0 && [h("h3", {}, "Lugares"), h("div", { class: "enlaces" }, sit.map(l => h("button", { class: "ficha", onclick: sale(() => ir("lugares/" + l)) }, L[l].n)))], o.re.length > 0 && [h("h3", {}, "Historias"), h("div", { class: "enlaces" }, o.re.map(i => h("button", { class: "ficha", onclick: sale(() => ir("historias/" + i)) }, relato(i).t)))], cita(o.o, e))));
  ENL.en(v.querySelector(".pagina"), ENL.contexto({ sinGente: true })); if (!v.open) v.showModal(); v.scrollTop = 0
}
const fechaL = x => /^\d{4}-\d\d-\d\d$/.test(x || "") ? new Date(x + "T12:00").toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }) : x;
/* páginas guardadas que no se enseñan, y copias en PDF */
const reservadas = (fs, k) => [fs.some(m => oculta(m.src, k)) && h("p", { class: "aviso" }, h("b", {}, "La página completa está guardada. "), "Aquí solo se enseña el recorte, porque el resto puede nombrar a personas vivas."), fs.filter(m => /\.pdf$/i.test(m.src) && !oculta(m.src, k)).map(m => h("p", {}, h("a", { class: "boton", href: m.src, target: "_blank" }, "Abrir nuestra copia en PDF")))];
const cita = (o, e, u, vid) => { const w = /^https?:/.test(u || e.url || "") ? u || e.url : null; return h("p", { class: "origen" }, ["Origen: " + (o || "sin anotar"), e.pagina && "página " + e.pagina].filter(Boolean).join(", ") + ". ", e.guardado && `Guardado el ${fechaL(e.guardado)}. `, w && h("a", { href: w, target: "_blank", rel: "noopener noreferrer" }, vid ? "ver en YouTube ↗" : "ir a la web de origen ↗")) };
const esTira = m => /_detalle|_recorte/.test(m.src);
/* imágenes de ambiente de una persona o un lugar */
const ambienteDe = f => { const l = [...catalogo().values()].filter(e => f(e) && ambDe(e) && !oculta(e.archivo) && !/\.pdf$/i.test(e.archivo)); return l.length > 0 && [h("h3", {}, "Así era aquello"), l.slice(0, 6).map(e => lamina(deFicha(e), e.titulo))] };
/* visor: una página para leer. Los textos los escribe cada rama en textos/<rama>.js; si falta uno, se muestra lo que hay */
function visor(k, foco) {
  visto("d:" + k);
  if (!lista.includes(k)) lista = orden; const d = D[k], x = texto(k), i = lista.indexOf(k), v = $("#visor"), vec = j => lista[(i + j + lista.length) % lista.length], mueve = j => visor(vec(j), j < 0 ? 0 : 1), sale = f => () => { v.close(); f() };
  const ev = EV.filter(e => e.f === k).sort((a, b) => a.a - b.a), lz = genteDe(k), ps = [...lz.keys()], ls = [...new Set([...ev.map(e => e.l), ...lista0(A.lazos?.[k]?.lugar), ...(catDoc[k] || []).flatMap(lugaresDe)])].filter(l => L[l]);
  const pinta = t => [].concat(t || []).map(q => h("p", {}, q)), parte = (t, c) => c.length > 0 && [h("h3", {}, t), c], tabla = f => (f || []).length ? h("dl", {}, f.map(([a, b]) => h("div", {}, h("dt", {}, a), h("dd", {}, b)))) : [];
  const video = d.v && h("button", { class: "play", onclick: e => e.currentTarget.replaceWith(h("iframe", { src: "https://www.youtube-nocookie.com/embed/" + d.v + "?autoplay=1", title: d.t, allow: "autoplay; fullscreen; encrypted-media", allowfullscreen: true })) }, "▶ Ver el vídeo", h("small", {}, "Hace falta internet"));
  const fotos = imgs(k), lado = [video, ...fotos.map(m => lamina(m, d.t)), ...validas(todasDe(k), k).filter(ambDe).map(m => lamina(m, d.t))].filter(Boolean), porque = !lado.length && !copias(k).length && sinImagen(k), yo = quienEs(delDoc(k), d.tipo === "pista");
  v.dataset.k = k; v.setAttribute("aria-label", d.t);
  v.replaceChildren(h("div", { class: "barra" }, ENL.volver() || h("span", {}, (i + 1) + " de " + lista.length), h("span", {}, botonPDF(), h("button", { "aria-label": "Documento anterior", "data-m": 1, onclick: () => mueve(-1) }, "←"), h("button", { "aria-label": "Documento siguiente", "data-m": 1, onclick: () => mueve(1) }, "→"), h("button", { "aria-label": "Cerrar", onclick: () => v.close() }, "×"))),
    h("div", { class: "pagina" + (lado.length ? " conimagen" : "") + (yo ? " conyo" : "") }, h("div", { class: "titular" },
      h("p", { class: "cap" }, bolas(d.r), [d.k, d.a, d.o].filter(Boolean).join(" · ")), h("h1", {}, d.t), h("div", { class: "sellos" }, h("span", { class: "t-" + d.tipo }, TIPO[d.tipo]), h("span", {}, LEE[d.lee]))), yo,
      lado.length > 0 && h("div", { class: "original" }, lado), h("article", { class: "lectura" }, porque && h("p", { class: "aviso porque s-" + porque[0] }, h("b", {}, porque[0] === "falta" ? "Imagen por guardar. " : "Sin imagen original. "), porque[2]), reservadas(todasDe(k), k),
      h("p", { class: "entrada" }, x?.resumen || d.d), x ? h("div", { class: "historia" }, pinta(x.historia)) : d.lee !== "indice" && h("p", { class: "aviso prepara" }, "Historia completa en preparación."),
      parte("Los datos", [tabla(x?.datos)].flat()), parte(x ? "Quién aparece" : "Lo que dice", [tabla(d.g)].flat()), parte("Qué tiene que ver con la familia", x?.familia ? [h("div", { class: "fam-t" }, pinta(x.familia))] : []), x?.duda && h("div", { class: "aviso duda" }, h("h3", {}, "Lo que no se sabe"), pinta(x.duda)),
      genteV(lz, () => v.close()),
      parte("Lugares", ls.length ? [h("div", { class: "enlaces" }, ls.map(l => h("button", { class: "ficha", onclick: sale(() => ir("lugares/" + l)) }, L[l].n)))] : []),
      parte("Momentos relacionados", ev.map(e => h("button", { class: "fila", onclick: sale(() => abreEvento(e)) }, h("span", {}, h("b", {}, e.t), h("small", {}, [cuando(e), TIPO[e.tipo]].join(" · ")))))),
      ENL.donde("d:" + k, () => v.close()), cita(d.o, catDoc[k]?.[0] || {}, d.u, d.v),
      h("div", { class: "pasa" }, [[-1, "← Anterior"], [1, "Siguiente →"]].map(([j, t]) => h("button", { onclick: () => mueve(j) }, h("small", {}, t), h("b", {}, D[vec(j)].t)))))));
  { const c = ENL.contexto({ yo: "d:" + k, r: d.r, ps: delDoc(k), pista: d.tipo === "pista", docs: ps.flatMap(docsP), todo: [d.d, x?.resumen, x?.historia, x?.familia, x?.duda].flat().filter(y => typeof y === "string") }); const ya = new Set(); ENL.en(v.querySelector(".lectura"), c, ya); ENL.en(v.querySelector(".original"), c, ya) }
  if (!v.open) v.showModal(); v.scrollTop = 0; if (foco != null) v.querySelectorAll(".barra [data-m]")[foco].focus({ preventScroll: true });
}
/* imagen a pantalla completa: se arrastra, se amplía con la rueda, dos dedos, los botones o el teclado */
function amplia(m, t) {
  const l = $("#lupa"), hoja = h("div", { class: "hoja" }, h("img", { src: m.src, alt: m.pie || t, draggable: "false" }), velo(m), marcaDe(m), marcasDe(m)), im = hoja.firstChild, campo = h("div", { class: "campo", tabindex: 0, "aria-label": "Imagen. Arrastra para moverla; con más y menos se amplía" }, hoja), pc = h("button", { "aria-label": "Ver entera", onclick: () => entera() }, "100%");
  let k = 1, x = 0, y = 0, k0 = 1; const dedos = new Map();
  const pon = () => { const W = campo.clientWidth, H = campo.clientHeight, w = im.naturalWidth * k, a = im.naturalHeight * k; x = w <= W ? (W - w) / 2 : Math.min(0, Math.max(W - w, x)); y = a <= H ? (H - a) / 2 : Math.min(0, Math.max(H - a, y)); hoja.style.width = w + "px"; hoja.style.transform = `translate(${x}px,${y}px)`; pc.textContent = Math.round(k / k0 * 100) + "%" };
  const entera = () => { if (!im.naturalWidth) return; k = k0 = Math.min(campo.clientWidth / im.naturalWidth, campo.clientHeight / im.naturalHeight, 3); pon() };
  const zum = (q, cx = campo.clientWidth / 2, cy = campo.clientHeight / 2) => { const n = Math.min(Math.max(k * q, k0), Math.max(k0 * 8, 3)), r = n / k; x = cx - (cx - x) * r; y = cy - (cy - y) * r; k = n; pon() };
  const en = e => { const b = campo.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top] };
  campo.addEventListener("wheel", e => { e.preventDefault(); zum(Math.exp(-e.deltaY * .0025), ...en(e)) }, { passive: false });
  campo.onpointerdown = e => { campo.setPointerCapture(e.pointerId); dedos.set(e.pointerId, en(e)); campo.classList.add("arr") };
  campo.onpointermove = e => { const a = dedos.get(e.pointerId); if (!a) return; const b = en(e), o = [...dedos].find(([i]) => i !== e.pointerId)?.[1]; dedos.set(e.pointerId, b);
    if (o) { const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) || 1; x += (b[0] - a[0]) / 2; y += (b[1] - a[1]) / 2; zum(d(b, o) / d(a, o), (b[0] + o[0]) / 2, (b[1] + o[1]) / 2) } else { x += b[0] - a[0]; y += b[1] - a[1]; pon() } };
  campo.onpointerup = campo.onpointercancel = e => { dedos.delete(e.pointerId); if (!dedos.size) campo.classList.remove("arr") };
  campo.ondblclick = e => k > k0 * 1.05 ? entera() : zum(3, ...en(e));
  l.onkeydown = e => { const f = { ArrowLeft: [90, 0], ArrowRight: [-90, 0], ArrowUp: [0, 90], ArrowDown: [0, -90] }[e.key]; if (f) { x += f[0]; y += f[1]; pon() } else if (e.key === "+" || e.key === "=") zum(1.4); else if (e.key === "-") zum(1 / 1.4); else if (e.key === "0") entera(); else if (/^[nN]$/.test(e.key) && ms.length) aMarca(cual + 1); else if (e.key === "Escape") l.close(); /* solo la imagen, no la página */ else return; e.preventDefault(); e.stopPropagation() };
  /* de una marca a otra: se abre ya centrada en la primera */
  const ms = [...lista0(m.marcas ?? catalogo().get(m.src)?.marcas).filter(x => caja4(x?.en)), ...(marcaDe(m) && !marcasDe(m).length ? [{ en: m.marca, que: m.lee }] : [])]; let cual = -1; const letra = h("p", { class: "cual", "aria-live": "polite" });
  const aMarca = i => { cual = (i + ms.length) % ms.length; const [mx, my, mw, ma] = ms[cual].en, W = campo.clientWidth, H = campo.clientHeight, w = im.naturalWidth, a = im.naturalHeight; if (!w) return; k = Math.max(k0, Math.min(W * .5 / (mw / 100 * w), H * .3 / (ma / 100 * a), Math.max(k0 * 8, 3), 2.2)); x = W / 2 - (mx + mw / 2) / 100 * w * k; y = H * .45 - (my + ma / 2) / 100 * a * k; pon(); [...hoja.querySelectorAll(".m-nombre,.m-dato")].forEach((e, j) => e.classList.toggle("esta", j === cual)); letra.textContent = ms[cual].que ? `${cual + 1} de ${ms.length}. ${ms[cual].que}` : `Marca ${cual + 1} de ${ms.length}` };
  const empieza = () => { entera(); if (ms.length && !document.body.classList.contains("sinmarcas") && !esFoto(m)) aMarca(cual < 0 ? 0 : cual) };
  im.onload = empieza; im.onerror = () => campo.replaceChildren(h("p", {}, "No se ha podido abrir la imagen."));
  const mide = new ResizeObserver(empieza); l.onclose = () => { mide.disconnect(); l.replaceChildren() };
  l.replaceChildren(campo, h("div", { class: "mando" }, h("button", { "aria-label": "Alejar", onclick: () => zum(1 / 1.4) }, "−"), pc, h("button", { "aria-label": "Acercar", onclick: () => zum(1.4) }, "+"), ms.length > 0 && h("button", { class: "sigm", onclick: () => { if (document.body.classList.contains("sinmarcas")) quitaMarcas(); aMarca(cual + 1) } }, ms.length > 1 ? "Siguiente marca" : "Ver la marca"), ms.length > 0 && botonMarcas(m), h("button", { "aria-label": "Cerrar la imagen", onclick: () => l.close() }, "×")), ms.length > 0 && letra, (m.pie || m.lee) && h("p", { class: "pie" }, ENL.plano(m.pie || m.lee)));
  l.replaceChildren(...[...l.childNodes].filter(q => q.nodeType === 1)); l.showModal(); mide.observe(campo); campo.focus()
}
/* si el texto aún no estaba al abrir la página, se mira otra vez por si la rama lo acaba de escribir */
$("#visor").addEventListener("close", () => $("#visor").open || $("#visor").replaceChildren()); // el aviso llega tarde: puede haberse abierto ya otro

/* ---------- Cronología ---------- */
function tiempo(m) {
  pestanas(["Historias", "Solo familia", "Lista"], { familia: 1, lista: 2 }[m] || 0, i => ir(["tiempo", "tiempo/familia", "tiempo/lista"][i])); const f = () => tiempo(m);
  const ev = EV.filter(e => (m !== "familia" || e.tipo === "familia") && (!E.rama || e.r === E.rama)).sort((a, b) => E.reciente ? b.a - a.a : a.a - b.a); let z = null;
  vista.replaceChildren(h("div", { class: "tiempo" + (m === "lista" ? " lista" : "") }, h("h1", {}, "Hacia atrás en el tiempo"), filtros(f, h("button", { class: "vuelta", onclick: () => { E.reciente = !E.reciente; f() } }, E.reciente ? "Empezar por lo más antiguo" : "Empezar por lo más reciente")),
    ev.map(e => { const c = siglo(e.a), nuevo = c !== z && (z = c); return [nuevo && h("h2", { class: "siglo" }, c), h("article", { class: "hito " + e.tipo, "data-a": e.a, style: `--c:${color(RAMA[e.r])}` }, h("div", { class: "an" }, e.aprox ? h("small", {}, "hacia") : null, String(e.a)), h("div", { class: "eje" }), h("div", {}, h("p", { class: "cinta" }, bolas(e.r), [TIPO[e.tipo], e.l && L[e.l].n].filter(Boolean).join(" · ")), h("h3", {}, e.t), h("p", {}, e.d), h("div", { class: "pies" }, e.p && h("button", { class: "quien", onclick: () => persona(e.p) }, sello(e.p, 1), nom(e.p)), e.f && h("button", { class: "enlace", onclick: () => visor(e.f) }, leer(e.f)), e.l && h("button", { class: "enlace", onclick: () => ir("lugares/" + e.l) }, "Ver en el mapa"))), m !== "lista" && e.f ? carta(e.f) : null)] })));
  $$(".hito").forEach((e, i) => { const q = ev[i]; ENL.en(e.querySelector("h3+p"), ENL.contexto({ ps: q.tipo === "familia" && q.p ? [q.p] : [], r: q.r, sinGente: q.tipo === "pista", todo: [q.t, q.d] }), new Set(["p:" + q.p, "l:" + q.l])) });
  alAnio = y => y ? irA(masCerca($$(".hito"), y)) : (irA(null), vista.scrollTo({ top: 0 }))
}

/* ---------- Lugares ---------- */
const xy = (lo, la) => [(lo + 3.5) * 76, -(la - 40) * 100], recta = a => a.map((p, i) => (i ? "L" : "M") + xy(...p).map(v => v.toFixed(1)).join(" ")).join("");
const curva = a => { const q = a.map(p => xy(...p)); let d = `M${q[0]}`; for (let i = 1; i < q.length - 1; i++) d += `Q${q[i]} ${(q[i][0] + q[i + 1][0]) / 2} ${(q[i][1] + q[i + 1][1]) / 2}`; return d + `L${q.at(-1)}` };
const nEv = id => EV.filter(e => e.l === id);
function lugares(k) {
  if (k === "lista") return listaLugares();
  pestanas(["Mapa", "Lista"], 0, i => ir(i ? "lugares/lista" : "lugares"));
  const mv = movil() && vertical(), c = lienzo(mv ? [-500, -560, 1060, 1500] : [-960, -520, 1720, 1020], "Mapa de los lugares de la familia"), svg = c.svg; c.tope = 90; svg.classList.add("mapa");
  const peninsula = [...M.cantabrico, ...M.portugal, ...M.sur, ...M.pirineo];
  s("path", { d: recta(peninsula) + "Z", class: "orla" }, svg); for (const t of ["francia", "africa"]) s("path", { d: recta(M[t]) + "Z", class: "vecino" }, svg);
  s("path", { d: recta(peninsula) + "Z", class: "tierra" }, svg); M.islas.forEach(i => s("path", { d: recta(i) + "Z", class: "tierra" }, svg));
  s("path", { d: recta(M.raya) + recta([...M.portugal].reverse().concat([M.raya[0]])) + "Z", class: "luso" }, svg); s("path", { d: recta(M.raya), class: "frontera" }, svg); s("path", { d: recta([[3.17,42.435], ...M.pirineo]), class: "frontera" }, svg);
  Object.values(M.rios).forEach(r => s("path", { d: curva(r), class: "rio" }, svg));
  const tx = []; const letra = (t, lo, la, cl, fs) => { const [x, y] = xy(lo, la); tx.push([s("text", { class: cl }, svg, t), x, y, fs]) };
  M.rotulos.forEach(([t, a, b]) => letra(t, a, b, "region", 12)); M.ajenos.forEach(([t, a, b]) => letra(t, a, b, "region", 12)); M.mares.forEach(([t, a, b]) => letra(t, a, b, "marx", 14));
  /* recuadro de Argentina, a otra escala */
  const bx = mv ? [-480, 520, 330, 400] : [-930, 40, 300, 380], es = 8.6, sx = lo => bx[0] + bx[2] / 2 + (lo + 64) * es, sy = la => bx[1] + 34 + (-la - 19) * es * 1.05;
  const ar = s("g", { class: "aparte" }, svg); s("rect", { x: bx[0], y: bx[1], width: bx[2], height: bx[3], rx: 18 }, ar); M.sudamerica.forEach(([id, p]) => s("path", { class: id === "ARG" ? "tierra" : "vecino", d: "M" + p.map(q => sx(q[0]).toFixed(1) + " " + sy(q[1]).toFixed(1)).join("L") + "Z" }, ar)); s("text", { x: bx[0] + 18, y: bx[1] + 26 }, ar, "Argentina, a otra escala");
  const donde = id => { if (Array.isArray(id)) return xy(...id); const l = L[id]; return l.fuera ? [sx(l.lon), sy(l.lat)] : xy(l.lon, l.lat) };
  A.viajes.forEach(v => { const [a, b] = [donde(v.de), donde(v.a)], m = [(a[0] + b[0]) / 2 + (b[1] - a[1]) * .16, (a[1] + b[1]) / 2 - (b[0] - a[0]) * .16], p = s("path", { d: `M${a}Q${m} ${b}`, class: "viaje", stroke: tinta(RAMA[v.r]), "data-a": v.y }, svg); rotulo(p, v.t); tx.unshift([s("text", { class: "viajet", fill: tinta(RAMA[v.r]) }, svg, v.t), (a[0] + 2 * m[0] + b[0]) / 4 + (v.y === 1953 ? 14 : 0), (a[1] + 2 * m[1] + b[1]) / 4, 12, v.y === 1953 ? "start" : "middle"]) });
  /* marcas: las que se pisan se juntan en una; al tocarla se acerca */
  const capa = s("g", {}, svg), ids = Object.keys(L).map(id => { const [x, y] = donde(id); return { id, x, y } }); let huella = "", marcas = [];
  const conFoto = new Set([...catalogo().values()].filter(e => esFoto(e) && !oculta(e.archivo)).flatMap(lugaresDe)), cuantos = id => nEv(id).filter(e => !E.anio || Math.abs(e.a - E.anio) <= 25).length;
  const junta = u => { const gs = []; [...ids].sort((a, b) => nEv(b.id).length - nEv(a.id).length).forEach(m => { const g = gs.find(q => Math.hypot(q.x - m.x, q.y - m.y) < 36 * u); g ? g.l.push(m) : gs.push({ x: m.x, y: m.y, l: [m] }) }); return gs };
  const acerca = g => { const xs = g.l.map(m => m.x), ys = g.l.map(m => m.y), an = Math.max(...xs) - Math.min(...xs), al = Math.max(...ys) - Math.min(...ys), r = c.b[3] / c.b[2], w = Math.max(an * 1.9, al * 2.2 / r, c.b[2] / 80), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2; c.va([cx - w / 2, cy - w * r / 2, w, w * r]) };
  c.on = z => {
    const m = svg.getScreenCTM(), u = (window.PAPEL ? .86 : 1) / ((m && m.a) || 1), gs = junta(u), hu = gs.map(g => g.l.map(q => q.id).join()).join("|") + E.anio;
    if (hu !== huella) { huella = hu; const act = document.activeElement?.dataset?.l; capa.replaceChildren(); marcas = gs.map(g => {
      const n = g.l.reduce((t, q) => t + cuantos(q.id), 0), uno = g.l.length === 1, id = g.l[0].id, l = L[id], sel = g.l.some(q => q.id === c.sel), zonas = [...new Set(g.l.map(q => L[q.id].z.split(", ").at(-1)))], nt = uno ? l.n : zonas.length === 1 ? `${g.l.length} sitios de ${zonas[0]}` : zonas.length === 2 ? zonas.join(" y ") : `${zonas[0]} y alrededores`;
      const e = s("g", { class: "marcaL" + (uno ? "" : " grupo") + (sel ? " sel" : "") + (E.anio && !n ? " apagada" : ""), tabindex: 0, role: "button", "data-l": id, "aria-label": uno ? `${l.n}, ${l.z}: ${n} momentos` : `${nt}: ${g.l.map(q => L[q.id].n).join(", ")}. Acercar` }, capa);
      if (!uno) s("circle", { r: 17, class: "aro" }, e); s("circle", { r: n ? uno ? 12 : 14 : 7, class: "p" }, e); if (n) s("text", { class: "num", dy: ".36em" }, e, n); if (g.l.some(q => conFoto.has(q.id))) { const f = s("g", { class: "camara", transform: `translate(${n ? 12 : 9} -11)` }, e); s("rect", { x: -8, y: -6, width: 16, height: 12, rx: 3 }, f); s("rect", { x: -3, y: -8, width: 6, height: 3, rx: 1 }, f); s("circle", { r: 3 }, f); e.setAttribute("aria-label", e.getAttribute("aria-label") + ". Con fotografías de la época") } if (g.l.some(q => nuevo("l:" + q.id))) s("circle", { r: 5, cx: -11, cy: -10, class: "pn", "data-nv": uno ? "l:" + id : null }, e); const t = s("text", { class: "nl", y: uno ? 27 : 32 }, e, nt); pulsa(e, () => uno ? ir("lugares/" + id) : acerca(g)); rotulo(e, uno ? `${l.n}, ${l.z}` : g.l.map(q => L[q.id].n).join(", ")); return { e, t, g, n } }); if (act) capa.querySelector(`[data-l="${act}"]`)?.focus() }
    const pu = []; marcas.sort((a, b) => b.n - a.n).forEach(q => { q.e.setAttribute("transform", `translate(${q.g.x} ${q.g.y}) scale(${u})`); const w = q.t.textContent.length * 3.3 + 4, x = q.g.x / u, y = q.g.y / u, choca = (yy, x1 = x) => marcas.some(o => o !== q && Math.abs(o.g.x / u - x1) < w + 13 && Math.abs(o.g.y / u - yy) < 21) || pu.some(o => Math.abs(o.x - x1) < o.w + w && Math.abs(o.y - yy) < 15), ab = q.g.l.length > 1 ? 32 : 27, lado = window.PAPEL && choca(y + ab - 4) && choca(y - 24) ? [w + 20, -w - 20].find(d => !choca(y, x + d)) : null, yy = lado ? 4 : [ab, -20].find(d => !choca(y + d - 4)); q.t.style.display = yy == null ? "none" : ""; if (yy != null) { const X = m ? q.g.x * m.a + m.e : 400, dx = lado || (X > 0 && X < innerWidth ? Math.max(0, w + 6 - X) - Math.max(0, X + w + 6 - innerWidth) : 0); q.t.setAttribute("x", dx); q.t.setAttribute("y", yy); pu.push({ x: x + dx, y: y + yy - 4, w }) } });
    tx.forEach(([e, x, y, fs, an]) => { e.setAttribute("transform", `translate(${x} ${y}) scale(${u})`); e.setAttribute("font-size", fs); e.setAttribute("text-anchor", an || "middle"); const w = e.textContent.length * fs * .27, X = x / u + (an === "start" ? w : 0), Y = y / u - 4, tapa = marcas.some(o => Math.abs(o.g.x / u - X) < w + 15 && Math.abs(o.g.y / u - Y) < 20) || pu.some(o => Math.abs(o.x - X) < o.w + w && Math.abs(o.y - Y) < 15); e.style.display = tapa ? "none" : ""; if (!tapa) pu.push({ x: X, y: Y, w }) }); svg.classList.toggle("cercam", z > 5)
  };
  alAnio = y => { c.on(c.b[2] / c.v[2]); if (y) tarjetaEpoca(y, "Lugares con algo anotado 25 años antes o después."); else epoca.hidden = true; $$(".viaje").forEach(e => e.classList.toggle("tenue", !!y && !(e.dataset.a && Math.abs(e.dataset.a - y) <= 25))) };
  c.pinta(); alAnio(E.anio); if (k && L[k]) lugar(k, donde(k))
}
const fichaLugar = id => { const l = L[id], ev = nEv(id).sort((a, b) => b.a - a.a), yo = l.lat && Object.entries(L).filter(([k, q]) => k !== id && !q.fuera === !l.fuera).map(([k, q]) => [k, Math.hypot((q.lon - l.lon) * 82, (q.lat - l.lat) * 111)]).filter(q => q[1] < 40).sort((a, b) => a[1] - b[1]).slice(0, 5); return [h("div", { class: "cabeza" }, h("div", {}, h("h2", {}, l.n), h("p", {}, [l.z, ev.length && (ev.at(-1).a + (ev.length > 1 ? "–" + ev[0].a : ""))].filter(Boolean).join(" · ")))), h("p", {}, l.t), l.aprox && h("p", { class: "nota" }, "Situación aproximada en el mapa."), ...(ambienteDe(e => lugaresDe(e).includes(id)) || []).flat(), ...(() => { const g = muertos(Object.keys(P).map(Number)).map(n => [n, lugaresP(n).find(x => x[0] === id)]).filter(x => x[1]); return g.length ? [h("h3", {}, "Personas del árbol"), ...g.map(([n, x]) => filaP(n, x[1] || rel(n)))] : [] })(), ev.length > 0 && h("h3", {}, "Qué pasó aquí"), ...ev.map(e => h("div", {}, filaE(e, true))), yo?.length > 0 && h("h3", {}, "Lugares cercanos"), ...(yo || []).map(([k, d]) => h("button", { class: "fila", onclick: () => ir("lugares/" + k) }, h("span", {}, h("b", {}, L[k].n), h("small", {}, `A unos ${Math.max(1, Math.round(d))} km en línea recta`))))] };
function lugar(id, [x, y]) { cam.sel = id; const w = Math.min(cam.v[2], cam.b[2] / (["santurtzi", "ortuella", "gallarta", "arboleda", "reineta", "trapagaran"].includes(id) ? 60 : 7)), hh = w * cam.b[3] / cam.b[2]; cam.va([x - w * (movil() ? .5 : .34), y - hh * (movil() ? .2 : .5), w, hh]); PA = { t: "lugar", id }; visto("l:" + id); abreLugar(id) }
const abreLugar = id => { abre(...fichaLugar(id), ENL.donde("l:" + id)); ENL.en(panel, ENL.contexto({ yo: "l:" + id, ps: [], docs: nEv(id).map(e => e.f).filter(Boolean) })) };
function listaLugares() { pestanas(["Mapa", "Lista"], 1, i => ir(i ? "lugares/lista" : "lugares")); vista.className = "scroll"; cam = null; epoca.hidden = true; regla.hidden = true;
  vista.replaceChildren(h("div", { class: "docs" }, h("h1", {}, "Lugares"), filtros(listaLugares), h("div", { class: "indice" }, Object.keys(L).filter(id => !E.rama || L[id].rama === E.rama).sort((a, b) => nEv(b).length - nEv(a).length).map(id => h("button", { class: "fila", onclick: () => ir("lugares/" + id) }, h("span", {}, nEv(id).length ? nEv(id).length + (nEv(id).length > 1 ? " momentos" : " momento") : "–"), h("span", {}, h("b", {}, L[id].n), h("small", {}, L[id].t)), h("small", {}, L[id].z)))))) }

/* ---------- Historias ----------
   Los relatos largos los escribe cada rama en relatos/<id>.js. Mientras falte uno, se lee la versión corta de datos.js;
   cuando llega, la sustituye. A.relatos fija el orden y qué historia corta (y qué capítulos) absorbe cada uno. */
const CERT = { documento: "Hay un documento", familia: "Lo cuenta la familia", contexto: "Lo que pasó allí", opinion: "Es una opinión" };
const CERTQ = { documento: "Un papel habla de esa persona.", familia: "Lo contó esa persona o su familia. No hay papel.", contexto: "Lo que ocurrió en ese lugar o a su grupo. No sabemos si esa persona estaba.", opinion: "Una valoración, no un dato. Se puede no estar de acuerdo." };
const lista0 = x => [].concat(x || []).filter(Boolean);
/* un capítulo puede traer una tabla: { titulo, cabeza: [...], filas: [[...], ...] }. En el móvil cada fila se lee como una ficha */
const tablaR = t => { const filas = lista0(t?.filas).filter(f => Array.isArray(f) && f.length), cabeza = lista0(t?.cabeza); return filas.length ? { titulo: t.titulo || "", cabeza, filas, leer: filas.map(f => f.filter(Boolean).map((c, i) => i && cabeza[i] ? `${cabeza[i]}: ${c}` : c).join(". ")) } : null };
const pintaTabla = t => h("div", { class: "tabla-r" }, h("table", { role: "table" }, t.titulo && h("caption", {}, t.titulo), t.cabeza.length > 0 && h("thead", { role: "rowgroup" }, h("tr", { role: "row" }, t.cabeza.map(c => h("th", { scope: "col", role: "columnheader" }, c)))),
  h("tbody", { role: "rowgroup" }, t.filas.map(f => h("tr", { role: "row" }, f.map((c, i) => i ? h("td", { role: "cell", "data-t": t.cabeza[i] || null }, h("span", {}, c || "—")) : h("th", { scope: "row", role: "rowheader" }, c)))))));
function relato(id) {
  const q = A.relatos.find(x => x.id === id); if (!q) return null; const x = (window.RELATOS || {})[id], H = A.historias[q.corta] || { c: [], f: [] }, largo = !!x && lista0(x.capitulos).length > 0;
  const caps = largo ? lista0(x.capitulos).map(c => ({ t: c.t || "", p: lista0(c.p), tabla: tablaR(c.tabla), certeza: c.certeza, docs: lista0(c.docs).filter(k => D[k]), im: validas(lista0(c.imagenes).map(m => typeof m === "string" ? { src: m } : { ...m, src: m.src || m.archivo }).map((m, orden) => ({ ...m, orden, pie: m.pie || (catalogo().get(m.src) ? deFicha(catalogo().get(m.src)).pie : "") }))).sort((a, b) => a.orden - b.orden), lee: true })) : (q.caps ? q.caps.map(i => H.c[i]) : H.c).map(([a, b]) => ({ t: a, p: [b], docs: [], im: [] }));
  const ps = (largo && lista0(x.personas).map(Number).filter(n => P[n]).length ? lista0(x.personas).map(Number) : q.p).filter(n => P[n]), docs = largo ? [...new Set(caps.flatMap(c => c.docs))] : H.f;
  /* si un capítulo no trae imagen propia, se usa el recorte de uno de sus documentos, sin repetir */
  const usadas = new Set(caps.flatMap(c => c.im.map(m => m.src))); if (largo) caps.forEach(c => { if (c.certeza === "opinion" || c.im.some(m => !ambDe(m))) return; const m = c.docs.flatMap(imgs).find(m => !usadas.has(m.src)); if (m) { usadas.add(m.src); c.im = [...c.im, m] } });
  const todas = caps.flatMap(c => c.im), suyos = EV.filter(e => e.tipo === "familia" && ps.includes(e.p)).sort((a, b) => a.a - b.a);
  return { id, r: q.r, ruta: q.ruta?.every(l => L[l]) && q.ruta, enlaza: lista0(q.enlaza).filter(i => A.relatos.some(y => y.id === i)), largo, pronto: !q.solocorta, t: largo && x.titulo || q.t, s: largo && x.entradilla || q.s, epoca: largo && x.epoca || q.epoca, ps, caps, docs, foto: validas(largo && x.portada)[0] || todas.find(m => !esRecorte(m)) || todas[0],
    crono: largo && lista0(x.cronologia).length ? x.cronologia.filter(Array.isArray) : q.ruta ? [] : suyos.map(e => [cuando(e), e.t]), sitios: q.ruta && !largo ? q.ruta.filter(l => L[l]) : (largo && lista0(x.lugares).length ? lista0(x.lugares) : [...new Set([...(largo ? [] : suyos), ...EV.filter(e => docs.includes(e.f) && e.tipo !== "pista")].map(e => e.l))]).filter(l => L[l]),
    familia: lista0(largo && x.familia), documentos: lista0(largo && x.documentos), faltan: lista0(largo && x.faltan) }
}
const relatosDe = n => { const l = A.relatos.filter(q => (genteR[q.id] ??= relato(q.id).ps).includes(n)); return (l.length ? l : A.relatos.filter(q => q.corta && q.corta === P[n]?.historia).slice(-1)).map(q => q.id) };
const filaR = id => { const x = relato(id); return h("button", { class: "ir-relato", onclick: () => ir("historias/" + id) }, h("small", {}, x.largo ? "Su historia" : "Su historia, versión corta"), h("b", {}, x.t), h("span", { "aria-hidden": "true" }, "→")) };
const portada = id => { const x = relato(id), lista = x.largo || !x.pronto; return h("button", { class: "portada" + (x.foto ? " confoto" : "") + (lista ? "" : " espera"), style: `--c:${color(RAMA[x.r])};--o:${tinta(RAMA[x.r])}`, onclick: () => ir("historias/" + id) },
  h("span", { class: "tapa" }, x.foto ? [miniatura(x.foto), ambDe(x.foto) && h("i", { class: "rot" }, ambDe(x.foto))] : h("span", { class: "epoca" }, x.epoca)), h("span", { class: "txt" }, h("small", {}, [x.foto && x.epoca, x.largo ? `${x.caps.length} capítulos` : x.pronto ? "En preparación" : "Historia corta"].filter(Boolean).join(" · ")), h("b", {}, x.t), h("span", { class: "ent" }, x.s), h("span", { class: "gente" }, x.ps.map(n => sello(n, 1)), h("span", {}, x.ps.map(n => P[n].nombre || P[n].apellidos).join(", ").replace(/, ([^,]*)$/, " y $1"))), !lista && h("em", {}, "De momento, leer el resumen"))) };
/* ---------- Filtros de las historias ----------
   Quién sale en cada una lo dice relatosP, la misma unión que usa la ficha. La familia de cada persona es la línea de bisabuelos de la que viene (8 a 15).
   El filtro va en la dirección: historias/familia-14, historias/persona-28 o historias/familia-14,persona-28. */
const ape1 = n => (P[n]?.apellidos || "").match(/^(?:(?:de|del|la|las|los|el)\s+)*\S+/i)?.[0] || "", famDe = n => { while (n < 8) n *= 2; while (n > 15) n >>= 1; return n }, mayus = t => t && t[0].toUpperCase() + t.slice(1);
let vieneDe = null;
function mapaHistorias() {
  const de = {}, fam = {}, gentes = Object.keys(P).map(Number).filter(n => P[n].nombre); A.relatos.forEach(q => de[q.id] = []); gentes.forEach(n => relatosP(n).forEach(id => de[id].push(n)));
  /* la familia principal, para que sin filtro salga una sola vez: la que tiene más protagonistas y, si empatan, la del primero */
  A.relatos.forEach(q => { const l = (genteR[q.id] ??= relato(q.id).ps).map(famDe); fam[q.id] = [...new Set(l)].sort((a, b) => l.filter(x => x === b).length - l.filter(x => x === a).length)[0] || RAMA[q.r] * 2 });
  return { de, fam, gentes: gentes.filter(n => relatosP(n).length), en: (id, f) => fam[id] === f || de[id].some(n => f < 16 ? famDe(n) === f : sube(n, f)) }
}
const filtroH = k => { const m = /^(?:familia-(\d+))?,?(?:persona-(\d+))?$/.exec(k || ""), f = +m?.[1] || 0, p = +m?.[2] || 0; return { f: f > 7 && ape1(f) ? f : 0, p: P[p]?.nombre ? p : 0 } }, rutaH = ({ f, p }) => "historias" + (f || p ? "/" + [f && "familia-" + f, p && "persona-" + p].filter(Boolean).join(",") : "");
function historias(k) {
  vista.classList.add("blanca"); if (k) { const id = A.relatos.find(q => q.id === k)?.id || A.relatos.find(q => q.corta === k)?.id; if (id) return unRelato(id) }
  const M = mapaHistorias(), H = filtroH(k); if (H.p < 8 && !M.gentes.includes(H.p)) H.p = 0;
  const hay = !!(H.f || H.p), ids = A.relatos.map(q => q.id), pasa = (id, { f, p }) => (!f || M.en(id, f)) && (!p || M.de[id].includes(p)), l = ids.filter(id => pasa(id, H)), n = x => ids.filter(id => pasa(id, x)).length;
  const pon = (x, foco) => { ir(rutaH({ ...H, ...x })); setTimeout(() => vista.querySelector(foco)?.focus({ preventScroll: true }), 60) }, tapas = l => h("div", { class: "portadas", onclick: e => { if (e.target.closest(".portada")) vieneDe = hay ? rutaH(H) : null } }, l.map(portada));
  const op = (v, t, x, m) => h("option", { value: v, selected: v === m }, `${t} (${x})`), fams = [8, 9, 10, 11, 12, 13, 14, 15].filter(f => ape1(f) && (n({ f }) || f === H.f)), hondas = Object.keys(P).map(Number).filter(f => f > 16 && f < 128 && f % 2 && ape1(f) && P[f].nombre && (M.gentes.some(m => sube(m, f)) || f === H.f)).sort((a, b) => ape1(a).localeCompare(ape1(b), "es"));
  const rotulo = f => mayus(ape1(f)) + (f > 15 && [...fams, ...hondas].filter(x => ape1(x) === ape1(f)).length > 1 ? `, de ${nom(f)}` : ""), elige = (id, t, v, todo, ...c) => h("label", {}, h("span", {}, t), h("select", { id, onchange: e => pon({ [id === "h-fam" ? "f" : "p"]: +e.target.value || 0 }, "#" + id) }, h("option", { value: "" }, todo), c));
  const gentes = M.gentes.map(m => [m, nom(m), relatosP(m).length]).sort((a, b) => a[1].localeCompare(b[1], "es")), salen = h("div", { class: "filtros", id: "h-salen" }), busca = h("input", { type: "search", placeholder: "Buscar a una persona por su nombre", "aria-label": "Buscar a una persona con historias", "aria-describedby": "h-salen", autocomplete: "off", oninput: () => halla(), onkeydown: e => { if (e.key === "Enter") { e.preventDefault(); salen.querySelector("button")?.click() } else if (e.key === "Escape" && busca.value) { e.stopPropagation(); busca.value = ""; halla() } } });
  const halla = () => { const q = norm(busca.value).split(/\s+/).filter(Boolean), r = q.length ? gentes.filter(x => q.every(y => norm(x[1]).includes(y))).sort((a, b) => norm(b[1]).startsWith(q[0]) - norm(a[1]).startsWith(q[0])) : []; salen.replaceChildren(...(r.length ? r.slice(0, 8).map(([m, t, x]) => h("button", { onclick: () => pon({ p: m }, "#h-per") }, `${t} (${x})`)).concat(r.length > 8 ? h("p", { class: "intro" }, `Y ${r.length - 8} más. Sigue escribiendo.`) : []) : q.length ? [h("p", { class: "intro", role: "status" }, "Nadie con ese nombre sale en las historias.")] : [])) };
  const quien = H.f ? `de la familia ${rotulo(H.f)}` + (H.p ? ` en ${l.length === 1 ? "la" : "las"} que sale ${nom(H.p)}` : "") : `de ${nom(H.p)}`, cu = !hay ? cuantas(l.length, "historia", "historias") + ", por familias." : l.length ? `${cuantas(l.length, "historia", "historias")} ${quien}.` : H.f && H.p && n({ p: H.p }) ? `No hay ninguna historia de la familia ${rotulo(H.f)} en la que salga ${nom(H.p)}.` : `No hay ninguna historia ${quien}.`;
  vista.replaceChildren(h("div", { class: "historias" }, h("h1", {}, "Historias de la familia"), h("p", { class: "intro" }, "Lo que se cuenta en casa, lo que dicen los papeles y lo que pasaba alrededor. En cada una se distingue qué es cada cosa."),
    h("div", { class: "busca-b busca-h", role: "group", "aria-label": "Filtrar las historias" }, busca, salen, h("div", { class: "elige" }, elige("h-fam", "Familia", H.f, "Todas", h("optgroup", { label: "Las familias" }, fams.map(f => op(f, mayus(ape1(f)), n({ f }), H.f))), hondas.length > 0 && h("optgroup", { label: "Otras ramas" }, hondas.map(f => op(f, rotulo(f), n({ f }), H.f)))),
      elige("h-per", "Persona", H.p, "Todas", H.p && !M.gentes.includes(H.p) && op(H.p, nom(H.p), 0, H.p), gentes.map(([m, t, x]) => op(m, t, x, H.p)))), hay && h("button", { class: "enlace", onclick: () => pon({ f: 0, p: 0 }, "#h-fam") }, "Ver todas")),
    h("p", { class: "intro cuantas-h", role: "status" }, cu),
    hay ? [l.length > 0 && tapas(l), !l.length && H.f && H.p && h("div", { class: "filtros sueltos" }, n({ p: H.p }) > 0 && h("button", { onclick: () => pon({ f: 0 }, "#h-per") }, "Todas las de " + nom(H.p)), n({ f: H.f }) > 0 && h("button", { onclick: () => pon({ p: 0 }, "#h-fam") }, "Todas las de la familia " + rotulo(H.f)))]
      : [[8, 9, 10, 11, 12, 13, 14, 15].map(f => { const q = l.filter(id => M.fam[id] === f); return q.length > 0 && h("section", {}, h("h2", {}, "Familia " + mayus(ape1(f)), h("small", {}, cuantas(q.length, "historia", "historias"))), tapas(q)) }),
        h("section", { class: "libro", id: "h-descartes" }, h("p", { class: "cap" }, "Para no repetir errores"), h("h2", {}, "Lo que hemos descartado"), A.descartes.map(x => h("div", { class: "descarte" }, h("h3", {}, x.t), h("p", {}, x.d), x.f && h("button", { class: "enlace", onclick: () => visor(x.f) }, leer(x.f)))))]));
  if (!hay) ENL.en($("#h-descartes"), ENL.contexto({ sinGente: true }));
  if (k === "descartes") document.getElementById("h-descartes").scrollIntoView()
}
/* las imágenes se reparten entre los párrafos para no cortar la lectura */
const intercala = c => { const n = Math.max(1, c.p.length), k = c.im.length, tras = c.im.map((m, i) => 1 + Math.floor(i * Math.max(0, n - 1) / k)); return [...Array(n)].flatMap((_, i) => [c.p[i] && h("p", { class: "par" }, c.p[i]), ...c.im.filter((m, q) => tras[q] === i + 1).map(m => lamina(m, c.t))]) };
function unRelato(id) {
  visto("r:" + id); const vuelta = vieneDe; vieneDe = null;
  const x = relato(id), sec = [], parte = (t, cl, ...c) => { const e = h("section", { class: cl, tabindex: -1 }, ...c); sec.push([t, e]); return e }, parteC = (i, ...a) => { const e = parte(...a); e.dataset.cap = i; return e };
  const caps = x.caps.map((c, i) => parteC(i, c.t, "capitulo", h("p", { class: "num" }, `Capítulo ${i + 1}`), h("h2", {}, c.t), c.lee && h("p", { class: "certeza z-" + (CERT[c.certeza] ? c.certeza : "nada"), title: CERTQ[c.certeza] || null }, CERT[c.certeza] || "Certeza por indicar"),
    intercala(c), c.tabla && pintaTabla(c.tabla), c.docs.length > 0 && h("p", { class: "notas-r" }, "De dónde sale: ", c.docs.map((k, i) => [i > 0 && ", ", h("button", { class: "enlace", onclick: () => visor(k) }, `${D[k].t} (${D[k].a})`)]))));
  const crono = x.crono.length > 0 && parte("Línea de tiempo", "linea", h("h2", {}, "Línea de tiempo"), h("ol", {}, x.crono.map(([a, b]) => h("li", {}, h("b", {}, a), h("span", {}, b)))));
  const mapa = x.sitios.length > 0 && parte("Los lugares", "sitios", h("h2", {}, "Los lugares"), x.ruta ? mapaRuta(x.ruta) : mapaRelato(x.sitios), h("ol", { class: "leyenda" }, (x.ruta ? [...x.ruta, ...x.sitios.filter(l => !x.ruta.includes(l))] : x.sitios).map(l => h("li", {}, h("button", { class: "enlace", onclick: () => ir("lugares/" + l) }, L[l].n), L[l].z !== L[l].n && ` ${L[l].z}`))), h("p", { class: "nota" }, "Son los sitios que salen en esta historia. Que uno esté en el mapa no quiere decir que la persona pasara por allí."));
  const saber = [["Lo que cuenta la familia", x.familia, "familia"], ["Lo que está probado", x.documentos, "documento"], ["Lo que falta por saber", x.faltan, "falta"]], fin = x.largo && parte("Qué es seguro y qué no", "saber", h("h2", {}, "Qué es seguro y qué no"), h("p", { class: "nota" }, "Cada capítulo lleva una de estas señales:"), h("dl", { class: "claves" }, Object.keys(CERT).filter(z => z !== "opinion" || x.caps.some(c => c.certeza === z)).map(z => h("div", {}, h("dt", { class: "certeza z-" + z }, CERT[z]), h("dd", {}, CERTQ[z])))), h("div", { class: "tresp" }, saber.map(([a, l, z]) => h("div", { class: "z-" + z }, h("h3", {}, a), l.length ? h("ul", {}, l.map(q => h("li", {}, q))) : h("p", { class: "nota" }, "Nada anotado por ahora.")))));
  const papeles = !x.largo && x.docs.length > 0 && parte("Los documentos", "papeles", h("h2", {}, "Los documentos"), x.docs.map(filaD));
  const i = A.relatos.findIndex(q => q.id === id), sig = A.relatos[(i + 1) % A.relatos.length].id, ve = e => { nav.classList.remove("abierto"); abrir.setAttribute("aria-expanded", false); e.scrollIntoView({ behavior: calma() ? "auto" : "smooth" }); e.focus({ preventScroll: true }) };
  const abrir = h("button", { class: "abrir", "aria-expanded": false, onclick: () => abrir.setAttribute("aria-expanded", nav.classList.toggle("abierto")) }), nav = h("nav", { class: "indicer", "aria-label": "Índice de la historia" }, abrir, h("div", { class: "lista-cap" }, sec.map(([t, e]) => h("button", { onclick: () => ve(e) }, t)))), bot = [...nav.lastChild.children];
  nav.onkeydown = e => { if (e.key === "Escape" && nav.classList.contains("abierto")) { e.stopPropagation(); nav.classList.remove("abierto"); abrir.setAttribute("aria-expanded", false); abrir.focus() } };
  vista.replaceChildren(nav, h("article", { class: "relato", style: `--c:${color(RAMA[x.r])};--o:${tinta(RAMA[x.r])}` }, h("div", { class: "entrada-r" }, h("button", { class: "enlace", onclick: () => ir(vuelta || "historias") }, vuelta ? "← Volver a las historias filtradas" : "← Todas las historias"), h("p", { class: "cap" }, x.epoca), h("h1", {}, x.t), h("p", { class: "ent" }, x.s), h("div", { class: "gentes" }, x.ps.map(n => h("button", { class: "quien", onclick: () => persona(n) }, sello(n, 1), nom(n)))),
      !x.largo && x.pronto && h("p", { class: "aviso" }, "Esto es solo un resumen. El relato completo se está escribiendo.")),
    caps, crono, mapa, papeles, fin, x.enlaza.length > 0 && h("section", { class: "enlaza" }, h("h2", {}, "Esta historia va unida a"), x.enlaza.map(i => { const y = relato(i); return h("button", { class: "ir-relato", onclick: () => ir("historias/" + i) }, h("small", {}, y.largo ? y.epoca : "En preparación"), h("b", {}, y.t), h("span", { "aria-hidden": "true" }, "→")) })), h("button", { class: "sigue", onclick: () => ir("historias/" + sig) }, h("small", {}, "Otra historia"), h("b", {}, relato(sig).t))));
  /* los nombres, enlazados: la primera vez en cada capítulo */
  { const todo = [x.s, ...x.caps.flatMap(c => [...c.p, ...(c.tabla?.leer || [])]), ...x.familia, ...x.documentos, ...x.faltan], base = { yo: "r:" + id, r: x.r, ps: x.ps, todo }, cx = ENL.contexto({ ...base, docs: x.docs }); sec.forEach(([, e]) => ENL.en(e, e.dataset.cap ? { ...cx, docs: x.caps[e.dataset.cap].docs.length ? x.caps[e.dataset.cap].docs : x.docs } : cx)); ENL.en(vista.querySelector(".entrada-r .ent"), cx) }
  vista.querySelector(".entrada-r").prepend(...[ENL.volver()].filter(Boolean));
  /* capítulo en el que se está, para el índice */
  const marca = () => { const y = vista.getBoundingClientRect().top + innerHeight * .35; let a = -1; sec.forEach(([, e], j) => { if (e.getBoundingClientRect().top <= y) a = j }); if (vista.scrollTop + vista.clientHeight >= vista.scrollHeight - 4) a = sec.length - 1; bot.forEach((b, j) => b.setAttribute("aria-current", j === a)); abrir.textContent = a < 0 ? "Índice" : `${a + 1} de ${sec.length} · ${sec[a][0]}`; const r = nav.getBoundingClientRect(); nav.classList.toggle("tapado", innerWidth > 1240 && $$(".relato .foto .marco").some(f => { const q = f.getBoundingClientRect(); return q.left < r.right && q.top < r.bottom + 12 && q.bottom > r.top - 12 })); vista.style.setProperty("--vw", vista.clientWidth + "px"); nav.style.setProperty("--av", Math.round(100 * vista.scrollTop / Math.max(1, vista.scrollHeight - vista.clientHeight)) + "%") };
  vista.onscroll = marca; marca()
}
/* ruta de un viaje entre Bizkaia y Argentina. Cada orilla va a su escala y el océano, encogido: es un esquema */
function mapaRuta(ids) {
  const W = 900, H = 560, es = p => [610 + (xy(...p)[0] + 456) * .27, 40 + (xy(...p)[1] + 400) * .27], am = p => [70 + (p[0] + 76) * 8.6 * 1.3, 30 + (-p[1] - 17) * 9 * 1.36], donde = id => (L[id].fuera ? am : es)([L[id].lon, L[id].lat]), tr = (q, f) => q.map((p, i) => (i ? "L" : "M") + f(p).map(v => v.toFixed(1)).join(" ")).join("");
  const g = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "mapa mapita ruta", role: "img", "aria-label": "Ruta posible: " + ids.map(i => L[i].n).join(", ") });
  s("path", { d: tr([...M.cantabrico, ...M.portugal, ...M.sur, ...M.pirineo], es) + "Z", class: "tierra" }, g); M.sudamerica.forEach(([z, q]) => s("path", { d: tr(q, am) + "Z", class: z === "ARG" ? "tierra" : "vecino" }, g));
  s("text", { x: 480, y: 330, class: "marx", "text-anchor": "middle", "font-size": 21 }, g, "Océano Atlántico");
  const ps = ids.map(donde); for (let i = 1; i < ps.length; i++) { const [a, b] = [ps[i - 1], ps[i]], mar = L[ids[i]].fuera !== L[ids[i - 1]].fuera; s("path", { class: "viaje", d: mar ? `M${a}C${a[0] - 60} ${a[1] - 45} ${a[0] - 190} ${a[1] + 60} ${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 - 10}S${b[0] + 90} ${b[1] + 10} ${b}` : `M${a}L${b}` }, g) }
  ps.forEach(([x, y], i) => { s("rect", { x: x - 18, y: y - 18, width: 36, height: 36, rx: 18, class: "pt" }, g); s("text", { x, y: y + 6, "text-anchor": "middle", class: "num" }, g, i + 1); const f = L[ids[i]].fuera, fi = i === ids.length - 1; s("text", { x: f ? fi ? x : x + 12 : x + 26, y: f ? fi ? y - 26 : y + 38 : y + 6, "text-anchor": f && fi ? "middle" : "start", class: "nl" }, g, L[ids[i]].n) });
  return h("div", { class: "mapas" }, g, h("p", { class: "nota ruta-n" }, "Ruta posible, dibujada para situarse. No sabemos de qué puerto salieron, en qué barco ni si pasaron por Buenos Aires. El océano no está a escala."))
}
/* mapa pequeño y fijo: marcas numeradas como la lista de debajo; las que se pisan se juntan. América va aparte */
function mapaRelato(ids) {
  const dibuja = (l, pr, formas, min, txt) => { const W = 900, H = 520, pts = l.map(id => [ids.indexOf(id) + 1, ...pr(L[id].lon, L[id].lat)]), xs = pts.map(p => p[1]), ys = pts.map(p => p[2]), a = Math.max(Math.max(...xs) - Math.min(...xs), min), b = Math.max(Math.max(...ys) - Math.min(...ys), min * H / W), k = Math.min((W - 170) / a, (H - 120) / b), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2, f = ([x, y]) => [(x - cx) * k + W / 2, (y - cy) * k + H / 2];
    const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "mapa mapita", role: "img", "aria-label": txt + ": " + l.map(id => L[id].n).join(", ") }), tr = q => q.map((p, i) => (i ? "L" : "M") + f(pr(...p)).map(v => v.toFixed(1)).join(" ")).join(""); formas(svg, tr, (t, lo, la) => { const [x, y] = f(pr(lo, la)); if (x > 60 && x < W - 60 && y > 24 && y < H - 14) s("text", { x, y, class: "region", "text-anchor": "middle", "font-size": 17 }, svg, t) });
    const gs = []; pts.forEach(([n, x, y]) => { const [X, Y] = f([x, y]), g = gs.find(q => Math.hypot(q.x - X, q.y - Y) < 46 + 9 * q.n.length); g ? g.n.push(n) : gs.push({ x: X, y: Y, n: [n] }) });
    const cajas = gs.map(g => ({ x: g.x - 20, y: g.y - 20, w: 40, h: 40 }));
    gs.forEach(g => { const t = g.n.length > 3 ? g.n[0] + " a " + g.n.at(-1) : g.n.join(" · "), seguido = g.n.length <= 3 || g.n.at(-1) - g.n[0] === g.n.length - 1, tt = seguido ? t : g.n.join(" · "), w = Math.max(36, tt.length * 9 + 18); s("rect", { x: g.x - w / 2, y: g.y - 18, width: w, height: 36, rx: 18, class: "pt" }, svg); s("text", { x: g.x, y: g.y + 6, "text-anchor": "middle", class: "num" }, svg, tt);
      if (g.n.length === 1) { const nm = L[ids[g.n[0] - 1]].n, an = nm.length * 9.2, op = [[g.x + 26, g.y + 6, "start", g.x + 26], [g.x - 26, g.y + 6, "end", g.x - 26 - an], [g.x, g.y - 26, "middle", g.x - an / 2], [g.x, g.y + 38, "middle", g.x - an / 2]].find(([, y, , x0]) => x0 > 6 && x0 + an < W - 6 && y < H - 6 && !cajas.some(c => x0 < c.x + c.w && x0 + an > c.x && y - 16 < c.y + c.h && y + 5 > c.y && !(c.x === g.x - 20 && c.y === g.y - 20))); if (op) { s("text", { x: op[0], y: op[1], "text-anchor": op[2], class: "nl" }, svg, nm); cajas.push({ x: op[3], y: op[1] - 16, w: an, h: 21 }) } } });
    return svg };
  const aqui = ids.filter(l => !L[l].fuera && L[l].lat), alla = ids.filter(l => L[l].fuera), pen = [...M.cantabrico, ...M.portugal, ...M.sur, ...M.pirineo];
  return h("div", { class: "mapas" + (aqui.length && alla.length ? " dos" : "") },
    aqui.length > 0 && dibuja(aqui, xy, (g, tr, letra) => { for (const z of ["francia", "africa"]) s("path", { d: tr(M[z]) + "Z", class: "vecino" }, g); s("path", { d: tr(pen) + "Z", class: "tierra" }, g); M.islas.forEach(q => s("path", { d: tr(q) + "Z", class: "tierra" }, g)); s("path", { d: tr(M.raya), class: "frontera" }, g); Object.values(M.rios).forEach(q => s("path", { d: tr(q), class: "rio" }, g)); M.rotulos.forEach(([t, a, b]) => letra(t, a, b)) }, aqui.length === 1 ? 420 : 80, "Mapa"),
    alla.length > 0 && dibuja(alla, (lo, la) => [lo * 8.6, -la * 9], (g, tr) => M.sudamerica.forEach(([z, q]) => s("path", { d: tr(q) + "Z", class: z === "ARG" ? "tierra" : "vecino" }, g)), 300, "Mapa de Argentina"))
}

/* ---------- Avance ---------- */
/* «Ana y Juan, probables» si todos valen lo mismo; si no, cada uno con lo suyo */
const nombres = l => { const q = n => P[n].porDecidir ? "nombre por decidir" : ({ probable: "probable", familia: "según la familia" })[P[n].nivel], y = a => a.join(", ").replace(/, ([^,]*)$/, " y $1"), i = l.every(n => q(n) === q(l[0])); return i ? y(l.map(n => P[n].nombre)) + (q(l[0]) ? ", " + (q(l[0]) + (q(l[0]) === "probable" && l.length > 1 ? "s" : "")) : "") : l.map(n => P[n].nombre + (q(n) ? ` (${q(n)})` : "")).join(" y ") };
const RAIZ = { jaen: 4, lugo: 10, airabella: 11, zamora: 6, valladolid: 7 }, HILOS = Object.keys(RAIZ); // a qué persona del árbol corresponde cada rama
const bajo = n => { const o = [], f = k => { if (k < 64 || P[k]) { o.push(k); f(2 * k); f(2 * k + 1) } }; f(n); return o };
const ESTADO = { si: ["✓", "Hecho"], casi: ["◐", "A medias"], no: ["○", "Falta"] };
function avance() {
  const RA = HILOS.map(i => ({ i, ...(window.AVANCE || {})[i], n: RAIZ[i] })).filter(r => r.t), AN = (window.AVANCE || {}).antiguos, ANT = AN && { n: 1, t: "Los antepasados más antiguos", ...AN };
  const mira = r => { const ab = r.n < 8 ? [2 * r.n, 2 * r.n + 1] : [r.n], pa = ab.flatMap(n => [2 * n, 2 * n + 1]), c = pa.filter(n => P[n]?.nombre).length, si = ab.filter(n => P[n]?.nivel === "confirmado").length; return [
    [ab.every(n => P[n]?.nombre) ? "si" : "casi", ab.map(n => P[n]?.nombre || "?").join(" y ")], A.objetivos[r.i]?.pueblo || ["no", "Sin saber"],
    [pa.every(n => P[n]?.nivel === "confirmado") ? "si" : c ? "casi" : "no", c ? nombres(pa.filter(n => P[n]?.nombre)) + (c < pa.length ? (pa.length - c > 1 ? ". Faltan " + (pa.length - c) : ". Falta uno") : "") : "Solo los apellidos"], [si === ab.length ? "si" : si ? "casi" : "no", si ? ab.filter(n => P[n]?.nivel === "confirmado").map(n => P[n].nombre).join(" y ") : "Ninguno todavía"]] };
  const CO = ["Nombre de los bisabuelos", "De qué pueblo eran", "Nombre de sus padres", "Documento que lo pruebe"], F = RA.map(r => [r, mira(r)]), todo = F.flatMap(x => x[1]), nn = e => todo.filter(x => x[0] === e).length;
  const listado = (t, x) => h("div", {}, h("h3", {}, t), x?.length ? h("ul", {}, x.map(y => h("li", {}, y))) : h("p", { class: "nota" }, "Nada anotado por ahora."));
  /* cada novedad puede venir como [fecha, texto] o como texto suelto; se alternan las ramas para que salgan todas */
  const porRama = [...RA, ANT].filter(Boolean).map(r => [r.novedades || []].flat().map(x => Array.isArray(x) ? { r, f: x[0], t: x[1] } : { r, t: String(x) })), nov = [...Array(Math.max(0, ...porRama.map(l => l.length)))].flatMap((_, i) => porRama.map(l => l[i]).filter(Boolean));
  vista.replaceChildren(h("div", { class: "avance" }, h("h1", {}, "Qué está hecho y qué falta"), listaNov().length > 0 && h("button", { class: "boton nov-m", onclick: novedades }, "Últimas novedades"), h("p", { class: "intro" }, `Sabemos cómo se llamaban los ocho bisabuelos de Gabriel y Miranda. Ahora buscamos a sus padres. De ${todo.length} metas, ${nn("si")} están hechas, ${nn("casi")} a medias y ${nn("no")} por conseguir.`),
    h("div", { class: "tabla", role: "region", "aria-label": "Tabla de avance", tabindex: 0 }, h("table", {}, h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Rama"), CO.map(c => h("th", { scope: "col" }, c)))), h("tbody", {}, F.map(([r, c]) => h("tr", {}, h("th", { scope: "row" }, h("button", { onclick: () => document.getElementById("r-" + r.i).scrollIntoView({ behavior: calma() ? "auto" : "smooth" }) }, h("i", { class: "bola", style: "background:" + color(r.n) }), h("span", {}, r.t))), c.map(([e, t], j) => h("td", { class: "e-" + e, "data-c": CO[j] }, h("b", {}, h("i", { "aria-hidden": "true" }, ESTADO[e][0]), ESTADO[e][1]), h("span", {}, t)))))))),
    nov.length > 0 && h("section", { class: "rama nov" }, h("h2", {}, "Lo último que se ha encontrado"), nov.slice(0, 10).map(x => h("div", { class: "fila" }, h("i", { class: "bola", style: "background:" + color(x.r.n) }), h("span", {}, h("b", {}, x.t), h("small", {}, [x.r.t, x.f].filter(Boolean).join(" · ")))))),
    h("section", { class: "rama imagenes" }, h("h2", {}, "La biblioteca"), h("p", { class: "cuenta" }, `De ${orden.length} documentos: ${cuentaImg(orden)}`), RA.map(r => { const l = docsDe(r.i), c = conImagen(l), g = porGuardar(l), m = {}; l.filter(k => !copias(k).length).forEach(k => (m[sinImagen(k)[1]] ??= []).push(k)); return h("details", { class: "estado-b", "data-i": r.i }, h("summary", { class: "barra-img" }, h("b", {}, r.t), h("div", { class: "medidor", "aria-hidden": "true" }, c > 0 && h("i", { style: `flex:${c};background:${color(r.n, 0)}` }), g > 0 && h("i", { class: "no", style: "flex:" + g }), l.length - c - g > 0 && h("i", { class: "nada", style: "flex:" + (l.length - c - g) })), h("span", {}, `${c} de ${l.length}`)),
      Object.entries(m).sort((a, b) => (sinImagen(b[1][0])[0] === "falta") - (sinImagen(a[1][0])[0] === "falta") || b[1].length - a[1].length).map(([t, ks]) => h("div", { class: "motivo" }, h("b", {}, `${t}: ${ks.length}`), h("p", {}, ks.map((k, i) => [i > 0 && ", ", h("button", { class: "enlace", onclick: () => visor(k) }, D[k].t)]))))) }), h("p", { class: "nota" }, "En color, los guardados. A rayas, los que se pueden guardar y faltan. En gris, los que no se pueden copiar o aún no se han leído. Pulsa en una rama para ver el motivo de cada uno.")),
    h("h2", { class: "tr" }, "Rama por rama"),
    F.map(([r]) => { const k = bajo(r.n), a = k.filter(n => P[n]?.nombre && !P[n].porDecidir && !floja(n)).length, de = k.filter(n => P[n]?.porDecidir).length, b = k.filter(n => P[n] && !P[n].nombre).length, pi = k.filter(floja).length, c = k.length - a - b - pi - de, co = color(r.n, 0);
      return h("section", { class: "rama", id: "r-" + r.i }, h("div", { class: "tit" }, h("div", {}, h("h2", {}, r.t), h("p", {}, r.z + " · actualizado: " + r.hora)), h("span", { class: "est" }, r.est)),
        h("div", { class: "medidor", "aria-hidden": "true" }, a > 0 && h("i", { style: `flex:${a};background:${co}` }), b + de > 0 && h("i", { style: `flex:${b + de};background:${co};opacity:.38` }), c > 0 && h("i", { class: "no", style: "flex:" + c })),
        h("p", { class: "cuenta" }, `De ${k.length} personas de esta parte del árbol: ${a} con nombre, ${de ? de + " con el nombre por decidir, " : ""}${b} solo con apellidos, ${pi ? pi + " que son solo posibles " : ""}y ${c} por descubrir.`),
        h("div", { class: "tres" }, listado("Lo que tenemos", r.hecho), listado("Buscando ahora", r.busca), listado("Lo que falta", r.falta)),
        h("div", { class: "pies" }, h("button", { class: "boton", onclick: () => ir("arbol/desde-" + r.n) }, "Ver esta rama en el árbol"), h("button", { class: "enlace", onclick: () => { B = { ...VACIO(), hilo: r.i }; ir("documentos/indice") } }, "Ver sus documentos"))) }),
    ANT && h("section", { class: "rama", id: "r-antiguos" }, h("div", { class: "tit" }, h("div", {}, h("h2", {}, ANT.t), h("p", {}, [ANT.z, ANT.hora && "actualizado: " + ANT.hora].filter(Boolean).join(" · "))), ANT.est && h("span", { class: "est" }, ANT.est)), h("div", { class: "tres" }, listado("Lo que tenemos", ANT.hecho), listado("Buscando ahora", ANT.busca), listado("Lo que falta", ANT.falta)), h("div", { class: "pies" }, h("button", { class: "boton", onclick: () => ir("arbol/linea") }, "Ver la línea hacia 1500"))),
    window.VIVO?.fallan.length > 0 && h("p", { class: "nota" }, `A medio escribir ahora mismo: ${window.VIVO.fallan.join(", ")}. Se vuelve a probar solo.`),
    RA.length < 5 && h("p", { class: "nota" }, "Alguna rama no ha podido cargarse. Vuelve a abrir la página en un momento."), h("p", { class: "nota centro" }, "Esta página se actualiza sola mientras la investigación avanza.")));
  $$(".avance .rama").forEach(e => { const r = RA.find(r => "r-" + r.i === e.id), ps = r ? bajo(r.n).filter(n => P[n]?.nombre && !floja(n) && gen(n) < 6) : []; ENL.en(e, ENL.contexto({ sinCortos: true, ps, r: r && ENL.RAMA_H[r.i], docs: r ? docsDe(r.i) : [], todo: r ? [r.hecho, r.busca, r.falta].flat().filter(x => typeof x === "string") : [] })) })
}
/* documentos de cada rama; en Zarauza se reparten entre Lugo y Airabella */
const docsDe = i => orden.filter(k => i === "lugo" ? D[k].r === "zarauza" && !A.deAirabella.includes(k) : i === "airabella" ? A.deAirabella.includes(k) : TEXTOS_DE[D[k].r].includes(i));

/* ---------- Buscador y rutas ---------- */
const abreB = () => BUSCA.abre(); // buscador.js
{ const b = botonPDF(); b.classList.add("pill"); $("#abrir").before(b) } $("#abrir").onclick = abreB; $("#marca").onclick = () => ir("arbol");
["#buscar", "#visor"].forEach(d => $(d).addEventListener("click", e => { if (e.target === e.currentTarget) e.currentTarget.close() }));
addEventListener("keydown", e => { if ((e.metaKey || e.ctrlKey) && e.key === "k") { e.preventDefault(); if (!$("dialog[open]")) abreB() } else if (e.key === "Escape" && !$("dialog[open]")) cierra(); else if ($("#visor").open && !$("#lupa").open && /Arrow(Left|Right)/.test(e.key)) { e.preventDefault(); $$("#visor .barra [data-m]")[e.key === "ArrowLeft" ? 0 : 1]?.click() } });
const pestanas = (t, a, f) => { sub.hidden = false; sub.replaceChildren(...t.map((x, i) => h("button", { "aria-current": i === a, onclick: () => f(i) }, x))) };
const V = { arbol: ["Árbol", arbol], documentos: ["Biblioteca", documentos], tiempo: ["Cronología", tiempo], lugares: ["Lugares", lugares], historias: ["Historias", historias], avance: ["Avance", avance] };
Object.keys(V).forEach(k => $("#nav").append(h("button", { "data-v": k, onclick: () => { if (k === "documentos" || k === "tiempo") { E.rama = null; B = VACIO() } ir(k) } }, k === "avance" && h("i", { class: "aro", "aria-hidden": "true", style: `--h:${Math.round(Object.keys(P).filter(n => n > 1 && n < 64 && P[n].nombre && !P[n].porDecidir).length / 62 * 100)}%` }), V[k][0])));
function ir(r) { if (location.hash === "#" + r) ruta(); else location.hash = r }
function ruta() {
  let [v, x] = decodeURIComponent(location.hash.slice(1)).split("/"); if (v === "resumen") v = "historias"; const sola = v === "persona" && P[+x] ? +x : 0; if (sola) x = null; if (!V[v]) v = "arbol"; if (cam) cancelAnimationFrame(cam.id); cam = null; alAnio = null; vista.onscroll = null; sub.hidden = true; globo.hidden = true; epoca.hidden = true; panel.hidden = true; panel.classList.remove("pagina"); document.body.classList.remove("conficha", "apartado");
  vista.className = v === "arbol" || v === "lugares" ? "" : "scroll"; vista.scrollTop = 0; document.body.dataset.v = v; regla.hidden = v === "historias" || v === "avance"; $$("#nav button").forEach(b => b.setAttribute("aria-current", b.dataset.v === v));
  V[v][1](x); if (sola) { panel.classList.add("pagina"); panel.hidden = false; ficha(sola) } zoom.hidden = !cam; if (E.anio && (v === "tiempo" || v === "documentos")) alAnio(E.anio)
}

/* ---------- Novedades y actualización sola ----------
   vivo.js avisa de que hay datos nuevos. Aquí se ve qué ha cambiado, se apunta y se repinta sin perder el sitio. */
const vuelve = guardado("sitio", sessionStorage); sessionStorage.removeItem("familia.sitio");
const corta = x => { let v = 5381; for (let i = 0; i < x.length; i++) v = v * 33 ^ x.charCodeAt(i); return (v >>> 0).toString(36) };
const huellas = () => { const o = {}, pon = (k, x) => o[k] = corta(JSON.stringify(x, (q, v) => q === "cadena" || q === "porUnion" ? undefined : v)) /* sin lo que se calcula */; for (const n in P) if (n > 7) pon("p:" + n, P[n]); for (const [n, x] of Object.entries(window.VIDAS || {})) if (n > 5) pon("v:" + n, x); for (const k in L) pon("l:" + k, L[k]);
  for (const k in D) { pon("d:" + k, D[k]); if (window.TEXTOS?.[k]) pon("t:" + k, { ...window.TEXTOS[k], imagenes: 0 }); const im = todasDe(k).map(m => m.src).sort(); if (im.length) pon("i:" + k, im) } for (const [k, x] of Object.entries(window.RELATOS || {})) pon("r:" + k, x); catalogo().forEach(e => esFoto(e) && pon("f:" + e.archivo, e)); pon("resto", [EV, window.AVANCE, A]); return o };
const quien = k => { const [t, ...r] = k.split(":"), i = r.join(":"); return t === "v" ? "p:" + i : t === "t" || t === "i" ? "d:" + i : t === "f" ? "l:" + (lugaresDe(catalogo().get(i) || {})[0] || "") : k };
const PESO = { v: 0, r: 1, p: 2, f: 3, i: 4, t: 5, l: 6, d: 7 }, DICE = { v: ["Su vida, contada", "Su vida, ampliada"], r: ["Relato completo", "Relato ampliado"], p: ["Entra en el árbol", "Ficha corregida"], f: ["Fotografía histórica", "Fotografía histórica"], i: ["Imágenes guardadas", "Imágenes nuevas"], t: ["Su historia, escrita", "Su historia, ampliada"], l: ["Lugar nuevo", "Lugar actualizado"], d: ["Documento nuevo", "Documento corregido"] };
const deDonde = k => { const [t, i] = k.split(":"), hi = D[i] && hiloDe(i); return window.VIVO?.fecha[window.VIVO.de[k] || (t === "i" ? `originales/${hi}/catalogo.js` : t === "f" ? i.replace(/[^/]+$/, "catalogo.js") : "datos.js")] || Date.now() };
let marca0 = null;
function apunta(difs, viejas) { const nueva = difs.filter(k => PESO[k.split(":")[0]] != null && !/^p:[1-7]$/.test(quien(k))).map(k => { const h = deDonde(k), c = k[0] === "p" && (A.cambios || []).find(c => c.solo && "p:" + c.p === k && Math.abs(h - Date.parse(c.h)) < 18e5); return { k, h, y: k in viejas ? 1 : 0, ...(c && { t: c.t, solo: 1 }) } }); if (!nueva.length) return; const s0 = new Set(nueva.map(x => x.k)); NOV = [...nueva, ...NOV.filter(x => x.solo || !s0.has(x.k))].slice(0, 300); guarda("novedades2", NOV) }
function arranca() {
  const h0 = guardado("huellas2"), h1 = huellas(); marca0 = h1;
  if (h0) apunta(Object.keys(h1).filter(k => h0[k] !== h1[k]), h0);
  else { apunta(Object.keys(h1).filter(k => /^[vr]:/.test(k)), {}); (A.cambios || []).forEach(c => NOV.push({ k: "p:" + c.p, h: Date.parse(c.h), y: 1, t: c.t, solo: c.solo })); guarda("novedades2", NOV) }
  guarda("huellas2", h1)
}
document.addEventListener("error", e => { const f = e.target.tagName === "IMG" && e.target.closest("figure.lamina"); if (f) f.dataset.falta = e.target.getAttribute("src").split("?")[0] }, true);
const cambios = new Set(); let pendiente = false;
const APP = window.APP = {
  /* datos nuevos: se cambian por dentro, en los mismos objetos, para que todo siga enlazado */
  cambia() {
    const N = window.ARBOL; if (N !== A) { [[P, N.personas], [D, N.docs], [L, N.lugares]].forEach(([a, b]) => { for (const k in a) if (!(k in b)) delete a[k]; Object.assign(a, b) }); EV.splice(0, EV.length, ...N.eventos); for (const k in N) if (!["personas", "docs", "lugares", "eventos"].includes(k)) A[k] = N[k]; window.ARBOL = A }
    const todos = lista === orden; orden.splice(0, orden.length, ...Object.keys(D).sort((a, b) => (anioDoc(a) || 9999) - (anioDoc(b) || 9999))); if (!todos) lista = lista.filter(k => D[k]); catN = -1; LAZOS = null; genteR = {}; ENL.olvida(); window.BUSCA?.olvida();
    const h1 = huellas(), dif = [...new Set([...Object.keys(h1), ...Object.keys(marca0)])].filter(k => h1[k] !== marca0[k]); if (!dif.length) return;
    apunta(dif.filter(k => k in h1), marca0); marca0 = h1; guarda("huellas2", h1); dif.forEach(k => cambios.add(quien(k))); montaRegla();
    if (!leyendo()) repinta(); else if (leeAlgo(cambios)) avisa(repinta); else pendiente = true
  },
  /* imágenes citadas que aún no estaban guardadas: no dejan hueco, y aparecen cuando llegan */
  llegan() { $$("[data-falta]").forEach(f => { if (!window.VIVO.ficheros.has(f.dataset.falta)) return; const i = f.querySelector("img"), u = f.dataset.falta; delete f.dataset.falta; f.querySelector(".rota")?.classList.remove("rota"); i.src = u + "?t=" + Date.now() }) },
  recarga() { const f = () => { guarda("sitio", sitio(), sessionStorage); location.reload() }; leyendo() ? avisa(f) : f() }
};
const leyendo = () => !!$("dialog[open]") || /^(INPUT|SELECT)$/.test(document.activeElement?.tagName) && document.activeElement.type !== "range" || !!$(".lienzo.arr") || (!panel.hidden && (panel.scrollTop > 40 || panel.classList.contains("pagina"))) || (document.body.dataset.v === "historias" && vista.scrollTop > 150);
/* ¿ha cambiado justo lo que se está leyendo? */
const leeAlgo = c => { if ($("#visor").open) return c.has("d:" + $("#visor").dataset.k); if (!panel.hidden) return PA?.t === "persona" ? c.has("p:" + PA.n) || (P[PA.n]?.docs || []).some(k => c.has("d:" + k)) || (PA.n < 8 && [...c].some(k => k[0] === "p")) : c.has("l:" + PA?.id); return c.has("r:" + location.hash.split("/")[1]) };
function avisa(f) { $("#hay")?.remove(); const b = h("button", { id: "hay", onclick: () => { b.remove(); f() } }, h("i", { class: "punto" }), "Hay novedades"); b.setAttribute("aria-live", "polite"); ($("dialog[open]") || document.body).append(b) }
/* dónde está el usuario: vista, ficha, pestaña, zoom y altura de lectura */
const sitio = () => { const a = document.activeElement; return { r: location.hash, y: vista.scrollTop, E: { ...E }, B: { ...B }, cam: cam && { v: cam.meta || cam.v, antesF: cam.antesF }, pa: panel.hidden ? null : { ...PA, y: panel.scrollTop, pag: panel.classList.contains("pagina") }, ap: document.body.classList.contains("apartado"), ab: $$("details").map(e => e.open), vis: $("#visor").open && $("#visor").dataset.k ? { k: $("#visor").dataset.k, y: $("#visor").scrollTop } : null, foco: a?.dataset?.n && !panel.contains(a) ? `.gajo[data-n="${a.dataset.n}"]` : a?.dataset?.l ? `[data-l="${a.dataset.l}"]` : null } };
function coloca(q) {
  Object.assign(E, q.E); B = q.B; ruta(); if (cam) cancelAnimationFrame(cam.id);
  if (cam && q.cam) { cam.meta = null; cam.v = q.cam.v; cam.antesF = q.cam.antesF; cam.pinta() }
  const p = q.pa; if (p) { if (p.t === "persona") ficha(p.n, p.tab); else if (p.t === "lugar" && L[p.id]) { PA = { t: "lugar", id: p.id }; abreLugar(p.id) } else if (p.t === "nov") novedades(); else { const e = EV.find(e => e.a === p.a && e.t === p.e); e && pista(e) } panel.classList.toggle("pagina", !!p.pag); document.body.classList.toggle("apartado", q.ap); panel.scrollTop = p.y } else { panel.hidden = true; document.body.classList.remove("conficha", "apartado") }
  $$("details").forEach((e, i) => e.open = !!q.ab[i]); vista.scrollTop = q.y; if (q.vis && D[q.vis.k]) { visor(q.vis.k); $("#visor").scrollTop = q.vis.y } if (q.foco) $(q.foco)?.focus({ preventScroll: true })
}
function repinta() { pendiente = false; cambios.clear(); $("#hay")?.remove(); if ($("#lupa").open) $("#lupa").close(); coloca(sitio()) }
["#visor", "#buscar"].forEach(d => $(d).addEventListener("close", () => { if (pendiente && !leyendo()) repinta() }));
const hora = x => { const d = new Date(x), hoy = new Date().toDateString() === d.toDateString(), t = d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }); return hoy ? t : d.toLocaleDateString("es-ES", { day: "numeric", month: "short" }) + ", " + t };
function abreNov(x) { const [t, ...r] = x.k.split(":"), i = r.join(":"); if (t === "p" || t === "v") persona(+i); else if (t === "r") ir("historias/" + i); else if (t === "l") ir("lugares/" + i); else if (t === "f") { const o = fondo().find(o => o.fs.some(m => m.src === i)); o && abreP(o) } else visor(i) }
const tituloNov = k => { const [t, ...r] = k.split(":"), i = r.join(":"); return t === "p" || t === "v" ? P[i] && nom(i) : t === "r" ? relato(i)?.t : t === "l" ? L[i]?.n : t === "f" ? sinRotulo(catalogo().get(i)?.titulo) : D[i]?.t };
/* una línea por persona, documento o lugar, con lo más reciente e importante primero */
const listaNov = () => { const u = new Set(); return [...NOV].filter(x => tituloNov(x.k)).sort((a, b) => Math.round((b.h - a.h) / 6e5) || PESO[a.k[0]] - PESO[b.k[0]] || b.h - a.h).filter(x => { const q = quien(x.k) + (x.solo ? x.t : ""); return !u.has(q) && u.add(q) }) };
const filaN = x => h("button", { class: "nov1", onclick: () => abreNov(x) }, h("span", { class: "h" }, hora(x.h)), h("span", {}, h("b", {}, tituloNov(x.k)), h("small", {}, x.t || DICE[x.k[0]][x.y])), !x.v && h("i", { class: "punto" }));
function ultimas(n) { const l = listaNov(); return l.length > 0 && h("div", { class: "ultimas" }, h("h2", {}, "Últimas novedades"), l.slice(0, n).map(filaN), l.length > n && h("button", { class: "enlace", onclick: novedades }, `Ver las ${l.length}`)) }
function novedades() { PA = { t: "nov" }; const l = listaNov(); abre(h("div", { class: "cabeza" }, h("div", {}, h("h2", {}, "Últimas novedades"), h("p", {}, "Lo que ha ido cambiando, de lo más nuevo a lo más antiguo"))), l.some(x => !x.v) && h("button", { class: "enlace", onclick: () => { NOV.forEach(x => x.v = 1); guarda("novedades2", NOV); repinta() } }, "Marcar todo como visto"), h("div", { class: "ultimas" }, l.slice(0, 80).map(filaN))) }

arranca(); montaRegla(); addEventListener("hashchange", () => ENL.vuelto() || ruta()); let ancho = movil(), pie = vertical(); addEventListener("resize", () => { if (window.PAPEL) return; const g = pie !== vertical(); pie = vertical(); if (ancho !== movil()) { ancho = movil(); ruta() } else { cam && (g && cam.gira ? cam.gira() : cam.pinta()); vista.style.setProperty("--vw", vista.clientWidth + "px") } }); vuelve ? coloca(vuelve) : ruta();
