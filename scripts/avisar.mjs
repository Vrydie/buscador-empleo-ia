// Manda un aviso a tu chat de Telegram. Uso: node scripts/avisar.mjs "texto"
// (Si tu bot es de WhatsApp u otro, cambia solo esta función: el resto del sistema llama a este archivo.)
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(readFileSync(`${RAIZ}/.env`, "utf8").split(/\r?\n/)
  .map((l) => l.match(/^([A-Z0-9_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].trim().replace(/^["']|["']$/g, "")]));
export async function avisar(texto) {
  if (!texto?.trim()) return;
  const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/sendMessage`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: texto.slice(0, 4000), disable_web_page_preview: true }),
  });
  if (!r.ok) console.log(`Telegram falló: ${r.status}`);
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await avisar(process.argv.slice(2).join(" "));
