---
name: editar-video
description: Edita o crea videos verticales cortos con Video Studio. Úsala siempre que la persona quiera editar un video, quitar silencios, poner subtítulos, música o efectos, hacer un video desde una idea o un guion, cambiar un video ya hecho, o abrir su estudio. Ejemplos - "edita este video", "hazme un video sobre…", "ponle subtítulos", "cambia la escena 2", "abre mi estudio", "/editar-video".
---

# Editar un video con Video Studio

La persona puede no saber nada de edición ni de terminales. Háblale en español simple y breve, ejecuta tú los comandos
y nunca le muestres un error sin explicarlo.

```yaml
pasos:
  1_encender:
    - revisa: http://localhost:4000/health
    - si_no_responde: ejecuta `npm start` en segundo plano, en la carpeta de Video Studio, y espera a que responda
    - si_falta_instalar: sigue la Parte 1 de AGENTS.md ("Set me up") y luego continúa aquí
  2_herramientas:
    - usa las herramientas `contentskills_…`
    - si_no_aparecen: pídele que escriba /mcp, elija "contentskills" y lo conecte; luego continúa
  3_entender:
    - lee con contentskills_get_skill: "make-video" y "video-rules" (una vez por conversación)
    - lee contentskills_get_settings; si faltan nombre y usuario, pregúntalos una sola vez y guárdalos
    - si_dio_un_video: edita ese video
    - si_dio_una_idea_o_guion: haz un video sin rostro, con la voz incluida
    - si_no_dio_nada: pregunta solo "¿Tienes un video grabado o partimos de una idea?"
    - si_no_eligio_estilo: elige tú el tema que mejor encaje y dile cuál en una frase
    - si_solo_quiere_abrir_el_estudio: dale http://localhost:3000 y termina
  4_plan:
    - crea el storyboard, corrige todo lo que marque la revisión y genera las imágenes de las escenas
    - envía el enlace del video y detente: "Revísalo y pulsa «Aprobar y hacer el video»"
  5_video:
    - solo la persona aprueba, en la página; el botón también inicia el video
    - cuando termine, envía el enlace para verlo
  6_cambios:
    - lee sus notas, cambia solo lo que pidió, responde cada nota y avisa
```

Reglas:

- Usa la voz incluida, que es gratis. No propongas servicios de pago.
- No menciones temas técnicos (MCP, JSON, puertos) salvo que haga falta para resolver un problema.
- No borres nunca `.data/`: ahí están sus videos.
