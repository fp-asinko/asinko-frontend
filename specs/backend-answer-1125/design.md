# Adoptar la respuesta del backend del 2026-11-25 — Design

## 1. Mocks (BB-01, BB-02)

En `src/mocks/handlers.ts`, `implemented: true` en las rutas adoptadas. Los handlers siguen respondiendo con `API_MOCKS=true`, ajustados a lo que hace el backend:

- **Borradores de tesis:** las rutas con `when` (`type === 'THESIS'`, `isThesisDraftId`) y la `MOCK_EXTENSION` de `GET /drafts` se reemplazan por un solo mock de borradores que acepta los dos tipos. Así, con `missing`, todo va al backend, que ya los mezcla. `thesis` se mezcla en `PATCH` (lo que no se manda no cambia, `null` borra), y `thesis` con otro tipo da `422`.
- **Tesis:** `theses.ts` y `thesis-identity.ts` dejan de **agregar** campos a la respuesta del backend: los fixtures ya los traen. `resolvedCount < 5` → `accuracyRate: null` en el fixture, como el backend.
- **Usernames:** la comparación de `sign-up.ts` y del mock de `GET /usernames` pasa a `toLowerCase()` en los dos lados.
- **Grupos:** `community-create.ts` responde `422 VALIDATION_ERROR` con `error.field` según la tabla de P-048, y `INVALID_SLUG` con `field: "slug"`.
- **Intereses:** el mock de `GET /communities` acepta `type` con varios valores y `sort=members`. `following` trae `isFavorite` cuando es el propio. Se suman `GET /onboarding/suggestions` (`users=0`, `topPost`) y `GET /assets?symbols=`, con su ejemplo en `fixtures.test.ts`.
- **Slugs de activo:** los fixtures de comunidades `SYSTEM_ASSET` pasan a minúscula (`btc`, `brk-b`). Los tests que armaban `slug: 'BTC'` a mano se actualizan.

## 2. Contrato (`src/lib/api/contract/`)

| Esquema                      | Cambio                                                                                                                                                                              |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `thesisSchema`               | `claim` y `reasoning`: `z.string().nullable()`. `authorSequence` nullable. Los campos del activo y `creator.resolvedCount` dejan de ser opcionales (ya no hay respuesta sin ellos). |
| `userCommentSchema`          | `content.title: z.string().nullable()` y `content.thesis`: `{ assetSymbol, targetPrice, targetDirection, deadline }` nullable.                                                      |
| `draftSchema`                | `thesis` como lo devuelve el backend (todo nullable), `null` en los demás tipos.                                                                                                    |
| Comunidades                  | `following` suma `isFavorite: boolean \| null`. Nuevo `onboardingSuggestionsSchema` (`communities` con `topPost`).                                                                  |
| Activos                      | `GET /assets?symbols=` reusa el esquema paginado de `Asset`.                                                                                                                        |
| Actualizaciones de una tesis | Se corrige el comentario de `content.ts` que decía que E11 devuelve una lista suelta: es `{ items }`.                                                                               |

## 3. La apuesta como texto (BB-03, BB-04)

Una función pura en `src/lib/theses/` (al lado de `ticket.ts`), que no depende de la UI:

```ts
/** What a thesis bets, for when there is no claim: the asset, direction, price and deadline. */
export function thesisBet(t: { assetSymbol; targetPrice; targetDirection; deadline }): BetParts
```

El texto lo arma ICU, no la función, porque el orden cambia por idioma:

```jsonc
// messages/en.json, feed.thesis
"bet": "${symbol} {direction, select, ABOVE {above} BELOW {below} other {at}} {price} by {deadline}"
```

`price` y `deadline` con `getFormatter` / `useFormatter` (moneda y fecha del idioma).

Dónde se usa, siempre `claim ?? bet`:

- `thesis-route-page.tsx`: `<title>`, `og:title`, `generateMetadata` y la imagen para compartir (`opengraph-image.tsx`);
- `thesis-card.tsx` → `ThesisClaim`: sin claim, el mismo `h2`/`h1` con el mismo `titleId` y el mismo link que estira la tarjeta, pero `sr-only` y con la apuesta. El `aria-labelledby` de la tarjeta no cambia. Una sola fuente del título accesible, con o sin claim. El razonamiento no se dibuja;
- `thesis-menu.tsx`: `claim` pasa a `label`, que recibe `claim ?? bet`;
- "Vistos recientemente" (`record-view`): el título que guarda;
- `user-comments-api.ts` (`toUserReply`): `where.title` = `title ?? bet` de `content.thesis`. El texto se arma en el servidor (`getTranslations`, `getFormatter`), así que `UserReply` sigue con `title: string`.

En el dominio (`feed.types.ts`), `claim: string | null` y `reasoning: string | null`. TypeScript marca cada uso.

### El editor (BB-03b)

- `create-thesis.schema.ts`: `claim` y `reasoning` pasan a `z.string().trim().max(...)` y se transforman `'' → undefined`. Se borran `claimRequired` y `reasoningRequired` (y sus claves de `messages/`, si no quedan en uso).
- `theses-api.ts` (`createThesisAs`): omite `claim` y `reasoning` si vienen `undefined`.
- `thesis-editor.tsx`: los rótulos suman `composer.thesis.optional` ("(optional)" / "(opcional)" / "(opcional)"). La lista de campos que habilita "Publicar" ya no los incluye.
- La confirmación (TC-11) ya es la tarjeta tal como se va a publicar: con `claim: null` usa el mismo `ThesisClaim` del feed.
- Borradores: `thesis-editor.tsx` manda `claim ?? ''` al guardar (ya lo hace). Al publicar, `''` se trata como sin claim.

## 4. El acierto (BB-05, BB-06)

- Se borra `MIN_RESOLVED_FOR_ACCURACY` y `toThesisAuthor` pasa a ser `toAuthor`: el umbral lo aplica el backend. `specs/thesis-identity` TI-09 se actualiza: "desde 5, lo decide el backend".
- **Perfil** (`profile-card.tsx`): con `null`, "—" y debajo `communities.profile.notEnoughResolved` ("Insuficiente para calcular" / "Not enough to calculate" / "Insuficiente para calcular") en lugar de `noResolved`. La clave vieja se borra si no queda en uso.
- **Tesis** (`card-byline.tsx`, solo con `accuracy="words"`): con `null`, una píldora gris (`rounded-full bg-muted`, la forma del chip de tramo) con `feed.card.accuracyNew` ("Analista nuevo" / "New analyst" / "Analista novo"; PO, 2026-12-06: antes decía "Aciertos: insuficiente para calcular" en texto suelto y se leía raro), en el lugar del chip. Sin `data-tier` ni color. En el modo `chip` (posts) no cambia: sin acierto, nada.
- La vista previa al pasar el mouse y las listas no cambian.

## 5. Cuenta (BB-07)

`profile-api.ts` (`createUserAs`) manda `displayName` en `POST /users`. Se borra el `PATCH` posterior y su manejo de error. `DISPLAY_NAME_TOO_LONG` se agrega al mapa de errores por campo del registro.

## 6. Tesis (BB-08 a BB-11)

- `create-thesis.action.ts`: se borra el `deleteDraftAs` posterior. Queda el reintento sin `draftId` ante un `404`.
- `429 RATE_LIMITED` en `createThesis`: la action devuelve `composer.thesis.errors.dailyLimit` con `retryAt` (el `retryAfter` ya lo conserva el cliente, `errors.ts`). `ActionResult` no tiene datos extra en un error, así que se suma un campo opcional `values?: Record<string, string>` para interpolar. El editor lo muestra con `format.dateTime(retryAt, { hour, minute })`, o hoy/mañana con `relativeTime` si cae otro día. Sin `retryAfter`, la variante sin hora (`dailyLimitNoTime`). Hoy cualquier `429` daba `api.errors.RATE_LIMITED`; este es el único con texto propio.
- "¿Se cumple?": `votes-api.ts` ya mapea `THESIS_CLOSED` y `CONTENT_DELETED` como los votos (`specs/thesis-agree`). Se verifica contra el backend real y se suma `OWN_THESIS` a los códigos conocidos (`api.errors.OWN_THESIS`, el genérico).
- `authorSequence: null`: `ticket.ts` ya lo trata como "sin número" en las tesis del sistema. Se cubre con un test.

## 7. Grupos (BB-12, BB-13)

`create-group.action.ts` usa el mismo mapeo que `update-group.action.ts`: `result.field` → `FIELD_ERRORS[field]`. Se extrae a `lib/group-field-errors.ts` (segunda repetición de un mapa ya duplicado). `INVALID_SLUG` sigue yendo al slug.

P-049 se reproduce a mano (§ 10).

## 8. "Tus intereses" (BB-14 a BB-16)

`interests-api.ts`:

```
Con sesión (en paralelo):
  GET /communities?mine=true&type=SYSTEM_GEO,SYSTEM_CATEGORY,USER_PUBLIC   → Grupos
  GET /communities?mine=true&type=SYSTEM_ASSET                             → Activos
  GET /users/{viewerId}/following                                          → Personas (isFavorite)
  GET /onboarding/suggestions?communities=8&users=0                        → Sugeridos
  después de Activos: GET /assets?symbols=<los de la página>               → precios
Sin sesión:
  GET /communities?sort=members&type=SYSTEM_ASSET,SYSTEM_GEO,SYSTEM_CATEGORY,USER_PUBLIC → Sugeridos
```

- Se borran `MINE_MAX_PAGES`, el recorrido de páginas y el reparto por tipo en el front.
- La estrella de una persona sale de `isFavorite`, no del canal en `mine=true`. Personas ya no se reordena en el front.
- Sugeridos ya no filtra las propias ni reordena: viene del backend.
- Si falla `?symbols=`, los mosaicos se ven sin precio, como hoy cuando falla un `GET /assets/{symbol}`. La columna es secundaria y no tira la página (`api-integration.md`).

Los mappers (`interests/lib/mappers.ts`) dan los mismos tipos de dominio: los componentes no cambian.

## 9. Snapshot y propuestas (BB-20, BB-21)

Se edita cada `E0x-*.md` con lo de BB-20, siguiendo el formato de cada uno. `proposals.md`:

- la cabecera, con la fecha de la respuesta y este spec;
- salen P-033 a P-045, P-047, P-048 y P-050 a P-053, y P-049 si se resolvió;
- quedan los pendientes de BB-21, en una tabla como la de "Lo que queda abierto" de la respuesta.

Los cambios sin commitear de `proposals.md` (la actualización del 2026-11-16) se commitean antes, por separado, para no mezclarlos con la adopción.

## 10. Verificación contra `dev` (BB-18, BB-19, Q3, Q4)

- `contract.smoke.ts` suma, solo con `GET`: `top-assets`, una tesis del feed (los campos de P-041/44/45/47), `GET /assets?symbols=BTC,XAU/USD,BRK.B`, `GET /communities?sort=members` y `GET /communities/BTC` → `slug: "btc"`.
- A mano, con la cuenta de prueba de `dev` (Q4), en el navegador con el front en `API_MOCKS=missing`:
  1. registro con un username ocupado en otra capitalización;
  2. guardar un borrador de tesis, volver a abrirlo y publicarlo (desaparece de Borradores);
  3. responder, cambiar y quitar "¿Se cumple?" en una tesis ajena;
  4. la columna "Tus intereses" con un favorito y Sugeridos;
  5. P-049 (Q3): crear un grupo de prueba con descripción, reglas y sitio, y copiar el body de la action del log del servidor.
- Una tesis sin claim ni razonamiento, publicada desde el formulario con la cuenta de prueba (queda para siempre, Q4). Después se mira en el feed, en su página, en la imagen para compartir y en la actividad del perfil, comentándola (BB-03, BB-03b, BB-04).
- El `429` del tope diario solo contra el mock (Q4).

## 11. Cambios al implementar (2026-11-26)

- **Borradores de tesis en el mock:** no se fusionaron con los de posts. Sus rutas con `when` quedan, marcadas `implemented: true`: con `missing` todo va al backend, que ya mezcla los dos tipos. Se borró la marca `thesisDrafts` / `draftsReady`: "Guardar borrador" ya no dice "Próximamente".
- **El logo del activo** sale solo de `asset.logoUrl`: el respaldo que comparaba el slug de la comunidad con el símbolo ya no hacía falta y fallaba con los slugs nuevos.
- **Menciones y páginas de activo por su símbolo (BB-17):** al pasar los fixtures a `btc` / `brk-b` aparecieron dos lugares que armaban el link de un activo con el slug de su comunidad (`markMentions` y `resolveAssetRoute`). Andaban porque el slug era el símbolo. Ahora el link de una mención es `asinko:asset/<símbolo codificado>` (`XAU%2FUSD`) y la página usa `page.path`, que sale del símbolo.
- **Actividad de un perfil:** el smoke contra `dev` mostró que una tesis cualitativa trae `assetSymbol`, `targetPrice` y `targetDirection` en `null`. Son nullables; su título dice solo la fecha límite ("A thesis due …").
- **"¿Se cumple?" cerrada mientras tanto:** `409 THESIS_CLOSED` tiene mensaje propio (`feed.thesis.agree.closed`) y la tarjeta pide la página de nuevo, que vuelve sin botones.
- **El tope diario:** `retryAfter` se acepta como fecha o como segundos (la respuesta no dice el formato). El mock aplica el tope por cuenta; los e2e usan una cuenta nueva por test.
- **El título de la pestaña en la zona de quien mira** (2026-11-29, verificado en `dev`): la metadata de una tesis formateaba con el idioma explícito, que en `request.ts` es UTC (para las imágenes, sin cookies). Una fecha límite a las 23:59 en UTC−3 decía el día siguiente en la pestaña ("May 28") y el día elegido en la página ("May 27"). El título y la descripción usan ahora el formateador del request; un crawler, sin cookie, sigue en UTC.
- **P-049 y la foto de un grupo** (2026-11-29, en `dev`): el `POST /communities` con descripción, reglas y sitio guardó los tres, y siguen después del `PATCH` de la foto; P-049 no se reproduce. La prueba mostró otro bug: con `API_MOCKS=missing`, la foto y el banner de un grupo iban al mock de `POST /uploads/community-image` (P-029, los widgets), que devuelve una URL de ejemplo, y el `PATCH` real la rechazaba (`422`): "No se pudo guardar la foto". El backend tiene esa ruta para la foto y el banner desde el 2026-10-22, sin `communityId`. Ahora la foto y el banner no mandan `communityId` y van al backend; el mock de los widgets atiende solo los pedidos con `communityId` (`when`).
- **Los e2e (2026-11-29):**
  - **El reloj de los fixtures:** `feedTheses()` comparaba contra `Date.now()` fechas que cuentan desde `MOCK_NOW`; con el paso de los días las tesis salían de los feeds (una de cinco el 29/11). Ahora cuenta desde `MOCK_NOW`: entran las nueve sembradas de dos meses, una de cada estado, y un cuarto término del glosario.
  - **Presupuesto de JS:** el menú "⋯" de una tesis (cliente) armaba su título con `useThesisTitle` y traía las palabras de la apuesta a todo feed: un grupo pasó a 241,05 KB. El título llega escrito del servidor.
  - **La comunidad de un activo se llama `$BTC`:** las píldoras del formulario de tesis decían "$BTC, $BTC" al lector de pantalla; con el nombre igual al handle, lo dicen una vez.
- **La línea del autor de una tesis** decía "Aciertos: insuficiente para calcular" (con el rótulo, para que no quede suelto junto al nombre). Se leía raro junto al nombre: desde el 2026-12-06 es la píldora gris "Analista nuevo" (§ 4). El perfil, "Insuficiente para calcular" bajo el "—".
