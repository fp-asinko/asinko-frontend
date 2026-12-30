# P-072: Visto y leído, por separado

**Pide:** web y app.

**Estado:** propuesta (2026-12-25), sin mock todavía. Se mockea con la spec que la adopte. Resumida en `para-backend-2026-12-28.md` (fuera del repo); el archivo, mandado el 2026-12-30.

**Endpoints:** `GET /api/v1/notifications/unread-count` (un campo más) y uno nuevo, `PUT /api/v1/notifications/seen`.

**Motivo:** hoy un aviso tiene un solo estado: leído o sin leer. La web y la app lo marcan como leído al abrirlo o con "Marcar todas como leídas". Entrar a la central no marca nada (`specs/notifications-center` Q2 en la web, Q4 en la app). Si entrar lo marcara todo como leído, se perdería cuáles faltan abrir: se irían el punto y el fondo de cada fila, y el filtro "Sin leer" quedaría vacío.

Lo que espera la gente es lo que hacen Instagram, X o Reddit:

- **visto:** entrar a la central apaga el número de la campana;
- **leído:** cada aviso sigue destacado hasta que se abre.

El backend no guarda cuándo se entró a la central, así que el front no puede apagar el número sin perder lo otro. Calcularlo en el front, con una fecha guardada en el navegador o en el teléfono, no sirve: no pasa de un dispositivo a otro, y sería compensar con lógica en el front lo que corresponde al backend (`api-integration.md § Contrato`).

**Cambio:**

1. **El backend guarda `notificationsSeenAt` por usuario.** Empieza en `null`, que cuenta como "nunca entró".

2. **`GET /api/v1/notifications/unread-count`** suma `unseen`:

   ```jsonc
   {
     "count": 12, // sin leer, como hoy (el filtro "Sin leer" y lo que oye el lector)
     "unseen": 3, // sin leer, con su último evento después de notificationsSeenAt: el número de la campana
   }
   ```

   - Cuenta avisos, no eventos, como `count`: uno agrupado cuenta 1.
   - Un aviso agrupado que suma un evento después de `notificationsSeenAt` vuelve a contar, porque su `updatedAt` se movió.
   - Un aviso leído nunca cuenta, aunque sea nuevo.
   - **El `ETag` cambia si cambia cualquiera de los dos.** Con `If-None-Match` igual, `304` como hoy.

3. **`PUT /api/v1/notifications/seen`**, con `{ "userId": uuid }` en el body:

   ```
   200 { "seenAt": "2026-12-25T18:30:00Z" }   notificationsSeenAt = ahora; idempotente
   401 sin sesión · 403 USER_MISMATCH · 422 VALIDATION_ERROR
   ```

   - No marca nada como leído: `isRead` de cada aviso no cambia.
   - El front lo llama al abrir la central: en la web, al abrir el panel; en la app, cada vez que la pestaña Notificaciones toma el foco. Pone `unseen` en 0 en su caché sin esperar la respuesta.

**Lo que no cambia:** `GET /notifications`, `PUT /{id}/read`, `PUT /read-all` y las preferencias.

**Preguntas al backend:**

- ¿Se prefiere `notificationsSeenAt` en el usuario o en una tabla aparte, pensando en la bandeja de mensajes (`GET /conversations/unread-count`), que podría querer lo mismo?
- ¿`seenAt` lo pone el servidor (lo proponemos así, para no depender del reloj del dispositivo)?
