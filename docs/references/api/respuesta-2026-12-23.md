# Respuesta del front a "propuestas, notificaciones y onboarding nuevo" (2026-12-23)

**23/12/2026.** Responde a [`responses/2026-12-23-backend.md`](responses/2026-12-23-backend.md). Lo adoptamos en `specs/backend-answer-1223`.

## En corto

| Tema                    | Estado en el front                                       | Qué les pedimos                                                         |
| ----------------------- | -------------------------------------------------------- | ----------------------------------------------------------------------- |
| `best` (P-014)          | Listo: ya mandábamos `sort=best`                         | Nada                                                                    |
| Slug en CamelCase (P-068) | **El formulario nuevo ya está en `develop`**           | **Pueden sacar la regla vieja** (§ 2)                                   |
| E07                     | Reemplazamos el snapshot: coincide con lo que tenemos   | Una confirmación sobre `MENTION` en un comentario (§ 3)                 |
| Widgets (P-028, P-029)  | Conectados al backend, con `ifUpdatedAt` y el `409`      | Nada                                                                    |
| Onboarding              | Leído; sacamos Reddit del modal                          | E01, E02 y E05 actualizados (§ 5)                                       |
| Banners a 2400×480 (P-069) | Propuesta nueva                                       | Guardarlos más grandes (§ 6)                                            |
| Pendientes de antes     | Sin respuesta todavía                                    | Tres cosas del 17/12 y de noviembre (§ 7)                               |

## 1. `best` (P-014)

El front ya mandaba `sort=best` en todos los pedidos, así que el orden por defecto (`top`) no nos afecta. El smoke contra `dev` (23/12) pasa con `sort=best`.

## 2. Slug en CamelCase (P-068)

El formulario de crear grupo ya usa la regla nueva (`^[A-Za-z][A-Za-z0-9]{2,29}$`) y está en `develop`. **Pueden sacar la regla vieja** de P-048 cuando quieran.

- **La sugerencia:** a partir del nombre, cada palabra empieza con mayúscula: "Dividendos LatAm" da `DividendosLatAm`. Los dígitos del principio pasan al final, así "2024 picks" da `Picks2024`.
- **Si el slug está ocupado,** ofrecemos `GroupOne2`, `GroupOne2026` y `GroupOneHub`. Cada una se vuelve a consultar al elegirla.
- **Los grupos que ya existen** (`trading-on-chain`, `meme-stocks`) se siguen editando igual: al editar un grupo no validamos el formato nuevo.
- **Una URL en otras mayúsculas** (`/hub/groupone`) redirige con 308 a la del `slug` que devuelven (`/hub/GroupOne`).

## 3. Notificaciones

**El E07 que mandaron coincide con lo que ya teníamos:** los 7 tipos, `actor`, `actors`, `count`, `target` y `updatedAt`, las preferencias y el contador. Reemplazamos nuestro snapshot.

**Una diferencia que queremos confirmar:** en el E07, el `payload` de `MENTION` en un comentario es `{ contentType: "comment", contentId, byUsername }`, sin `parentContentType` ni `parentContentId`. En cambio, `COMMENT_REPLY` sí los trae.

- ¿Es a propósito, o se perdieron al escribir el documento?
- Mientras tanto, el front acepta las dos formas. Sin esos campos, arma el link desde `target`, que es el contenido donde está el comentario.

**Pedidos de mensaje y mails (opción A):** de acuerdo, esperamos a MVP-147.

## 4. Widgets (P-028, P-029)

Conectados al backend: con `API_MOCKS=missing` ya no se mockean.

- **El conflicto:** el `GET` nos da `updatedAt` y lo mandamos como `ifUpdatedAt` en el `PUT`. Con `409 WIDGETS_CONFLICT`, el editor avisa que otro moderador guardó antes y ofrece **Recargar**. Lo que se editó queda hasta recargar.
- **Los errores:** `403 NOT_MODERATOR` y `422 WIDGETS_NOT_SUPPORTED` muestran el error general del editor. `422 INVALID_WIDGET` marca el widget de `index`.
- **El smoke** lee los widgets de `#Macro` en `dev` y valida cada uno con el mismo esquema que usa el editor. Pasa con los 5.
- **La subida de imágenes** ya mandaba `communityId`.

Para probar "Editar widgets" usamos un grupo creado por nosotros.

## 5. Onboarding

Lo leímos y lo sumamos a nuestro documento de necesidades. Cuando arranquemos esa spec, usamos:

- las rutas `/users/{userId}/...`;
- `identity` en `REAL` por defecto, con la sugerencia de `signup-prefill`;
- `savedDisplayName`;
- `badges` en lugar de `verifiedVia`. Hoy el front no usa `verifiedVia`, así que no hay nada que migrar.

**Reddit:** sacamos el botón del modal de cuenta.

**Un pedido:** nos mandan el **E01, el E02 y el E05** actualizados, así reemplazamos nuestros snapshots. Hasta entonces, cada uno lleva una nota con lo que cambió según su respuesta.

## 6. Propuesta nueva: banners a 2400×480 (P-069)

**Qué pedimos:** que guarden los banners, de perfil y de grupo, hasta **2400×480** px en vez de los 1500×375 de hoy. La foto de perfil (400×400) no cambia.

**Por qué:** el PO reportó que el banner "se pixela" después de subirlo.

- El front ahora recorta el banner en **5:1** y lo manda en **2400×480**. Antes era 4:1, y la cabecera lo mostraba en otra proporción y cortaba los bordes.
- El backend lo achica a lo que entra en 1500×375 (`fit: "inside"`), así que queda en **1500×300**.
- En escritorio, la cabecera del grupo, del activo y del perfil mide **1080×216** px. En una pantalla retina (2x) eso necesita **2160×432** px reales. Con 1500×300, el navegador estira la imagen un 44 % y se ve borrosa.
- Con 2400×480 alcanza para retina y la proporción sigue siendo 5:1.

**Dónde está el cambio:** `apps/web/src/lib/api/profile-images.ts` (rama `dev`). Hoy hace:

```ts
sharp(input).resize({ ...maxSize, fit: "inside", withoutEnlargement: true })
```

con el tamaño máximo del banner en 1500×375, igual para perfil y grupo. El cambio es pasarlo a **2400×480** en los dos. `fit: "inside"` y `withoutEnlargement: true` quedan como están: una imagen más chica no se agranda.

**Qué no cambia:**

- La validación de tipos (JPEG, PNG, WebP) y el límite de peso del archivo subido.
- Los endpoints y sus respuestas.
- Los banners ya guardados: siguen en 1500×300. Se ven mejor recién cuando la persona vuelve a subir uno.

**A tener en cuenta:** el archivo guardado pesa más, porque tiene 2,56 veces los píxeles de 1500×300. Si hoy se guarda en WebP, igual queda bastante por debajo de lo que pesa la imagen original que se sube.

## 7. Pendientes de antes

Tres cosas que les pedimos y que todavía no tienen respuesta:

1. **Los nombres de tres temas** (17/12, [`respuesta-2026-12-15.md`](respuesta-2026-12-15.md) § 2). En `dev`, `GET /interests?locale=` sigue devolviendo:
   - en español, "Crypto" y "Forex": pedimos **"Cripto"** y **"Divisas"**;
   - en portugués, "Forex": pedimos **"Câmbio"** ("Cripto" ya está bien).

   Se ven en el onboarding y en "Tus intereses": el front muestra el nombre que llega.
2. **Qué trae cada tipo de aviso nuevo** (17/12, [`respuesta-2026-12-15.md`](respuesta-2026-12-15.md) § 5): `MOD_MAIL`, `MOD_REVIEW_REQUEST`, `PLATFORM_UPDATES`, `USER_RECOGNITION` y los dos "Te puede interesar". No bloquea nada hoy, porque esos tipos todavía no están en la API. Lo necesitamos para armar su texto en la campana cuando lleguen.
3. **P-050: SMTP propio en Supabase,** con la plantilla del mail y las Redirect URLs (pedido el 09/11; las opciones de SMTP, el 21/11). Sin eso, en `dev` el mail de recuperar la contraseña solo les llega a los miembros de la organización de Supabase, y no podemos probar el flujo completo (MVP-217).
