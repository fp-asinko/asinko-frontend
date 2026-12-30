# Carrusel de banners de la columna derecha — Design

## 1. Piezas

- **`PromoCard`** (`components/organisms/promo-card/`, servidor, sin negocio): la forma del banner de Tokens. Props: `label`, `icon` (lucide), `badge`, `title`, `illustration` (el SVG de la esquina) y `children` opcional (el texto y el botón de Tokens, ST-17). `SeasonTokensBanner` pasa a usarla, con el mismo HTML de hoy salvo el margen: lo pone el carrusel.
- **`DuelsBanner`** y **`LiveBanner`** (`features/promos/components/`, servidor): `PromoCard` con sus textos (`promos.*`) y su ilustración (`SwordsIcon` y `RadioIcon` de lucide en el rótulo).
- **`BannerCarousel`** (`components/organisms/banner-carousel/`, cliente, sin negocio): recibe los banners ya dibujados (`slides: ReactNode[]`) y el nombre de la región (`label`): no suma un namespace al cliente.
- **`PromoCarousel`** (`features/promos/components/promo-carousel.tsx`, servidor): arma el carrusel con Tokens (lo recibe de la ruta: un feature no importa otro), Duels y Live, y le pasa los textos.

## 2. Comportamiento (corregido el 2026-12-30: sin controles)

- `BannerCarousel` recibe `slides` y `label`. Los banners se apilan en una misma celda de una grilla (`[grid-area:1/1]`, `*:h-full`): el alto es el del más alto, sin medir. El contenedor recorta (`overflow-hidden rounded-xl`) lo que entra y sale de costado.
- El actual: visible; los otros, `invisible`, `-translate-x-full`, `opacity-0` e `inert`, con `transition` de 150 ms: el que se va sale a la izquierda.
- El que llega: `animate-promo-in` (keyframe en `globals.css`: de `translateX(100%)` y transparente a su lugar en el 60 %, a `scale(1.02)` en el 80 % y a 1; 400 ms `--ease-out`). El primero, al cargar, no entra deslizándose.
- `setInterval` de 6 s mientras no haya hover (`pointerenter` / `pointerleave`) ni foco adentro (`focus` / `blur` con `relatedTarget`), ni `prefers-reduced-motion` (`useSyncExternalStore` con `matchMedia`; el servidor dibuja el caso común).
- Sin `aria-live`: no se anuncia el cambio.

## 3. Tokens y colores

- Las ilustraciones usan `fill-brand-dot` y `stroke-brand-dot-foreground/30`, como el hexágono. `design-system.md` amplía la excepción del azul: "el botón y las ilustraciones de los banners de la columna derecha (Tokens, Duels, Live)".
- `--animate-promo-in` junto a las demás animaciones.

## 4. Textos

`promos`: `label` ("Announcements"), `duels.label`, `duels.title`, `live.label`, `live.title`. La píldora usa `seasonTokens.badge`.

## 5. Tests

- `promo-card.test.tsx`, `banner-carousel.test.tsx` (pasa a los 6 s con timers falsos y entra deslizándose; se frena con el hover y el foco; sin botones; `inert` en los ocultos; con movimiento reducido no se mueve), `promos.test.tsx`.
- E2E `e2e/promo-carousel.spec.ts` (con `page.clock`): Tokens primero, a los 6 s Duels y a los 12 Live, sin cambiar el alto; frena con el hover; quieto con movimiento reducido; axe en claro y oscuro.
- `performance.spec.ts`.
