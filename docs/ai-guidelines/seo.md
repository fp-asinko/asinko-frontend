# SEO — Reglas técnicas

> Aplica a proyectos web con requerimientos de SEO. SEO no es un afterthought: se ejecuta desde el día 1.

## Reglas obligatorias para toda ruta nueva o migrada

1. **Redirect 301 mapeado** ANTES de mergear el PR (si hay migración de URLs).
2. **Canonical URL** apuntando siempre al dominio final de producción.
3. **Meta tags completos**: title, description, `og:*`, `twitter:card`.
4. **Schema.org** estructurado donde aplique (Product, Organization, BreadcrumbList, etc.).
5. **hreflang** para cada idioma + `x-default` (ver sección Multi-idioma).

## Sitemap

- Generado con `app/sitemap.ts` de Next.js, regenerado en cada build.
- Dividido por sección (`sitemap-news.xml`, `sitemap-products.xml`, etc.).
- Publicado en `/sitemap.xml` con índice.
- Notificado a las herramientas de webmaster post-deploy.

## robots.txt

- Generado con `app/robots.ts`, variando según el ambiente.
- Producción: `Allow: /` con referencia al sitemap.
- DEV y QA: `Disallow: /` completo (ver `security.md`).

## Core Web Vitals — gates de PR

Umbrales **bloqueantes**, no recomendaciones:

| Métrica | Umbral  | Medición         |
| ------- | ------- | ---------------- |
| LCP     | < 2.5s  | Lighthouse en CI |
| CLS     | < 0.1   | Lighthouse en CI |
| INP     | < 200ms | Lighthouse en CI |
| TTFB    | < 800ms | Edge / CDN       |

Para sitios de contenido estático: Lighthouse score global > 90 obligatorio.

Lighthouse corre con **perfil mobile** (el default): los umbrales se miden en mobile, no en desktop.

## Mobile first indexing

Google indexa y rankea usando la **versión mobile** de cada página. Por eso:

- El contenido, los datos estructurados y los meta tags deben ser **idénticos** en mobile y desktop. Nada que solo exista en desktop.
- Contenido oculto en mobile (acordeones, tabs) sigue siendo indexable, pero lo principal debe estar visible sin interacción.
- Ver reglas de implementación mobile first en `design-system.md`.

## Metadata en Next.js

- Meta tags con la Metadata API: `export const metadata` o `generateMetadata()` en cada `page.tsx`/`layout.tsx`. Nunca `<head>` manual.
- `metadataBase` definido en el layout raíz con el dominio de producción, para que canonical y `og:*` sean absolutos.
- Schema.org como `<script type="application/ld+json">` renderizado desde un Server Component.

## Multi-idioma

El sitio tiene varios idiomas (ver `i18n.md`). Para que cada versión rankee en su mercado:

- **`hreflang`** en cada página, apuntando a todas sus versiones de idioma + `x-default` apuntando a la versión en inglés (`en`, el idioma por defecto). Se genera con `alternates.languages` en `generateMetadata`.
- **Canonical auto-referencial por idioma**: `/en/products` tiene canonical a `/en/products`, no a la versión en inglés.
- **Metadata traducida**: title, description y `og:*` en el idioma de la página, con `og:locale` correcto.
- **URLs traducidas** (`/en/products`, `/es/productos`, `/pt/produtos`).
- **Sitemap** con `alternates.languages` en cada entrada.
- **Contenido realmente traducido**: una página en inglés con el cuerpo en español es contenido duplicado.

## Performance

Las reglas que sostienen los Core Web Vitals:

- **Fuentes** con `next/font`: autoalojadas, sin requests a terceros, con `display: swap` y subset mínimo.
- **Imágenes** con `next/image`: siempre con `width`/`height` o `fill` + `sizes` (evita CLS). La imagen del LCP con `priority`.
- **JavaScript del cliente al mínimo**: Server Components por defecto, `'use client'` solo en hojas (ver `structure.md`).
- **Carga diferida** con `next/dynamic` para componentes pesados que no se ven al cargar (modales, carruseles, mapas, editores).
- **Scripts de terceros** (analytics, chat, pixels) con `next/script` y `strategy="lazyOnload"` o `afterInteractive`, nunca bloqueantes.
- **Presupuesto de JS**: máximo **207 KB** (gzip) de JavaScript de primera carga por ruta. **Medido al cerrar `sidebar-toggle` (2026-10-23, con Next 16.4.2): Home 228,5 KB; grupo 232,3 KB; activo 230,9 KB; perfil 233,1 KB; logros de un perfil 220,6 KB; detalle de post 231,4 KB; crear post 225,9 KB.** El botón de la columna izquierda en el shell sumó 0,4 KB en todas (crear post bajó 0,7: ya no carga el suyo); antes, `explore-v1` sumó cerca de 1 KB en las rutas con feed. Quedan unos 6,9 KB en el perfil, la ruta más pesada. Crear un grupo (`specs/community-create`, 2026-11-07): 224,8 KB, con el formulario diferido; el perfil, 240,1 KB (ver Historial). Editar un grupo (`specs/community-edit`, 2026-11-07): la página del grupo pasó de 239,6 a 240,3 KB (el botón, la ventana diferida y los pasos del checklist); quedan 0,7 KB. Recuperar la contraseña (`specs/password-recovery`, 2026-11-09): el formulario diferido del modal suma su entrada al manifiesto, +0,2 KB en el grupo (240,5) y +0,1 en el perfil (240,2); `/reset-password`, 225,4 KB. Al cerrar `community-create` y `thesis-ticket` (2026-11-16): crear un grupo, 225,0 KB; la página de una tesis, 236,8 KB; el grupo, 240,9 KB (queda 0,1 KB: es la ruta más ajustada); el perfil, 240,6 KB. "Choose a new password" en el modal (`specs/password-recovery` § 12, 2026-11-21): el grupo, 241,0 KB, justo en el tope. Con un segundo módulo diferido para el formulario medía 241,08; los dos formularios de recuperación pasaron a uno solo (`recovery-step.tsx`). El perfil, 240,7 KB; la página de una tesis, 236,9 KB. Notificaciones (`specs/notifications-center`, 2026-12-03): las marcas de Instagram y X salieron de `brand-marks.tsx`, que viaja en todas las páginas (−1,1 KB), y la campana con su número y su panel diferido sumó cerca de 1 KB. Quedan: el Home, 237,8 KB; un grupo, 240,6; el perfil, 240,7. Buscador en las barras (`specs/search`, 2026-12-07): el botón de cada barra y su panel diferido suman cerca de 0,5 KB en todas las rutas. Al cerrar `specs/search` (2026-12-07, con el panel y la pantalla completa reales): el Home, 238,4 KB; un grupo, 241,1; el activo, 240,0; el perfil, 241,3; la página de resultados, 237,1 en sus cuatro variantes. **Margen: 0,7 KB en el perfil.** Menú del perfil (`specs/profile-menu`, 2026-12-07): el botón de tu foto y su menú diferido (desplegable y panel de mobile) suman cerca de 1 KB en todas las rutas; el Home, 239,3 KB; un grupo, 242,1; el activo, 241,1; el perfil, 242,3. Juntar sus módulos en uno no cambió el número. Ajustes, 239,7 KB, con las preferencias de notificaciones diferidas: importadas directo traían sonner y la página pesaba 248. **Margen: 0,7 KB en el perfil.** Onboarding (`specs/onboarding`, 2026-12-14): `develop` ya medía el Home 239,5 KB, un grupo 242,3 y el perfil 242,6; el modal, que ahora termina en `/onboarding`, suma 0,1 KB en todas las rutas. Quedan el Home, 239,6 KB; un grupo, 242,4; el perfil, 242,7; `/onboarding`, 227,8 en sus tres pasos. **Margen: 0,3 KB en el perfil.** Onboarding en el modal (`specs/onboarding` revisión 2, 2026-12-14): los pasos viajan en el chunk diferido del formulario de perfil (el mismo `import()`, sin entrada nueva en el manifiesto); lo que suma es el código del modal que viaja en todas las rutas (la vista `onboarding`, `openOnboarding` y el destino al terminar, +0,1 KB) y, en el perfil, el botón cliente de "Completá tu perfil" (+0,1 KB). Quedan el Home, 239,7 KB; un grupo, 242,6; el perfil, 242,9; `/onboarding`, 228,0. **Margen: 0,1 KB en el perfil.** Acciones de la cabecera (`specs/header-actions`, 2026-12-22, medido en macOS contra `develop`): el ✓ de la membresía y el "⋯" con el favorito y las herramientas del moderador, con el menú diferido. El perfil, de 242,9 a 243,05 KB; un grupo, 242,5; el activo, 241,7; el Home, sin cambios (239,7). **Margen: 0,95 KB en el perfil.**
  - **Lo que importa el módulo de los formularios del modal viaja en todas las rutas, y el diálogo no:** `AuthGateForms` lo importa el layout, y el diálogo (Base UI) es diferido. Importar `DialogTitle` en ese módulo trajo el diálogo entero a todas las páginas (+22 KB, medido con `specs/onboarding` revisión 2). El nombre del modal mientras carga un paso lo pone el propio diálogo (`aria-label`, que el `DialogTitle` del paso reemplaza al montar). Un esqueleto propio en ese módulo sumaba 0,1 KB y dejaba al perfil en 243,0: se usa el de los formularios.
  - **Una página que necesita un componente diferido lo pide por el mismo `import()`:** la página de búsqueda importaba el panel directo para el caso sin texto y traía el combobox a todas sus variantes (297,8 KB). Con el mismo módulo diferido que la barra, 237,1 (`specs/search`).
  - **Un componente cliente que solo dibuja una Server Action no llega al navegador:** Next arma el manifiesto de componentes cliente desde las páginas. Las filas de las notificaciones las dibuja el panel, con datos de la action (`specs/notifications-center` § 1).
  - **Un valor del contrato trae zod al navegador:** `@/lib/api/contract` define esquemas zod, así que un componente cliente importa de ahí solo tipos (`import type`). Medido con `explore-v1`: importar una constante sumaba 33 KB al Home. Lo nuevo y pesado va diferido (`next/dynamic`, `import()` o Server Actions que devuelven UI ya renderizada); el editor de posts, las sugerencias de menciones y las tarjetas al pasar el mouse se cargan al primer uso.
  - **Mensajes precompilados en el build** (`next.config.ts`, `experimental.messages.precompile` de next-intl): el navegador recibe el formateador sin el parser de ICU. −8 KB en todas las rutas, medido el 2026-10-19 (el perfil, de 239,6 a 231,5). Es una opción experimental de next-intl: al actualizarlo, se verifica que siga y se mide de nuevo.
  - **Zod viaja entero en el cliente:** con sus `locales`, unos 90 KB gzip, también desde `zod/mini` (Turbopack no los descarta). Un formulario con `zodResolver` va diferido; por eso el editor de la página de crear post se carga después de la página, con un esqueleto que guarda su lugar (medido en `submit-page`: 409 KB sin diferir).
  - **El layout importa sus componentes cliente por su ruta**, no por el `index` de un feature que también exporta páginas: Next carga en todas las rutas cada componente cliente alcanzable desde el layout (medido con `mention-preview`: +2,6 KB en el Home).
  - **Las páginas también importan su vista por su ruta** (`@/features/feed/components/home-feed`), no por el `index`: el `index` de `feed` exporta el Home, los feeds de comunidad y el detalle, y una página que lo importaba cargaba los componentes cliente de las tres (medido con `comment-threads`: −4,3 KB en el Home y en las páginas de comunidad).
  - **Cada carga diferida cuesta algo en todas las rutas:** Turbopack lista cada chunk diferido en un manifiesto que carga toda página (unos 0,1 a 0,2 KB por módulo, medido en 2026-10-08). Diferir sigue conviniendo para lo pesado, pero no para piezas de pocas líneas: ahí sale más caro que cargarlas.
  - **Un módulo compartido viaja entero:** Turbopack no descarta las exportaciones sin uso de un módulo que llega al cliente. Lo que solo usa un componente diferido va en su propio archivo (medido con `share-menu`: las marcas de WhatsApp y Telegram en `brand-marks.tsx`, que viaja con la ventana de cuenta, sumaban +0,8 KB en todas las rutas).
  - **Las columnas derechas importan `RightColumn` por su ruta**, no por el `index` del organismo, que también trae "Vistos recientemente" (solo del Home): −0,5 KB en el grupo, el activo, el perfil y el detalle (medido con `community-widgets`).
  - **Un componente de servidor compartido no importa partes cliente de una sola página:** `CommunityHeader` (grupo, activo y perfil) importaba la edición del perfil y los contadores de seguidores, y viajaban a todo grupo. Las recibe por props desde `CommunityTop` (`community-top.tsx`), y la página del grupo importa por ruta: −0,6 KB en el grupo y −1,7 KB en el activo (2026-11-30; el grupo había llegado a 241,02 en el CI, que mide unos 0,04 KB más que Windows).
  - **Una columna derecha propia es otra entrada:** Turbopack arma cada `@right/<ruta>` aparte, y lo que comparte con la página viaja dos veces (medido con `profile-aside`: `ShareButton` en la tarjeta de la columna sumaba +1,2 KB al perfil; se movió a la cabecera, y la ruta propia cuesta +0,5 KB).
  - **Lo que una sola página necesita del shell, en esa página:** un componente cliente en el layout se carga en todas las rutas (medido con `submit-tools`: plegar la columna izquierda desde el shell sumaba +0,5 KB a todas). La página dibuja el control y el shell responde por CSS (`html:has([data-…])`). Desde `specs/sidebar-toggle` el plegado es de todo el sitio y su botón vive en el shell (+0,4 KB); crear post solo deja su marca (`LeftColumnScope`).
  - **Las rutas de `next/og` cuestan algo en todas las rutas:** las imágenes para compartir (`opengraph-image`, `specs/share-preview`) no llegan al navegador, pero Turbopack suma helpers a su runtime compartido cuando el build las tiene (+0,45 KB, medido en 2026-10-11).
  - **Cómo se mide**: suma de todos los `<script src>` del HTML inicial de la ruta, comprimidos con gzip, contra el build de producción. Lo verifica un test e2e (`e2e/performance.spec.ts`) en cada PR.
  - **Sin el polyfill `noModule`** (desde el 2026-12-22): Next sirve 38,7 KB de polyfills con `<script noModule>`, que un navegador que conoce los módulos nunca descarga. Hasta ese día la medición los contaba, y los números de arriba los incluyen (restarles 38,7 da la medida de hoy). El tope pasó de 244 a 205, igual de estricto. Medido ese día en macOS: un grupo, 204,7 KB (la ruta más pesada desde que el botón "Pasar a un widget" sumó a su columna); el perfil, 204,4; el activo, 203,1; el Home, 201,0. **Margen: 0,3 KB en un grupo.** Crear encuestas (`specs/poll-create`, 2026-12-25, macOS): la página de una encuesta, 200,9 KB; crear post, 193,1; un grupo, 204,1; el perfil, 204,0; el Home, 201,0. **Margen: 0,9 KB en un grupo.** Onboarding revisión 3 (`specs/onboarding`, 2026-12-25, macOS): "Completa tu perfil", las preguntas, el panel y las filas-botón viajan en el chunk diferido de los formularios; suman 0,1 KB en todas las rutas. El Home, 201,1 KB; un grupo, 204,2; el perfil, 204,1; `/onboarding`, 202,0 en sus tres pasos. **Margen: 0,8 KB en un grupo.** Con el modal igual a la simulación (R3-12), sin cambios en esas rutas (todo va en el mismo chunk diferido); `/onboarding`, 202,2. El esqueleto ancho del modal (el marco del paso y el panel, en el módulo de los formularios, que viaja en todas las rutas) suma 0,1 a 0,2 KB: el Home, 201,2 KB; un grupo, 204,4; el perfil, 204,3; `/onboarding`, 202,5. **Margen: 0,6 KB en un grupo.** El cuestionario del gran inversor (`specs/investor-quiz`, 2026-12-26, macOS): `/quiz`, 202,7 KB, con la confirmación de "Rehacer" diferida (con el `AlertDialog` en la página pesaba 221,9); `/onboarding`, 203,8 (+1,2: el link de la pista al cuestionario y el cierre del modal); el Home, 201,4; un grupo, 204,5; el perfil, 204,4. **Margen: 0,5 KB en un grupo.** Con el adelanto en la columna derecha (2026-12-27), y las dimensiones en la portada, `/quiz` pasa a 204,2 KB; el resto, igual. La columna de la portada (QZ-22, 2026-12-27): el banner de Season Tokens trae su botón y `/quiz` llega a 205,0 KB; el resto, igual (un grupo, 204,6). El ranking del resultado en la columna (QZ-11, 2026-12-27) suma 0,8 KB: `/quiz`, 205,8 KB. **Margen: 0,2 KB en `/quiz` y 1,4 en un grupo, con el tope en 206.** La columna izquierda con prioridad para los grupos (`specs/sidebar-priority`, 2026-12-28, macOS): el reparto del alto se mide con un módulo diferido (`watch-column.ts`, con `import()`) que reemplaza a `FitList`, y "more" aparece por CSS (`MoreToggle` ya no mide). En la primera carga queda un stub: `/quiz`, 205,6 KB; un grupo, 204,4; el perfil, 204,2. Con la medición en la primera carga, `/quiz` medía 206,3. **Margen: 0,4 KB en `/quiz`.** Recientes, Moderación y las secciones que se recuerdan (`specs/sidebar-sections`, 2026-12-28, macOS): en todas las rutas viajan `RememberedCollapsible` y el que escucha a Recientes (`RecentLive`); la lista que dibuja en el navegador va diferida y lo que registra la visita viaja solo en las páginas de grupo y activo. `/quiz`, 206,0 KB; un grupo, 205,5; el Home, 201,6. **Margen: 0 KB en `/quiz`.** Recursos (`specs/sidebar-resources`, 2026-12-28, macOS): el pie del sitio pasa de la columna derecha al final de la izquierda, plegado. Baja todo un poco, porque ya no viaja en cada columna derecha: `/quiz`, 205,7 KB; un grupo, 205,2; el Home, 201,3. **Margen: 0,3 KB en `/quiz`.** Mensajes directos (`specs/direct-messages`, 2026-12-29, macOS, medido contra `develop`): el ícono de la barra con su número y la consulta cada 60 s suman unos 0,6 KB en todas las rutas; la ventana se carga al abrirla. Un grupo, de 205,4 a 206,0 KB; `/quiz`, 205,9; el perfil, 205,1; el Home, 201,3. **Margen: 1,0 KB en un grupo, con el tope en 207.** El lanzamiento (`specs/launch-0104`, 2026-12-30, macOS): la franja legal en el HTML del servidor, la confirmación del correo en el chunk diferido de los formularios (sin entrada nueva en el manifiesto), el idioma de la cuenta en los menús y la frase de las tesis. Medido sobre `develop` con los mensajes: un grupo, de 206,0 a 206,1 KB; `/quiz`, 205,9; el perfil, 205,3; el activo, 204,7; `/onboarding`, 204,7; el Home, 201,3; las páginas legales, 188,2. **Margen: 0,9 KB en un grupo, con el tope en 207.** La beta (`specs/beta`, 2026-12-31, macOS): "beta 0.4.0" es del servidor; en todas las rutas viajan el stub de la bienvenida (`BetaWelcome`, que carga la ventana diferida solo sin su cookie) y el link de "Report a bug" en los menús. Pesa lo mismo con la cookie y sin ella: el stub viaja igual. El Home, 202,2 KB; un grupo, 206,5; el activo, 205,2; el perfil, 205,7; `/onboarding`, 205,1; `/quiz`, 206,8; la página nueva para reportar un bug, 189,1, con el formulario diferido. **Margen: 0,2 KB en `/quiz`.** Las páginas legales más fáciles de leer (`specs/legal-pages-polish`, 2027-01-01, macOS): la columna del Home (Season Tokens, los banners y "Vistos recientemente"), las píldoras y el índice plegable. Las cinco, 190,4 KB (antes 188,2); el Home, 202,3; un grupo, 206,6.
  - **Lo que importa la columna derecha viaja dos veces si la página también lo importa** (otra entrada, ver más abajo): "Pasar a un widget" importaba `community-actions` para abrir la ventana y sumaba 2,7 KB al grupo. Los contextos de las ventanas viven aparte, en `moderation-context.ts`.
  - **Por qué 205**: Next.js 16 + React 19 vacíos ya pesan unos 131 KB medidos así (la 404, casi sin código propio). El margen es para el código propio.
  - **Historial:** 230 KB hasta el 2026-10-07. Lo subió el PO a 235 al cerrar `community-pages`: unirse, salir y favorito, la revisión 4 de las encuestas y el estado compartido de membresías lo llevaron a 230,6 KB sin código duplicado (medido por chunk), y la fase 1 todavía suma crear post y detalle. Lo subió el PO a 240 el 2026-10-08 con `mention-autocomplete`: el margen en las páginas de comunidad era 0,1 KB y la carga diferida de las sugerencias (para los comentarios) suma su entrada al manifiesto de todas las rutas; con 240 queda lugar para lo que resta de la fase 1. Lo subió el PO a 241 el 2026-11-07 con `community-create`: los toasts (`sonner`) se cargan con el primero, pero montarlos con `createRoot` hace que Turbopack parta el chunk de React (+0,4 KB en todas las rutas, medido contra la base) y el perfil, que estaba en 239,7, pasó a 240,1. Lo subió el PO a 242 el 2026-12-07 con `specs/search`: el buscador viaja en todas las páginas (lo mínimo: un botón que carga el panel al primer uso) y dejaba al perfil en 241,2 y al grupo en 241,0. Lo subió el PO a 243 el 2026-12-07 con `specs/profile-menu`: el menú del perfil dejaba al perfil en 242,3 y al grupo en 242,1. Lo subió el PO a 244 el 2026-12-22 con `specs/header-actions`: el "⋯" de la cabecera, ya diferido y en el módulo de la membresía, dejaba al perfil 0,05 KB arriba. El mismo día pasó a 205 al dejar de contar el polyfill `noModule` (PO, 2026-12-22). Lo subió Juan a 206 el 2026-12-27 con `specs/investor-quiz` QZ-22: el banner de Season Tokens en la columna del cuestionario dejaba a `/quiz` en 205,0 KB, sin margen; queda pendiente que lo confirme el PO. Lo subió Juan a 207 el 2026-12-29 con `specs/direct-messages`: el ícono de mensajes, en todas las páginas, dejaba a un grupo en 205,98 KB, y el botón "Mensaje" del perfil no entraba; también queda pendiente que lo confirme el PO. Queda pendiente alivianar el perfil, la ruta más pesada.
  - Superarlo requiere justificación en el PR. Para encontrar qué pesa, `@next/bundle-analyzer`.
  - Lo que no hace falta al cargar (modales, paneles, SDKs opcionales) se carga diferido con `next/dynamic` o `import()`.

## Estático vs dinámico

- Usar generación estática (SSG / ISR con `revalidate`) para todo lo que no requiera interactividad: HTML servido desde CDN, óptimo para SEO.
- Usar renderizado dinámico solo cuando hay estado de servidor complejo o autenticación.
- Si una página dinámica puede convertirse a estática sin perder funcionalidad, debe convertirse.

## GEO (Generative Engine Optimization)

Para visibilidad en buscadores y LLMs:

- Contenido bien estructurado con jerarquía clara (H1 único, H2-H6 sin saltos de nivel).
- FAQ schemas en páginas con preguntas frecuentes.
- Datos estructurados Schema.org en todo el catálogo.
- Texto descriptivo claro y `alt text` adecuado en imágenes.
- URLs amigables y descriptivas (no IDs).
- Lenguaje natural, evitando jerga interna.

## Herramientas

| Herramienta                      | Uso                         |
| -------------------------------- | --------------------------- |
| Crawler (ej. Screaming Frog)     | Auditoría técnica completa  |
| Search Console / Webmaster tools | Monitoreo de indexación     |
| Lighthouse CI                    | Validación en pipeline      |
| Pa11y                            | Accesibilidad (impacta SEO) |
| Ahrefs / Semrush                 | Backlinks y rankings        |
