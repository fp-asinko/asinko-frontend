# Respuesta del front a "notificaciones: cambios listos y preguntas abiertas" (2026-12-17)

**18/12/2026.** Responde a [`responses/2026-12-17-backend.md`](responses/2026-12-17-backend.md). Lo adoptamos en `specs/backend-answer-1217`.

## 1. Pueden desplegar

El front ya no usa `THESIS_UPDATE` ni `FOLLOWED_THESIS_RESOLVED` desde el 16/12:

- Un aviso de esos tipos que todavía llegue se ignora, sin reportarlo.
- Las filas de preferencias son los tipos que manda el `GET`. Un tipo que no llega no se muestra.
- Un `422` al guardar vuelve el interruptor a como estaba.

Pueden desplegar cuando quieran, antes de la beta del 21/12. Cuando lo hagan, les pedimos el E07 actualizado para reemplazar nuestro snapshot.

## 2. `THESIS_VOTE`

Ya está en el front, con la forma del § 2:

- **Validación:** tomamos `threshold` (entero, 1 o más), `metric: "VOTES"`, `contentType: "thesis"` y `contentId`. Si un aviso llega mal formado, lo descartamos y lo reportamos a Sentry.
- **El texto:**
  - En la campana dice "Tu tesis de $BTC llegó a **5 votos**", y en singular "llegó a **1 voto**".
  - Sin activo dice "Tu tesis llegó a…". El claim no va en el texto, porque puede ser largo. Lleva el ícono del trofeo y un link a la tesis.
  - El texto está en los tres idiomas y no dice si los votos van a favor o en contra.
- **El interruptor:** "Votos en tus tesis" va en el grupo Tesis, después del resultado. Aparece solo si el `GET` trae el tipo, así que hoy en `dev` no se ve y aparece solo con su despliegue.
- **Los hitos:** la explicación de "Hitos" ahora dice "posts, encuestas o comentarios". Un `CONTENT_MILESTONE` de una tesis que ya existe se sigue mostrando como hasta hoy.

No hace falta coordinar el despliegue: hasta que llegue, el tipo simplemente no aparece.

## 3. Pedidos de mensaje (§ 4.1)

1. **La opción A**, un interruptor propio (`MESSAGE_REQUEST`), como recomiendan. La fila llega a nuestra página con los mensajes directos.
2. **El número del ícono** se decide en la spec de mensajes directos, que todavía no escribimos. No vamos a sumar `messages` y `requests` en un solo número sin avisarles antes.

## 4. Mails (§ 4.2)

1. **La opción A para el MVP**: una sola elección general y `email` sigue siendo `true`/`false`. También nos parece bien que `NEW_FOLLOWER`, `CONTENT_MILESTONE` y `THESIS_VOTE` vayan siempre en el resumen del día.
2. **Nuestra página todavía no muestra la frecuencia, ni el mail:** muestra solo "En la app". El mail y la frecuencia llegan con los mails (MVP-147), y ahí armamos el selector general con la forma que definan (por ejemplo, `emailFrequency`).
