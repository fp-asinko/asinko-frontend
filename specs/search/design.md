# Búsqueda — Design

> **Estado:** aprobado por el PO el 2026-12-06 ("si").

## 1. Piezas y dónde viven

```
src/features/search/                     # nuevo feature: activos, grupos y personas
├── search.types.ts                      # SearchScope, AssetHit, GroupHit, UserHit, SearchPreview, Recent
├── schemas/search-params.schema.ts      # q, type, cursor, asset, exchange (zod, servidor)
├── lib/search-api.ts                    # server-only: GET /search y GET /assets/{symbol} + mappers
├── lib/search-path.ts                   # SEARCH_SEGMENT por idioma y searchPath() (como submit-path)
├── lib/prefix.ts                        # "$aapl" → { scope: 'assets', q: 'aapl' } (puro, también cliente)
├── lib/recents.ts                       # leer/guardar/borrar en localStorage, validado sin zod
├── actions/preview-search.action.ts     # la vista previa (SR-06)
├── actions/load-more-hits.action.tsx    # páginas siguientes de Activos/Grupos/Usuarios, ya dibujadas
└── components/
    ├── search-launcher.tsx              # 'use client', en el shell: píldora, lupa o ítem de la barra inferior
    ├── search-panel.tsx                 # diferido: combobox, vista previa y recientes
    ├── search-dialog.tsx                # diferido: pantalla completa de mobile (envuelve al panel)
    ├── hit-rows.tsx                     # filas de activo, grupo y persona (panel y página)
    ├── search-page.tsx                  # la página: H1, pestañas, secciones
    ├── search-tabs.tsx                  # píldoras que son links (servidor)
    └── asset-results.tsx                # tarjeta del activo + mercados si es ambiguo

src/features/feed/                       # el contenido ya lo dibuja el feed
├── lib/feed-api.ts                      # + searchContent({ q, asset, cursor })
├── actions/load-more-search.action.tsx  # + "Cargar más" de Posts
└── components/search-content.tsx        # + las tarjetas de Posts (usa FeedItems)

src/app/[locale]/{search,buscar,busca}/page.tsx   # tres carpetas, como submit/publicar
```

- **Dependencias:** los features no se importan entre sí. La página (`app/`) junta a `search`, que trae las entidades, con `feed`, que trae el contenido.
- **Una sola llamada en Todo:** en la pestaña Todo, `search-api` hace **una** llamada y devuelve el contenido crudo (`unknown[]`). La página se lo pasa a `SearchContent`, que lo valida con `keepValidItems` y lo mapea como el feed.
- **Barra de arriba y barra inferior:** son organismos y no conocen el negocio. Reciben el buscador como prop (`search: ReactNode`), igual que la campana (`bell`). El layout les pasa `<SearchLauncher variant="bar" />`, `"icon"` o `"nav"`.

## 2. Rutas y URL (Q7)

- **Tres carpetas:** `app/[locale]/search`, `buscar` y `busca`. `checkSearchSegment` funciona igual que `checkSubmitSegment`: el segmento del idioma pasa, y otro segmento redirige con 308 al que corresponde, conservando la query. No se usa `pathnames` de next-intl, que tiparía todos los links (motivo en `submit-path.ts`).
- **`searchPath(locale, { q, type, asset, exchange })`:** arma la URL sin el idioma, y la agrega el `Link` localizado.
- **`type`:** acepta `assets`, `groups`, `users` y `posts`, y se mapea a `asset`, `community`, `user` y `content` del backend. Sin `type`, la pestaña es Todo.
- **Fuera de `(main)` y sin `loading.tsx`:** así la redirección es un 308 real (`i18n.md § 404`). La página transmite las listas con `Suspense` y un esqueleto.
- **Columna derecha (PO, 2026-12-07, como Reddit):** `@right/{search,buscar,busca}` muestra los grupos y las personas que coinciden, cinco de cada uno, con "Unirse" y "Ver más" a su pestaña. Desde `lg`, en Todo esas dos secciones salen del centro y quedan a la derecha; debajo de `lg` no hay columna derecha y siguen en Todo. Sin texto o en los resultados de un activo, solo el pie.
- **Nada queda vacío (PO, 2026-12-07, como Reddit):** en Todo, cada sección se muestra siempre; sin coincidencias dice "No se encontraron activos/grupos/personas/posts para «q»" y no lleva "Ver todo". Con una sola letra, Posts dice que escribas al menos dos. La tarjeta de la columna derecha también se muestra siempre, con la misma línea por sección, o el aviso de que la búsqueda no responde.
- **Alineación (PO, 2026-12-07, como Reddit):** el H1, las pestañas, los títulos de sección, las filas y el texto de las tarjetas del feed van sobre la misma línea (`px-4`, y `md:px-3` como las tarjetas); el hover de una fila se extiende un poco hacia los costados.

## 3. Datos

### Contrato (`src/lib/api/contract/search.ts`)

Hoy solo trae `users`, `communities` y `content`, porque lo usan las menciones con `@`. Pasa a ser la forma de MVP-193:

```ts
searchResultSchema = z.object({
  assets: z.array(z.unknown()), // cada uno con assetSchema, vía keepValidItems
  communities: z.array(z.unknown()), // searchCommunitySchema (+ type)
  users: z.array(z.unknown()), // userSummarySchema (+ displayName)
  content: z.array(z.unknown()), // lo valida el feed
  nextCursor: z.string().nullable(),
})
```

- **Ítems desconocidos:** las listas aceptan ítems de forma desconocida y se quedan con los válidos (`keepValidItems`, `api-integration.md § Listas`). Un activo mal formado no tira la búsqueda.
- **Menciones con `@`:** `mentions-api.ts` sigue andando y pasa a usar el mismo esquema.

### Mappers (`search-api.ts`)

| Tipo de dominio | Campos                                                                      |
| --------------- | --------------------------------------------------------------------------- |
| `AssetHit`      | `symbol`, `exchange`, `name`, `logoUrl`, `price`, `priceChangePct`, `href`  |
| `GroupHit`      | `slug`, `name`, `avatarUrl`, `memberCount`, `colorKey`, `viewerMembership?` |
| `UserHit`       | `username`, `displayName`, `avatarUrl`, `accuracyRate`, `href`              |

Las imágenes pasan por `allowedImageUrl`. Al cliente nunca llega la respuesta cruda (`security.md § 4`).

### Funciones

- **`previewSearch(q, scope)`:**
  - sin `scope`, hace `GET /search?q=` y recorta a 3 de cada tipo;
  - con `scope`, pide `type=` y recorta a 8 (Q6).
  - Nunca pide contenido para la vista previa: lo descarta.
- **`searchHits(type, q, cursor)`:** una página de 20.
- **`searchAll(q)`:** las entidades recortadas a 3 y el contenido crudo, para Todo.
- **`assetBySymbol(symbol, exchange?)`:** `GET /assets/{symbol}`. Un `422 AMBIGUOUS_SYMBOL` vuelve como `{ ambiguous: markets[] }`, igual que lo resuelve `create-thesis.action`.
- **`searchContent({ q, asset, cursor })`** (en el feed): `GET /search?type=content&q=&asset=&cursor=`.

### Validación antes de la red

`searchParamsSchema` (zod, servidor):

- `q`: se recorta, hasta 100 caracteres y sin caracteres de control (`/[\p{Cc}]/u`).
- `type`: uno de los cuatro; si no, Todo.
- `cursor`: `string` de hasta 200 caracteres, opaco.
- `asset`: `^[A-Za-z0-9./-]{1,20}$`, para símbolos como `BRK.B` o `XAU/USD`.
- `exchange`: igual que `asset`.

Lo inválido se ignora, como hace el backend. No es un 404. La action valida su input con el mismo esquema.

### Mocks

La ruta `GET /api/v1/search` de `handlers.ts` (implementada) pasa a responder la forma completa. Busca en los fixtures:

- `ASSETS`: símbolo y nombre;
- `COMMUNITIES`: solo los tres tipos buscables;
- `PROFILES`: públicos, por username y nombre visible;
- `POSTS` y `THESES`: título, cuerpo y claim.

Imita el orden del backend (exacto, empieza con, contiene), las dos ventanas (10 sin `type`, 20 con `type` y un cursor de offset) y `asset=`. Ignora los acentos con `normalize('NFD')`. El `liveExample` y `pnpm api:smoke` suman `?q=btc` sin `type` y `type=content&asset=`.

## 4. El buscador en la barra (SR-01, SR-05, SR-28)

`SearchLauncher` es el único código del buscador que viaja en todas las páginas, así que tiene que ser mínimo.

- **`variant="bar"` (desde `md`):** un `<button>` con forma de píldora (el mismo estilo de hoy), con la lupa y el texto de hoy (`common.header.search`), y con `aria-haspopup="dialog"` en mobile y `"listbox"` en desktop.
  - Al primer `pointerdown`, `focus` o `keydown`, importa `search-panel` con `next/dynamic` (`ssr: false`).
  - El panel se dibuja **encima** de la píldora, en la misma posición: un `input` real con el foco, y el desplegable pegado debajo, como Reddit.
  - Mientras el import viaja (la primera vez), lo que se escribe en el botón se guarda y se pasa al `input`. Así no se pierde la primera tecla.
- **`variant="icon"` (barra de arriba, < `md`) y `"nav"` (barra inferior):** abren `search-dialog`, también diferido.
- **Qué sale del shell:** la píldora y la lupa dejan de usar `ComingSoon`.
- **Presupuesto:** el lanzador mide unas 40 líneas, sin dependencias nuevas, y suma dos entradas diferidas al manifiesto (~0,3 KB, `seo.md`). Como el perfil tiene 0,3 KB de margen:
  1. Un solo módulo diferido: `search-dialog` no es otro chunk, sino que importa `search-panel` y es el mismo `import()` con un `mode` (`seo.md`: cada carga diferida cuesta en todas las rutas).
  2. Se mide con `e2e/performance.spec.ts` antes de seguir con la tarea 4. **Si el perfil pasa los 241 KB, se frena y se le pregunta al PO** si sube el tope, como con `community-create`. No se esconde con otra cosa.
     - **Medido el 2026-12-07:** +0,5 KB; el perfil quedó en 241,2 y el grupo en 241,0. **El PO subió el tope a 242 KB** ("si subamos el tope").

## 5. El panel (SR-02 a SR-16)

- **Combobox:** el `Combobox` de shadcn (Base UI), igual que `asset-search`. Se usa en modo controlado y sin filtro propio (`filter={null}`): los ítems son los que devuelve la action.
  - Base UI da el `role="combobox"`, el listbox, `aria-activedescendant`, las flechas, Enter y Esc.
  - Grupos con `Combobox.Group` y su título ("Activos", "Grupos", "Personas", "Recientes").
- **Ítems:** son de cuatro clases:
  - `hit` (activo, grupo o persona), con su `href`;
  - `posts`: "Buscar «q» en posts";
  - `recent`;
  - `query`: el Enter sin fila marcada.
- **Elegir un ítem:** navega con `useRouter().push` de `@/i18n/navigation`, guarda la reciente y cierra. La fila es un `<a>` de verdad, así que ctrl+clic abre otra pestaña.
- **Enter sin fila marcada (SR-10):** se resuelve con lo último que llegó de la vista previa.
  - Con `$`, una coincidencia exacta del símbolo (sin mayúsculas) abre `?asset=`.
  - Con `#` o `@` exacto, va a `/hub/{slug}` o a `/user/{username}`.
  - Si no, va a `searchPath({ q })`.
- **Debounce y carrera (SR-06, SR-08):**
  - Un `setTimeout` de 200 ms y un contador de pedidos.
  - La respuesta de un pedido que no es el último se descarta. Una Server Action no se puede cancelar con `AbortController`, y descartar alcanza.
  - El esqueleto se muestra solo hasta la primera respuesta. Después, mientras llega la siguiente, quedan las filas anteriores, como Reddit, sin parpadeo.
- **Prefijos (SR-09):** `parsePrefix(text)` devuelve `{ scope, q }`. Un prefijo solo (`$`) no pide nada y muestra "Buscá un activo por su símbolo o nombre".
- **Región `aria-live` (SR-12):** anuncia "3 activos, 2 grupos, 1 persona" (ICU con plurales), 500 ms después de la última respuesta.
- **Recientes (SR-14 a SR-16):**
  - La clave es `asinko:recent-searches`; la forma, un array de `{ kind: 'query' | 'asset' | 'group' | 'user', label, href?, avatarUrl?, colorKey? }`.
  - Se valida con un type guard escrito a mano, sin zod (`seo.md`: zod pesa 90 KB en el cliente).
  - Todo acceso va en `try/catch`.
  - El `href` guardado tiene que empezar con `/` y no con `//`. Si no, la reciente se descarta (`security.md § 5`).
  - Las recientes son las del navegador: no hay una lista aparte por cuenta.
  - **La X de cada reciente (cambio de la implementación, 2026-12-07):** un botón dentro de una opción del listbox sería un control dentro de otro (axe, `nested-interactive`). La X queda para el mouse y el dedo, y con el teclado la reciente marcada se borra con Suprimir, que la opción dice en su nombre. "Borrar historial" sigue siendo un botón.
  - **Enter y clic los maneja el panel:** en modo `inline`, Base UI no selecciona la opción con Enter ni con clic. El panel navega él mismo; con ctrl o ⌘, el link abre otra pestaña.
- **Cerrar:** Esc dos veces (SR-04), tocar fuera y el `blur` hacia algo que no es el panel lo cierran. Al cerrarse, la píldora vuelve a mostrarse y el foco queda donde corresponde.

## 6. Mobile (SR-05)

- **Pantalla:** `search-dialog` es un `Dialog` de pantalla completa (`h-dvh w-full`, con las áreas seguras) que sube con `animate-fade-in` y sin escala.
  - Arriba van la flecha "Volver" (`ArrowLeftIcon`, con su nombre y su `HoverHint`) y el `input` (`text-base`, para que iOS no haga zoom).
  - Abajo va el mismo contenido del panel, con el alto que deja el teclado.
- **Botón Atrás del sistema:** al abrir se hace `history.pushState({ search: true }, '')`, y un `popstate` cierra la pantalla. Cerrar con la flecha hace `history.back()` si el estado es el nuestro. Así no se acumulan entradas. Lo mismo hacen Reddit y X.
- **Foco al cerrar:** vuelve a la lupa que la abrió (`finalFocus`, igual que la campana).

## 7. La página de resultados (SR-17 a SR-22)

```
[ H1  Resultados de «btc» ]
( Todo ) ( Activos ) ( Grupos ) ( Usuarios ) ( Posts )      ← links, aria-current="page"
───────────────────────────
Activos                                  Ver todo →
  $BTC  Bitcoin                     $97.120  ▲ 2,1 %
Grupos                                   Ver todo →
  #bitcoin  Bitcoin · 12,4 mil miembros        [Unirse]
Personas                                 Ver todo →
  Ana Pérez  @btcana · 71 % de aciertos
Posts                                    Ver todo →
  <tarjetas del feed>
```

- **Pestañas:** son `Link`s, no `Tabs` de Base UI. Cada una es otra URL, se dibuja en el servidor y no carga JavaScript. En mobile van en una fila con scroll horizontal (`overflow-x-auto`, sin barra), y el foco de una pestaña la trae a la vista.
- **Filas grandes:** usan `hit-rows.tsx` con `size="lg"`. Un grupo lleva `JoinButton` (variante `compact`). **"Unirse" necesita P-060 (PO, 2026-12-07):** la búsqueda no dice si sos miembro; se propone `viewerMembership` en sus grupos y se mockea. Sin ese dato, la fila no muestra "Unirse". Una persona muestra su accuracy con la misma píldora que la tarjeta (`card-byline`), con "Analista nuevo" si no tiene.
- **"Cargar más":** la organism `load-more` con `loadMoreHits` (entidades) o `loadMoreSearch` (feed). Las dos devuelven las filas ya dibujadas, como `loadMoreFeed`.
- **Un activo (`?asset=`):**
  - `asset-results` muestra la tarjeta: logo, `$SÍMBOLO`, nombre, precio, variación con flecha (verde sobre blanco, `--bullish`) y "Ver la página del activo →".
  - Debajo va `SearchContent` con `asset={id}`.
  - Si el símbolo es ambiguo, se muestran los mercados como links a `?asset=X&exchange=Y`.
  - Si no existe, `EmptyState`.
- **Sin `q` (SR-21):** la página dibuja el `input` (un `SearchPanel` en modo página, enfocado) con las recientes. Ese caso sí carga el chunk del panel en esta ruta.
- **Errores (SR-20):** la página es contenido principal, pero una caída del backend no se convierte en `error.tsx`. Cada sección muestra `StatusMessage` con "Reintentar", porque el H1 y las pestañas siguen sirviendo.
- **Metadata (SR-22):** `generateMetadata` con `getTranslations` y `robots: { index: false, follow: true }`. El canonical es la URL del idioma con su query (`q`, `type`, `asset`) y `hreflang` va a las otras dos carpetas.

## 8. Textos

Van en el namespace `search` (cliente: se suma a `CLIENT_NAMESPACES`).

| Clave                                                            | en                                                  |
| ---------------------------------------------------------------- | --------------------------------------------------- |
| `search.placeholder`                                             | Search assets, groups, people or posts              |
| `search.label`                                                   | Search                                              |
| `search.groups.assets` / `groups` / `users` / `posts` / `recent` | Assets / Groups / People / Posts / Recent           |
| `search.inPosts`                                                 | Search “{q}” in posts                               |
| `search.prefix.asset` / `group` / `user`                         | Search an asset by symbol or name / …               |
| `search.empty`                                                   | Search assets ($), groups (#), people (@) and posts |
| `search.removeRecent`                                            | Remove “{label}” from recent                        |
| `search.clearRecent`                                             | Clear history                                       |
| `search.announce`                                                | ICU: `{assets, plural, …}`                          |
| `search.page.title` / `.heading`                                 | “{q}” — Search on Asinko / Results for “{q}”        |
| `search.tabs.*`                                                  | All / Assets / Groups / People / Posts              |
| `search.seeAll`                                                  | See all                                             |
| `search.noResults`                                               | No {tab} for “{q}”                                  |
| `search.twoLetters`                                              | Type at least two letters to search posts           |
| `search.back`                                                    | Back                                                |

- **Texto de la píldora:** sigue siendo `common.header.search` ("Search tickers, theses, creators…"), que ya está traducido. `search.placeholder` es el del `input` abierto.
- **Pista de la lupa:** `common.hints.search` pierde el "· Coming soon".
- **Traducciones:** `es` y `pt` siguen el tono de los mensajes que ya existen.

## 9. Accesibilidad

- **Patrón:** combobox con listbox de WAI-ARIA 1.2 (Base UI), con un rótulo visible solo para el lector de pantalla.
- **Filas:** cada fila tiene un único nombre accesible, con espacios entre las partes (`design-system.md § Links con varias partes`).
- **Áreas táctiles:** 44 px de alto en mobile.
- **Foco no tapado (WCAG 2.4.11):** el panel de desktop es `absolute` dentro de la barra, que ya está en el `scroll-padding`.
- **Movimiento:** el panel aparece con `animate-fade-in` en 150 ms (abrir) y cierra sin animación, como los menús.

## 10. Riesgos

- **Presupuesto de JS:** ver § 4. Es el riesgo principal, y se mide en la tarea 4 antes de seguir.
- **El backend no devuelve errores:** con un `q` raro responde vacío. Con `API_MOCKS=missing`, la búsqueda va siempre al backend real, porque está implementada.
- **Recientes y privacidad:** quedan en el navegador y nunca salen. En una computadora compartida se ven; para eso está "Borrar historial", como en Reddit.
