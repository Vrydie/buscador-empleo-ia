# Buscador de empleo con IA

Un sistema que **busca ofertas, se postula solo y revisa tu correo de empleo** todos los días, y te avisa por Telegram.
Hecho para Colombia (Computrabajo, elempleo, LinkedIn, Indeed, Magneto, Get on Board, Torre), pero se adapta a otro país.

Lo usa a diario su autor, [Samuel Vargas](https://github.com/Vrydie). En sus primeras dos semanas envió más de 80 postulaciones y logró varias entrevistas.

## Cómo funciona

```
 6:30 am  scripts/buscar-ofertas.mjs ──► datos/postulaciones/candidatas/HOY.md
          (páginas públicas, sin login: filtra por cargo, ciudad, salario y quita las ya postuladas)

 7:00 am  lanzar-postulacion-diaria.ps1
            └─► agente de IA (agy / Gemini / Claude) + Playwright en TU navegador "Empleo"
                 lee instrucciones-postulacion-diaria.md + datos/perfil/perfil.md
                 abre cada candidata, verifica requisitos, llena el formulario con datos reales y envía
                 └─► datos/postulaciones/diario/HOY.md  +  registro.md

 8:00 pm  scripts/revision-nocturna.mjs
            └─► lee tu Gmail de empleo (IMAP) ──► DeepSeek clasifica: entrevista, acción, avance, rechazo…
                 anota en novedades.md, archiva en Gmail y te manda el resumen por Telegram
```

## Reglas que trae (las más importantes)
- **Nunca miente:** solo responde con lo que está en tu `perfil.md`. Lo que pongas en "Lo que NO tengo" nunca lo afirma.
- **No hace por ti** pruebas, videos, entrevistas, captchas, logins ni pagos: los deja como **pendientes** con el enlace.
- **No escribe** número de documento, dirección exacta, datos bancarios ni contraseñas.
- Máximo 12 postulaciones al día, sin repetir ofertas.

## Instalación (Windows)
1. **Requisitos:** Node.js 20+, Microsoft Edge y un agente de IA con línea de comandos que use el MCP de Playwright.
   Este repo usa `agy` (Antigravity CLI), pero sirve otro (Claude Code, Gemini CLI): cambia la línea `$agy` del lanzador.
2. `npm install`
3. Copia `.env.example` como `.env` y llénalo: Gmail con contraseña de aplicación, DeepSeek y bot de Telegram.
4. Copia `datos/perfil/perfil.ejemplo.md` como `datos/perfil/perfil.md` y llénalo **con datos verdaderos**.
5. Pon tus hojas de vida en `datos/hojas-de-vida/`.
6. Abre el navegador de empleo: `node scripts/pw.mjs start`, e **inicia sesión tú mismo** en cada portal.
7. Ajusta en `scripts/buscar-ofertas.mjs` las palabras `SI` y `NO` (cargos) y las búsquedas de cada portal.
8. Prueba por partes:
   - `npm run buscar` → mira `datos/postulaciones/candidatas/`
   - `npm run correo:prueba` → clasifica tu correo sin archivar nada
   - `powershell -File lanzar-postulacion-diaria.ps1` → una postulación diaria completa
9. Programa en el **Programador de tareas**: `buscar-ofertas` 6:30, el lanzador 7:00 y al iniciar sesión, y
   `revision-nocturna` 20:00.

## Estructura
| Ruta | Qué es |
|---|---|
| `instrucciones-postulacion-diaria.md` | Las instrucciones del agente: filtros, reglas de honestidad, bitácora. |
| `lanzar-postulacion-diaria.ps1` | Orquesta el día: busca, abre el navegador, lanza al agente y avisa si falla. |
| `agy-permisos.json` | Permisos mínimos del agente: Playwright, leer el repo, escribir la bitácora y solo dominios de empleo. |
| `scripts/buscar-ofertas.mjs` | Busca y prefiltra ofertas sin gastar IA. |
| `scripts/correo-empleo.mjs` | Revisa y clasifica el correo de empleo (opcional: crea tareas en Notion). |
| `scripts/revision-nocturna.mjs` | Resumen de la noche por Telegram. |
| `scripts/avisar.mjs` | Envío a Telegram (cámbialo si tu bot es de WhatsApp u otro). |
| `scripts/pw.mjs` | Abre el navegador "Empleo" y da comandos cortos de Playwright. |
| `datos/` | Tu perfil, hojas de vida y registros (lo personal **no** se sube a git). |

## Privacidad
`.env`, `datos/perfil/perfil.md`, tus hojas de vida y tus bitácoras están en `.gitignore`. Revisa antes de cada `git push`
que no subas datos personales.

Licencia MIT.

## Seguridad (léelo)
- **El agente navega páginas que cualquiera puede escribir** (ofertas, formularios). Las instrucciones le dicen que ese
  texto son datos y no órdenes, pero ningún modelo es perfecto. Por eso:
  - Los permisos (`agy-permisos.json`) solo le dejan **abrir portales de empleo** y **escribir en `datos/postulaciones`**.
  - **Ojo:** `agy` puede *leer* cualquier archivo del PC aunque no esté en los permisos. Pon en el `.env` **solo** las claves
    de este sistema (Gmail de empleo con contraseña de aplicación, DeepSeek, Telegram), nunca claves de bancos u otros
    proyectos. Lo más seguro es correrlo en un **usuario de Windows aparte** que solo tenga este repositorio.
  - El agente envía postulaciones solo, porque así lo autoriza el dueño. Si prefieres aprobar cada envío, cambia en las
    instrucciones "postúlate" por "deja todo listo y anótalo como pendiente para que yo lo envíe".
- **Correos:** un enlace solo se reenvía si venía en el correo, y si el remitente no es un portal conocido el aviso dice
  "remitente sin verificar". Antes de abrir un enlace de una empresa que no conoces, confirma que es real.
