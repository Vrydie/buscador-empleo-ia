// Mini control de Edge (perfil "Empleo") para postular gastando pocos tokens.
// node pw.mjs start                      abre Edge con el perfil Empleo y puerto local 9333
// node pw.mjs goto <url>                 navega y muestra título + url
// node pw.mjs snap [css] [max]           árbol de accesibilidad compacto (por defecto <main> o <body>)
// node pw.mjs text [css] [max]           texto visible
// node pw.mjs click <locator>            clic (locator Playwright: 'text=Aplicar', 'role=button[name="Enviar"]', css…)
// node pw.mjs fill <locator> <texto>     escribe en un campo
// node pw.mjs check <locator>            marca radio/checkbox (o clic en su label)
// node pw.mjs select <locator> <valor>   elige opción de un <select>
// node pw.mjs upload <locator> <ruta>    sube archivo a un input[type=file]
// node pw.mjs links [regex] [max]        enlaces (texto -> url) que coinciden con regex
// node pw.mjs url                        url actual
import { chromium } from "playwright-core";
import { spawn } from "node:child_process";

const PUERTO = 9333;
const [cmd, a1, a2] = process.argv.slice(2);

if (cmd === "start") {
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  spawn(edge, [`--remote-debugging-port=${PUERTO}`, "--remote-debugging-address=127.0.0.1", `--user-data-dir=${process.env.EDGE_PERFIL || (process.env.USERPROFILE + "\\EdgeEmpleo")}`, "--no-first-run", "about:blank"], { detached: true, stdio: "ignore" }).unref();
  console.log("Edge Empleo iniciado");
  process.exit(0);
}

const browser = await chromium.connectOverCDP(`http://127.0.0.1:${PUERTO}`);
const ctx = browser.contexts()[0];
let page = ctx.pages().filter((p) => !p.url().startsWith("edge://") && !p.url().startsWith("devtools")).pop() || (await ctx.newPage());
const corto = (s, n) => (s.length > n ? s.slice(0, n) + `\n…(+${s.length - n} caracteres)` : s);
const raiz = async (css) => {
  if (css && css !== "-") return page.locator(css).first();
  return (await page.locator("main").count()) ? page.locator("main").first() : page.locator("body");
};

try {
  if (cmd === "goto") {
    await page.goto(a1, { waitUntil: "domcontentloaded", timeout: 45000 });
    await page.waitForTimeout(1500);
    console.log(await page.title(), "\n", page.url());
  } else if (cmd === "snap") {
    const s = await (await raiz(a1)).ariaSnapshot({ timeout: 15000 });
    console.log(corto(s.replace(/\/url: .*/g, "").replace(/\n\s*\n/g, "\n"), +a2 || 6000));
  } else if (cmd === "text") {
    console.log(corto((await (await raiz(a1)).innerText({ timeout: 15000 })).replace(/\n{2,}/g, "\n"), +a2 || 5000));
  } else if (cmd === "click") {
    await page.locator(a1).first().click({ timeout: 15000 });
    await page.waitForTimeout(2000);
    console.log("ok →", page.url());
  } else if (cmd === "fill") {
    await page.locator(a1).first().fill(a2, { timeout: 15000 });
    console.log("ok");
  } else if (cmd === "check") {
    const l = page.locator(a1).first();
    try { await l.check({ timeout: 5000 }); } catch { await l.click({ timeout: 10000, force: true }); }
    console.log("ok");
  } else if (cmd === "select") {
    await page.locator(a1).first().selectOption({ label: a2 }, { timeout: 15000 }).catch(() => page.locator(a1).first().selectOption(a2));
    console.log("ok");
  } else if (cmd === "upload") {
    // a1 puede ser el input[type=file] o el botón que abre el selector (se intercepta, no se abre ventana de Windows)
    const loc = page.locator(a1).first();
    if ((await loc.getAttribute("type").catch(() => null)) === "file") await loc.setInputFiles(a2, { timeout: 15000 });
    else {
      const [fc] = await Promise.all([page.waitForEvent("filechooser", { timeout: 15000 }), loc.click({ timeout: 15000 })]);
      await fc.setFiles(a2);
    }
    await page.waitForTimeout(3000);
    console.log("ok");
  } else if (cmd === "fields") {
    // Campos del formulario visible (o dentro de css): etiqueta, tipo, valor, obligatorio, opciones cortas.
    const out = await page.evaluate((css) => {
      const root = (css && css !== "-" && document.querySelector(css)) || document.querySelector("[role=dialog]") || document.body;
      const vis = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
      const lab = (el) => {
        const id = el.id && root.querySelector(`label[for="${CSS.escape(el.id)}"]`);
        const t = (id && id.innerText) || el.getAttribute("aria-label") || el.closest("fieldset")?.querySelector("legend")?.innerText || el.closest("label")?.innerText || el.placeholder || el.name || "";
        return t.replace(/\s+/g, " ").trim().slice(0, 140);
      };
      const res = [];
      const vistos = new Set();
      for (const el of root.querySelectorAll("input, select, textarea")) {
        if (!vis(el) && el.type !== "radio" && el.type !== "checkbox" && el.type !== "file") continue;
        if (el.type === "hidden") continue;
        if (el.type === "radio") {
          if (vistos.has(el.name)) continue; vistos.add(el.name);
          const ops = [...root.querySelectorAll(`input[type=radio][name="${CSS.escape(el.name)}"]`)].map((r) => (r.checked ? "*" : "") + (lab(r) || r.value));
          res.push(`RADIO ${el.closest("fieldset")?.querySelector("legend")?.innerText.replace(/\s+/g, " ").trim().slice(0, 140) || el.name}: ${ops.join(" | ")}`);
        } else if (el.tagName === "SELECT") {
          const ops = [...el.options].map((o) => o.text.trim());
          res.push(`SELECT ${lab(el)} = "${el.options[el.selectedIndex]?.text.trim() || ""}"${el.required ? " *" : ""} [${ops.length > 12 ? ops.slice(0, 12).join(" | ") + " …" : ops.join(" | ")}] #${el.id}`);
        } else {
          res.push(`${el.type.toUpperCase()} ${lab(el)} = "${el.type === "checkbox" ? el.checked : (el.value || "").slice(0, 80)}"${el.required ? " *" : ""} #${el.id}`);
        }
      }
      const btns = [...root.querySelectorAll("button")].filter(vis).map((b) => b.innerText.trim()).filter(Boolean);
      return res.join("\n") + "\nBOTONES: " + btns.join(" | ");
    }, a1);
    console.log(out);
  } else if (cmd === "links") {
    // node pw.mjs links [regex]   enlaces visibles (texto -> url), filtrados por regex
    const re = new RegExp(a1 || ".", "i");
    const l = await page.$$eval("a", (as) => as.map((a) => a.innerText.trim().replace(/\s+/g, " ") + " -> " + a.href));
    console.log([...new Set(l.filter((s) => re.test(s)))].slice(0, +a2 || 30).join("\n"));
  } else if (cmd === "options") {
    // node pw.mjs options <css-select> [regex]   todas las opciones de un <select>
    const re = new RegExp(a2 || ".", "i");
    const ops = await page.locator(a1).first().evaluate((s) => [...s.options].map((o) => o.text.trim()));
    console.log(ops.filter((o) => re.test(o)).join("\n"));
  } else if (cmd === "html") {
    // node pw.mjs html <css> [max]   outerHTML (sin scripts ni svg) para entender controles raros
    const h = await page.locator(a1).first().evaluate((e) => e.outerHTML);
    console.log(corto(h.replace(/<(script|svg|style)[\s\S]*?<\/\1>/g, "").replace(/\s+/g, " "), +a2 || 3000));
  } else if (cmd === "jsclick") {
    // clic por JavaScript (cuando el elemento está tapado o fuera de la vista en un modal)
    await page.locator(a1).first().evaluate((e) => { e.scrollIntoView({ block: "center" }); e.click(); });
    await page.waitForTimeout(1500);
    console.log("ok");
  } else if (cmd === "press") {
    await page.locator(a1).first().press(a2, { timeout: 10000 });
    await page.waitForTimeout(1500);
    console.log("ok");
  } else if (cmd === "url") {
    console.log(page.url());
  } else console.log("comando desconocido");
} catch (e) {
  console.log("ERROR:", e.message.split("\n")[0]);
}
await browser.close().catch(() => {}); // solo desconecta: Edge sigue abierto
process.exit(0);
