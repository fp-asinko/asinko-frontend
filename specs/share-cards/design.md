# Tarjetas para compartir — Design

> Sigue `specs/share-preview/design.md`: `opengraph-image.tsx` por segmento con `ImageResponse` de `next/og`, la fuente Figtree en TTF, los colores copiados del tema claro (`src/lib/share-image/colors.ts`, con su test) y `shareImage()` para que cada página nombre su imagen. Sin dependencias nuevas. Antes de escribir código se relee la guía de `opengraph-image` en `node_modules/next/dist/docs/`.

## 1. Archivos

| Qué                                                                                                 | Dónde                                                                                                                                   |
| --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Piezas comunes de las tarjetas (marco, logo, avatar con iniciales, banner, fila de números, barras) | `src/components/organisms/share-image/parts.tsx` (§ 8)                                                                                  |
| Imágenes de usuarios para la tarjeta (SC-04)                                                        | `src/lib/share-image/remote-image.ts` (`server-only`)                                                                                   |
| Post y encuesta (SC-08 a SC-11)                                                                     | `src/features/feed/components/share-card.tsx` (se amplía) y `poll-share-card.tsx`                                                       |
| Tesis (SC-12, SC-13)                                                                                | `src/features/feed/components/thesis-share-card.tsx`                                                                                    |
| Perfil (SC-14 a SC-16)                                                                              | `src/features/communities/components/profile-share-card.tsx`                                                                            |
| Grupo y activo (SC-17, SC-18)                                                                       | `src/features/communities/components/community-share-card.tsx`                                                                          |
| Rutas de imagen                                                                                     | `src/app/[locale]/user/[username]/opengraph-image.tsx`, `hub/[slug]/…`, `asset/[symbol]/…`; las de post, encuesta y tesis se actualizan |
| Reddit (SC-19)                                                                                      | `src/components/molecules/share-button/share-targets.ts` y su marca en `brand-marks` de la ventana                                      |

Cada tarjeta recibe un DTO mínimo ya traducido y cortado (sin red ni hooks), igual que `ShareCard`: así se testea con Vitest. Las rutas leen los datos con las mismas funciones que su página (`getPost`, `getThesis`, `getProfile`, `getCommunity`, `getAsset`), sin sesión de bot.

## 2. Diseño de cada tarjeta

Marco común: fondo `background`, margen de 64/72 px, el logo arriba a la izquierda y la línea inferior de 12 px de hoy. Tipos: título 56–60 px 700, cuerpo 30 px 400 en `muted-foreground`, datos 26 px.

- **Post de texto:** comunidad arriba, título (hasta 3 líneas), cuerpo (hasta 2 líneas, menos si el título ocupa 3), pie con autor · votos · comentarios.
- **Post con imagen:** dos columnas. A la izquierda lo de un post de texto, sin cuerpo; a la derecha la imagen, 420 × 630 a sangre, `object-fit: cover`.
- **Pensamiento:** su texto a 52 px, hasta 5 líneas.
- **Encuesta:** pregunta (2 líneas) y hasta 3 opciones como cajas `surface` con el relleno del porcentaje (`primary` al 10 %), la ganadora en negrita, como en la app.
- **Tesis:** claim (2 líneas) y el ticket: dos talones `surface` con borde, tres celdas arriba (activo, convicción con 4 barras `level-*`, objetivo en `bullish`/`bearish` con ↑/↓) y abajo el plazo o el resultado. Al pie, autor y precisión.
- **Perfil:** banner arriba (220 px, imagen o degradé de identidad), foto redonda de 140 px montada sobre el borde, nombre (con el punto de founder), @usuario y titular. Abajo, tres números grandes con su rótulo.
- **Grupo / activo:** banner y avatar cuadrado redondeado como el perfil; handle, nombre, descripción (2 líneas) y miembros. Un activo suma precio y variación (`bullish`/`bearish` con flecha).

Los colores nuevos que use (`surface`, `border`, `bullish`, `bearish`, `level-1…4`, `brand-dot`) se suman a `colors.ts` y a su test contra `globals.css`.

## 3. Imágenes de usuarios (SC-04)

`loadShareImage(url)`:

1. `allowedImageUrl(url)` (de `src/lib/images.ts`): solo `REMOTE_IMAGE_HOSTS` y su ruta pública. Otra URL, `null`.
2. `fetch` con 3 s de tiempo y corte a 5 MB (leyendo el cuerpo por partes).
3. Solo los formatos que dibuja `ImageResponse` (PNG y JPEG; se verifica al implementar si dibuja WebP y GIF). Otro formato, `null`.
4. Devuelve un `data:` URI. Cualquier fallo devuelve `null` y la tarjeta usa iniciales o degradé, sin reportar (§ 8).

Las imágenes se piden en paralelo con la fuente.

## 4. Metadata (SC-02, SC-07)

- Cada página nombra su imagen con `shareImage()`: `profileImagePath`, `communityImagePath`, `assetImagePath` en `share-metadata.ts`, junto a las de hoy.
- `og:description`: post, su comienzo (como hoy); tesis, su apuesta y plazo; perfil, "72 % de precisión · 18 tesis · @maria" seguido del titular o la bio; grupo y activo, su descripción y sus miembros.
- `theme-color` en el color de la marca, solo para el bot de Discord (§ 8).
- Perfil privado, borrado o inexistente: la imagen de la marca.

## 5. Menú de compartir (SC-19, SC-20)

- `SHARE_TARGETS` pasa a `['x', 'reddit', 'whatsapp', 'telegram', 'email']`; Reddit: `https://www.reddit.com/submit?url={url}&title={title}`.
- Su marca va en el archivo de marcas de la ventana diferida (no en `brand-marks.tsx`, que viaja en todas las páginas: `seo.md`).

## 6. Rendimiento

- Las rutas son dinámicas (`force-dynamic`, como las de hoy) y responden con `Cache-Control` de 1 hora (`s-maxage=3600, stale-while-revalidate=86400`): los bots piden la imagen varias veces y cambia poco.
- Presupuesto de JS: sin cambios en el navegador (SC-06); se mide igual, por los helpers que suma Turbopack con cada ruta de `next/og`.

## 7. Tests

- **Unitarios:** cada tarjeta con sus casos (con y sin imagen, título largo, tesis abierta y cerrada, perfil sin tesis, activo con y sin precio, encuesta sin votos); `loadShareImage` con host no permitido, tiempo agotado, demasiado grande y formato no soportado; `shareTargetUrl('reddit')`; colores nuevos contra `globals.css`.
- **E2E** (`e2e/share-cards.spec.ts`): el `<head>` de perfil, grupo y activo trae su propia `og:image`, `og:image:alt`, `og:description`; `theme-color` solo para el bot de Discord; cada imagen responde `200 image/png` de 1200 × 630; un perfil privado y uno inexistente dan la de la marca; la ventana de compartir tiene Reddit con su link; presupuesto de JS.
- Una revisión visual de cada tarjeta, con capturas en el PR.

## 8. Ajustes al implementar (2026-12-29)

- **Las piezas comunes van en `src/components/organisms/share-image/parts.tsx`**, no en `src/lib/`: son componentes sin negocio que usan `feed` y `communities`, y los features no se importan entre sí (`structure.md`). El logo sigue llegando por props (`LOGO_SRC` vive en `app/[locale]/_share/`).
- **`theme-color` solo para el bot de Discord** (`generateViewport` del layout, `isDiscordBot`): Safari y Chrome de Android tiñen sus barras con ese color, y con el azul de la marca para todos la barra del navegador se veía azul. La página ya es dinámica por la CSP: leer el `user-agent` no cambia nada.
- **Una imagen que no llega no se reporta a Sentry:** un storage lento solo le cuesta la foto a la tarjeta, y por imagen sería ruido. `loadShareImage` mira los primeros bytes (nunca el `Content-Type`) y acepta PNG, JPEG, GIF y WebP (lo que dibuja `ImageResponse`; AVIF no). Un SVG solo si es un archivo del sitio (`public/`, las imágenes de los mocks), nunca de un usuario.
- **Perfil, grupo y activo no leen datos en `generateImageMetadata`:** en un segmento con `page.tsx`, Next la trata como `generateStaticParams` y no deja leer las cookies de la sesión. Su `alt` lo pone la página con `shareImage()`.
- **`ImageResponse` lee cada estilo como texto:** una clave con `undefined` (un borde condicional) rompe la imagen entera. Las condicionales se esparcen (`...(ring ? { border } : {})`); lo cubre un test de `parts`.
- **El color de un activo** sale del slug de su comunidad, como su página; sin comunidad, de su símbolo.
- **La encuesta** muestra las tres opciones con más votos y marca la que gana solo si no hay empate; las demás se cuentan ("1 opción más").
