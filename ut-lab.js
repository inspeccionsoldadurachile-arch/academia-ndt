/* Laboratorio UT: simuladores virtuales de ultrasonido (UT convencional y Phased Array).
   Modelos didácticos simplificados con valores típicos de referencia.
   Contenido técnico pendiente de validación por Francisco (Inspección Soldadura Chile). */

/* ---------- Datos de materiales (valores típicos de referencia) ---------- */
// L y S en m/s. a = atenuación ilustrativa en dB/mm a 5 MHz (aumenta con la frecuencia).
const UT_MAT = {
  acero: {n: "Acero al carbono", L: 5920, S: 3240, a: 0.010},
  inox:  {n: "Acero inoxidable austenítico", L: 5740, S: 3120, a: 0.050},
  alu:   {n: "Aluminio", L: 6320, S: 3130, a: 0.008},
  cobre: {n: "Cobre", L: 4660, S: 2330, a: 0.030},
  fund:  {n: "Fundición gris", L: 4600, S: 2600, a: 0.150},
  titan: {n: "Titanio", L: 6100, S: 3120, a: 0.020},
  acril: {n: "Acrílico (zapatas)", L: 2730, S: 1430, a: 0.200},
  agua:  {n: "Agua", L: 1480, S: 0, a: 0.002}
};
const UT_WEDGE = {acril: 2730, rexo: 2330};

const LAB = {
  beam: {mode: "recto", mat: "acero", f: 5, D: 10, inc: 40, wedge: "acril"},
  as: {mat: "acero", T: 25, pt: "0", f: 5, xp: 60, refl: "sdh", rd: 3, rx: 100, rz: 15, vinst: 5920, range: 100, delay: 0, gain: 32, gs: 10, gw: 30, gu: 40},
  pa: {mat: "acero", wave: "S", f: 5, nel: 32, pitch: 0.6, wedge: "si", wang: 36, wh: 8, scan: "S", nact: 16, a0: 40, a1: 70, astep: 1, law: 5, ang: 55, grp: 0, F: 40, T: 25, rx: 30, rz: 15, gain: 0, img: "si"}
};
try { const r = localStorage.getItem("ndt-lab-v1"); if (r) { const o = JSON.parse(r); for (const k in o) Object.assign(LAB[k], o[k]); } } catch (e) {}
const labSave = () => { try { localStorage.setItem("ndt-lab-v1", JSON.stringify(LAB)); } catch (e) {} };

const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const f1 = (v, d = 1) => (isFinite(v) ? Number(v).toFixed(d).replace(".", ",") : "—");
const lam = (v, f) => v / (f * 1000); // mm (v en m/s, f en MHz)
const attF = (m, f) => UT_MAT[m].a * (f / 5); // dB/mm aprox.

/* ---------- Estilos del laboratorio ---------- */
(function () {
  const st = document.createElement("style");
  st.textContent = `
.lab-tool{display:grid;grid-template-columns:48px 1fr auto;gap:14px;align-items:center;text-align:left;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:14px}
.lab-tool .ic{height:48px;border-radius:10px;background:var(--steel);color:var(--surface);display:grid;place-items:center;font:700 1.05rem var(--display)}
.lab-tool.pa .ic{background:var(--dye)}
.lab-cv{width:100%;display:block;border-radius:10px;background:var(--bg);touch-action:pan-y}
.lab-scr{background:#0c1317}
.lab-ctrl{display:grid;grid-template-columns:1fr 1fr;gap:10px 14px}
.lab-ctrl .full{grid-column:1/-1}
.ls{display:flex;flex-direction:column;gap:2px;font-weight:500;font-size:.8rem;color:var(--muted);min-width:0}
.ls .h{display:flex;justify-content:space-between;gap:6px}
.ls output{font:500 .8rem var(--mono);color:var(--ink);white-space:nowrap}
.ls input[type=range]{width:100%;accent-color:var(--steel);margin:4px 0 0}
.ls select{font:inherit;font-size:.85rem;padding:7px 8px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--ink);width:100%}
.seg{display:flex;border:1px solid var(--line);border-radius:10px;overflow:hidden}
.seg button{flex:1;background:var(--surface);border:0;padding:8px 6px;font:600 .82rem var(--body)}
.seg button+button{border-left:1px solid var(--line)}
.seg button.on{background:var(--ink);color:var(--bg)}
.lab-out{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.lab-out div{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:8px 10px;min-width:0}
.lab-out b{display:block;font:600 1.05rem var(--mono);font-variant-numeric:tabular-nums}
.lab-out span{font-size:.72rem;color:var(--muted)}
.lab-out .wide{grid-column:1/-1}
.lab-note{font-size:.85rem;border-left:3px solid var(--steel);padding:4px 0 4px 10px}
.lab-note.warn{border-color:var(--dye)}
.gbtn{display:flex;gap:6px}.gbtn button{flex:1;background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:7px 0;font:600 .8rem var(--mono)}
.lab-grid,.lab-vis,.lab-side{display:flex;flex-direction:column;gap:12px;min-width:0}
@media (min-width:1000px){
.lab-grid{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(300px,1fr);gap:28px;align-items:start}
.lab-vis{position:sticky;top:24px}
.lab-side{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:18px}
.lab-home{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.lab-home>.eyebrow,.lab-home>p{grid-column:1/-1}
.lab-home .lab-tool{grid-template-columns:1fr;align-content:start;padding:20px;gap:12px}
.lab-home .lab-tool .ic{width:56px;height:56px}
.lab-home .lab-tool .chev{display:none}
}
.lab-h{font:600 .72rem var(--mono);letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin-top:4px}
`;
  document.head.appendChild(st);
})();

/* ---------- Helpers de UI ---------- */
function labColors() {
  const cs = getComputedStyle(document.documentElement), g = k => cs.getPropertyValue(k).trim();
  return {ink: g("--ink"), muted: g("--muted"), line: g("--line"), surf: g("--surface"), bg: g("--bg"), steel: g("--steel"), dye: g("--dye"), ok: g("--ok"), metal: g("--metal"), weld: g("--weld")};
}
function labCv(id, h) {
  const c = document.getElementById(id); if (!c) return null;
  const w = c.clientWidth || c.parentNode.clientWidth || 340, dpr = window.devicePixelRatio || 1;
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  c.style.height = h + "px";
  const x = c.getContext("2d"); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h); x.W = w; x.H = h; return x;
}
function lsl(t, k, label, min, max, step, unit, opt = {}) {
  const v = LAB[t][k];
  return `<label class="ls ${opt.full ? "full" : ""}"><span class="h"><span>${label}</span><output id="o-${t}-${k}">${labFmt(v, step)}${unit ? " " + unit : ""}</output></span>
  <input type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-t="${t}" data-k="${k}" data-u="${unit || ""}" ${opt.re ? "data-re" : ""} aria-label="${label}"></label>`;
}
function labFmt(v, step) { const d = step < 0.1 ? 2 : step < 1 ? 1 : 0; return f1(v, d); }
function lsel(t, k, label, opts, opt = {}) {
  return `<label class="ls ${opt.full ? "full" : ""}"><span>${label}</span><select data-t="${t}" data-k="${k}" data-re>${opts.map(([v, n]) => `<option value="${v}" ${String(LAB[t][k]) === String(v) ? "selected" : ""}>${n}</option>`).join("")}</select></label>`;
}
function lseg(t, k, opts, full = true) {
  return `<div class="seg ${full ? "full" : ""}" role="group">${opts.map(([v, n]) => `<button data-seg-t="${t}" data-seg-k="${k}" data-seg-v="${v}" class="${String(LAB[t][k]) === String(v) ? "on" : ""}" aria-pressed="${String(LAB[t][k]) === String(v)}">${n}</button>`).join("")}</div>`;
}
const matOpts = (noWater) => Object.entries(UT_MAT).filter(([k]) => !(noWater && k === "agua")).map(([k, m]) => [k, m.n]);
const outBox = (label, val, wide) => `<div class="${wide ? "wide" : ""}"><span>${label}</span><b>${val}</b></div>`;

/* ---------- Vistas ---------- */
function labHomeCards() {
  return `<section class="stack lab-home"><div class="eyebrow">Simuladores virtuales de ensayos</div>
  <p class="muted">Herramientas interactivas para comprender haces ultrasónicos, A-scan, leyes focales y detección de discontinuidades.</p>
  <button class="lab-tool" data-lab="beam"><div class="ic">HAZ</div><div><h3>Haz ultrasónico</h3><span class="muted" style="font-size:.85rem">Campo cercano, divergencia, ley de Snell y ángulos críticos</span></div><span class="chev">›</span></button>
  <button class="lab-tool" data-lab="as"><div class="ic">A</div><div><h3>Equipo UT virtual (A-scan)</h3><span class="muted" style="font-size:.85rem">Camino sónico, rango, retardo, ganancia, compuerta y materiales</span></div><span class="chev">›</span></button>
  <button class="lab-tool pa" data-lab="pa"><div class="ic">PA</div><div><h3>Phased Array</h3><span class="muted" style="font-size:.85rem">Ley focal, retardos, abanico de ángulos (S-scan) y barrido lineal</span></div><span class="chev">›</span></button>
  </section>`;
}
function labView() {
  const t = view.lab, back = `<button class="back" data-back>‹ Simuladores</button>`;
  const warn = `<p class="demo">Modelo didáctico simplificado con valores típicos de referencia. No reemplaza la calibración con bloques patrón ni el procedimiento aprobado. Contenido en validación técnica.</p>`;
  if (t === "beam") return back + labBeamView() + warn;
  if (t === "as") return back + labAsView() + warn;
  if (t === "pa") return back + labPaView() + warn;
  return back + labHomeCards();
}

function labBeamView() {
  const b = LAB.beam;
  let h = `<section class="stack"><div class="eyebrow">UT · Simulador 1</div><h1>Haz ultrasónico</h1>${lseg("beam", "mode", [["recto", "Palpador recto"], ["angular", "Palpador angular (Snell)"]])}</section>`;
  if (b.mode === "recto") {
    h += `<section class="lab-grid"><div class="lab-vis"><canvas id="cv-beam" class="lab-cv" aria-label="Campo del haz ultrasónico"></canvas>
    <div class="lab-out" id="out-beam"></div></div><div class="lab-side"><div class="lab-ctrl">${lsel("beam", "mat", "Material", matOpts(), {full: true})}
    ${lsl("beam", "f", "Frecuencia", 0.5, 15, 0.25, "MHz")}${lsl("beam", "D", "Diámetro del cristal", 3, 30, 0.5, "mm")}</div>
    <p class="lab-note"><b>Qué observar:</b> el campo cercano (zona de interferencias) crece con el diámetro y la frecuencia. Pasado el campo cercano el haz se abre: más frecuencia o más diámetro = menos divergencia. La curva de la derecha es la presión en el eje: el último máximo marca el fin del campo cercano.</p></section>`;
  } else {
    h += `<section class="lab-grid"><div class="lab-vis"><canvas id="cv-beam" class="lab-cv" aria-label="Refracción en la interfaz zapata-pieza"></canvas>
    <div class="lab-out" id="out-beam"></div></div><div class="lab-side"><div class="lab-ctrl">${lsel("beam", "wedge", "Zapata", [["acril", "Acrílico (2730 m/s)"], ["rexo", "Rexolite (2330 m/s)"]])}${lsel("beam", "mat", "Pieza", matOpts(true))}
    ${lsl("beam", "inc", "Ángulo de incidencia en la zapata", 0, 80, 0.5, "°", {full: true})}</div>
    <p class="lab-note"><b>Qué observar:</b> bajo el 1er ángulo crítico viajan dos ondas (longitudinal y transversal). Entre el 1er y el 2º ángulo crítico solo queda la transversal: esa es la zona de trabajo de los palpadores angulares de 45°, 60° y 70° en acero.</p></div></section>`;
  }
  return h;
}

function labAsView() {
  const a = LAB.as, ang = a.pt !== "0";
  return `<section class="stack"><div class="eyebrow">UT · Simulador 2</div><h1>Equipo UT virtual</h1>
  <p class="muted">Mueve el palpador sobre la pieza, ajusta el equipo y mide con la compuerta.</p></section>
  <section class="lab-grid"><div class="lab-vis">
  <canvas id="cv-as-sec" class="lab-cv" aria-label="Corte de la pieza con palpador y reflector"></canvas>
  <canvas id="cv-as-scr" class="lab-cv lab-scr" aria-label="Pantalla A-scan"></canvas>
  <div class="lab-ctrl">${lsl("as", "xp", "Posición del palpador", 0, 200, 0.5, "mm", {full: true})}</div>
  <div class="lab-out" id="out-as"></div></div><div class="lab-side">
  <div class="lab-h">Ganancia (atenuador)</div>
  <div class="lab-ctrl">${lsl("as", "gain", "Ganancia", 0, 90, 0.5, "dB", {full: true})}
  <div class="gbtn full"><button data-gain="-6">−6 dB</button><button data-gain="-1">−1</button><button data-gain="1">+1</button><button data-gain="6">+6 dB</button></div></div>
  <div class="lab-h">Base de tiempo</div>
  <div class="lab-ctrl">${lsl("as", "range", "Rango", 10, 500, 1, "mm")}${lsl("as", "delay", "Retardo", 0, 300, 0.5, "mm")}
  ${lsl("as", "vinst", "Velocidad en el equipo", 1000, 7000, 10, "m/s", {full: true})}</div>
  <div class="lab-h">Compuerta</div>
  <div class="lab-ctrl">${lsl("as", "gs", "Inicio", 0, 500, 0.5, "mm")}${lsl("as", "gw", "Ancho", 1, 200, 0.5, "mm")}${lsl("as", "gu", "Umbral", 5, 95, 1, "%", {full: true})}</div>
  <div class="lab-h">Pieza y palpador</div>
  <div class="lab-ctrl">${lsel("as", "mat", "Material", matOpts(true))}${lsel("as", "pt", "Palpador", [["0", "Recto 0° (onda L)"], ["45", "Angular 45° (onda S)"], ["60", "Angular 60° (onda S)"], ["70", "Angular 70° (onda S)"]])}
  ${lsl("as", "T", "Espesor", 5, 120, 1, "mm", {re: true})}${lsl("as", "f", "Frecuencia", 1, 10, 0.25, "MHz")}</div>
  <div class="lab-h">Reflector</div>
  <div class="lab-ctrl">${lsel("as", "refl", "Tipo", [["none", "Sin reflector"], ["sdh", "Taladro lateral (SDH)"], ["fbh", "Agujero fondo plano (FBH)"]], {full: true})}
  ${lsl("as", "rx", "Posición X", 0, 200, 0.5, "mm")}${lsl("as", "rz", "Profundidad", 1, a.T - 1, 0.5, "mm")}${lsl("as", "rd", "Diámetro", 0.5, 10, 0.5, "mm", {full: true})}</div>
  <p class="lab-note"><b>Prueba esto:</b> ${ang ? "mueve el palpador hasta maximizar el eco del SDH: la compuerta te da camino sónico, profundidad y distancia superficial (desde el punto índice). Pasa el reflector a la 2ª pierna y mira cómo cambia el cálculo de profundidad." : "observa los ecos múltiples de fondo. Cambia la velocidad del equipo y verás que los ecos se corren: medir con la velocidad equivocada da espesores falsos. Sube 6 dB y la amplitud se duplica."}</p>
  </div></section>`;
}

function labPaView() {
  const p = LAB.pa, laws = paLaws();
  const maxLaw = Math.max(0, laws.length - 1);
  return `<section class="stack"><div class="eyebrow">UT · Simulador 3</div><h1>Phased Array</h1>
  ${lseg("pa", "scan", [["S", "Sectorial (S-scan)"], ["E", "Lineal (E-scan)"]])}</section>
  <section class="lab-grid"><div class="lab-vis">
  <canvas id="cv-pa" class="lab-cv" aria-label="Geometría phased array con abanico de ángulos"></canvas>
  <div class="row"><button class="btn" data-pa-fire style="flex:1">▶ Disparar ley focal</button><button class="btn ghost" data-pa-img>${p.img === "si" ? "Ocultar imagen" : "Ver imagen"}</button></div>
  <div class="lab-ctrl">${lsl("pa", "law", p.scan === "S" ? "Ley focal (ángulo)" : "Ley focal (grupo)", 0, maxLaw, 1, "", {full: true})}</div>
  <div class="lab-h">Ley focal: retardo por elemento</div>
  <canvas id="cv-pa-del" class="lab-cv" aria-label="Retardos de la ley focal"></canvas>
  <div class="lab-h">A-scan de la ley seleccionada</div>
  <canvas id="cv-pa-as" class="lab-cv lab-scr" aria-label="A-scan de la ley focal"></canvas>
  <div class="lab-out" id="out-pa"></div></div><div class="lab-side">
  <div class="lab-h">Barrido</div>
  <div class="lab-ctrl">${p.scan === "S" ? `${lsl("pa", "a0", "Ángulo inicial", p.wedge === "si" ? 30 : -80, 85, 1, "°", {re: true})}${lsl("pa", "a1", "Ángulo final", p.wedge === "si" ? 30 : -80, 85, 1, "°", {re: true})}${lsl("pa", "astep", "Paso angular", 0.5, 5, 0.5, "°", {re: true, full: true})}`
    : `${lsl("pa", "ang", "Ángulo fijo", p.wedge === "si" ? 30 : -60, 80, 1, "°", {full: true})}`}
  ${lsl("pa", "nact", "Elementos activos (apertura)", 4, p.nel, 1, "", {re: true, full: true})}
  ${lsl("pa", "F", "Enfoque (camino sónico, 0 = sin enfocar)", 0, 150, 1, "mm", {full: true})}
  ${lsl("pa", "gain", "Ganancia", -20, 20, 1, "dB", {full: true})}</div>
  <div class="lab-h">Sonda y zapata</div>
  <div class="lab-ctrl">${lsel("pa", "nel", "Elementos totales", [[16, "16"], [32, "32"], [64, "64"]])}${lsl("pa", "pitch", "Pitch", 0.2, 2, 0.05, "mm")}
  ${lsl("pa", "f", "Frecuencia", 1, 10, 0.25, "MHz")}${lsel("pa", "wedge", "Zapata", [["si", "Con zapata (Rexolite)"], ["no", "Contacto directo"]])}
  ${p.wedge === "si" ? lsl("pa", "wang", "Ángulo de zapata", 0, 45, 0.5, "°") + lsl("pa", "wh", "Altura 1er elemento", 2, 30, 0.5, "mm") : ""}</div>
  <div class="lab-h">Pieza y reflector (SDH)</div>
  <div class="lab-ctrl">${lsel("pa", "mat", "Material", matOpts(true))}${lsel("pa", "wave", "Onda en la pieza", [["S", "Transversal (S)"], ["L", "Longitudinal (L)"]])}
  ${lsl("pa", "T", "Espesor", 5, 80, 1, "mm", {re: true, full: true})}${lsl("pa", "rx", "Reflector X", -20, 150, 0.5, "mm")}${lsl("pa", "rz", "Reflector prof.", 1, p.T - 1, 0.5, "mm")}</div>
  <p class="lab-note"><b>Qué observar:</b> cada elemento se dispara con un retardo distinto (ley focal) para que todos los frentes de onda lleguen juntos al foco. Al cambiar el ángulo cambia la pendiente de los retardos (direccionamiento); al acercar el foco los retardos se curvan (enfoque). El S-scan repite esto para cada ángulo del abanico.</p>
  </div></section>`;
}

/* ---------- Eventos ---------- */
let labAnim = null;
function labBind() {
  app.querySelectorAll("[data-lab]").forEach(b => b.onclick = () => go({tab: view.tab, lab: b.dataset.lab}));
  if (!view.lab) return;
  const back = app.querySelector("[data-back]");
  if (back) back.onclick = () => { labStop(); go({tab: view.tab}); };
  app.querySelectorAll("input[data-t]").forEach(el => {
    el.oninput = () => {
      LAB[el.dataset.t][el.dataset.k] = +el.value;
      const o = document.getElementById("o-" + el.dataset.t + "-" + el.dataset.k);
      if (o) o.textContent = labFmt(+el.value, +el.step) + (el.dataset.u ? " " + el.dataset.u : "");
      labDraw();
    };
    el.onchange = () => { labSave(); if (el.dataset.re !== undefined) labRerender(); };
  });
  app.querySelectorAll("select[data-t]").forEach(el => el.onchange = () => {
    const t = el.dataset.t, k = el.dataset.k, v = isNaN(+el.value) ? el.value : +el.value;
    LAB[t][k] = v;
    if (t === "as" && (k === "mat" || k === "pt")) { const m = UT_MAT[LAB.as.mat]; LAB.as.vinst = LAB.as.pt === "0" ? m.L : m.S; if (k === "pt") { LAB.as.gain = LAB.as.pt === "0" ? 32 : 52; LAB.as.range = LAB.as.pt === "0" ? 100 : 125; LAB.as.gs = LAB.as.pt === "0" ? 10 : 20; LAB.as.gw = LAB.as.pt === "0" ? 30 : 60; } }
    if (t === "pa" && k === "wedge") { if (v === "si") { LAB.pa.wave = "S"; LAB.pa.a0 = 40; LAB.pa.a1 = 70; LAB.pa.ang = 55; } else { LAB.pa.wave = "L"; LAB.pa.a0 = -30; LAB.pa.a1 = 30; LAB.pa.ang = 0; } }
    if (t === "pa" && k === "nel") LAB.pa.nact = Math.min(LAB.pa.nact, v);
    labSave(); labRerender();
  });
  app.querySelectorAll("[data-seg-t]").forEach(b => b.onclick = () => { LAB[b.dataset.segT][b.dataset.segK] = b.dataset.segV; LAB.pa.law = 0; labSave(); labRerender(); });
  app.querySelectorAll("[data-gain]").forEach(b => b.onclick = () => { LAB.as.gain = clamp(LAB.as.gain + +b.dataset.gain, 0, 90); labSave(); const i = app.querySelector('input[data-k="gain"]'); if (i) i.value = LAB.as.gain; const o = document.getElementById("o-as-gain"); if (o) o.textContent = f1(LAB.as.gain, 1) + " dB"; labDraw(); });
  const fire = app.querySelector("[data-pa-fire]"); if (fire) fire.onclick = paFire;
  const im = app.querySelector("[data-pa-img]"); if (im) im.onclick = () => { LAB.pa.img = LAB.pa.img === "si" ? "no" : "si"; labSave(); im.textContent = LAB.pa.img === "si" ? "Ocultar imagen" : "Ver imagen"; labDraw(); };
  requestAnimationFrame(labDraw);
}
function labRerender() { const y = window.scrollY; labStop(); render(); window.scrollTo(0, y); }
function labStop() { if (labAnim) { cancelAnimationFrame(labAnim.raf); labAnim = null; } }
window.addEventListener("resize", () => { if (view && view.lab) labDraw(); });
function labDraw() { if (!view.lab) return; if (view.lab === "beam") beamDraw(); else if (view.lab === "as") asDraw(); else if (view.lab === "pa") paDraw(); }

/* ======================================================================
   1) HAZ ULTRASÓNICO
   ====================================================================== */
let beamCache = {key: "", img: null};
function beamField(D, lm, Z, Xh, nx, nz) {
  // Presión de onda continua de un pistón circular (suma de fuentes puntuales), corte axial.
  const key = [D, lm, Z, Xh, nx, nz].join("|");
  if (beamCache.key === key) return beamCache.img;
  const a = D / 2, k = 2 * Math.PI / lm, NR = 16, NP = 20, src = [];
  for (let i = 0; i < NR; i++) {
    const rho = (i + 0.5) * a / NR, w = rho * (a / NR) * (Math.PI / NP);
    for (let j = 0; j < NP; j++) { const ph = (j + 0.5) * Math.PI / NP; src.push([rho * Math.cos(ph), rho * Math.sin(ph), w]); }
  }
  const out = new Float32Array(nx * nz); let mx = 0;
  for (let iz = 0; iz < nz; iz++) {
    const z = (iz + 0.5) * Z / nz;
    for (let ix = 0; ix < nx; ix++) {
      const x = (ix + 0.5) * Xh / nx; let re = 0, im = 0;
      for (let s = 0; s < src.length; s++) {
        const dx = x - src[s][0], dy = src[s][1], r = Math.sqrt(dx * dx + dy * dy + z * z), ww = 2 * src[s][2] / r; // factor 2: mitad simétrica
        re += ww * Math.cos(k * r); im += ww * Math.sin(k * r);
      }
      const v = Math.sqrt(re * re + im * im); out[iz * nx + ix] = v; if (iz > nz * 0.04 && v > mx) mx = v;
    }
  }
  for (let i = 0; i < out.length; i++) out[i] = Math.min(1, out[i] / mx);
  beamCache = {key, img: out}; return out;
}
function heat(v) { // escala de colores tipo equipo: azul → cian → verde → amarillo → rojo
  const st = [[0, [20, 32, 70]], [0.25, [30, 110, 200]], [0.45, [40, 190, 200]], [0.62, [70, 200, 90]], [0.8, [240, 220, 50]], [1, [225, 45, 40]]];
  v = clamp(v, 0, 1); for (let i = 1; i < st.length; i++) if (v <= st[i][0]) { const t = (v - st[i - 1][0]) / (st[i][0] - st[i - 1][0]), A = st[i - 1][1], B = st[i][1]; return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]; }
  return st[st.length - 1][1];
}
function beamDraw() {
  const b = LAB.beam, m = UT_MAT[b.mat], C = labColors(), out = document.getElementById("out-beam");
  if (b.mode === "angular") return snellDraw();
  const x = labCv("cv-beam", 340); if (!x) return;
  const lm = lam(m.L, b.f), D = b.D, N = (D * D - lm * lm) / (4 * lm);
  const g6 = Math.asin(Math.min(1, 0.51 * lm / D)), g20 = Math.asin(Math.min(1, 0.87 * lm / D)), g0 = Math.asin(Math.min(1, 1.22 * lm / D));
  const Z = clamp(N * 3, 20, 800), top = 34, plotW = 70, W = x.W - plotW - 8, H = x.H - top - 6;
  const sz = H / Z, Xh = (W / 2) / sz; // mm medio ancho visible
  // Campo
  const nx = 42, nz = 110, fld = beamField(D, lm, Z, Xh, nx, nz);
  const img = x.createImageData(nx * 2, nz);
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx * 2; ix++) {
    const v = fld[iz * nx + Math.abs(ix - nx + (ix >= nx ? 0 : 1))], c = heat(Math.pow(v, 0.8)), p = (iz * nx * 2 + ix) * 4;
    img.data[p] = c[0]; img.data[p + 1] = c[1]; img.data[p + 2] = c[2]; img.data[p + 3] = 255;
  }
  const tmp = document.createElement("canvas"); tmp.width = nx * 2; tmp.height = nz; tmp.getContext("2d").putImageData(img, 0, 0);
  x.imageSmoothingEnabled = true; x.drawImage(tmp, 4, top, W, H);
  const cx = 4 + W / 2;
  // Palpador
  const pw = Math.max(8, D * sz); x.fillStyle = C.steel; x.fillRect(cx - pw / 2, top - 16, pw, 14); x.fillStyle = C.ink; x.fillRect(cx - pw / 2, top - 3, pw, 3);
  x.fillStyle = C.ink; x.font = "11px IBM Plex Sans, sans-serif"; x.textAlign = "left"; x.fillText("Ø " + f1(D) + " mm", cx + pw / 2 + 6, top - 6);
  // Divergencia (asíntotas desde el centro del cristal)
  const ray = (g, col, dash) => { x.strokeStyle = col; x.setLineDash(dash); x.lineWidth = 1.4; x.beginPath(); for (const s of [-1, 1]) { x.moveTo(cx, top); x.lineTo(cx + s * Math.tan(g) * Z * sz, top + H); } x.stroke(); x.setLineDash([]); };
  ray(g20, "rgba(255,255,255,.55)", [2, 4]); ray(g6, "rgba(255,255,255,.95)", [6, 4]);
  // Línea de campo cercano
  if (N > 0 && N < Z) { const y = top + N * sz; x.strokeStyle = "#fff"; x.setLineDash([4, 3]); x.beginPath(); x.moveTo(4, y); x.lineTo(4 + W, y); x.stroke(); x.setLineDash([]); x.fillStyle = "#fff"; x.textAlign = "left"; x.fillText("N = " + f1(N) + " mm", 10, y - 4); }
  // Presión en el eje (exacta para pistón circular)
  const px0 = x.W - plotW; x.strokeStyle = C.line; x.strokeRect(px0, top, plotW - 2, H);
  x.strokeStyle = C.dye; x.lineWidth = 1.5; x.beginPath();
  for (let i = 0; i <= 300; i++) { const z = Math.max(0.01, i / 300 * Z), p = 2 * Math.abs(Math.sin(Math.PI / lm * (Math.sqrt(z * z + D * D / 4) - z))); const X = px0 + 2 + p / 2 * (plotW - 8), Y = top + z * sz; i ? x.lineTo(X, Y) : x.moveTo(X, Y); }
  x.stroke(); x.fillStyle = C.muted; x.textAlign = "center"; x.fillText("p en eje", px0 + plotW / 2, top - 6);
  // Escala de profundidad
  x.fillStyle = "#fff"; x.textAlign = "right"; const stp = Z > 300 ? 100 : Z > 120 ? 50 : Z > 50 ? 20 : 10;
  for (let z = stp; z < Z; z += stp) { const y = top + z * sz; x.fillText(z + " mm", 4 + W - 4, y + 4); }
  if (out) out.innerHTML = outBox("Longitud de onda λ", f1(lm, 2) + " mm") + outBox("Campo cercano N", f1(N) + " mm") +
    outBox("Divergencia −6 dB (semiángulo)", f1(g6 * R2D) + "°") + outBox("Divergencia −20 dB", f1(g20 * R2D) + "°") +
    outBox("Ø del haz −6 dB a 2N", f1(2 * 2 * N * Math.tan(g6)) + " mm") + outBox("Velocidad L", m.L + " m/s") +
    `<div class="wide"><span>Fórmulas usadas</span><b style="font-size:.8rem">λ = v / f · N = (D² − λ²) / 4λ · sen γ = k·λ / D (k = 0,51 a −6 dB; 0,87 a −20 dB)</b></div>`;
}
function snellDraw() {
  const b = LAB.beam, m = UT_MAT[b.mat], vw = UT_WEDGE[b.wedge], C = labColors(), out = document.getElementById("out-beam");
  const x = labCv("cv-beam", 320); if (!x) return;
  const W = x.W, H = x.H, oy = H * 0.45, ox = W * 0.5, R = Math.min(W * 0.45, H * 0.52);
  x.fillStyle = "rgba(200,170,90,.18)"; x.fillRect(0, 0, W, oy); x.fillStyle = C.metal; x.globalAlpha = .5; x.fillRect(0, oy, W, H - oy); x.globalAlpha = 1;
  x.strokeStyle = C.ink; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, oy); x.lineTo(W, oy); x.stroke();
  x.strokeStyle = C.muted; x.setLineDash([3, 4]); x.beginPath(); x.moveTo(ox, 6); x.lineTo(ox, H - 6); x.stroke(); x.setLineDash([]);
  x.font = "11px IBM Plex Sans, sans-serif"; x.fillStyle = C.ink; x.textAlign = "left";
  x.textAlign = "right"; x.fillText("Zapata " + vw + " m/s", W - 8, 16); x.textAlign = "left"; x.fillText(m.n, 8, oy + 16);
  const a = b.inc * D2R, sL = Math.sin(a) * m.L / vw, sS = Math.sin(a) * m.S / vw;
  const arrow = (ang, len, down, col, lbl, dash) => {
    const ex = ox + Math.sin(ang) * len, ey = down ? oy + Math.cos(ang) * len : oy - Math.cos(ang) * len;
    x.strokeStyle = col; x.lineWidth = 2.4; x.setLineDash(dash || []); x.beginPath(); x.moveTo(ox, oy); x.lineTo(ex, ey); x.stroke(); x.setLineDash([]);
    x.fillStyle = col; x.font = "600 12px IBM Plex Sans, sans-serif"; x.textAlign = Math.sin(ang) > 0 ? "left" : "right"; x.fillText(lbl, ex + (Math.sin(ang) > 0 ? 4 : -4), ey + (down ? 12 : -4));
  };
  // Incidente (desde arriba-izquierda hacia O)
  const ix = ox - Math.sin(a) * R, iy = oy - Math.cos(a) * R;
  x.strokeStyle = C.ink; x.lineWidth = 2.4; x.beginPath(); x.moveTo(ix, iy); x.lineTo(ox, oy); x.stroke();
  x.fillStyle = C.ink; x.textAlign = "right"; x.fillText("Incidente " + f1(b.inc) + "°", ix - 4, iy + 4);
  arrow(a, R * .6, false, "rgba(120,120,120,.8)", "Reflejada", [4, 4]);
  let txt = "";
  if (sL < 1) arrow(Math.asin(sL), R, true, C.steel, "L " + f1(Math.asin(sL) * R2D) + "°");
  else if (sL < 1.02) arrow(Math.PI / 2 - .01, R, true, C.steel, "L rasante");
  if (sS < 1) arrow(Math.asin(sS), R * .85, true, C.dye, "S " + f1(Math.asin(sS) * R2D) + "°");
  else if (sS < 1.03) { arrow(Math.PI / 2 - .01, R, true, C.dye, "Onda superficial"); }
  const c1 = Math.asin(Math.min(1, vw / m.L)) * R2D, c2 = Math.asin(Math.min(1, vw / m.S)) * R2D;
  if (sL < 1) txt = "Bajo el 1er ángulo crítico: viajan onda L y onda S a la vez. Dos ecos posibles, difícil interpretar.";
  else if (sS < 1) txt = "Entre el 1er y el 2º ángulo crítico: solo onda transversal en la pieza. Zona útil del palpador angular.";
  else txt = "Sobre el 2º ángulo crítico: ninguna onda entra a la pieza (cerca del 2º crítico se genera onda superficial).";
  const need = t => Math.asin(Math.sin(t * D2R) * vw / m.S) * R2D;
  if (out) out.innerHTML = outBox("Ángulo refractado L", sL < 1 ? f1(Math.asin(sL) * R2D) + "°" : "no entra") + outBox("Ángulo refractado S", sS < 1 ? f1(Math.asin(sS) * R2D) + "°" : "no entra") +
    outBox("1er ángulo crítico", f1(c1) + "°") + outBox("2º ángulo crítico", f1(c2) + "°") +
    outBox("Incidencia para 45° / 60° / 70° S", [45, 60, 70].map(t => f1(need(t))).join(" / ") + "°", true) +
    `<div class="wide"><span>Situación</span><b style="font:500 .85rem var(--body)">${txt}</b></div>` +
    `<div class="wide"><span>Ley de Snell</span><b style="font-size:.8rem">sen α / v₁ = sen β / v₂</b></div>`;
}

/* ======================================================================
   2) EQUIPO UT VIRTUAL (A-SCAN)
   ====================================================================== */
const AS_LEN = 200;
function asModel() {
  const a = LAB.as, m = UT_MAT[a.mat], ang = +a.pt, isAng = ang > 0, v = isAng ? m.S : m.L, lm = lam(v, a.f);
  const D = isAng ? 9.5 : 10, N = D * D / (4 * lm), g6 = Math.asin(Math.min(1, 0.51 * lm / D)), alpha = attF(a.mat, a.f), T = a.T;
  const rz = clamp(a.rz, 0.5, T - 0.5), b = ang * D2R;
  const spread = s => (s < N ? 1 : N / s), att = s => Math.pow(10, -alpha * 2 * s / 20);
  const halfW = s => Math.sqrt((D / 4) ** 2 + (s * Math.tan(g6)) ** 2);
  const gauss = (d, w) => Math.exp(-Math.LN2 * (d / w) ** 2);
  const ref = (s) => { // relación eco reflector / eco de fondo a igual distancia (modelo DGS simplificado)
    if (a.refl === "fbh") return Math.min(1, Math.PI * a.rd * a.rd / (2 * lm * Math.max(s, N)));
    if (a.refl === "sdh") return Math.min(0.9, 1.5 * Math.sqrt(a.rd / (4 * Math.max(s, N))));
    return 0;
  };
  const echoes = []; let beamHit = 0;
  if (!isAng) {
    let lat = Math.abs(a.rx - a.xp), g = 0;
    if (a.refl !== "none") { g = gauss(lat, Math.max(halfW(rz), a.rd / 2)); const A = ref(rz) * spread(rz) * att(rz) * g; if (A > 1e-4) echoes.push({s: rz, A, k: "refl", leg: 1}); beamHit = g; }
    const shadow = 1 - 0.85 * g * Math.min(1, a.rd / (2 * halfW(rz)));
    for (let n = 1; n <= 12; n++) { const s = n * T, A = 0.9 * Math.pow(0.82, n - 1) * spread(s) * att(s) * shadow; if (A > 1e-4) echoes.push({s, A, k: "bw", leg: n}); }
  } else if (a.refl !== "none") {
    for (let leg = 1; leg <= 3; leg++) {
      const u = leg === 1 ? rz : leg === 2 ? 2 * T - rz : 2 * T + rz, dx = a.rx - a.xp;
      const s = dx * Math.sin(b) + u * Math.cos(b), perp = Math.abs(dx * Math.cos(b) - u * Math.sin(b));
      if (s <= 0) continue;
      const g = gauss(perp, Math.max(halfW(s), a.rd / 2)), A = ref(s) * spread(s) * att(s) * g * Math.pow(0.85, leg - 1);
      if (g > beamHit) beamHit = g;
      if (A > 1e-4) echoes.push({s, A, k: "refl", leg});
    }
  }
  return {a, m, v, lm, D, N, g6, alpha, isAng, b, T, rz, echoes, beamHit};
}
function asDraw() {
  const M = asModel(), a = M.a, C = labColors();
  // ---- Corte de la pieza ----
  const x = labCv("cv-as-sec", 10); if (!x) return;
  const sc = (x.W - 20) / AS_LEN, H = Math.round(M.T * sc + 46); const y = labCv("cv-as-sec", H);
  const X = mm => 10 + mm * sc, Y = mm => 30 + mm * sc;
  y.fillStyle = C.metal; y.fillRect(X(0), Y(0), AS_LEN * sc, M.T * sc); y.strokeStyle = C.ink; y.lineWidth = 1; y.strokeRect(X(0), Y(0), AS_LEN * sc, M.T * sc);
  // haz
  y.save(); y.beginPath(); y.rect(X(0), Y(0), AS_LEN * sc, M.T * sc); y.clip();
  if (!M.isAng) {
    y.fillStyle = "rgba(47,74,94,.22)"; y.beginPath(); y.moveTo(X(a.xp - M.D / 4), Y(0));
    for (let s = 0; s <= M.T; s += M.T / 20) y.lineTo(X(a.xp - Math.sqrt((M.D / 4) ** 2 + (s * Math.tan(M.g6)) ** 2)), Y(s));
    for (let s = M.T; s >= 0; s -= M.T / 20) y.lineTo(X(a.xp + Math.sqrt((M.D / 4) ** 2 + (s * Math.tan(M.g6)) ** 2)), Y(s));
    y.fill(); y.strokeStyle = C.steel; y.setLineDash([4, 3]); y.beginPath(); y.moveTo(X(a.xp), Y(0)); y.lineTo(X(a.xp), Y(M.T)); y.stroke(); y.setLineDash([]);
  } else {
    y.strokeStyle = C.dye; y.lineWidth = 1.6; y.beginPath(); let px = a.xp, pz = 0; y.moveTo(X(px), Y(pz));
    for (let leg = 1; leg <= 3; leg++) { px += M.T * Math.tan(M.b); pz = leg % 2 ? M.T : 0; y.lineTo(X(px), Y(pz)); }
    y.stroke();
  }
  y.restore();
  // reflector
  if (a.refl !== "none") {
    y.fillStyle = C.bg; y.strokeStyle = C.ink; y.lineWidth = 1.2;
    if (a.refl === "sdh") { y.beginPath(); y.arc(X(a.rx), Y(M.rz), Math.max(2.5, a.rd / 2 * sc), 0, 7); y.fill(); y.stroke(); }
    else { y.fillRect(X(a.rx) - Math.max(1.5, a.rd / 2 * sc), Y(M.rz), Math.max(3, a.rd * sc), Y(M.T) - Y(M.rz)); y.strokeRect(X(a.rx) - Math.max(1.5, a.rd / 2 * sc), Y(M.rz), Math.max(3, a.rd * sc), Y(M.T) - Y(M.rz)); }
  }
  // palpador
  y.fillStyle = C.steel;
  if (!M.isAng) { y.fillRect(X(a.xp) - 9, Y(0) - 18, 18, 18); }
  else { y.beginPath(); y.moveTo(X(a.xp) - 22, Y(0)); y.lineTo(X(a.xp) + 6, Y(0)); y.lineTo(X(a.xp) + 6, Y(0) - 12); y.lineTo(X(a.xp) - 22, Y(0) - 20); y.closePath(); y.fill(); y.fillStyle = C.dye; y.beginPath(); y.moveTo(X(a.xp), Y(0)); y.lineTo(X(a.xp) - 3, Y(0) - 5); y.lineTo(X(a.xp) + 3, Y(0) - 5); y.fill(); }
  y.font = "10px IBM Plex Mono, monospace"; y.fillStyle = C.muted; y.textAlign = "left"; y.fillText("0", X(0), Y(M.T) + 12); y.textAlign = "right"; y.fillText(AS_LEN + " mm", X(AS_LEN), Y(M.T) + 12);
  y.fillText("e = " + M.T + " mm", X(AS_LEN), 12);

  // ---- Pantalla A-scan ----
  const s = labCv("cv-as-scr", 230), L = 30, R = s.W - 8, Tp = 8, B = s.H - 22, Wd = R - L, Hd = B - Tp;
  s.strokeStyle = "rgba(120,200,150,.16)"; s.lineWidth = 1;
  for (let i = 0; i <= 10; i++) { s.beginPath(); s.moveTo(L + Wd * i / 10, Tp); s.lineTo(L + Wd * i / 10, B); s.stroke(); s.beginPath(); s.moveTo(L, Tp + Hd * i / 10); s.lineTo(R, Tp + Hd * i / 10); s.stroke(); }
  s.fillStyle = "rgba(200,230,210,.7)"; s.font = "10px IBM Plex Mono, monospace"; s.textAlign = "center";
  for (let i = 0; i <= 10; i += 2) s.fillText(f1(a.delay + a.range * i / 10, a.range < 50 ? 1 : 0), L + Wd * i / 10, s.H - 8);
  s.textAlign = "right"; for (let i = 0; i <= 10; i += 5) s.fillText(i * 10, L - 4, B - Hd * i / 10 + 4);
  const k = a.vinst / M.v, gainF = Math.pow(10, (a.gain - 34) / 20), sig = Math.max(0.6 * M.lm * k, a.range / 300);
  const disp = (p) => { // amplitud mostrada (%) para un camino sónico mostrado p
    let v = 0;
    for (const e of M.echoes) { const d = (p - e.s * k) / sig; if (Math.abs(d) < 5) v += e.A * Math.exp(-d * d) * (0.8 + 0.2 * Math.abs(Math.cos(d * 2.6))); }
    if (!M.isAng) { const pt = p / k; if (pt >= -1 && pt < 12) v += 6 * Math.exp(-Math.max(0, pt) / 0.9); }
    return 100 * v * gainF;
  };
  const noise = p => { const h = Math.sin(Math.floor(p / k * 4) * 12.9898) * 43758.5453; return (h - Math.floor(h)); };
  s.strokeStyle = "#6ff09a"; s.lineWidth = 1.3; s.beginPath();
  const n = Math.round(Wd * 2);
  for (let i = 0; i <= n; i++) {
    const p = a.delay + a.range * i / n; let v = disp(p) + 100 * gainF * (0.0015 + M.alpha * 0.04) * noise(p);
    v = Math.min(v, 108); const Xp = L + Wd * i / n, Yp = B - Hd * v / 100; i ? s.lineTo(Xp, Yp) : s.moveTo(Xp, Yp);
  }
  s.stroke();
  // Compuerta
  const g0 = a.gs, g1 = a.gs + a.gw, gx0 = L + Wd * (g0 - a.delay) / a.range, gx1 = L + Wd * (g1 - a.delay) / a.range, gy = B - Hd * a.gu / 100;
  s.strokeStyle = "#ffcf4a"; s.lineWidth = 2; s.beginPath(); s.moveTo(clamp(gx0, L, R), gy); s.lineTo(clamp(gx1, L, R), gy); s.stroke();
  let best = 0, bp = null; for (let p = g0; p <= g1; p += Math.max(0.02, a.gw / 2000)) { const v = disp(p); if (v > best) { best = v; bp = p; } }
  const hit = best >= a.gu && bp !== null;
  if (hit) { const Xp = L + Wd * (bp - a.delay) / a.range; s.fillStyle = "#ffcf4a"; s.beginPath(); s.moveTo(Xp, gy - 2); s.lineTo(Xp - 4, gy - 9); s.lineTo(Xp + 4, gy - 9); s.fill(); }
  if (best > 100) { s.fillStyle = "#ff7a6b"; s.textAlign = "left"; s.font = "600 11px IBM Plex Mono, monospace"; s.fillText("SATURADO", L + 6, Tp + 14); }
  s.fillStyle = "rgba(200,230,210,.7)"; s.textAlign = "right"; s.font = "10px IBM Plex Mono, monospace"; s.fillText(f1(a.gain, 1) + " dB", R - 4, Tp + 12);
  // ---- Lecturas ----
  const out = document.getElementById("out-as"); if (!out) return;
  let h = "";
  if (hit) {
    const S = bp;
    if (M.isAng) {
      const dep = S * Math.cos(M.b), leg = Math.floor(dep / M.T) + 1, d = leg % 2 ? dep - (leg - 1) * M.T : leg * M.T - dep;
      h += outBox("Amplitud en compuerta", f1(Math.min(best, 110), 0) + " %") + outBox("Camino sónico S", f1(S) + " mm") +
        outBox("Profundidad (pierna " + leg + ")", f1(d) + " mm") + outBox("Distancia superficial", f1(S * Math.sin(M.b)) + " mm") +
        `<div class="wide"><span>Cálculo</span><b style="font-size:.78rem">Dist. sup. = S·sen ${a.pt}° · Prof. = S·cos ${a.pt}°${leg === 2 ? " → 2ª pierna: 2e − S·cos " + a.pt + "°" : ""}</b></div>`;
    } else {
      h += outBox("Amplitud en compuerta", f1(Math.min(best, 110), 0) + " %") + outBox("Camino sónico = profundidad", f1(S) + " mm");
    }
  } else h += `<div class="wide"><span>Compuerta</span><b style="font:500 .85rem var(--body)">Sin señal sobre el umbral. Ajusta posición, ganancia o la compuerta.</b></div>`;
  h += outBox("λ en la pieza", f1(M.lm, 2) + " mm") + outBox("Campo cercano N", f1(M.N) + " mm");
  h += outBox("Velocidad real (" + (M.isAng ? "S" : "L") + ")", M.v + " m/s") + outBox("Atenuación aprox.", f1(M.alpha, 3) + " dB/mm");
  if (M.isAng) h += outBox("Salto completo (skip)", f1(2 * M.T * Math.tan(M.b)) + " mm") + outBox("S del salto completo", f1(2 * M.T / Math.cos(M.b)) + " mm");
  if (Math.abs(k - 1) > 0.005) h += `<div class="wide" style="border-color:var(--dye)"><span>Atención</span><b style="font:500 .85rem var(--body)">La velocidad del equipo (${a.vinst} m/s) no coincide con la del material (${M.v} m/s). Toda distancia medida queda ${k > 1 ? "aumentada" : "reducida"} un ${f1(Math.abs(k - 1) * 100)} %.</b></div>`;
  out.innerHTML = h;
}

/* ======================================================================
   3) PHASED ARRAY
   ====================================================================== */
function paSetup() {
  const p = LAB.pa, m = UT_MAT[p.mat], vm = p.wave === "S" ? m.S : m.L, wedge = p.wedge === "si", vw = UT_WEDGE.rexo;
  const nel = p.nel, nact = Math.min(p.nact, nel), om = (wedge ? p.wang : 0) * D2R;
  const el = [];
  for (let i = 0; i < nel; i++) {
    if (wedge) { const u = i * p.pitch; el.push([u * Math.cos(om), -(p.wh + u * Math.sin(om))]); } // cara de la sonda perpendicular al haz nominal: elemento 1 atrás y abajo
    else el.push([(i - (nel - 1) / 2) * p.pitch, 0]);
  }
  return {p, m, vm, vw, wedge, nel, nact, om, el, lm: lam(vm, p.f), lw: lam(vw, p.f)};
}
function paLaws() {
  const p = LAB.pa;
  if (p.scan === "S") { const a0 = Math.min(p.a0, p.a1), a1 = Math.max(p.a0, p.a1), n = Math.floor((a1 - a0) / p.astep + 1e-6) + 1, L = []; for (let i = 0; i < n; i++) L.push({ang: a0 + i * p.astep, g0: 0}); return L; }
  const nact = Math.min(p.nact, p.nel), L = []; for (let g = 0; g <= p.nel - nact; g++) L.push({ang: p.ang, g0: g}); return L;
}
function paLaw(G, law) {
  // Calcula punto de salida, foco y retardos de una ley focal (principio de Fermat en la interfaz).
  const {p, vm, vw, wedge, nact, el} = G, th = law.ang * D2R, idx = []; for (let i = 0; i < nact; i++) idx.push(law.g0 + i);
  const cx = idx.reduce((s, i) => s + el[i][0], 0) / nact, cy = idx.reduce((s, i) => s + el[i][1], 0) / nact;
  let ai = th; if (wedge) { const si = Math.sin(th) * vw / vm; if (Math.abs(si) >= 1) return null; ai = Math.asin(si); }
  const ex = cx + (-cy) * Math.tan(ai);
  const F = p.F > 0 ? p.F : 5000, fx = ex + F * Math.sin(th), fy = F * Math.cos(th);
  const tt = [], rp = [];
  for (const i of idx) {
    const [x0, y0] = el[i];
    if (!wedge) { tt.push(Math.hypot(fx - x0, fy - y0) / vm * 1e6); rp.push([x0, 0]); continue; }
    const f = xx => Math.hypot(xx - x0, y0) / vw + Math.hypot(fx - xx, fy) / vm;
    let lo = Math.min(x0, fx) - 10, hi = Math.max(x0, fx) + 10;
    for (let k = 0; k < 80; k++) { const m1 = lo + (hi - lo) * 0.382, m2 = lo + (hi - lo) * 0.618; if (f(m1) < f(m2)) hi = m2; else lo = m1; }
    const xr = (lo + hi) / 2; tt.push(f(xr) * 1e6); rp.push([xr, 0]);
  }
  const tmax = Math.max(...tt), del = tt.map(t => tmax - t); // ns
  return {th, ai, ex, fx, fy, idx, del, tt, rp, tmax, cx, cy};
}
function paBeam(G, Lw) { // amplitud del reflector a lo largo del eje de la ley (modelo simplificado)
  const {p, lm} = G, A = G.nact * p.pitch, Aeff = Math.max(0.5, A * Math.cos(Lw.th) / Math.cos(Lw.ai)), F = p.F > 0 ? p.F : 1e9;
  const alpha = attF(p.mat, p.f) * (p.wave === "S" ? 1.5 : 1);
  const w = s => Math.max(0.3, Math.sqrt((Aeff / 2 * (1 - s / F)) ** 2 + (0.5 * lm * s / Aeff) ** 2));
  const hits = [], T = p.T;
  for (const u of [p.rz, 2 * T - p.rz]) {
    const dx = p.rx - Lw.ex, sr = dx * Math.sin(Lw.th) + u * Math.cos(Lw.th), perp = Math.abs(dx * Math.cos(Lw.th) - u * Math.sin(Lw.th));
    if (sr <= 0) continue;
    const ww = w(sr), g = Math.exp(-Math.LN2 * (perp / ww) ** 2) * (1 / Math.max(0.6, ww)) * Math.pow(10, -alpha * 2 * sr / 20) * (u > T ? 0.8 : 1);
    if (g > 1e-4) hits.push({s: sr, A: g});
  }
  const sg = Math.min(1, 0.51 * lm / Aeff), bw = Math.exp(-Math.LN2 * (Math.sin(Lw.th) / sg) ** 2);
  if (bw > 1e-3) hits.push({s: T / Math.cos(Lw.th), A: 0.8 * bw, bw: true});
  const sig = Math.max(lm, 0.6);
  return {hits, at: s => { let v = 0; for (const h of hits) { const d = (s - h.s) / sig; if (Math.abs(d) < 4) v += h.A * Math.exp(-d * d); } return v; }, sMax: 2 * T / Math.cos(Lw.th), w};
}
function paGeom(G, laws) {
  const p = G.p, T = p.T; let xmin = Infinity, xmax = -Infinity, ymin = 0;
  for (const e of G.el) { xmin = Math.min(xmin, e[0]); xmax = Math.max(xmax, e[0]); ymin = Math.min(ymin, e[1]); }
  for (const l of laws) { const L = paLaw(G, l); if (L) { xmax = Math.max(xmax, Math.min(L.ex + 1.3 * T * Math.tan(Math.abs(L.th)), L.ex + 90)); xmin = Math.min(xmin, L.ex - Math.min(1.3 * T * Math.tan(Math.max(0, -L.th)), 90)); } }
  xmax = Math.max(xmax, p.rx + 5); xmin = Math.min(xmin - 6, p.rx - 5);
  return {xmin, xmax, ymin: ymin - 4, ymax: T + 3};
}
function paDraw(anim) {
  const G = paSetup(), p = G.p, laws = paLaws(), C = labColors();
  if (p.law > laws.length - 1) p.law = laws.length - 1;
  const cur = laws[Math.max(0, p.law)], L = paLaw(G, cur);
  const o = document.getElementById("o-pa-law"); if (o) o.textContent = p.scan === "S" ? f1(cur.ang, p.astep < 1 ? 1 : 0) + "°" : "elem. " + (cur.g0 + 1) + "–" + (cur.g0 + G.nact);
  const bx = paGeom(G, laws);
  const x0 = labCv("cv-pa", 10); if (!x0) return;
  const W = x0.W, xr = bx.xmax - bx.xmin, yr = bx.ymax - bx.ymin, H = clamp(Math.round((W - 12) * yr / xr + 12), 180, 420), sc = Math.min((W - 12) / xr, (H - 12) / yr);
  const x = labCv("cv-pa", H), X = v => 6 + (v - bx.xmin) * sc, Y = v => 6 + (v - bx.ymin) * sc, T = p.T;
  // pieza
  x.fillStyle = C.metal; x.fillRect(0, Y(0), W, T * sc); x.strokeStyle = C.ink; x.lineWidth = 1; x.beginPath(); x.moveTo(0, Y(0)); x.lineTo(W, Y(0)); x.moveTo(0, Y(T)); x.lineTo(W, Y(T)); x.stroke();
  // zapata
  if (G.wedge) {
    const e0 = G.el[0], eN = G.el[G.nel - 1], c = Math.cos(G.om), sn = Math.sin(G.om);
    const bk = [e0[0] - 3 * c, e0[1] - 3 * sn], fr = [eN[0] + 3 * c, eN[1] + 3 * sn];
    let fx = fr[0]; for (const l of laws) { const Lw = paLaw(G, l); if (Lw) fx = Math.max(fx, Lw.ex + 4); }
    x.fillStyle = "rgba(200,170,90,.35)"; x.strokeStyle = "rgba(150,120,60,.6)"; x.lineWidth = 1;
    x.beginPath(); x.moveTo(X(bk[0]), Y(bk[1])); x.lineTo(X(fr[0]), Y(fr[1])); x.lineTo(X(fx), Y(fr[1])); x.lineTo(X(fx), Y(0)); x.lineTo(X(bk[0]), Y(0)); x.closePath(); x.fill(); x.stroke();
  }
  const seg = (ax, ay, bx2, by) => { // dibuja un tramo en la pieza plegándolo en la pared de fondo
    if (by <= T) { x.lineTo(X(bx2), Y(by)); return; }
    const k = (T - ay) / (by - ay), mx = ax + (bx2 - ax) * k; x.lineTo(X(mx), Y(T)); x.lineTo(X(bx2), Y(2 * T - by));
  };
  // Imagen S-scan / E-scan
  const gainF = Math.pow(10, p.gain / 20) * 3.5;
  let best = {v: 0};
  const legPt = (Lw, s) => { const ux = Lw.ex + s * Math.sin(Lw.th); let uy = s * Math.cos(Lw.th); if (uy > T) uy = 2 * T - uy; return [ux, uy]; };
  const dTh = p.scan === "S" ? p.astep * D2R : 0;
  for (const l of laws) {
    const Lw = paLaw(G, l); if (!Lw) continue; const Bm = paBeam(G, Lw), n = 140;
    for (const h of Bm.hits) if (!h.bw) { const v = Bm.at(h.s); if (v > best.v) best = {v, s: h.s, ang: l.ang, law: l, Lw}; }
    if (p.img !== "si") continue;
    for (let i = 0; i < n; i++) {
      const s0 = Bm.sMax * i / n, s1 = Bm.sMax * (i + 1) / n, v = Math.min(1, Math.max(Bm.at(s0), Bm.at((s0 + s1) / 2), Bm.at(s1)) * gainF), c = heat(v);
      const [ax, ay] = legPt(Lw, s0), [bx2, by] = legPt(Lw, s1);
      x.strokeStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${Math.min(1, 0.12 + 1.4 * v)})`;
      x.lineWidth = p.scan === "S" ? Math.max(1.2, ((s0 + s1) / 2) * dTh * sc + 0.8) : Math.max(1.2, p.pitch * sc * Math.cos(Lw.th) + 0.4);
      x.beginPath(); x.moveTo(X(ax), Y(ay)); x.lineTo(X(bx2), Y(by)); x.stroke();
    }
  }
  // abanico (ejes)
  if (p.img !== "si") { x.strokeStyle = "rgba(47,74,94,.35)"; x.lineWidth = 1; for (const l of laws) { const Lw = paLaw(G, l); if (!Lw) continue; x.beginPath(); x.moveTo(X(Lw.ex), Y(0)); const [a1, b1] = legPt(Lw, Math.min(T / Math.cos(Lw.th), 400)); x.lineTo(X(a1), Y(b1)); x.stroke(); } }
  // ley actual: rayos elemento → interfaz → foco
  if (L) {
    x.strokeStyle = "rgba(195,36,58,.55)"; x.lineWidth = 0.8;
    const showF = p.F > 0 ? [L.fx, L.fy] : null;
    L.idx.forEach((i, j) => { const e = G.el[i]; x.beginPath(); x.moveTo(X(e[0]), Y(e[1])); x.lineTo(X(L.rp[j][0]), Y(L.rp[j][1])); if (showF) seg(L.rp[j][0], 0, showF[0], showF[1]); else { const [a1, b1] = [L.rp[j][0] + 15 * Math.sin(L.th), 15 * Math.cos(L.th)]; x.lineTo(X(a1), Y(b1)); } x.stroke(); });
    x.strokeStyle = C.dye; x.lineWidth = 2; x.beginPath(); x.moveTo(X(L.ex), Y(0)); let pts = [[L.ex + T * Math.tan(L.th), T], [L.ex + 2 * T * Math.tan(L.th), 0]]; for (const q of pts) x.lineTo(X(q[0]), Y(q[1])); x.stroke();
    if (showF && L.fy < 2 * T && p.F < 2 * T / Math.cos(L.th)) { const [fx, fy] = legPt(L, p.F); x.fillStyle = C.dye; x.beginPath(); x.arc(X(fx), Y(fy), 4, 0, 7); x.fill(); x.font = "600 10px IBM Plex Mono, monospace"; x.textAlign = "left"; x.fillText("foco", X(fx) + 6, Y(fy) + 3); }
  }
  // elementos (color según retardo)
  const dmax = L ? Math.max(1e-9, ...L.del) : 1;
  G.el.forEach((e, i) => {
    const j = L ? L.idx.indexOf(i) : -1; let col = "rgba(120,130,140,.6)";
    if (j >= 0) { const c = heat(0.15 + 0.85 * (L.del[j] / dmax)); col = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; }
    if (anim && j >= 0 && anim.t < L.del[j]) col = "rgba(120,130,140,.6)";
    const w = Math.max(1.5, p.pitch * sc * 0.85), dx = G.wedge ? Math.cos(G.om) : 1, dy = G.wedge ? Math.sin(G.om) : 0;
    x.strokeStyle = col; x.lineWidth = Math.max(3, 2.2 * sc * 0.5); x.beginPath(); x.moveTo(X(e[0] - dx * w / sc / 2), Y(e[1] - dy * w / sc / 2)); x.lineTo(X(e[0] + dx * w / sc / 2), Y(e[1] + dy * w / sc / 2)); x.stroke();
  });
  // reflector
  x.fillStyle = C.bg; x.strokeStyle = C.ink; x.lineWidth = 1.3; x.beginPath(); x.arc(X(p.rx), Y(p.rz), 3.5, 0, 7); x.fill(); x.stroke();
  // animación de disparo
  if (anim && L) {
    const vwm = G.vw * 1e-6, vmm = G.vm * 1e-6; // mm/ns
    x.save();
    L.idx.forEach((i, j) => {
      const e = G.el[i], el = anim.t - L.del[j]; if (el < 0) return;
      const r = L.rp[j], tw = G.wedge ? Math.hypot(r[0] - e[0], r[1] - e[1]) / vwm : 0;
      // onditas de Huygens
      x.strokeStyle = "rgba(195,36,58,.25)"; x.lineWidth = 1;
      if (G.wedge) { const rad = el * vwm; if (rad > 0 && el < tw * 1.6) { x.save(); x.beginPath(); x.rect(0, 0, W, Y(0)); x.clip(); x.beginPath(); x.arc(X(e[0]), Y(e[1]), rad * sc, 0, 7); x.stroke(); x.restore(); } }
      else { const rad = el * vmm; x.save(); x.beginPath(); x.rect(0, Y(0), W, Y(T) - Y(0)); x.clip(); x.beginPath(); x.arc(X(e[0]), Y(0), rad * sc, 0, Math.PI); x.stroke(); x.restore(); }
      // pulso sobre el rayo
      let px, py;
      if (el < tw) { const k = el / tw; px = e[0] + (r[0] - e[0]) * k; py = e[1] + (r[1] - e[1]) * k; }
      else { const d = (el - tw) * vmm, tot = Math.hypot(L.fx - r[0], L.fy - r[1]), ux = (L.fx - r[0]) / tot, uy = (L.fy - r[1]) / tot; px = r[0] + ux * d; py = r[1] + uy * d; if (py > T) py = 2 * T - py; }
      x.fillStyle = C.dye; x.beginPath(); x.arc(X(px), Y(py), 2.6, 0, 7); x.fill();
    });
    x.restore();
    x.fillStyle = C.ink; x.font = "600 11px IBM Plex Mono, monospace"; x.textAlign = "left"; x.fillText("t = " + f1(anim.t / 1000, 2) + " µs", 8, 14);
  }
  // ---- Retardos ----
  const d = labCv("cv-pa-del", 130), bw = (d.W - 40) / G.nel, Bt = d.H - 18;
  d.strokeStyle = C.line; d.beginPath(); d.moveTo(34, Bt); d.lineTo(d.W - 4, Bt); d.stroke();
  d.fillStyle = C.muted; d.font = "10px IBM Plex Mono, monospace"; d.textAlign = "left"; d.fillText("máx " + f1(dmax, 0) + " ns", 36, 12); d.textAlign = "right"; d.fillText("0", 32, Bt);
  G.el.forEach((e, i) => {
    const j = L ? L.idx.indexOf(i) : -1, xx = 36 + i * bw;
    if (j < 0) { d.fillStyle = C.line; d.fillRect(xx, Bt - 2, Math.max(1, bw - 1), 2); return; }
    const hgt = (Bt - 20) * L.del[j] / dmax, c = heat(0.15 + 0.85 * (L.del[j] / dmax)); d.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
    d.fillRect(xx, Bt - Math.max(2, hgt), Math.max(1, bw - 1), Math.max(2, hgt));
  });
  d.fillStyle = C.muted; d.textAlign = "left"; d.fillText("elem. 1", 36, d.H - 4); d.textAlign = "right"; d.fillText(G.nel, d.W - 4, d.H - 4);
  // ---- A-scan de la ley ----
  const s = labCv("cv-pa-as", 120);
  if (L) {
    const Bm = paBeam(G, L), Lp = 30, Rp = s.W - 6, Tp = 6, Bp = s.H - 18;
    s.strokeStyle = "rgba(120,200,150,.16)"; for (let i = 0; i <= 10; i++) { s.beginPath(); s.moveTo(Lp + (Rp - Lp) * i / 10, Tp); s.lineTo(Lp + (Rp - Lp) * i / 10, Bp); s.stroke(); }
    s.strokeStyle = "#6ff09a"; s.lineWidth = 1.3; s.beginPath();
    const n = Math.round((Rp - Lp) * 2);
    for (let i = 0; i <= n; i++) { const ss = Bm.sMax * i / n, v = Math.min(1.05, Bm.at(ss) * gainF), X2 = Lp + (Rp - Lp) * i / n, Y2 = Bp - (Bp - Tp) * v; i ? s.lineTo(X2, Y2) : s.moveTo(X2, Y2); }
    s.stroke(); s.fillStyle = "rgba(200,230,210,.7)"; s.font = "10px IBM Plex Mono, monospace"; s.textAlign = "center";
    for (let i = 0; i <= 10; i += 2) s.fillText(f1(Bm.sMax * i / 10, 0), Lp + (Rp - Lp) * i / 10, s.H - 5);
    s.textAlign = "left"; s.fillText("S (mm)", 2, Tp + 10);
  }
  // ---- Lecturas ----
  const out = document.getElementById("out-pa"); if (!out) return;
  const A = G.nact * p.pitch, Nap = A * A / (4 * G.lm);
  const lr = G.wedge ? G.lw : G.lm;
  let thR = 0; for (const l of laws) { const Lw = paLaw(G, l); if (Lw) thR = Math.max(thR, Math.abs(G.wedge ? Lw.ai - G.om : Lw.th)); }
  const pmax = lr / (1 + Math.sin(thR));
  let h = "";
  if (!L) h += `<div class="wide" style="border-color:var(--dye)"><span>Ley no válida</span><b style="font:500 .85rem var(--body)">Ese ángulo no se puede generar con esta zapata y este tipo de onda (supera el ángulo crítico).</b></div>`;
  else h += outBox("Ley actual", (p.scan === "S" ? f1(cur.ang, 1) + "°" : "grupo " + (cur.g0 + 1)) + " · salida x = " + f1(L.ex) + " mm", true) +
    outBox("Retardo máximo", f1(Math.max(...L.del), 0) + " ns") + outBox("Leyes focales", laws.length + (p.scan === "S" ? " (S-scan)" : " (E-scan)"));
  h += outBox("Apertura activa", f1(A, 1) + " mm (" + G.nact + " el.)") + outBox("λ en la pieza", f1(G.lm, 2) + " mm") +
    outBox("Campo cercano apertura", "≈ " + f1(Nap) + " mm") + outBox("Pitch máx. sin lóbulos", f1(pmax, 2) + " mm");
  if (p.F > 0 && p.F > Nap) h += `<div class="wide" style="border-color:var(--dye)"><span>Enfoque</span><b style="font:500 .85rem var(--body)">El foco (${p.F} mm) está más allá del campo cercano de la apertura (${f1(Nap)} mm): no hay enfoque real, solo direccionamiento. Aumenta la apertura o la frecuencia.</b></div>`;
  if (p.pitch > pmax) h += `<div class="wide" style="border-color:var(--dye)"><span>Lóbulos de rejilla</span><b style="font:500 .85rem var(--body)">Con pitch ${f1(p.pitch, 2)} mm y este rango de ángulos aparecen lóbulos de rejilla (haces falsos). Reduce el pitch, la frecuencia o el abanico.</b></div>`;
  if (best.v * gainF > 0.2) { const [bx3, by3] = legPt(best.Lw, best.s); h += `<div class="wide" style="border-color:var(--ok)"><span>Indicación máxima del reflector</span><b style="font:500 .85rem var(--body)">${p.scan === "S" ? "Ley " + f1(best.ang, 1) + "°" : "Grupo " + (best.law.g0 + 1)} · S = ${f1(best.s)} mm · prof. ${f1(by3)} mm · x = ${f1(bx3)} mm</b></div>`; }
  else h += `<div class="wide"><span>Reflector</span><b style="font:500 .85rem var(--body)">Ninguna ley ve el reflector con suficiente amplitud. Cambia el abanico, la posición o la ganancia.</b></div>`;
  out.innerHTML = h;
}
function paFire() {
  labStop();
  const G = paSetup(), laws = paLaws(), L = paLaw(G, laws[Math.max(0, LAB.pa.law)]); if (!L) return;
  const p = LAB.pa, vmm = G.vm * 1e-6, vwm = G.vw * 1e-6;
  let total = L.tmax;
  if (!(p.F > 0)) { total = 0; L.idx.forEach((i, j) => { const e = G.el[i], r = L.rp[j], tw = G.wedge ? Math.hypot(r[0] - e[0], r[1] - e[1]) / vwm : 0; total = Math.max(total, L.del[j] + tw); }); total += 1.2 * p.T / Math.cos(L.th) / vmm; }
  else total *= 1.08;
  const dur = 2600, t0 = performance.now();
  const step = now => { const k = Math.min(1, (now - t0) / dur); labAnim.t = total * k; paDraw(labAnim); if (k < 1) labAnim.raf = requestAnimationFrame(step); else { labAnim = null; } };
  labAnim = {t: 0, raf: requestAnimationFrame(step)};
}
