// Cada noche: revisa el correo de empleo, archiva lo revisado y te manda el resumen por Telegram.
// Uso: node scripts/revision-nocturna.mjs   (programarlo a las 8pm)
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { revisarCorreo, textoCorreo } from "./correo-empleo.mjs";
import { avisar } from "./avisar.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(readFileSync(`${RAIZ}/.env`, "utf8").split(/\r?\n/)
  .map((l) => l.match(/^([A-Z0-9_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].trim().replace(/^["']|["']$/g, "")]));
const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Bogota" });
const reg = `${RAIZ}/datos/postulaciones/registro.md`;
const registro = (existsSync(reg) ? readFileSync(reg, "utf8") : "").split(/\r?\n/).filter((l) => /^\d{4}-\d{2}-\d{2} \|/.test(l))
  .map((l) => { const [fecha, sitio, cargo, empresa] = l.split(" | ").map((s) => s.trim()); return { fecha, sitio, cargo, empresa }; });
const enviadasHoy = registro.filter((r) => r.fecha === hoy).length;
const r = await revisarCorreo({ env, hoy, seco: false, notion: null, ids: {}, registro });
await avisar(`💼 Empleo ${hoy}\nPostulaciones hoy: ${enviadasHoy} · total: ${registro.length}${textoCorreo(r)}`);
