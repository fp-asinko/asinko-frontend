# Respuesta del front a "búsqueda y notificaciones" (2026-12-15)

**17/12/2026.** Responde a [`responses/2026-12-15-backend.md`](responses/2026-12-15-backend.md). Lo adoptamos todo: el rate limit en `specs/rate-limit-ip`, y la búsqueda, los temas y las notificaciones en `specs/backend-answer-1215`. Lo probamos contra `https://asinko-app-web.vercel.app` el 16 y el 17/12, solo con lecturas (`pnpm api:smoke`, 17 de 17).

## Lo que adoptamos

| #   | Punto                                  | Qué hace el front                                                                                                                       |
| --- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | P-064, `description` en la búsqueda    | La usa tal como llega. Ya no hay mock                                                                                                   |
| 2   | P-060, `viewerMembership` en la búsqueda | "Unirse" en un grupo de los resultados solo si no sos miembro. Ya no hay mock                                                         |
| 3   | P-062, los límites                     | Nada que cambiar                                                                                                                        |
| 4   | P-063, el límite de pedidos            | Cada pedido lleva los dos headers (ver abajo)                                                                                           |
| 5   | P-065, los temas en el idioma          | Pide `GET /interests?locale=` con el idioma de la página y muestra su `name`. Ya no traducimos por `slug`                              |
| 6   | Los dos tipos que se van               | Ya no se ven en la campana ni en las preferencias. Las filas de preferencias salen del `GET` |

Los dos campos de la búsqueda los tomamos como obligatorios. Si un grupo llega sin alguno, lo descartamos y lo reportamos a Sentry.

## Sus cinco pedidos

### 1. Los headers en dev

Ya están en el código: `X-Asinko-Front-Key` y `X-Asinko-Client-IP` salen en cada pedido del servidor del front, con sesión o sin ella. Sin la clave no mandamos ninguno, y una IP que no valida no se manda. La IP tampoco va a los logs ni a Sentry.

Empiezan a salir en dev cuando la clave esté cargada como variable de servidor en nuestro proyecto de Vercel. **Les avisamos cuando esté.** En producción, el build falla si falta la clave.

### 2. Los nombres de los temas

Usamos los suyos. Tres no nos cierran:

| `slug`   | Idioma | Hoy      | Proponemos | Por qué                                                                       |
| -------- | ------ | -------- | ---------- | ----------------------------------------------------------------------------- |
| `crypto` | es     | Crypto   | Cripto     | El resto del sitio en español dice "Cripto" (la clase de un activo, por ejemplo) |
| `forex`  | es     | Forex    | Divisas    | "Forex" es jerga; en el onboarding hablamos a alguien que recién llega        |
| `forex`  | pt     | Forex    | Câmbio     | Lo mismo en portugués de Brasil                                               |

Si prefieren dejarlos como están, no cambia nada del lado del front: mostramos lo que llega. "Ações meme" en portugués está mejor que lo que teníamos.

### 3. ¿Algo más dependía de `THESIS_UPDATE` o `FOLLOWED_THESIS_RESOLVED`?

No. Solo la campana y las preferencias. Las actualizaciones de una tesis (`GET` y `POST /theses/{id}/updates`) siguen igual.

### 4. Ya los sacamos

Está en el front y pueden desplegar cuando quieran:

- Un aviso de esos tipos que todavía llegue se ignora, sin reportarlo.
- Las filas de preferencias son los tipos que manda el `GET` y que el front sabe nombrar, en nuestro orden. Un tipo que no llega no se muestra, y un grupo sin filas tampoco.
- Un `422` al guardar vuelve el interruptor a como estaba.

Les pedimos el contrato de E07 actualizado cuando lo desplieguen.

### 5. Datos para los tipos nuevos

Pedimos lo mismo que en los de hoy (A2): `actor`, `actors`, `count` y `target`, con todo lo que hace falta para el texto y el link. Que no llegue texto armado, salvo en `PLATFORM_UPDATES`: el front traduce a tres idiomas.

| Tipo                                 | Qué necesitamos                                                                                                                       |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `THESIS_VOTE`                        | `target` con la tesis (como en `CONTENT_MILESTONE`) y el escalón alcanzado (1, 5, 10…)                                               |
| `MOD_MAIL`                           | El `slug` y el nombre de la comunidad, y quién escribió (`actor`). Un id del hilo de Modmail, para el link cuando exista esa página |
| `MOD_REVIEW_REQUEST`                 | El `slug` y el nombre de la comunidad, el motivo (reporte o contenido retenido) y `target` con el contenido. Si agrupa, `count`     |
| `PLATFORM_UPDATES`                   | Título y texto ya escritos en es, en y pt (o en el idioma de la persona), y un link relativo al sitio (`/…`), nunca una URL absoluta |
| `USER_RECOGNITION`                   | El tipo de logro (un código como `STREAK`, `ACCURACY`, `FOLLOWERS`, `ANNIVERSARY`) y su número. El front arma el texto              |
| `THIS_MIGHT_INTEREST_YOU_TOPIC_POST` | Qué se recomienda: `target` con el contenido, o el `slug` de la comunidad, o el símbolo del activo                                   |
| `THIS_MIGHT_INTEREST_YOU_PERSON`     | La persona en `actor` (username, nombre y foto, como cualquier actor)                                                               |

Dos cosas más sobre las preferencias:

- Los tipos de moderación, en el `GET` solo para quien modera alguna comunidad. El front muestra lo que llega, así que no tiene que saber quién es moderador.
- Un tipo nuevo puede aparecer en el `GET` antes de que lo tengamos: el front no lo muestra hasta tener su nombre y su explicación en los tres idiomas. No hace falta coordinar el despliegue.
