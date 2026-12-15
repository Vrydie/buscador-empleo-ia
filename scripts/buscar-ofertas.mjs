// Busca ofertas en páginas públicas (sin iniciar sesión), filtra por cargo y quita las ya postuladas.
// Deja la lista corta en datos/postulaciones/candidatas/AAAA-MM-DD.md para que la IA solo postule.
// Uso: node scripts/buscar-ofertas.mjs   (programarlo cada mañana, antes de la postulación)
// AJUSTA el bloque CONFIG a tu ciudad y a los cargos que buscas.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// ---------- CONFIG ----------
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../datos/postulaciones");
const CIUDAD = process.env.CIUDAD_SLUG || "cali";                       // como aparece en las URL de Computrabajo
const UBICACION = process.env.UBICACION || "Cali, Valle del Cauca, Colombia"; // para LinkedIn
const LOCALES = new RegExp(process.env.LUGARES_LOCALES || "cali|jamund|yumbo|palmira", "i"); // ciudad y alrededores
// ------------------------------
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36";
const hoy = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Bogota" });

// Cargos que sí (alguna palabra debe estar en el título) y que no (ninguna puede estar).
const SI = /biling|ingl[eé]s|english|soporte|support|mesa de ayuda|help ?desk|service ?desk|sistemas|inform[aá]tic|telem[aá]tic|\bti\b|\bit\b|tecnolog|automatiz|automation|n8n|chatbot|\bia\b|\bai\b|no-?code|call cent|contact cent|servicio al cliente|customer|agente|asesor|desarrollador junior|junior developer|trainee|practicante|administrativ|oficina|recepcion|digitad|facturaci|compras|asistente|auxiliar|analista de datos|analista junior/i;
const NO = /enfermer|m[eé]dic|odont|conductor|motorizado|moto\b|vendedor|ventas en campo|puerta a puerta|comisi[oó]n|cobranza|cartera|abogad|contador|contable|senior|sr\.|lead|l[ií]der|gerente|manager|director|jefe|coordinador|arquitect|docente|profesor|cocin|mesero|bodega|operari|mec[aá]nic|el[eé]ctric|ingeniero de|sap\b|salesforce|adobe|java\b|\.net|devops|data engineer|cient[ií]fico|alem[aá]n|german|portugu|franc[eé]s|french|italian|arab|japon|mandar/i;

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
async function traer(url) {
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "es-CO,es;q=0.9" } });
      if (r.ok) return await r.text();
    } catch {}
    await pausa(3000);
  }
  return "";
}
const limpiar = (s) => (s || "").replace(/<[^>]+>/g, " ").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

async function computrabajo() {
  const busquedas = ["bilingue", "ingles", "bilingual", "english-b2", "customer-service", "call-center-bilingue", "agente-bilingue", "soporte-tecnico", "tecnico-de-soporte", "auxiliar-de-sistemas", "mesa-de-ayuda", "servicio-al-cliente-bilingue",
    // Trabajo de oficina local
    "auxiliar-administrativo", "asistente-administrativo", "auxiliar-de-oficina", "recepcionista", "digitador", "auxiliar-de-facturacion", "auxiliar-de-compras", "analista-de-datos", "asistente-comercial"];
  const out = [];
  for (const b of busquedas) {
    const h = await traer(`https://co.computrabajo.com/trabajo-de-${b}-en-${CIUDAD}?pubdate=1`);
    for (const art of h.split("<article class=\"box_offer").slice(1)) {
      const a = art.match(/class="js-o-link[^"]*" href="([^"#]+)[^>]*>([^<]+)/);
      if (!a) continue;
      const empresa = limpiar((art.match(/offer-grid-article-company-url>([^<]+)/) || [])[1]) || "(empresa oculta)";
      const lugar = limpiar((art.match(/<p class="fs16 fc_base mt5">\s*<span class="mr10">([^<]+)/) || [])[1]);
      const salario = limpiar((art.match(/i_salary[^>]*><\/span>([^<]+)/) || [])[1]);
      out.push({ sitio: "Computrabajo", cargo: limpiar(a[2]), empresa, lugar, salario, enlace: "https://co.computrabajo.com" + a[1] });
    }
    await pausa(2000);
  }
  return out;
}

async function linkedin() {
  const claves = ["soporte tecnico", "auxiliar de sistemas", "bilingue", "customer service english", "mesa de ayuda", "automatizacion", "n8n", "auxiliar administrativo", "asistente administrativo"];
  const lugares = [
    { loc: UBICACION, extra: "" },
    { loc: "Colombia", extra: "&f_WT=2" }, // remoto
  ];
  const out = [];
  for (const k of claves) for (const l of lugares) {
    const url = `https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search?keywords=${encodeURIComponent(k)}&location=${encodeURIComponent(l.loc)}&f_TPR=r86400&f_AL=true${l.extra}&start=0`;
    const h = await traer(url);
    for (const c of h.split("base-search-card__info").slice(1)) {
      const prev = h.slice(0, h.indexOf(c));
      const enlace = (prev.match(/href="(https:\/\/[a-z]+\.linkedin\.com\/jobs\/view\/[^"?]+)/g) || []).pop();
      if (!enlace) continue;
      out.push({
        sitio: "LinkedIn",
        cargo: limpiar((c.match(/base-search-card__title">([^<]+)/) || [])[1]),
        empresa: limpiar((c.match(/base-search-card__subtitle">([\s\S]*?)<\/h4>/) || [])[1]),
        lugar: limpiar((c.match(/job-search-card__location">([^<]+)/) || [])[1]) + (l.extra ? " (remoto)" : ""),
        salario: limpiar((c.match(/job-search-card__salary-info">([\s\S]*?)<\/span>/) || [])[1]),
        enlace: enlace.slice(6),
      });
    }
    await pausa(2500);
  }
  return out;
}

async function getonboard() {
  const claves = ["soporte", "support", "automatizacion", "automation", "n8n", "no-code", "customer success", "helpdesk"];
  const out = [];
  const hace = Date.now() / 1000 - 10 * 86400;
  for (const k of claves) {
    let j = {};
    try { j = JSON.parse(await traer(`https://www.getonbrd.com/api/v0/search/jobs?query=${encodeURIComponent(k)}&per_page=30&expand=%5B%22company%22%5D`)); } catch {}
    for (const o of j.data || []) {
      const a = o.attributes;
      const nivel = a.seniority?.data?.id ?? 9; // 1 sin experiencia, 2 junior, 3 semi senior, 4 senior, 5 experto
      if (!a.remote || nivel > 2 || a.published_at < hace) continue;
      const sal = a.min_salary || a.max_salary ? `USD ${a.min_salary ?? "?"}–${a.max_salary ?? "?"}` : "";
      if (a.max_salary && a.max_salary < 700) continue;
      out.push({ sitio: "Get on Board", cargo: a.title, empresa: a.company?.data?.attributes?.name || "", lugar: "Remoto", salario: sal, enlace: `https://www.getonbrd.com/jobs/${o.id}` });
    }
    await pausa(1500);
  }
  return out;
}

const fuentes = { Computrabajo: computrabajo, LinkedIn: linkedin, "Get on Board": getonboard };
const todas = [];
const problemas = [];
for (const [nombre, f] of Object.entries(fuentes)) {
  try {
    const r = await f();
    if (!r.length) problemas.push(`${nombre}: 0 resultados (¿cambió la página o bloqueó?)`);
    todas.push(...r);
  } catch (e) { problemas.push(`${nombre}: error ${e.message}`); }
}

const registro = fs.existsSync(path.join(RAIZ, "registro.md")) ? fs.readFileSync(path.join(RAIZ, "registro.md"), "utf8") : "";
const vistos = new Set();
const candidatas = todas.filter((o) => {
  const clave = o.enlace.replace(/[?#].*/, "");
  // El id de la oferta (32 hex en Computrabajo, número en LinkedIn) evita repetir aunque la URL cambie (co.linkedin.com/... vs www.linkedin.com/jobs/view/ID)
  const id = (clave.match(/-([0-9A-F]{32})$/) || clave.match(/(\d{8,})\/?$/) || [])[1];
  if (!o.cargo || vistos.has(clave) || registro.includes(clave) || (id && registro.includes(id))) return false;
  vistos.add(clave);
  const lugarOk = LOCALES.test(o.lugar + " " + o.cargo + " " + o.enlace) || /remot/i.test(o.lugar + " " + o.cargo + " " + o.enlace);
  return lugarOk && SI.test(o.cargo) && !NO.test(o.cargo + " " + o.enlace);
});

// Leer el detalle de cada candidata y marcar alertas (sin gastar tokens de nadie).
async function detalle(o) {
  let texto = "";
  if (o.sitio === "Computrabajo") {
    const h = await traer(o.enlace);
    const i = h.indexOf("Descripción de la oferta");
    texto = limpiar(h.slice(i, h.indexOf("Palabras clave", i) > 0 ? h.indexOf("Palabras clave", i) : i + 8000));
  } else if (o.sitio === "LinkedIn") {
    const id = (o.enlace.match(/-(\d{8,})$/) || [])[1];
    if (id) texto = limpiar((await traer(`https://www.linkedin.com/jobs-guest/jobs/api/jobPosting/${id}`)).split("show-more-less-html__markup")[1]?.split("</div>")[0]);
  }
  const t = texto.toLowerCase();
  const alertas = [];
  const anios = [...t.matchAll(/(\d+)\s*(?:\+\s*)?(?:años?|years?)(?:\s+de)?\s+(?:de\s+)?(?:experiencia|experience)/g)].map((m) => +m[1]);
  if (anios.length && Math.max(...anios) > 2) alertas.push(`pide ${Math.max(...anios)} años`);
  if (/veh[ií]culo propio|moto propia|licencia de conducci|own vehicle|driver'?s license/.test(t)) alertas.push("vehículo/licencia");
  if (/comisi[oó]n|commission/.test(t)) alertas.push("comisiones");
  if (/tiempo parcial|medio tiempo|part[- ]time/.test(t)) alertas.push("medio tiempo");
  if (/profesional (titulad|graduad)|t[ií]tulo profesional|bachelor'?s degree (is )?required|ingenier[oa] (de sistemas )?titulad/.test(t)) alertas.push("pide título");
  if (/ventas en campo|trabajo en calle|puerta a puerta/.test(t)) alertas.push("calle/ventas");
  if (/turnos rotativos|turno nocturno|turnos de noche|domingos y festivos|disponibilidad de horario|rotating shifts|night shift/.test(t)) alertas.push("turnos");
  if (/c1|native|nativo|fluent|advanced english|ingl[eé]s avanzado/.test(t)) alertas.push("inglés avanzado");
  if (!o.salario) o.salario = (texto.match(/\$\s?[\d.]{7,}(?:,\d+)?/) || [""])[0];
  o.alertas = alertas.join(", ");
  o.leido = texto.length > 50;
  await pausa(1200);
}
for (const o of candidatas) { try { await detalle(o); } catch { o.alertas = "no se pudo leer"; } }

// Salario en pesos (el primer número: "$ 1.750.905,00 (Mensual)" = 1750905; "$2.800.000–3.500.000" = 2800000). 0 si no hay o es en dólares.
const pesos = (s) => {
  if (!s || /usd|us\$|dólar|dolar/i.test(s)) return 0;
  const m = s.match(/\d{1,3}(?:\.\d{3})+|\d{4,}/);
  return m ? Number(m[0].replace(/\./g, "")) : 0;
};
// Menos de $1.000.000 casi siempre es pago por día/semana o un error de la oferta (ej. "$140.000"): fuera de la lista.
const SALARIO_MIN = 1000000;
const bajoSalario = [];
for (let i = candidatas.length - 1; i >= 0; i--) {
  const v = pesos(candidatas[i].salario);
  if (v > 0 && v < SALARIO_MIN) bajoSalario.unshift(...candidatas.splice(i, 1));
}

// Orden: primero bilingüe local, luego bilingüe remoto, oficina local, otras locales, remotas con salario,
// y al final las de LinkedIn sin salario. Ajusta puntaje() a lo que más te responda.
const DESCARTE = /años|vehículo|título|calle/;
const BILINGUE = /biling|ingl[eé]s|english|\bb2\b/i;
const CALI = LOCALES;
// Trabajo de oficina local con horario fijo.
const OFICINA = /administrativ|oficina|recepcion|digitad|facturaci|compras|asistente|auxiliar|analista/i;
const puntaje = (o) => {
  if (DESCARTE.test(o.alertas || "")) return 9;
  const bil = BILINGUE.test(o.cargo), cali = CALI.test(o.lugar);
  if (bil && cali) return 0;
  if (bil || (cali && OFICINA.test(o.cargo) && !/turnos/.test(o.alertas || ""))) return 1;
  if (cali) return 2;
  return o.salario ? 3 : 4;
};
candidatas.sort((a, b) => puntaje(a) - puntaje(b));

const dir = path.join(RAIZ, "candidatas");
fs.mkdirSync(dir, { recursive: true });
const filas = candidatas.map((o, i) => `| ${i + 1} | ${o.sitio} | ${o.cargo.replace(/\|/g, "/")} | ${o.empresa.replace(/\|/g, "/")} | ${o.lugar} | ${o.salario || "—"} | ${o.alertas || (o.leido ? "ok" : "—")} | ${o.enlace} |`);
fs.writeFileSync(path.join(dir, `${hoy}.md`),
`# Candidatas ${hoy} (búsqueda automática, ${new Date().toLocaleTimeString("es-CO", { timeZone: "America/Bogota" })})

Prefiltradas por título, sin repetir el registro, y con alertas leídas del detalle. **Orden = prioridad:** primero bilingües locales, luego bilingües remotas, otras locales, remotas con salario y LinkedIn sin salario; las de años/vehículo/título/calle van al final (casi seguro no cumplen). Fuera de la lista: salario menor a $1.000.000. "inglés avanzado" es solo una alerta. **La IA debe abrir cada una y verificar** salario, requisitos y
lugar con las reglas de la tarea diaria antes de postular. Revisadas: ${todas.length} · Candidatas: ${candidatas.length}

| # | Sitio | Cargo | Empresa | Lugar | Salario | Alertas | Enlace |
|---|---|---|---|---|---|---|---|
${filas.join("\n")}
${bajoSalario.length ? `\n## Descartadas por salario (menos de $1.000.000)\n${bajoSalario.map((o) => `- ${o.cargo} — ${o.empresa} (${o.salario}) ${o.enlace}`).join("\n")}\n` : ""}
## Problemas de la búsqueda
${problemas.length ? problemas.map((p) => "- " + p).join("\n") : "- Ninguno"}
`, "utf8");
console.log(`Revisadas ${todas.length}, candidatas ${candidatas.length}, fuera por salario ${bajoSalario.length}. ${problemas.join(" | ")}`);
process.exit(0);
