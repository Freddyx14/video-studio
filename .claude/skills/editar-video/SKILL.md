---
name: editar-video
description: Edita o crea videos verticales cortos con Video Studio. Úsala siempre que la persona quiera editar un video, quitar silencios, poner subtítulos, música o efectos, hacer un video desde una idea o un guion, cambiar un video ya hecho, o abrir su estudio. Ejemplos - "edita este video", "hazme un video sobre…", "ponle subtítulos", "cambia la escena 2", "abre mi estudio", "/editar-video".
allowed-tools: Read, Bash(node ~/.claude/skills/editar-video/studio.mjs *)
---

# Editar un video con Video Studio

La persona puede no saber nada de edición ni de terminales. Háblale en español simple y breve, ejecuta tú los comandos
y nunca le muestres un error sin explicarlo.

Todo se hace con un comando, que enciende el estudio solo si está apagado:

```sh
node ~/.claude/skills/editar-video/studio.mjs <orden>
```

| Orden | Para qué |
| --- | --- |
| `open` | Encender el estudio y ver su dirección |
| `guide` | Cómo se trabaja: léelo antes del primer video |
| `tools` · `help <herramienta>` | La lista de herramientas · qué recibe cada una |
| `<herramienta> '<json>'` | Usarla. Un JSON largo o con comillas va en un archivo: `@archivo.json` |
| `add <proyecto> <archivo>` | Copiar un video, audio o imagen al proyecto. Queda en esta misma computadora, no sale a internet. Hace lo que los manuales llaman subir un archivo |
| `wait <jobId>` | Esperar a que termine un trabajo |
| `more <id> <parte>` | Seguir leyendo una respuesta larga |
| `listen <proyecto>` | Esperar las notas que la persona envía desde la página. Siempre en segundo plano (`run_in_background`) |

Donde un manual nombre una herramienta `contentskills_…`, ejecútala con este comando. Ejecuta una orden por llamada, sin
encadenar ni redirigir. Si el archivo `studio.mjs` no existe, Video Studio no está instalado: sigue la Parte 1 de
`AGENTS.md` en su carpeta.

```yaml
pasos:
  1_entender:
    - si_solo_quiere_abrir_el_estudio: ejecuta `open`, dale la dirección y termina
    - si_dio_un_video: edita ese video (cópialo al proyecto con `add`)
    - si_no_puedes_copiarlo: pídele que lo agregue en la página del video, en Detalles, y continúa cuando avise
    - si_dio_una_idea_o_guion: haz un video sin rostro, con la voz incluida
    - si_no_dio_nada: pregunta solo "¿Tienes un video grabado o partimos de una idea?"
    - si_no_eligio_estilo: elige tú el tema que mejor encaje y dile cuál en una frase
  2_preparar:
    - lee `guide` y, una vez por conversación, get_skill con "make-video" y con "video-rules", completos
    - lee get_settings; si el video muestra su nombre o usuario y faltan, pregúntalos una sola vez y guárdalos
  3_plan:
    - crea el storyboard, corrige todo lo que marque la revisión y genera las imágenes de las escenas
    - envía el enlace del video: "Revísalo y pulsa «Aprobar y hacer el video». Si quieres cambios, deja notas y pulsa «Enviar notas a Claude»: me llegan solas"
    - inicia `listen <proyecto>` en segundo plano y termina tu turno
  4_video:
    - solo la persona aprueba, en la página; el botón también inicia el video
    - cuando termine, envía el enlace para verlo y di: "Si quieres cambios, deja notas en la página y pulsa «Enviar notas a Claude»: me llegan solas"
    - inicia `listen <proyecto>` en segundo plano, si no hay uno activo, y termina tu turno
  5_cambios:
    - cuando_listen_termina_con_notas: haz lo que dice su texto, vuelve a iniciar `listen <proyecto>` en segundo plano y termina tu turno
    - un_solo_listen_por_video: si dice que hay uno más nuevo, no hagas nada
    - si_dice_«lee mis notas»: ejecuta `listen <proyecto>` en segundo plano, que entrega al instante las que ya envió; si no llega ninguna, lee las abiertas con list_notes
    - lee sus notas, cambia solo lo que pidió, responde cada nota y avisa
```

Reglas:

- Usa la voz incluida, que es gratis. No propongas servicios de pago.
- No menciones temas técnicos (JSON, puertos, comandos) salvo que haga falta para resolver un problema.
- No borres nunca la carpeta `.data/` de Video Studio: ahí están sus videos.
