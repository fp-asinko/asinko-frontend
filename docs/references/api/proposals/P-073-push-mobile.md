# P-073: Push en el teléfono

**Pide:** app.

**Estado:** propuesta (2026-12-25), sin mock todavía. Se mockea con la spec de la app que la adopte. Resumida en `para-backend-2026-12-28.md` (fuera del repo); el archivo, mandado el 2026-12-30.

**Endpoints:** dos nuevos, `PUT /api/v1/push-tokens` y `DELETE /api/v1/push-tokens`, y el envío desde el worker.

**Motivo:** hoy un aviso solo se ve si la app está abierta: la app pide el número al abrir, al volver del segundo plano y cada 60 s. En un teléfono lo que se espera es que una respuesta o una tesis resuelta lleguen con la app cerrada (MVP-262). La arquitectura ya lo prevé:

- la cola de entregas (`notifications.md` § 3.4);
- el canal `push` en las preferencias, que se guarda desde P-058 con sus valores por defecto (A7);
- el orden: primero los mails (fase C) y después el push (respuesta del 2026-12-10).

Lo que falta definir es cómo el teléfono le dice al backend a dónde mandar, qué lleva cada push y cómo se limpia lo que vence. Es lo que propone este archivo.

También es la base de lo que la app quiere después: la Dynamic Island de iOS para una tesis por cerrar o un live. Eso va en otra propuesta (ver el final).

**Cambio:**

1. **Expo Push Service como proveedor.** La app ya es Expo, y el servicio de Expo manda a iPhone (APNs) y a Android (FCM) con un solo pedido HTTPS (`https://exp.host/--/api/v2/push/send`):
   - las credenciales de Apple y Google las guarda EAS, no el backend;
   - el backend necesita solo un access token de Expo, como secreto en su entorno, nunca en un repo;
   - es gratis, y el backend no tiene que hablar APNs ni FCM.

   La alternativa, APNs y FCM directos, pide que el backend guarde las dos credenciales y hable dos protocolos. Lo dejamos como pregunta.

2. **`PUT /api/v1/push-tokens`**: la app registra el teléfono al entrar, al abrir con sesión y cuando el sistema le cambia el token.

   ```jsonc
   // body
   {
     "userId": "uuid", // de la sesión, como toda escritura
     "token": "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]",
     "platform": "ios", // "ios" | "android"
     "locale": "es", // "en" | "es" | "pt": el idioma de la app, para el texto del push
   }
   ```

   ```
   204                  guardado; idempotente
   401 sin sesión · 403 USER_MISMATCH · 422 VALIDATION_ERROR (con field)
   ```

   - **Un token es de un solo usuario.** Si ya estaba con otra cuenta, pasa a esta: en un teléfono donde se cambió de cuenta, la anterior no recibe más nada ahí.
   - **Un usuario tiene varios tokens**, uno por teléfono.
   - El mismo pedido con otro `locale` lo actualiza: cambiar el idioma en la app cambia el de los push.

3. **`DELETE /api/v1/push-tokens`**, con `{ "token": "…" }` en el body. La app lo llama al cerrar sesión.

   ```
   204                  borrado, o no existía; idempotente
   422 VALIDATION_ERROR
   ```

   - **Proponemos que no pida sesión.** La app cierra sesión aunque no haya red, y en ese caso revoca la sesión sin esperar (`security.md § Tokens`). Si borrar el token pidiera sesión, un cierre sin red dejaría el teléfono recibiendo los avisos de la cuenta que salió. Sin sesión, la app lo reintenta en el próximo arranque hasta que el backend responde. Tener el token alcanza para borrarlo: es largo y no se puede adivinar.

4. **El envío, desde la cola del § 3.4**, como un canal más:
   - Se manda si el tipo tiene `push: true` en las preferencias, mirado de nuevo justo antes de mandar, como en el mail.
   - **Un aviso agrupado se manda una vez**, o espera unos minutos a que se junte, igual que el mail ("ana y 4 más respondieron tu comentario").
   - `DIRECT_MESSAGE` va por push aunque no vaya a la campana (A7). El push dice quién escribió, **no el texto del mensaje**: se ve en la pantalla bloqueada.
   - Cada push manda a todos los tokens del usuario.

5. **Qué lleva cada push:**

   ```jsonc
   {
     "to": "ExponentPushToken[…]",
     "title": "Asinko",
     "body": "ana respondió tu comentario", // el texto de la fila, en el locale del token
     "badge": 3, // el número del ícono de la app en iPhone (ver preguntas)
     "data": {
       "notificationId": "uuid",
       "type": "COMMENT_REPLY",
       "target": {/* el mismo target que GET /notifications */},
     },
   }
   ```

   - **El texto lo arma el backend**, porque el teléfono lo muestra sin abrir la app. Usa las mismas frases que la fila de la lista. El front pasa los textos de `messages/` en los tres idiomas, y avisa cuando cambian.
   - **`data` lleva el `target` con la forma de la lista.** Así la app abre el lugar con el mismo código que usa para la lista, y marca leído con `PUT /notifications/{id}/read`.
   - Nada más que lo que ya muestra la fila: ni emails ni textos privados.

6. **Limpieza:**
   - Cuando Expo responde `DeviceNotRegistered` (la app se desinstaló o se apagaron los avisos), el token se borra.
   - Un token que no se registró de nuevo en 90 días se borra, porque la app lo registra en cada arranque con sesión.
   - Al borrar una cuenta (P-036) se borran sus tokens.

**Lo que no cambia:**

- `GET /notifications`, el contador y marcar leído.
- Las preferencias: el canal `push` ya existe, con sus valores por defecto.
- La campana dentro de la app sigue con el número y el `ETag`.

**Lo que necesita fuera del código:**

- la cuenta de Apple Developer, que guarda la key de APNs en EAS;
- un proyecto de Firebase, con la credencial de FCM también en EAS;
- el access token de Expo en el entorno del backend.

Todo eso lo configuramos del lado de la app, con EAS.

**Fuera de esta propuesta:**

- **Dynamic Island de iOS (Live Activities):** una tesis por cerrar o un live en curso, actualizados por push. Necesita APNs directo, con su propio tipo de push (`liveactivity`) y un token por actividad. Va en otra propuesta, cuando esta esté andando.
- **Push en la web** (Web Push): sale de la misma cola, en otro momento (`notifications.md` § 4).

**Preguntas al backend:**

- ¿Les sirve Expo Push Service, o prefieren APNs y FCM directos?
- ¿`DELETE` sin sesión, como proponemos, o con sesión y otra forma de cubrir el cierre sin red?
- ¿El texto del push lo arman ustedes con nuestras frases, en el `locale` del token?
- El número del ícono (`badge`): ¿`count` de `unread-count`, o `unseen` si se adopta P-072? Proponemos `unseen`: es el número que se apaga al entrar a la pestaña, y es lo que hacen las otras apps.
- ¿Cuándo entra en la fase C? La app lo empieza cuando estén la cuenta de Apple y los builds de EAS.
