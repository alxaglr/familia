/* Exportar a PDF. Dos partes:
   1. El botón: manda a servidor.py lo que se está viendo y descarga el PDF. En la copia publicada (window.PDFS), descarga el que ya está hecho.
      Nunca abre la ventana de imprimir: si no se puede, lo dice.
   2. El modo papel (window.PAPEL): la misma página, montada entera y sin mandos. La abre el Chrome sin ventana de servidor.py. */
(() => {
  const fecha = () => new Date().toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });

  /* ---------- 1. El botón ---------- */
  /* lo que está encima de todo: un documento abierto, una ficha o la vista */
  function estado() {
    const v = $("#visor"), r = decodeURIComponent(location.hash.slice(1)), e = { r: !r || r === "arbol" ? movil() ? "arbol/generaciones" : "arbol/abanico" : r, E: { ...E }, B: { ...B }, ordenP };
    if (v.open) return { ...e, vis: v.dataset.k ? { k: v.dataset.k } : { o: v.dataset.o } };
    if (!panel.hidden && PA) return { ...e, pa: PA.t === "nov" ? { t: "nov", nov: NOV } : PA };
    return e
  }
  const dice = (t, mal) => { $("#aviso-pdf")?.remove(); if (!t) return; const e = h("div", { id: "aviso-pdf", role: "status", class: mal ? "mal" : "" }, t); ($("dialog[open]") || document.body).append(e); if (mal || /^Listo/.test(t)) setTimeout(() => e.remove(), mal ? 12000 : 6000) };
  let ocupado = false;
  window.exportaPDF = async () => {
    if (ocupado) return; ocupado = true; const pon = x => $$(".pdf").forEach(b => { b.setAttribute("aria-busy", x) }); pon(true); dice("Preparando el PDF…");
    try {
      const q = estado(), baja = (u, n) => { const a = h("a", { href: u, download: n }); document.body.append(a); a.click(); a.remove(); dice(`Listo: ${n}`) };
      if (window.PDFS) { const x = PDFS[clavePDF(q)]; return x ? baja(x[0], x[1]) : dice("De esta vista no hay PDF. Prueba en la ficha, el documento o la historia.", 1) }
      let hay = false; try { hay = (await (await fetch("pdf", { cache: "no-store" })).json()).listo } catch { }
      if (!hay) return dice("No se ha podido crear el PDF. Abre «Abrir Nuestra familia.command», en la carpeta del proyecto, y vuelve a probar.", 1);
      const r = await fetch("pdf", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(q) }), x = await r.json(); if (!r.ok) throw new Error(x.error);
      baja(x.url, x.nombre)
    } catch (e) { console.warn("PDF:", e); dice("No se ha podido crear el PDF. Vuelve a probar en un momento.", 1) }
    finally { ocupado = false; pon(false) }
  };
  /* con qué nombre se guarda cada PDF en la copia publicada: sin filtros */
  const clavePDF = window.clavePDF = q => q.vis ? q.vis.k ? "doc:" + q.vis.k : "img:" + q.vis.o : q.pa ? q.pa.t === "persona" ? "persona:" + q.pa.n : q.pa.t === "lugar" ? "lugar:" + q.pa.id : q.pa.t === "evento" ? `evento:${q.pa.a}|${q.pa.e}` : q.pa.t : "vista:" + q.r;
  if (!window.PAPEL) return;

  /* ---------- 2. El modo papel ---------- */
  const Q = window.PAPEL, ESC = .78, ESC_MIN = .4, TOPE = 19100; // muchos lectores no admiten hojas de más de 200 pulgadas, que son 19.200 px
  const VW = 1280, VH = 820; // la pantalla que se copia
  const NADA = /^(Leer la historia completa|Abrir el documento|Ver en el mapa|Ver qué falta|Volver |Ver \d+ en la|Ver las? \d*|Ver solo sus|Ver su línea|Ver sus|Ver esta rama|Seguir por|Quitar filtros|Empezar por|← |Abrir nuestra copia|Marcar todo)/;
  const quita = (raiz, ...q) => q.forEach(s => raiz.querySelectorAll(s).forEach(e => e.remove()));
  /* fuera los mandos; lo que era un botón con contenido se queda como texto */
  function limpia(r) {
    quita(r, ".x", ".qm", ".donde", ".volver", ".amplia", ".pdf", ".barra", ".tabs", ".indicer", ".camino", ".ver", ".pasa", ".sigue", ".enlaza", ".sin-papel", ".filtros", ".busca-b", ".ultimas", ".nov-gen", ".leer", ".punto", ".pn", ".entrada-r>.enlace", ".portada em", ".boton", ".play");
    r.querySelectorAll(".enlace,.fila").forEach(e => NADA.test(e.textContent.trim()) && e.remove());
    r.querySelectorAll(".nota").forEach(e => { if (/Esta página se actualiza sola|Toca un nombre|Pulsa en una rama/.test(e.textContent)) e.textContent = e.textContent.replace(/ ?(Esta página se actualiza sola|Toca un nombre|Pulsa en una rama)[^.]*\./, "") });
    r.querySelectorAll(".pies").forEach(e => e.childNodes.length || e.remove());
    r.querySelectorAll("details").forEach(e => { const m = e.querySelector("summary"); if (/^Y otr/.test(m?.textContent || "")) m.remove(); e.replaceWith(h("div", { class: e.className, "data-i": e.dataset.i || null }, ...e.childNodes)) }); // siempre abiertos
    r.querySelectorAll(".ir-relato [aria-hidden]").forEach(e => e.remove());
    r.querySelectorAll("[data-n],[tabindex]").forEach(e => e.removeAttribute("tabindex")); r.querySelectorAll(".sel,.cerca,.luz").forEach(e => e.closest(".conanio") || e.classList.remove("sel", "cerca", "luz"));
    r.querySelectorAll("img").forEach(i => { const a = decodeURI(new URL(i.src, location).pathname).replace(/^.*?(originales\/)/, "$1"); if (oculta(a)) (i.closest(".lamina,.mini-img,.marco") || i).remove(); else i.loading = "eager" });
    /* un título que se ha quedado sin nada debajo */
    r.querySelectorAll("h3").forEach(t => { const s = t.nextElementSibling; if (!s && t.parentNode.matches(".hoja-p,.lectura") || s?.tagName === "H3" && !s.closest(".tres")) t.remove() })
  }
  const carga = i => i.complete && i.naturalWidth ? i.decode().catch(() => {}) : new Promise(ok => { const t = setTimeout(ok, 30000), f = () => { clearTimeout(t); ok() }; i.addEventListener("load", f); i.addEventListener("error", f) });
  /* las imágenes van a 300 puntos por pulgada: si el original es mucho mayor, se incrusta una copia más pequeña. El archivo no se toca */
  async function ajusta(escala) {
    for (const i of $$("img")) {
      const w = i.naturalWidth, a = i.naturalHeight, b = i.getBoundingClientRect(); if (!w || !b.width) continue;
      const q = Math.max(b.width / w, b.height / a) * escala * (i.closest(".mini-img") ? 200 : 300) / 96; if (q > .8) continue;
      const c = document.createElement("canvas"); c.width = Math.round(w * q); c.height = Math.round(a * q); const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
      const u = URL.createObjectURL(await new Promise(r => c.toBlob(r, "image/jpeg", .92))); i.onload = null; i.src = u; await i.decode().catch(() => {})
    }
  }
  /* al imprimir, el navegador mide las @media, vw y vh con el papel: se dejan decididas para la pantalla que se copia */
  const medias = (w = VW) => { const una = l => [...l].forEach(r => { const m = r.media?.mediaText || "", a = m.match(/max-width:\s*(\d+)/), b = m.match(/min-width:\s*(\d+)/); if (a || b) r.media.mediaText = (!a || w <= +a[1]) && (!b || w >= +b[1]) ? "all" : "not all"; if (r.style) for (const p of [...r.style]) { const v = r.style.getPropertyValue(p); if (/\d[dsl]?v[wh]\b/.test(v)) r.style.setProperty(p, v.replace(/([\d.]+)[dsl]?v([wh])\b/g, (_, n, e) => (n * (e === "w" ? VW : VH) / 100).toFixed(1) + "px"), r.style.getPropertyPriority(p)) } if (r.cssRules?.length) una(r.cssRules) }); [...document.styleSheets].forEach(f => { try { una(f.cssRules) } catch { } }) };
  const css = t => document.head.append(h("style", {}, t));

  /* una sola hoja apaisada, con el dibujo o la lista encajados */
  const cabH = (t, s) => h("div", { class: "cab-h" }, h("span", { class: "marca" }, "Nuestra familia"), h("h1", {}, t), h("span", { class: "f" }, fecha()), s && h("p", {}, s));
  function hojaUna(t, s, ...c) { const e = h("div", { class: "hoja-una" }, cabH(t, s), h("div", { class: "campo-h" }, c)); vista.replaceChildren(e); css(`@page{size:420mm 297mm;margin:0;background:#f7f7f2}`); document.body.classList.add("p-una"); return e.querySelector(".campo-h") }
  /* reparte el contenido en columnas y busca el ancho con el que llena la hoja: gana la que deja la letra más grande */
  function encaja(campo, e, ns, min, max) {
    const W = campo.clientWidth, H = campo.clientHeight; e.classList.add("encaja"); let mejor = [0];
    const pon = (n, w) => { e.style.cssText = `width:${w}px;height:${H * w / W}px;columns:${n};column-gap:44px`; return e.scrollWidth <= w + 2 && e.scrollHeight <= H * w / W + 2 };
    for (const n of ns) { let a = min * n, b = max * n; if (!pon(n, b)) continue; for (let i = 0; i < 13; i++) { const m = (a + b) / 2; pon(n, m) ? b = m : a = m } if (W / b > mejor[0]) mejor = [W / b, b, n] }
    const [k, w, n] = mejor; if (!k) throw new Error("No cabe en una hoja"); pon(n, w); e.style.transform = `scale(${k})`; return { k, n }
  }

  /* ningún nombre puede salir cortado: se mide cada línea y, si no cabe en su gajo, se encoge */
  function cabenNombres(svg) {
    const x = document.createElement("canvas").getContext("2d"), fam = getComputedStyle($(".gajo text")).fontFamily;
    $$(".gajo").forEach(e => { const ts = [...e.querySelectorAll("text")]; if (!ts.length || !e.querySelector(".f")) return; let q = 1;
      ts.forEach(t => { const tp = t.querySelector("textPath"), i = getComputedStyle(t).fontStyle; x.font = `${i} 100px ${fam}`; const largo = x.measureText(t.textContent).width / 100 * +t.getAttribute("font-size"); let hay; if (tp) hay = svg.querySelector(tp.getAttribute("href")).getTotalLength() - 20; else { const f = e.querySelector(".f").getAttribute("d").match(/-?[\d.]+/g).map(Number), r1 = Math.hypot(f[9], f[10]); hay = r1 - f[2] - 22 } q = Math.min(q, hay / largo) });
      if (q < 1) ts.forEach(t => t.setAttribute("font-size", (+t.getAttribute("font-size") * q).toFixed(2))) })
  }
  async function abanico() {
    await document.fonts.ready;
    const r = +(Q.r.match(/desde-(\d+)/) || [0, 1])[1], svg = $("svg.lienzo"), cl = $(".clave"), ep = epoca.cloneNode(true), siguen = $$(".asa").map(e => +e.dataset.abre).filter(k => P[2 * k] && !$(`.gajo[data-n="${2 * k}"]`) || P[2 * k + 1] && !$(`.gajo[data-n="${2 * k + 1}"]`));
    quita(svg, ".asa"); ep.removeAttribute("id"); ep.className = "resumen-h" + (E.anio ? " anio-h" : ""); ep.hidden = false; svg.classList.remove("lejos", "cerca");
    const rot = $$("g.pista text").map(t => [t, t.parentNode]); rot.forEach(([t]) => t.remove()); const campo = hojaUna(titulo(), null, svg), b = svg.getBBox(); rot.forEach(([t, p]) => p.append(t));
    const pie = h("div", { class: "pie-h" }, cl, siguen.length > 0 && h("div", { class: "siguen" }, h("b", {}, "Siguen más atrás, fuera del dibujo"), siguen.map(k => { const l = []; const f = q => { [2 * q, 2 * q + 1].forEach(z => { if (P[z]?.nombre) { l.push(z); f(z) } }) }; f(k); return h("p", {}, `Por ${nom(k)}: `, l.map(z => nom(z) + (floja(z) ? " (solo posible)" : "")).join(", ") + ".") })));
    cabenNombres(svg); campo.append(ep, pie); const H = campo.clientHeight - pie.offsetHeight - 8; svg.style.height = H + "px"; const m = 14; svg.setAttribute("viewBox", [b.x - m, b.y - m, b.width + 2 * m, b.height + 2 * m].join(" ")); svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    /* los rótulos de las pistas, solo los que caben sin pisar a nadie */
    const caja = e => e.getBoundingClientRect(), toca = (a, b) => a.left < b.right + 2 && a.right > b.left - 2 && a.top < b.bottom + 1 && a.bottom > b.top - 1, ya = [caja(ep), ...$$(".gajo text").map(caja), ...$$("g.pista circle:nth-child(2)").map(caja), ...$$(".franja text").map(caja)], C = campo.getBoundingClientRect();
    if (E.pistas) $$("g.pista").forEach(p => { const t = p.querySelector("text"), q = caja(t), c = caja(p.querySelector("circle:nth-child(2)")); if (ya.some(z => (z.left !== c.left || z.top !== c.top) && toca(q, z)) || q.left < C.left || q.right > C.right || q.top < C.top || document.elementsFromPoint?.((q.left + q.right) / 2, (q.top + q.bottom) / 2).some(z => z.closest?.(".gajo"))) t.remove(); else ya.push(q) });
    return { min: Math.min(...$$(".gajo text").map(e => +e.getAttribute("font-size") * svg.getScreenCTM().a)) }
  }
  async function mapaH() {
    const svg = $("svg.lienzo"), ep = !epoca.hidden && epoca.cloneNode(true), campo = hojaUna(titulo(), null, svg);
    if (ep) { ep.removeAttribute("id"); ep.className = "resumen-h anio-h"; quita(ep, ".enlace"); campo.append(ep) }
    svg.style.height = campo.clientHeight + "px"; const [x, y, w, a] = cam.b, W = campo.clientWidth, H = campo.clientHeight, k = Math.max(w / W, a / H); cam.v = [x + w / 2 - W * k / 2, y + a / 2 - H * k / 2, W * k, H * k]; svg.classList.add("fijo"); cam.pinta();
    const g = $$(".marcaL.grupo").map(e => { const t = e.querySelector(".nl"); return [t.textContent, e.getAttribute("aria-label").replace(/^[^:]*: /, "").replace(/\. Acercar.*$/, "")] });
    if (g.length) campo.append(h("div", { class: "grupos-h" }, h("b", {}, "Lugares que se juntan en el mapa"), g.map(([t, l]) => h("p", {}, h("i", {}, t), ": " + l + "."))));
    const q = $(".grupos-h")?.getBoundingClientRect(); if (q) $$(".region,.marx,.viajet").forEach(e => { const z = e.getBoundingClientRect(); if (z.right > q.left - 6 && z.bottom > q.top - 6) e.remove() });
    return {}
  }
  async function generacionesH() {
    const e = $(".gens"); quita(e, "h1:first-of-type", ".nov-gen"); limpia(e); const campo = hojaUna(titulo(), null, e);
    e.querySelectorAll(".pers small").forEach(x => x.textContent = x.textContent.replace(/^(Posible a|A)ntepasad[oa] de hace \d+ generaciones por/, "Por")); return encaja(campo, e, [1, 2, 3], 560, 5200)
  }
  async function lineaH() { const e = $(".l1500"); quita(e, "h1", ".elige-l"); limpia(e); return encaja(hojaUna(titulo(), null, e), e, [1, 2, 3, 4, 5], 440, 1400) }

  /* una página continua: el PDF mide lo que mide el contenido */
  function larga(ancho, clase, ...c) {
    document.body.classList.add("p-larga"); const e = h("div", { class: "larga " + clase, style: `width:${ancho}px` }, c, h("p", { class: "fecha-p" }, "Nuestra familia · " + fecha())); vista.replaceChildren(e); vista.style.setProperty("--vw", ancho - 80 + "px"); return e
  }
  /* si no cabe en una sola página ni con la letra más pequeña, se parte entre bloques enteros: nunca dentro de uno ni justo después de un título */
  const ABRE = ".larga,.relato,.galeria,.indice,.docs,.biblio,.tiempo,.crono,.personas,.libro-p,.hoja-p,#panel,.historias,.avance,.grupo-p";
  function corta(e, tope) {
    const hojas = [], bl = []; (function baja(n) { [...n.children].forEach(c => c.matches(ABRE) && !c.matches(".capitulo") ? baja(c) : bl.push(c)) })(e);
    const y0 = e.getBoundingClientRect().top, m = bl.map(b => { const r = b.getBoundingClientRect(); return { b, y: r.top - y0, z: r.bottom - y0, t: /^H[1-6]$/.test(b.tagName) || b.matches(".siglo,.sig,.tit-p,.intro") } }).filter(x => x.z > x.y);
    let ini = 0, de = 0; for (let i = 1; i < m.length; i++) { if (m[i].z - ini <= tope) continue; let j = i; while (j > de + 1 && (m[j - 1].t || m[j].y < Math.max(...m.slice(Math.max(de, j - 8), j).map(x => x.z)) - 2)) j--; if (j === de) continue; hojas.push([de, j]); de = j; ini = m[j].y; i = j } hojas.push([de, m.length]);
    m.forEach((x, i) => x.b.dataset.hp = hojas.findIndex(([a, b]) => i >= a && i < b));
    const l = hojas.map((_, k) => { const c = e.cloneNode(true); c.querySelectorAll("[data-hp]").forEach(x => +x.dataset.hp !== k && x.remove()); if (k) c.querySelector(".fecha-p")?.remove(); return c });
    const f = e.querySelector(".fecha-p"); l.forEach(c => c.querySelector(".fecha-p")?.remove()); l.at(-1).append(f.cloneNode(true)); e.replaceWith(...l); return l
  }
  function mide() {
    let l = $$(".larga"); const alto = e => Math.ceil(e.getBoundingClientRect().height) + 2, H = alto(l[0]), n = Math.ceil(H * ESC_MIN / TOPE);
    if (n > 1) for (let q = 1.04; q < 2; q += .08) { const cl = l[0].cloneNode(true), x = corta(l[0], Math.min(H / n * q, TOPE / ESC_MIN)); l = x; if (x.length <= n) break; if (q + .08 < 2) { x.slice(1).forEach(e => e.remove()); x[0].replaceWith(cl); l = [cl] } }
    const hs = l.map(alto), k = Math.min(ESC, TOPE / Math.max(...hs)), w = l[0].offsetWidth;
    css(hs.map((a, i) => `@page h${i}{size:${(w * k).toFixed(2)}px ${(a * k).toFixed(2)}px;margin:0}`).join("") + `@page{margin:0;background:#f7f7f2;size:${(w * k).toFixed(2)}px ${(hs[0] * k).toFixed(2)}px}`);
    l.forEach((e, i) => { e.style.height = hs[i] - 1 + "px"; e.style.page = "h" + i; if (i) e.style.breakBefore = "page" }); return { escala: k, hojas: hs }
  }
  /* el libro de las biografías: todas las personas, cada una entera */
  function libroP() {
    const viv = [], g = gruposP(ordenP).map(([t, l]) => { const solo = n => reserva(n) || P[n].fallecida; l.forEach(n => solo(n) && viv.push(n)); l = l.filter(n => !solo(n)); return l.length && h("section", { class: "grupo-p" }, h("h2", {}, t), l.map(n => { const v = vidaDe(n), p = P[n], te = lista0(v.vida).length ? lista0(v.vida) : [p.nota].filter(Boolean);
      return h("article", { class: "bio-p" }, h("div", { class: "quien-p" }, sello(n), h("h3", {}, nom(n)), h("p", {}, rel(n)), fechasP(n).map(x => h("p", {}, x)), p.lugar && h("p", {}, p.lugar), p.oficio && h("p", {}, p.oficio), h("p", { class: "niv" }, p.nivelTx ? "En parte confirmado" : SELLO[p.nivel] || "Lo cuenta la familia")), h("div", {}, v.frase && h("p", { class: "frase" }, v.frase), te.map(x => h("p", { class: "par" }, x)), !te.length && !v.frase && h("p", { class: "nota" }, "Todavía no hemos escrito su vida."), lista0(v.faltan).length > 0 && h("p", { class: "nota" }, h("b", {}, "Lo que no se sabe: "), lista0(v.faltan).map(x => x.replace(/\.\s*$/, "")).join(". ") + "."))) })) }).filter(Boolean);
    const e = h("div", { class: "libro-p" }, g, viv.length > 0 && h("p", { class: "nota viv-p" }, "También están en el árbol, y de ellos solo se guarda el nombre: " + viv.sort((a, b) => a - b).map(nom).join(", ") + ".")); limpia(e); return larga(1300, "de-libro", conTitulo("Las personas de la familia", "Todas las biografías"), e)
  }
  const conTitulo = (t, s) => h("div", { class: "tit-p" }, h("h1", {}, t), s && h("p", {}, s));
  function relatoP(id) {
    const x = relato(id), a = $(".relato"), en = a.querySelector(".entrada-r"), est = a.getAttribute("style"); limpia(a);
    const cab = h("header", { class: "cabecera-p", style: est }, en, x.foto && ![...a.querySelectorAll("img")].some(i => i.getAttribute("src") === x.foto.src) && lamina(x.foto, x.t)); limpia(cab); quita(cab, ".dice"); a.querySelectorAll(".capitulo").forEach((c, i) => i || c.classList.add("uno")); return larga(1000, "de-relato", cab, a)
  }
  function fichaP() {
    const tb = panel.querySelector(".tabs"), cab = panel.querySelector(".cabeza"), partes = []; document.body.classList.add("p-ficha");
    const pie = panel.querySelector(".viva"); if (tb) { const cu = tb.nextElementSibling; for (const b of [...tb.children]) { b.click(); partes.push(h("section", { class: "hoja-p " + cu.className }, partes.length > 0 && h("h2", { class: "parte-p" }, b.textContent), ...cu.childNodes)) } }
    else { cab.remove(); partes.push(h("section", { class: "hoja-p" }, ...panel.childNodes)) }
    const f = h("div", { id: "panel", class: "pagina" }, cab, partes, pie || ""); panel.remove(); limpia(f); f.querySelectorAll(".hoja-p").forEach(s => s.childElementCount > (s.querySelector(":scope>.parte-p") ? 1 : 0) || s.remove()); return larga(1000, "de-ficha", f)
  }
  function documentoP() { const v = $("#visor"), p = v.querySelector(".pagina"); p.remove(); limpia(p); v.removeAttribute("open"); const yo = p.querySelector(".yo-l"), or = p.querySelector(".original"); if (yo) { p.classList.remove("conyo"); or ? or.append(yo) : p.querySelector(".lectura .origen")?.before(yo) } return larga(p.matches(".conimagen") ? 1280 : 860, "de-doc", p) }
  /* qué filtro hay puesto, en palabras */
  function filtro() {
    const v = Q.r.split("/")[0], l = []; if (/tiempo|lugares/.test(v) && E.rama) l.push(RN[E.rama]);
    if (v === "documentos") { if (B.q) l.push(`«${B.q}»`); document.querySelectorAll(".elige select").forEach(s => s.value && l.push(s.selectedOptions[0].textContent)) } return l.join(", ")
  }
  function listaP() { const e = vista.firstElementChild, fi = filtro(), h1 = e.querySelector("h1").textContent; quita(e, "h1"); limpia(e); return larga(1240, "de-lista", conTitulo(h1, fi && "Solo: " + fi), e) }

  function titulo() {
    if (Q.vis) return $(".pagina h1")?.textContent; if (Q.pa) return $("#panel h2")?.textContent;
    const [v, x = ""] = Q.r.split("/"), k = +(x.match(/\d+/) || [0])[0], fi = filtro(), con = t => t + (fi ? ", solo " + fi : ""), an = E.anio ? ` en ${E.anio}` : "";
    if (v === "arbol") return /^linea/.test(x) ? "De hoy hacia 1500, por " + nom(+lineaDe() || k) : x === "personas" ? "Las personas de la familia" : x === "generaciones" ? "Hacia atrás, generación a generación" : k ? "Los antepasados de " + nom(k) : "Nuestro árbol" + an;
    if (v === "documentos") return con({ galeria: "Todo lo guardado", indice: "Todos los documentos" }[x] || "Nuestra biblioteca");
    if (v === "tiempo") return con({ familia: "Cronología de la familia", lista: "Cronología, en lista" }[x] || "Cronología");
    if (v === "lugares") return x === "lista" ? con("Lugares") : "Mapa de los lugares" + an; if (v === "historias") return relato(x)?.t || "Historias de la familia"; return "Avance de la investigación"
  }
  let raya; const lineaDe = () => raya ??= +$$(".elige-l button").find(b => b.getAttribute("aria-pressed") === "true") || $$(".paso")[3]?.querySelector("b") && Object.keys(P).find(n => nom(+n) === $$(".paso")[3].querySelector("b").textContent);

  async function monta() {
    NOV = Q.pa?.nov || []; Object.assign(E, Q.E, { linea: Q.E.linea }); B = Q.B; const v = Q.r.split("/")[0], una = !Q.vis && !Q.pa && (v === "arbol" && !/personas/.test(Q.r) || v === "lugares" && !/lista/.test(Q.r)); if (!una && (v === "tiempo" || v === "documentos")) E.anio = null;
    document.documentElement.classList.add("papel"); medias(); history.replaceState(null, "", "#" + Q.r); const rama = E.rama; if (Q.ordenP) ordenP = Q.ordenP; ruta(); if (v === "documentos" && rama) E.rama = null;
    let info = {}, nombre;
    if (Q.vis) { if (Q.vis.k) visor(Q.vis.k); else pieza(fondo().find(o => o.id === Q.vis.o)); nombre = $("#visor h1").textContent; documentoP() }
    else if (Q.pa) { const p = Q.pa; if (p.t === "persona") ficha(p.n); else if (p.t === "lugar") { panel.hidden = false; abre(...fichaLugar(p.id)) } else if (p.t === "nov") novedades(); else pista(EV.find(e => e.a === p.a && e.t === p.e)); nombre = panel.querySelector("h2").textContent; if (p.t === "nov") panel.querySelectorAll(".ultimas").forEach(e => e.className = "ultimas-p"); fichaP() }
    else { if (v === "arbol" && /linea/.test(Q.r)) lineaDe(); nombre = titulo(); if (una) info = await (v === "lugares" ? mapaH : /linea/.test(Q.r) ? lineaH : /generaciones/.test(Q.r) ? generacionesH : abanico)(); else if (v === "historias" && relato(Q.r.split("/")[1])) relatoP(Q.r.split("/")[1]); else if (/personas/.test(Q.r)) libroP(); else listaP() }
    document.title = nombre; await document.fonts.ready; await Promise.all($$("img").map(carga)); await ajusta(una ? 1 : ESC); $$("a[href]").forEach(a => /^https?:/.test(a.getAttribute("href")) || a.removeAttribute("href")); await new Promise(r => setTimeout(r, 60)); if (!una) info = mide();
    return { nombre, escala: 1, una, ...info, imagenes: $$("img").length, rotas: $$("img").filter(i => !i.naturalWidth).map(i => i.getAttribute("src")), privadas: $$("img").filter(i => oculta(i.getAttribute("src"))).length }
  }
  monta().then(x => window.PAPEL_LISTO = x, e => window.PAPEL_LISTO = { error: String(e.stack || e) })
})();
