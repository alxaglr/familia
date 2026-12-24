/* Los nombres enlazados dentro de los textos y «Dónde aparece». Usa lo que define app.js.
   Las ramas no escriben enlaces: se buscan al pintar. En caso de duda, no se enlaza.
   Para un caso difícil: [[p:10|Manuel]], [[l:huelma|el pueblo]], [[d:lista1936|la lista]], [[r:cines|los cines]]. */
const ENL = window.ENL = (() => {
  /* sin tildes, letra a letra, para que las posiciones valgan en el texto original */
  const liso = t => t.replace(/[^\x00-\x7f]/g, c => { const d = c.normalize("NFD")[0]; return d.length === c.length ? d : c });
  const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), partes = ap => (ap || "").match(/(?:(?:de la|de los|del|de) )?[A-ZÁÉÍÓÚÑ][^ ]*/g) || [];
  const existe = k => { const [t, r] = trozo(k), i = r.split(/[#/]/)[0]; return t === "p" ? !!P[i]?.nombre : t === "l" ? !!L[i] : t === "d" ? !!D[i] : t === "r" ? !!A.relatos.some(q => q.id === i) : t === "a" ? !!P[i] : false };
  const trozo = k => { const i = k.indexOf(":"); return [k.slice(0, i), k.slice(i + 1)] };

  /* ---------- Qué formas de nombrar hay ---------- */
  let formas = null, busca = null, dobles = new Set(), par = [];
  function monta() {
    formas = new Map(); dobles = new Set(); const pon = (f, x) => { f = liso(f); const l = formas.get(f) || []; if (!l.some(y => y.k === x.k && y.par === x.par)) l.push(x); formas.set(f, l) };
    const gente = (nombre, ap, x) => { const a = partes(ap); if (a.length > 1) pon(`${nombre} ${a.join(" ")}`, { ...x, c: 2 }); if (a.length) pon(`${nombre} ${a[0]}`, { ...x, c: a.length > 1 ? 1 : 2 }); pon(nombre, { ...x, c: 0 });
      /* «Antonia Pardo» puede ser Antonia Bonifacia Pardo: cuenta como duda */
      if (x.n > 7 && nombre.includes(" ")) for (const z of nombre.split(" ")) if (z !== "de") { if (a.length) pon(`${z} ${a[0]}`, { ...x, c: 1, medio: 1 }); if (a.length > 1) pon(`${z} ${a.join(" ")}`, { ...x, c: 1, medio: 1 }) } };
    Object.keys(P).map(Number).forEach(n => { const p = P[n]; if (n > 1 && p.nombre && !p.porDecidir) gente(p.nombre, p.apellidos, { k: "p:" + n, n }); (A.alias?.p?.[n] || []).forEach(f => pon(f, { k: "p:" + n, n, c: f.includes(" ") ? 2 : 0 })) });
    par = lista0(A.parientes).filter(q => existe(q.va)); par.forEach((q, i) => gente(q.n, q.ap, { k: q.va, par: "x" + i, de: q.de }));
    const sitio = (k, f) => { if (formas.get(liso(f))?.some(x => x.lu && x.k !== "l:" + k)) dobles.add(liso(f)); pon(f, { k: "l:" + k, lu: 1 }) };
    const rel = (k, f) => pon(f, { k: "r:" + k, re: 1, si: L[k] ? "l:" + k : null });
    A.relatos.forEach(q => { rel(q.id, q.t); (A.alias?.r?.[q.id] || []).forEach(f => rel(q.id, f)) });
    Object.keys(L).forEach(k => { if (k === "pajarillo") return; [L[k].n.replace(/ \(.*/, ""), ...(A.alias?.l?.[k] || [])].filter(f => !f.includes(",") || /Trascastro/.test(f)).forEach(f => { sitio(k, f); if (/^(La|El) /.test(f)) sitio(k, f[0].toLowerCase() + f.slice(1)) }) });
    lista0(A.apellidosAntiguos).forEach(x => { const n = Object.keys(P).map(Number).sort((a, b) => a - b).find(n => n > 15 && partes(P[n].apellidos)[0] === x.ap); if (n) ["el apellido ", "El apellido ", "los "].forEach(z => pon(z + x.ap, { k: "a:" + n, ap: 1 })) });
    busca = new RegExp("(?<![\\p{L}\\d])(?:" + [...formas.keys()].sort((a, b) => b.length - a.length).map(esc).join("|") + ")(?![\\p{L}\\d])", "gu")
  }
  const nombres = () => { const s = new Set(); Object.values(P).forEach(p => (p.nombre || "").split(" ").forEach(x => s.add(liso(x)))); return s };
  let NOMB = null; const olvida = () => { formas = busca = NOMB = ind = null };

  /* ---------- De quién puede hablar una página ---------- */
  /* ps, sus personas. A su alrededor se cuentan padres, hijos, parejas y hermanos: si dos se llaman igual, no se enlaza ninguno por el nombre solo */
  function contexto(o = {}) {
    if (!formas) monta(); const ps = new Set((o.ps || []).map(Number).filter(n => P[n]?.nombre)), cerca = new Set(ps);
    [...ps].forEach(n => [n >> 1, 2 * n, 2 * n + 1, n ^ 1, 4 * n, 4 * n + 1, 4 * n + 2, 4 * n + 3].forEach(m => m > 1 && P[m]?.nombre && cerca.add(m)));
    const c = { yo: null, docs: [], ...o, ps, cerca, dichos: new Set(), otros: new Set() };
    par.forEach((q, i) => (cerca.has(q.de)) && cerca.add("x" + i));
    /* otras personas con el mismo nombre en la misma página */
    const t = liso([].concat(o.todo || []).join("\n")); if (t) { for (const m of t.matchAll(busca)) { const x = formas.get(m[0]).filter(x => x.c > 0); if (x.length === 1 && seguro(t, m, x[0])) cerca.add(x[0].par || x[0].n) }
      NOMB ??= nombres(); for (const m of t.matchAll(/(?<![\p{L}])([A-Z][a-z]+(?: [A-Z][a-z]+)?) (?:(?:de la|de los|del|de) )?[A-Z][a-z]{2,}/gu)) { const no = m[1].split(" ")[0]; if (NOMB.has(no) && !conocido(m[0], t.slice(m.index, m.index + 60), cerca)) c.otros.add(no) } }
    return c
  }
  const conocido = (x, sigue, cerca) => { for (const [f, l] of formas) if (l.some(q => q.n || q.par) && f.includes(" ") && (sigue.startsWith(f) || f.startsWith(x)) && l.some(q => cerca.has(q.par || q.n))) return true; return [...cerca].some(n => P[n]?.nombre.includes(" ") && x.startsWith(liso(P[n].nombre))) };
  /* lo de alrededor no desmiente que sea ese nombre: ni «un Manuel…», ni «Juan Martínez», ni «San Juan», ni «calle Toro» */
  function seguro(t, m, x) {
    const a = t.slice(Math.max(0, m.index - 40), m.index), d = t.slice(m.index + m[0].length, m.index + m[0].length + 30);
    if (/(?:^|[^\p{L}])(?:[Uu]na?|[Oo]tr[oa]s?|[Aa]quel(?:la)?|[Cc]ierta?|[Aa]lgun|llamad[oa]s?|homonim[oa]|[Ee]l|[Aa]l|[Dd]el|[Ll]a) $/u.test(a) && (x.n || x.par)) return false;
    if (/\b(?:[Cc]alle|[Pp]laza|[Aa]venida|[Pp]aseo|[Rr]egimiento|[Cc]olegio|San|Santa|Santo|Don Juan|[Bb]arco|vapor) (?:de |del |de la )?$/.test(a)) return false;
    const pre = a.match(/([^\s]+) $/)?.[1]; if (pre && /^[A-Z]/.test(pre) && !/[.,;:»)]$/.test(pre) && !x.ap && !x.re) { const ini = /(?:^|[.:;«¿¡\n—]\s*)[A-Z][^\s]* $/.test(a); NOMB ??= nombres(); if (!ini || NOMB.has(pre)) return false }
    if (x.c !== 2 && !x.re && !x.ap && /^ (?:(?:de la|de los|del|de) )?[A-Z]/.test(d) && !(x.lu && /^ (?:de|del) /.test(d))) return false;
    if (x.c === 2 && !x.par && /^ [A-Z][a-z]/.test(d) && partes(P[x.n]?.apellidos).length < 2) return false;
    if (x.lu && (/(?:[Pp]rovincia|Dia|Norte|Diario|Oficial|Universi\w+|Audiencia|[Dd]iocesis|[Oo]bispado|[Rr]eino|Archivo\w*(?: \w+)*|Tribuna) de $/.test(a) || /^ (?:Ruiz|Sanz)/.test(d))) return false;
    if (x.ap && x.k && /^los /.test(m[0]) && /^ [A-Z]/.test(d)) return false;
    return true
  }
  const elige = (t, m, c) => {
    const f = m[0], l = formas.get(f); if (!l || dobles.has(f) || c.yo && (A.noenlaza?.[c.yo] || []).some(q => liso(q) === f)) return null; const g = l.filter(x => x.n || x.par);
    if (g.length) { if (c.sinGente) return null; const esta = x => c.cerca.has(x.par || x.n), de = x => esta(x) || (x.n && x.n > 31 && c.r && ramaDe(x.n) === c.r && x.c === 2), ok = g.filter(x => seguro(t, m, x)); if (ok.length < g.length) return null;
      const mx = g.filter(x => x.c > 0); if (mx.length && mx.length === g.length) { const x = g.length === 1 && !g[0].medio && (g[0].par || g[0].n < 32) ? g[0] : g.filter(de).length === 1 && (g.length === 1 || esta(g.filter(de)[0])) ? g.filter(de)[0] : null; if (x) { c.dichos.add(x.par || x.n); c.cerca.add(x.par || x.n) } return x }
      if (c.sinCortos) return null; const q = g.filter(esta), solo = q.length === 1 && q[0], no = f.split(" ")[0], iguales = [...c.cerca].filter(n => liso(typeof n === "string" ? par[+n.slice(1)].n : P[n].nombre).split(" ")[0] === no);
      /* los hijos repetían el nombre de padres y abuelos: en una lista de hermanos, o hablando de gente antigua, solo se enlaza al hijo por el que sigue la línea */
      if (solo?.n) { const y = c.yo?.[0] === "p" ? +c.yo.slice(2) : 0, a = t.slice(Math.max(0, m.index - 30), m.index), d = t.slice(m.index + f.length, m.index + f.length + 3), lista = /[,;:] $/.test(a) && /^(,| y |;|\.)/.test(d) || /, [A-Z][a-z]+(?: [A-Z][a-z]+)? y $/.test(a); if (y && solo.n !== y >> 1 && (solo.n > 31 ? solo.n !== (y ^ 1) || lista : lista && solo.n >> 1 === y) || !y && solo.n > 31 && lista) return null }
      return solo && iguales.length === 1 && !c.otros.has(no) && (c.ps.has(solo.n) || c.dichos.has(solo.par || solo.n)) ? { ...solo, corto: 1 } : null }
    const x = l[0]; if (!seguro(t, m, x)) return null; return x.re && x.k === c.yo && x.si ? { ...x, k: x.si } : x
  };
  /* «la lista de 1936»: solo si entre los documentos de la página hay uno, y nada más uno, de esa clase y ese año */
  const PAPEL_DE = /(?<![\p{L}])(censo|lista|padron|boletin|esquela|partida|sentencia|expediente|escritura)( electoral| oficial)? (?:de|del) (?:ano )?(\d{4})(?!\d)/gu;
  const papel = (m, c) => { const l = [...new Set(c.docs)].filter(k => D[k] && String(D[k].a).includes(m[3]) && (norm(D[k].k).startsWith(m[1]) || norm(D[k].t).includes(m[1]) || m[1] === "lista" && D[k].k === "Censo")); return l.length === 1 ? { k: "d:" + l[0] } : null };

  /* trozos de un texto: cadenas y { k, t } */
  const MARCA = /\[\[([pldra]:[^\]|]+)(?:\|([^\]]*))?\]\]/g;
  const nombreDe = k => { const [t, r] = trozo(k), i = r.split(/[#/]/)[0]; return t === "p" || t === "a" ? P[i] && nom(+i) : t === "l" ? L[i]?.n : t === "d" ? D[i]?.t : t === "r" ? relato(i)?.t : "" };
  const plano = t => typeof t === "string" && t.includes("[[") ? t.replace(MARCA, (_, k, x) => x || nombreDe(k) || "") : t;
  function trocea(texto, c, todos) {
    if (!formas) monta(); if (texto.includes("[[")) { const o = []; let i = 0; for (const m of texto.matchAll(MARCA)) { o.push(...trocea(texto.slice(i, m.index), c, todos), existe(m[1]) ? { k: m[1], t: m[2] || nombreDe(m[1]), dicho: 1 } : m[2] || ""); i = m.index + m[0].length } return [...o, ...trocea(texto.slice(i), c, todos)] }
    const t = liso(texto), l = []; for (const m of t.matchAll(busca)) { const x = elige(t, m, c); if (x) l.push([m.index, m[0].length, x]) }
    for (const m of t.matchAll(PAPEL_DE)) { const x = papel(m, c); if (x) l.push([m.index, m[0].length, x]) }
    const o = []; let i = 0; l.sort((a, b) => a[0] - b[0]).forEach(([a, n, x]) => { if (a < i || x.k === c.yo || (c.nunca || []).includes(x.k)) return; if (!todos) { if (c.ya?.has(x.k)) return; c.ya?.add(x.k) } if (a > i) o.push(texto.slice(i, a)); o.push({ k: x.k, t: texto.slice(a, a + n), corto: x.corto }); i = a + n }); if (i < texto.length) o.push(texto.slice(i)); return o
  }

  /* ---------- Pintar ---------- */
  const enlace = x => { const a = document.createElement("a"); a.className = "en"; a.href = "#" + destino(x.k); a.dataset.k = x.k; a.textContent = x.t; return a };
  const destino = k => { const [t, r] = trozo(k), i = r.split(/[#/]/)[0]; return t === "p" ? "persona/" + i : t === "l" ? "lugares/" + i : t === "r" ? "historias/" + i : t === "a" ? "arbol/linea-" + i : "documentos" };
  const NO = "a,button,h1,h2,h3,h4,q,summary,label,select,.nota,.certeza,.num,.credito,.rotulo,.nivel,.cap,.sellos,.origen,.leyenda,.donde,svg";
  function en(raiz, c, ya = new Set()) {
    if (!raiz) return; const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT), l = []; while (w.nextNode()) l.push(w.currentNode);
    l.forEach(n => { const tx = n.nodeValue; if (tx.length < 3 || !n.parentElement || n.parentElement.closest(NO)) { if (tx.includes("[[")) n.nodeValue = plano(tx); return } if (window.PAPEL) { if (tx.includes("[[")) n.nodeValue = plano(tx); return }
      const pista = c.pista && !n.parentElement.closest(".fam-t,.duda") || !!n.parentElement.closest(".momento.pista"), o = trocea(tx, { ...c, ya, sinGente: c.sinGente || pista }); if (o.some(x => typeof x !== "string")) n.replaceWith(...o.map(x => typeof x === "string" ? x : enlace(x))) })
  }

  /* ---------- Ir y volver al mismo punto de lectura ---------- */
  const quieto = () => { const v = $("#visor"), l = $$("#vista .par,#vista h2,#vista h3,#vista li,#vista .hito,#vista .fila"), i = l.findIndex(e => e.getBoundingClientRect().bottom > 90); return { ...JSON.parse(JSON.stringify(sitio())), pieza: v.open && !v.dataset.k ? v.dataset.o : null, vy: v.scrollTop, ancla: i < 0 ? null : [i, l[i].getBoundingClientRect().top] } };
  let volviendo = null;
  function ve(k) {
    esconde(); const [t, r] = trozo(k), [i, tab] = r.split("/"), [id, cap] = i.split("#"), antes = location.hash; if (!existe(k)) return;
    try { history.replaceState({ ...history.state, sitio: quieto() }, "") } catch { }
    ENL.viaje = true; const cierraV = () => { ["#lupa", "#visor", "#buscar"].forEach(d => $(d).open && $(d).close()) };
    if (t === "d") { $("#lupa").open && $("#lupa").close(); visor(id) } else { cierraV(); if (t === "p") persona(+id, tab); else ir(t === "l" ? "lugares/" + id : t === "a" ? "arbol/linea-" + id : "historias/" + id) }
    ENL.viaje = false; if (location.hash === antes) history.pushState({ atras: 1 }, ""); else history.replaceState({ atras: 1 }, "");
    if (cap) capitulo(+cap)
  }
  addEventListener("popstate", e => { const q = e.state?.sitio; if (!q) return; volviendo = location.hash; ["#lupa", "#visor", "#buscar"].forEach(d => $(d).open && $(d).close()); coloca(q); if (q.pieza) { const o = fondo().find(o => o.id === q.pieza); if (o) { pieza(o); $("#visor").scrollTop = q.vy } }
    /* las fotos tardan en ocupar su sitio: se recoloca hasta que el lector se mueve */
    if (q.ancla) { let sigo = true; const f = () => { if (!sigo) return; const x = $$("#vista .par,#vista h2,#vista h3,#vista li,#vista .hito,#vista .fila")[q.ancla[0]]; if (x) vista.scrollTop += x.getBoundingClientRect().top - q.ancla[1] }, fin = () => { sigo = false; vista.removeEventListener("load", f, true) }; f(); vista.addEventListener("load", f, true); ["wheel", "touchstart", "keydown", "pointerdown"].forEach(z => addEventListener(z, fin, { once: true, passive: true })); setTimeout(fin, 4000) }
    setTimeout(() => volviendo = null, 400) });
  const vuelto = () => { const si = volviendo === location.hash; volviendo = null; return si };
  const volver = () => (ENL.viaje || history.state?.atras) && !window.PAPEL ? h("button", { class: "volver", onclick: () => history.back() }, "← Volver a lo que leías") : null;
  /* espera a que la vista esté pintada */
  const cuandoEste = (f, n = 0) => { const e = f(); if (!e && n < 25) setTimeout(() => cuandoEste(f, n + 1), 60); return e };
  const capitulo = i => setTimeout(() => cuandoEste(() => { const e = $(`.relato [data-cap="${i}"]`); if (e) { e.scrollIntoView(); e.focus({ preventScroll: true }) } return e }), 60);

  /* ---------- Tarjeta al pasar por encima o dejar pulsado ---------- */
  let tar = null, reloj = 0; const esconde = () => { clearTimeout(reloj); tar?.remove(); tar = null };
  const frase = t => { t = plano(String(t || "")); return (t.match(/^.+?[a-záéíóúñ»)\d]{3,}\.(?=\s|$)/) || [t])[0] };
  const tuyo = n => { if (n < 4) return n === 1 ? rel(n) : (n === 2 ? "Padre" : "Madre") + " de " + P[1].nombre; const b = n >> (gen(n) - 1), x = parentesco(b, n), f = Math.max(...hastaYo(n).map(paso)); return (f === 3 ? "Sin demostrar: " : f === 2 ? "Posible " : f ? "Probable " : "") + (b === YO ? deYo() ? (f ? x : May1(x)) + deYo() : f ? x : "Tu " + x : (f ? x : May1(x)) + " de " + P[ELLA].nombre) };
  function ficha(k) {
    const [t, r] = trozo(k), i = r.split(/[#/]/)[0];
    if (t === "p") { const n = +i; return reserva(n) ? [h("b", {}, nom(n)), h("small", {}, rel(n))] : [h("b", {}, nom(n)), h("small", {}, [tuyo(n), ...fechasP(n)].join(" · ")), h("small", { class: "niv" }, P[n].nivelTx ? "En parte confirmado" : SELLO[P[n].nivel] || "Lo cuenta la familia"), h("p", {}, plano(frase1(n)))] }
    if (t === "l") return [h("b", {}, L[i].n), h("small", {}, L[i].z), h("p", {}, frase(L[i].t))];
    if (t === "d") return [h("b", {}, D[i].t), h("small", {}, [D[i].k, D[i].a, D[i].o].join(" · ")), h("small", { class: "niv" }, TIPO[D[i].tipo]), h("p", {}, frase(texto(i)?.resumen || D[i].d))];
    if (t === "a") return [h("b", {}, "El apellido " + partes(P[i].apellidos)[0]), h("p", {}, "Su línea, hacia atrás, y lo que se sabe del apellido.")];
    const x = relato(i); return [h("b", {}, x.t), h("small", {}, x.epoca), h("p", {}, plano(x.s))]
  }
  /* algo pequeño junto a un elemento, también encima de un diálogo abierto */
  function junto(e, cl, ...c) { esconde(); const b = e.getClientRects()[0] || e.getBoundingClientRect(); tar = h("div", { class: cl, role: "tooltip" }, ...c); ([...$$("dialog[open]")].at(-1) || document.body).append(tar); const w = tar.offsetWidth, a = tar.offsetHeight; tar.style.left = Math.max(10, Math.min(innerWidth - w - 10, b.left + b.width / 2 - w / 2)) + "px"; tar.style.top = (b.bottom + a + 14 < innerHeight ? b.bottom + 8 : Math.max(10, b.top - a - 8)) + "px" }
  const muestra = a => junto(a, "tarjeta-e", ...ficha(a.dataset.k));
  let largo = false, toque = 0; const deEn = e => e.target.closest?.("a.en");
  document.addEventListener("pointerover", e => { const a = deEn(e); if (a && e.pointerType !== "touch") { clearTimeout(reloj); reloj = setTimeout(() => a.isConnected && muestra(a), 280) } });
  document.addEventListener("pointerout", e => { if (deEn(e) && e.pointerType !== "touch") esconde() });
  document.addEventListener("focusin", e => { const a = deEn(e); if (a?.matches(":focus-visible")) muestra(a) }); document.addEventListener("focusout", e => deEn(e) && esconde());
  document.addEventListener("pointerdown", e => { const a = deEn(e); largo = false; clearTimeout(toque); if (!a) return tar && esconde(); if (e.pointerType === "touch") toque = setTimeout(() => { largo = true; muestra(a) }, 430) });
  ["pointerup", "pointercancel"].forEach(z => document.addEventListener(z, () => clearTimeout(toque))); document.addEventListener("scroll", () => { clearTimeout(toque); tar && esconde() }, true);
  document.addEventListener("contextmenu", e => { if (deEn(e) && (largo || e.pointerType === "touch")) e.preventDefault() });
  document.addEventListener("click", e => { const a = deEn(e); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (largo) return void (largo = false); ve(a.dataset.k) });

  /* ---------- Todos los rincones de la plataforma, trozo a trozo. Los usan «Dónde aparece» y el buscador ---------- */
  let ind = null;
  const abreEn = { r: (id, i) => { ir("historias/" + id); if (i != null) capitulo(i) } };
  function rincones() {
    if (ind) return ind.l; if (!formas) monta(); const l = [], pon = (tp, k, sec, t, tx, o = {}) => { tx = lista0(tx).flat(9).filter(x => typeof x === "string" && x.trim()); if (tx.length || o.siempre) l.push({ tp, k, sec, t: plano(t), tx, ps: [], ...o }) };
    const par1 = (f = []) => lista0(f).filter(Array.isArray).map(q => q.filter(x => typeof x === "string").join(": "));
    Object.keys(P).map(Number).forEach(n => { const p = P[n]; if (!p.nombre) return; const base = { ps: [n], r: n > 3 ? ramaDe(n) : null, cert: p.nivel, a: anioTx(p.nace), ctx: { ps: [n, ...lista0(vidaDe(n).relacionados).map(x => +x[0])], yo: "p:" + n, docs: [] } };
      if (reserva(n)) return pon("persona", "p:" + n, null, nom(n), [], { ...base, a: 0, siempre: 1, cert: null, s: tuyo(n) }); const v = vidaDe(n); base.ctx.docs = docsP(n); base.s = tuyo(n);
      pon("persona", "p:" + n, "Vida", nom(n), [v.frase, ...(lista0(v.vida).length ? lista0(v.vida) : [p.nota]), p.oficio && "Oficio: " + p.oficio, p.lugar && "Lugar: " + p.lugar, p.nace && "Nació: " + p.nace, p.muere && "Murió: " + p.muere, ...lista0(v.faltan)], { ...base, siempre: 1 });
      pon("persona", "p:" + n, "Familia", nom(n), [p.hermanos, ...lista0(v.familia)], { ...base, sub: "Familia" }); pon("persona", "p:" + n, "Pruebas", nom(n), [...lista0(p.duda), ...lista0(p.posibles).map(q => `${q.t}. ${q.d}`)], { ...base, sub: "Lo que no es seguro" });
      lista0(v.momentos).filter(Array.isArray).forEach(([a, x, k]) => pon("momento", "p:" + n, "Momentos", x, [x], { ...base, a: anioTx(a), cu: String(a), s: nom(n), doc: D[k] ? k : null })) });
    A.relatos.forEach(q => { const x = relato(q.id), base = { ps: x.ps, r: x.r, cert: "familia", a: anioTx(x.epoca), s: x.t }, todo = [x.s, ...x.caps.flatMap(c => [...c.p, ...(c.tabla?.leer || [])]), ...x.familia, ...x.documentos, ...x.faltan], ctx = { ps: x.ps, yo: "r:" + q.id, r: x.r, docs: x.docs, todo }; pon("historia", "r:" + q.id, null, x.t, [x.s], { ...base, ctx, sub: x.epoca });
      x.caps.forEach((c, i) => pon("historia", "r:" + q.id, i, c.t, [...c.p, ...(c.tabla ? [c.tabla.titulo, ...c.tabla.leer] : [])], { ...base, ctx, cap: i, cert: c.certeza || "familia", sub: `Capítulo ${i + 1} de «${x.t}»`, docs: c.docs })); const n = x.caps.length;
      x.crono.forEach(([a, b]) => pon("momento", "r:" + q.id, "crono", b, [b], { ...base, ctx, a: anioTx(a), cu: String(a), s: x.t })); pon("historia", "r:" + q.id, "saber", "Qué es seguro y qué no", [...x.familia, ...x.documentos, ...x.faltan], { ...base, ctx, sub: `Final de «${x.t}»` }) });
    orden.forEach(k => { const d = D[k], x = texto(k), ps = delDoc(k), pi = d.tipo === "pista", todo = [d.d, x?.resumen, x?.historia, x?.familia, x?.duda].flat().filter(y => typeof y === "string"), ctx = { ps: pi ? [] : ps, yo: "d:" + k, r: d.r, docs: [], todo, sinGente: pi };
      const base = { ps: ps.filter(n => !vivo(n)), r: d.r, a: anioDoc(k), cert: d.tipo, ctx, sub: [d.k, d.a, d.o].filter(Boolean).join(" · ") }; pon("documento", "d:" + k, null, d.t, [x?.resumen, d.d, ...lista0(x?.historia), ...lista0(x?.duda), ...par1(d.g), ...par1(x?.datos)], { ...base, siempre: 1 }); pon("documento", "d:" + k, "fam", d.t, lista0(x?.familia), { ...base, ctx: { ...ctx, ps, sinGente: false } }) });
    const ya = new Set(); fondo().forEach(o => o.fs.forEach(m => { if (oculta(m.src, o.k) || ya.has(m.src) || deCasa(catalogo().get(m.src))) return; ya.add(m.src); const e = catalogo().get(m.src) || {}, am = ambDe(m), mk = lista0(m.marcas ?? e.marcas).map(q => q?.que).filter(Boolean); pon("imagen", o.k ? "d:" + o.k : "i:" + o.id, m.src, sinRotulo(m.pie || e.titulo) || o.t, [sinRotulo(m.pie), e.titulo, m.lee, m.prueba, e.texto, mk.join(", ")], { ps: am ? [] : [...o.lz].filter(x => x[1] !== "amb" && !o.lz.lejos.has(x[0])).map(x => x[0]), r: o.k ? D[o.k].r : RAMA_H[o.hilo], a: o.a, cert: o.k ? D[o.k].tipo : am ? "contexto" : "familia", im: /\.pdf$/i.test(m.src) ? null : m, amb: !!am, luz: lugaresDe({ ...e, ...m }).filter(x => L[x]), sub: [am || o.clase, o.ca].filter(Boolean).join(" · "), siempre: 1, ctx: { ps: [], yo: o.k ? "d:" + o.k : null, sinGente: true, docs: [] } }) }));
    Object.keys(L).forEach(k => pon("lugar", "l:" + k, null, L[k].n, [L[k].t, L[k].z], { r: L[k].rama, sub: L[k].z, cert: "contexto", siempre: 1, ctx: { ps: [], yo: "l:" + k, docs: [] } }));
    EV.forEach(e => pon("momento", e.p && e.tipo !== "pista" ? "p:" + e.p : "e:" + EV.indexOf(e), "Momentos", e.q || e.t, [e.t, e.d, e.q], { ps: e.p ? [e.p] : [], r: e.r, a: e.a, cu: cuando(e), cert: e.tipo, l: e.l, doc: e.f, ev: e, s: [TIPO[e.tipo], L[e.l]?.n].filter(Boolean).join(" · "), ctx: { ps: e.tipo === "familia" && e.p ? [e.p] : [], yo: null, r: e.r, docs: [], sinGente: e.tipo === "pista" } }));
    lista0(A.apellidosAntiguos).forEach(x => pon("apellido", "a:" + x.ap, null, "El apellido " + x.ap + ": " + x.t, [x.t, x.d, x.lugar], { a: x.a, cert: "contexto", doc: x.f, sub: [x.lugar, x.a].join(" · "), ap: x.ap, ctx: { ps: [], docs: [], sinGente: true } }));
    A.descartes.forEach(x => pon("descarte", "z:" + x.t, null, x.t, [x.d], { r: x.r, cert: "contexto", sub: "Lo que hemos descartado", ctx: { ps: [], docs: [], sinGente: true } }));
    Object.entries(window.AVANCE || {}).forEach(([i, r]) => { if (!r?.t) return; const ctx = { ps: [], docs: [], r: RAMA_H[i], sinCortos: true }; [["Lo que tenemos", r.hecho], ["Buscando ahora", r.busca], ["Lo que falta", r.falta], ["Novedades", lista0(r.novedades).map(x => Array.isArray(x) ? x[1] : x)]].forEach(([t, x]) => pon("avance", "v:" + i, t, `${t}: ${r.t}`, x, { r: RAMA_H[i], cert: "contexto", sub: "Avance", ctx })) });
    ind = { l, ref: null }; return l
  }
  const RAMA_H = { jaen: "aguilar", lugo: "zarauza", airabella: "zarauza", zamora: "marcos", antonio: "marcos", valladolid: "fuente", antiguos: "fuente" };
  /* clave -> dónde se nombra */
  function referencias() {
    rincones(); if (ind.ref) return ind.ref; const R = ind.ref = new Map(), cs = new Map(); ind.l.forEach(e => { if (!e.ctx || e.tp === "avance") return; const s = new Set(); if (e.tp === "documento" || e.tp === "historia") e.ps.forEach(n => s.add("p:" + n)); if (e.l) s.add("l:" + e.l); (e.luz || []).forEach(x => s.add("l:" + x)); if (e.doc) s.add("d:" + e.doc); lista0(e.docs).forEach(d => s.add("d:" + d));
      let c = cs.get(e.ctx); if (!c) cs.set(e.ctx, c = contexto(e.ctx)); e.tx.forEach(t => trocea(t, c, true).forEach(x => typeof x !== "string" && s.add(x.k.split("/")[0]))); s.forEach(k => k !== e.k && (R.get(k) || R.set(k, []).get(k)).push(e)) }); return R
  }
  const abreR = (e, f) => { f?.(); const [t, i] = trozo(e.k); if (e.tp === "historia" || (e.tp === "momento" && t === "r")) { abreEn.r(i, e.cap ?? null); if (e.sec === "saber" || e.sec === "crono") setTimeout(() => cuandoEste(() => { const x = $(e.sec === "saber" ? ".relato .saber" : ".relato .linea"); x?.scrollIntoView(); return x }), 80) } else if (t === "p") persona(+i, e.sec); else if (t === "d") visor(i); else if (t === "i") { const o = fondo().find(o => o.id === i); o && pieza(o) } else if (t === "l") ir("lugares/" + i); else if (t === "e") pista(e.ev); else if (t === "a") { const x = [...formas.values()].flat().find(q => q.ap && partes(P[q.k.slice(2)].apellidos)[0] === e.ap); e.doc && D[e.doc] ? visor(e.doc) : x && ir("arbol/linea-" + x.k.slice(2)) } else if (t === "z") ir("historias/descartes"); else if (t === "v") { ir("avance"); setTimeout(() => cuandoEste(() => { const x = document.getElementById("r-" + i); x?.scrollIntoView(); return x }), 80) } };
  const GR = [["historia", "Historias"], ["persona", "Vidas"], ["documento", "Documentos"], ["momento", "Momentos"], ["lugar", "Lugares"], ["imagen", "Imágenes"]];
  /* «Dónde aparece»: se calcula al abrirlo, para no retrasar la ficha */
  function donde(k, cierraAntes) {
    if (window.PAPEL) return null; const d = h("details", { class: "donde" }, h("summary", {}, "Dónde aparece")), pon = () => { if (d.dataset.ya) return; d.dataset.ya = 1; const l = referencias().get(k) || [], u = new Set(); let hay = false;
      GR.forEach(([tp, t]) => { const x = l.filter(e => e.tp === tp && !u.has(id(e)) && u.add(id(e))); if (!x.length) return; hay = true; const fila = e => h("button", { class: "fila", onclick: () => abreR(e, cierraAntes) }, h("span", {}, h("b", {}, e.t), h("small", {}, [e.cu, e.sub || e.s].filter(Boolean).join(" · ")))), caja = h("div", {}, x.slice(0, 6).map(fila)); d.append(h("h4", {}, t), caja); if (x.length > 6) { const b = h("button", { class: "enlace", onclick: () => { b.remove(); caja.append(...x.slice(6).map(fila)) } }, `Ver ${x.length - 6} más`); d.append(b) } }); if (!hay) d.append(h("p", { class: "nota" }, "Ningún otro texto habla de ello todavía.")) };
    d.addEventListener("toggle", () => d.open && pon()); return d
  }
  const id = e => e.tp === "historia" ? e.k + "#" + e.sec : e.tp === "momento" ? norm(e.t) + e.a : e.k + (e.tp === "imagen" ? e.sec : "");
  return { en, contexto, trocea, plano, ve, volver, vuelto, donde, rincones, referencias, abreR, cuandoEste, junto, esconde, olvida, existe, liso, partes, tuyo, RAMA_H, formas: () => (formas || monta(), formas) }
})();
