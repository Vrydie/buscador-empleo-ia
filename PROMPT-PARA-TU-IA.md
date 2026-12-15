# Prompt para conectar este buscador a tu propio bot

Copia todo lo que está entre las líneas y pégaselo a tu IA de programación (Claude Code, Cursor, Gemini, etc.)
en la carpeta de tu bot.

---

Quiero agregarle a mi bot personal un **buscador de empleo automático**. Toma como base este repositorio público:
https://github.com/Vrydie/buscador-empleo-ia

1. **Clónalo y léelo completo** antes de cambiar nada: `README.md`, `instrucciones-postulacion-diaria.md`,
   `lanzar-postulacion-diaria.ps1`, `agy-permisos.json` y todo `scripts/`. Explícame en pocas líneas cómo funciona.
2. **Revisa mi bot** (esta carpeta): en qué está hecho, cómo manda mensajes y dónde guarda datos. Dime cómo lo vas a
   conectar. Lo más probable es cambiar solo `scripts/avisar.mjs` para que use mi bot y llevar las tareas a mi base de datos.
3. **Pregúntame** lo que falta para llenar `datos/perfil/perfil.md`: experiencia real con fechas y cifras, inglés,
   salario mínimo, horario disponible, cargos que busco, ciudad y lo que NO tengo. **No inventes ningún dato.**
4. Adapta `scripts/buscar-ofertas.mjs` a mi ciudad y mis cargos (variables `CIUDAD_SLUG`, `UBICACION` y
   `LUGARES_LOCALES` del `.env`, y las listas `SI` / `NO`).
5. Arma mi `.env` a partir de `.env.example`, pero **las claves las pongo yo**: dime cuáles y dónde sacarlas. Nunca me
   pidas que te las pegue en el chat, nunca las imprimas y nunca las subas a git.
6. Pruébalo por partes, en este orden, y muéstrame cada resultado:
   - `npm run buscar`
   - `npm run correo:prueba` (no archiva nada)
   - una postulación diaria completa, conmigo mirando la primera vez.
7. Cuando todo funcione, prográmalo en el Programador de tareas de Windows (o en cron si uso Linux/Mac).

**Reglas que no se negocian:**
- Mantén las reglas de honestidad de `instrucciones-postulacion-diaria.md`: solo datos reales, nunca subir mi nivel de
  inglés ni mis años de experiencia, y ante la duda dejar la oferta como pendiente para mí.
- El agente no crea cuentas, no inicia sesión, no resuelve captchas, no hace pruebas ni videos, no paga nada y no escribe
  mi documento, dirección exacta ni datos bancarios.
- Antes de cualquier `git push`, confirma que `.env`, mi perfil, mis hojas de vida y mis bitácoras no se suben.
- Pregúntame antes de cualquier cosa que no se pueda deshacer.

---
