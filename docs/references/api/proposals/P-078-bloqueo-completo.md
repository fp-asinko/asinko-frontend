# P-078: Lo que le falta a bloquear

**Pide:** app (y la web, que lo va a necesitar igual)

**Estado:** propuesta (2026-12-27). Se mockea con `asinko-mobile/specs/report-block`, con esta forma. Resumida en `para-backend-2026-12-28.md` (fuera del repo); el archivo, mandado el 2026-12-30.

**Endpoints:** nuevo `GET /api/v1/users/{userId}/blocks`; `viewerBlocked` en `GET /profiles/{identifier}`; y filtrar en los feeds, los comentarios, la búsqueda de contenido y las menciones.

**Motivo:** bloquear ya existe (`PUT` y `DELETE /users/{userId}/block/{targetUserId}`, E01), y lo bloqueado ya no aparece en las sugerencias, la búsqueda de personas y grupos, las notificaciones ni los mensajes. Las tiendas piden que bloquear sirva de verdad (Apple 1.2): **que no veas más lo de esa persona**. Hoy sus posts y comentarios siguen llegando, y la app no tiene cómo saber a quién bloqueaste: ni la lista ni si un perfil está bloqueado.

La app puede esconder lo que ya cargó, pero no puede filtrar bien por su cuenta: con la paginación, quedarían páginas cortas o vacías, y lo bloqueado volvería en otro teléfono. Es del backend (`api-integration.md`: la app no compensa lo que debería hacer el backend).

**Cambio:**

1. **La lista de a quién bloqueaste:**

   ```jsonc
   // GET /api/v1/users/{userId}/blocks?cursor=   (auth: solo el dueño)
   {
     "items": [{ "id", "username", "displayName", "avatarUrl", "blockedAt": "ISO 8601" }],
     "nextCursor": "string | null"
   }
   ```

   De la más nueva a la más vieja, de a 20. `401`, `403 USER_MISMATCH`.

2. **Si un perfil está bloqueado**, en `GET /profiles/{identifier}`:

   ```jsonc
   { …, "viewerBlocked": true | false | null }   // null sin sesión o en el tuyo
   ```

   El perfil de alguien bloqueado sigue respondiendo (la app muestra "Bloqueaste a @x" con Desbloquear), pero `GET /users/{id}/content` y `/comments` le devuelven una lista vacía a quien lo bloqueó.

3. **Filtrar lo de alguien bloqueado**, en los dos sentidos (lo bloqueaste, o te bloqueó):
   - feeds (Inicio, Siguiendo, Explorar, comunidad, búsqueda de contenido), sin dejar páginas cortas;
   - el detalle de un post, una encuesta o una tesis: lo de alguien bloqueado responde como hoy, porque se puede llegar por un link y la app lo muestra tapado con "Ver igual";
   - **los comentarios**: un comentario de alguien bloqueado que tiene respuestas viene como uno borrado (`deleted: true`, sin texto ni autor) más `"blocked": true`, así el hilo no se rompe; sin respuestas, no viene;
   - las sugerencias de menciones (`@`);
   - que no te pueda mencionar ni responder: `403 BLOCKED`, como los mensajes.

4. **Bloquear corta el seguimiento en los dos sentidos** (si se seguían, ya no). ¿Lo hace hoy? No está en el contrato.

5. **No bloquearse a uno mismo:** `422 CANNOT_BLOCK_SELF` en el `PUT`.

**Preguntas:**

- ¿Quien fue bloqueado ve el perfil de quien lo bloqueó? En X lo ve vacío con "Te bloqueó"; en Instagram aparece como que no existe. Proponemos que no lo sepa: lo ve normal, pero no puede seguir, mencionar ni responder.
- Para el punto 3, ¿alcanza con filtrar en la consulta (un `NOT IN` de los bloqueos) o necesitan otra forma por rendimiento?

**Mientras tanto:** bloquear y desbloquear van contra el backend real. La lista y `viewerBlocked` se mockean (`missing`), y la app esconde lo que ya tiene cargado de alguien bloqueado.
