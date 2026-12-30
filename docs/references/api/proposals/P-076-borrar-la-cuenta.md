# P-076: Borrar la cuenta de verdad, desde la app

**Pide:** app (y la web, cuando tenga "Borrar la cuenta")

**Estado:** propuesta (2026-12-27), resumida en `para-backend-2026-12-28.md` (fuera del repo); el archivo, mandado el 2026-12-30, antes que los demás. **Cambio del 2026-12-30:** Federico decidió que al borrar la cuenta se borran las tesis de la persona, con su track record y los comentarios de esas tesis (punto 4). Se mockea con `asinko-mobile/specs/account-delete`, con esta forma.

**Endpoints:** `DELETE /api/v1/users/{userId}` (E01), el `creator`/`author` de lo que publicó una cuenta borrada (E03, E05, E07) y las tesis de esa cuenta (E07).

**Motivo:** las tiendas exigen que una cuenta se pueda borrar desde la app (Apple 5.1.1(v); Google Play, "Data deletion"). La app lo va a ofrecer contra `DELETE /users/{userId}`, que hace el soft delete. Pero hoy ese `DELETE` **no borra al usuario de Supabase Auth** (P-036, punto 3, "más adelante"), y eso deja tres problemas:

1. **El email queda guardado** en `auth.users`. La persona pidió borrar sus datos, y el email es el dato personal más claro que tenemos. Apple pide borrar "la cuenta y sus datos asociados", y las leyes de datos (GDPR, LGPD) lo mismo.
2. **La sesión sigue viva.** El refresh token sigue renovando mientras el usuario exista en Auth. La app lo borra del teléfono, pero si alguien lo copió, puede seguir pidiendo tokens. No sabemos si la API rechaza a un usuario con `status: DELETED`: por favor, confírmenlo.
3. **El email no se puede volver a usar.** Si la persona quiere volver, Supabase le dice que ya existe; si entra con su contraseña de antes, llega a una cuenta borrada, sin username ni perfil. Un revisor de Apple que prueba borrar y volver a crear la cuenta lo encuentra en dos minutos.

Borrar en Auth necesita la `service_role`, que la app no puede tener (todo lo que va en la app es público). Lo tiene que hacer el backend.

**Cambio:**

1. **`DELETE /users/{userId}` borra el usuario de Supabase Auth** (`auth.admin.deleteUser(userId)` con la `service_role`). El trigger de P-036 ya hace el resto (username `del_<id>`, perfil vacío, borradores, canal personal), así que no hace falta otro código.
   - Borrar en Auth revoca sus refresh tokens. El access token que ya tiene dura hasta que vence (1 h): que la API rechace con `401` a un usuario `DELETED` aunque el token sea válido.
   - **Idempotente:** si ya estaba borrado, `204`.
   - Si Auth falla, `5xx` y nada a medias: que se pueda reintentar.
   - Si más adelante entra Sign in with Apple, Apple pide además revocar su token (`/auth/revoke`) al borrar la cuenta.

2. **Lo publicado por una cuenta borrada viene marcado**, en vez de que la app adivine por el prefijo:

   ```jsonc
   "creator": { "id": "…", "username": "del_3f2a…", "avatarUrl": null, "deleted": true }
   ```

   - En todo `UserSummary` embebido: posts, encuestas, tesis, comentarios, el actor de un aviso y las listas de personas. `false` en el resto.
   - Si prefieren `creator: null` con `creatorType: "DELETED"`, la app lo toma igual.

3. **Reservar el prefijo `del_`** para que nadie se registre como `del_algo` y se vea como una cuenta borrada. Hoy el patrón de username lo acepta. La app ya lo va a rechazar al elegir username; la regla que cuenta es la de ustedes (`422 USERNAME_RESERVED`).

4. **Lo que se borra y lo que queda** (decisión de Federico, 2026-12-30):

   | Qué | Al borrar la cuenta |
   | --- | --- |
   | Sus tesis, abiertas y resueltas | Se borran |
   | Su track record: precisión, racha y conteos de aciertos y errores | Se borra con las tesis |
   | Los comentarios y argumentos de esas tesis, también los de otras personas | Se borran con cada tesis |
   | Sus posts y encuestas | Quedan, con el autor borrado (punto 2) |
   | Sus comentarios en posts, encuestas y tesis de otros | Quedan, con el autor borrado (punto 2) |

   - Una tesis borrada responde `404` en `GET /theses/{id}` y sale de los feeds, la búsqueda, el perfil y la página de su activo. La app y la web ya muestran "no existe" para un `404`.
   - Lo que cuenta tesis se recalcula sin ellas: las tesis del mes de un activo (`GET /theses/top-assets`) y los rankings.

**Preguntas:**

- **Sobre el punto 4:**
  - Se borran comentarios de otras personas, los que dejaron en esas tesis. ¿Se les avisa, o desaparecen sin más? Sugerimos que desaparezcan sin aviso, como cuando se borra un post.
  - Los votos de "¿Estás de acuerdo?" de otras personas en esas tesis, ¿se borran también?
  - Los avisos de otras personas que nombran una de esas tesis (una respuesta, una mención, una tesis resuelta), ¿desaparecen de su lista? Si quedan, la app y la web los muestran sin link.

- ¿Cuánto queda trabado el username de una cuenta borrada? Hoy no vence (decisión de producto pendiente desde P-036). La app le dice a la persona "queda tomado para siempre": si cambia, cambiamos el texto.
- ¿Qué pasa con los grupos que modera? ¿Pasan al siguiente moderador, quedan sin moderador o se archivan? La app se lo quiere avisar antes de borrar.
- Google Play pide además **un link en la web para pedir el borrado** sin la app instalada. ¿Lo hacemos en la web con este mismo endpoint (entrar y borrar), o prefieren un formulario que les llegue a ustedes?

**Mientras tanto:** la app borra con el `DELETE` de hoy y cierra la sesión en el teléfono. El autor borrado se reconoce por `del_`. La pantalla de borrar la cuenta va a decir que las tesis se borran, con su historial y sus comentarios (`asinko-mobile/specs/account-delete`). Con `API_MOCKS=true`, el `DELETE` responde `401`, `403 USER_MISMATCH` y `204`.
