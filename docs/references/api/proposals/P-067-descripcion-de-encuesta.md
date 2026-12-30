# P-067: La descripción de una encuesta

**Pide:** web

**Estado:** implementada en el backend (2026-12-30): falta habilitar el campo en el formulario (PL-05). Propuesta el 2026-12-17. Se mockea con el cambio de `specs/poll-create` (MVP-135). Mientras el backend no la guarde, el formulario no la ofrece (PO, 2026-12-25, `specs/poll-create` PL-05); la tarjeta y la página la muestran si viene.

**Endpoints:** `POST /api/v1/polls` y el recurso `Poll` (E03): `GET /polls/{id}`, `PUT /polls/{id}/vote` y la encuesta dentro del feed.

**Motivo:** una pregunta de 300 caracteres no alcanza para dar contexto: el dato que la motiva, un link, qué cuenta como "sí" (PO, 2026-12-17). Como en las encuestas de Reddit, la encuesta suma un texto opcional debajo de la pregunta. Hoy `Poll` solo tiene `question`, y `Content` no tiene cuerpo.

**Cambio:**

```
POST /api/v1/polls
{ …, "description"?: string }        // opcional, ≤ 2000, markdown

Poll
{ …, "question": "string",
     "description": "string | null",  // null si no tiene
     "entities": Entity[],            // las menciones de description, como las del body de un post
     … }
```

- **Markdown, como el `body` de un post**, con las mismas menciones `$ # @` resueltas como `entities` (P-001). El front lo muestra con el mismo componente que el cuerpo de un post (solo en el servidor, con la lista blanca de `security.md`).
- **Hasta 2000 caracteres**, con `422 VALIDATION_ERROR` si se pasa. Es una propuesta: si prefieren otro número, el front lo toma.
- `""` o solo espacios se guarda como `null`.
- En el feed, la tarjeta muestra el comienzo y la página `/poll/{id}`, el texto completo. Las dos leen el mismo campo.
- No se edita: como la pregunta y las opciones, queda fija al publicar.
