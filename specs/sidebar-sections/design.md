# Columna izquierda: Recientes, Moderación y secciones que se recuerdan — Design

## 1. Por qué Recientes necesita una pieza cliente

La columna vive en `app/[locale]/layout.tsx`. En el App Router, **un layout no se vuelve a dibujar al navegar** dentro del sitio: lo que el servidor dibuja desde la cookie queda viejo hasta recargar. `router.refresh()` volvería a dibujar toda la página (el doble de pedidos al backend por visita), así que no se usa. La solución:

- **Primera carga:** `InterestsSidebar` lee la cookie y dibuja Recientes en el servidor (SS-03, sin saltos).
- **Al navegar:** la página de grupo o activo registra la visita en la cookie y avisa con un evento del navegador (`asinko:recent`). Recientes escucha ese aviso, carga **diferido** el componente que dibuja la lista y la reemplaza leyendo la cookie. Todo lo que necesita está en la cookie: cero pedidos.

## 2. La cookie de Recientes (SS-01 a SS-05)

- Nombre `asinko-recent`, `SameSite=Lax`, `Secure` en https, 180 días, `path=/`. No es `HttpOnly`: la escribe el navegador. No es un secreto (son páginas públicas que visitaste), igual que "Visto recientemente" en `localStorage`.
- Valor (JSON, `encodeURIComponent`): `{ owner, items: [{ kind: 'group' | 'asset', key, handle, name, avatarUrl, colorKey }] }`, hasta 5. `key` es el slug de un grupo o el símbolo de un activo. **El link no se guarda:** se arma con `key` y `kind` (`/hub/{key}`, `/asset/{key}`), y así una cookie modificada no puede llevar a otro lado.
- `owner` es el id de quien mira (como `specs/recently-viewed` RV-10). Si no coincide con la sesión, la lista se toma como vacía y la próxima visita la reemplaza (SS-04).
- `src/lib/recent-places.ts` (sin `server-only`: lo usan el servidor y el cliente): ~~el esquema zod~~ la validación (`key` con el formato de slug o símbolo, textos con largo máximo), `readRecent(raw, owner)` y `addRecent(raw, owner, item)` (sube al primero, quita repetidos, corta en 5). Una cookie que no valida es una lista vacía, sin error; un ítem que no valida se descarta.
  - _Al implementar:_ **sin zod**, validada a mano. El navegador también la lee y la escribe, y zod pesa ~90 KB ahí (`seo.md`).
  - _Al implementar:_ la foto pasa por `allowedImageUrl` (`src/lib/images.ts`): una de otro host queda como avatar sin foto, porque `next/image` rompería la página.
  - El evento vive en su propio módulo (`src/lib/recent-event.ts`): lo que escucha viaja en todas las rutas y no necesita el resto.
- **Registrar** (SS-02): `RecordPlace` (cliente, `features/interests/components/record-place.tsx`, no dibuja nada), en las páginas de grupo y de activo, con los datos que la página ya tiene. Escribe la cookie y dispara `asinko:recent`. Viaja solo en esas dos rutas. Si la página termina en 404, no se monta.

## 3. Recientes en la columna

- `RecentSection` (`SidebarSection` con `key="recent"`), primera de la columna. Su lista es `RecentList`, del servidor, con `data-fit-list` (mín. 1, máx. 5).
- `RecentLive` (cliente, mínimo, en todas las rutas): envuelve la lista del servidor. Al primer `asinko:recent` hace `import('./recent-list-live')`, que lee la cookie y dibuja la lista nueva con las mismas filas (`UserAvatar`, link a la página). Después de la primera vez, cada aviso solo vuelve a leer la cookie.
- Si Recientes estaba vacía (no se dibujaba) y llega el primer aviso, la sección aparece: `RecentLive` está siempre, y la sección se esconde con CSS mientras su lista no tiene ítems (`has-[li]:`), así el servidor y el cliente dibujan lo mismo.
- `watchColumn` ya reparte de nuevo cuando cambia una lista (`MutationObserver`).

## 4. Moderación (SS-06, SS-07)

- `getInterests` ya trae `isModerator` en cada grupo. `InterestsSections` los separa: `moderated = groups.filter(isModerator)`, `groups = groups.filter(!isModerator)`. Sin datos nuevos.
- `ModerationSection` es otra `SidebarSection` con `GroupList` (estrella, MOD y "more" iguales). Solo si `moderated.length > 0`. "Crear grupo" sigue en el encabezado de Grupos.

## 5. Secciones que se recuerdan (SS-08, SS-09)

- Cookie `asinko-sidebar-closed`: las claves de las secciones plegadas, separadas por puntos (`recent.groups`: una cookie acepta el punto tal cual, sin codificar, y eso ahorra el `decodeURIComponent` en el cliente, SS-13), validadas con el formato de una clave (`[a-z-]`, hasta 12). Sin `HttpOnly` (la escribe el navegador), sin `secure` ni `samesite` (no tiene nada privado; Lax es el default de los navegadores), 1 año.
- `SidebarSection` recibe `id` (la clave) y `defaultOpen` desde el servidor (`InterestsSidebar` lee la cookie con `cookies()`; la página ya es dinámica por la CSP).
- `RememberedCollapsible` (molécula cliente en `components/molecules`, sin negocio): el `Collapsible` de shadcn con `onOpenChange`, que agrega o quita su clave de la cookie. Reemplaza al `Collapsible` de `SidebarSection`. Mínimo: es lo único nuevo en todas las rutas junto con `RecentLive`.
- El panel del teléfono usa los mismos componentes y la misma cookie.

## 6. Reparto del alto (SS-10, SS-11)

- `watchColumn` usa el orden de la página como prioridad (`specs/sidebar-priority` § 3). Pasa a leer `data-fit-priority` (número; sin él, el orden de la página): Moderación 1, Grupos 2, Recientes 3, Personas 4, Activos 5. `fitCounts` no cambia: recibe las listas ordenadas por prioridad.
- Mínimos y topes en `data-fit-min` / `data-fit-max` de cada lista, y topes en CSS (`nth-child`) para antes de que cargue la medición.
- Los escalones de CSS de antes de la medición (`not-data-fitted:column-*`) muestran el mínimo de Recientes y Moderación: nunca más de lo que entra.
- _Medido (2026-12-28):_ con el demo (modera 1 grupo, 2 grupos más), la columna necesita ~744 px: a 800 px de ventana hace scroll por 15 px. Juan aceptó el scroll (SS-11).
- _Al implementar:_ la lista de Sugeridos pasa de `min-h-13` a `min-h-14` (una fila entera): cuando la columna se pasaba por pocos píxeles, la lista se achicaba por debajo de su fila y la cortaba, en vez de hacer scroll.
- _Revisión (ui-reviewer, 2026-12-28):_ Recientes plegada desaparecía para siempre: Base UI desmonta el panel cerrado y la regla que la esconde sin filas (`has-[[data-fit-list]>li]`) dejaba de ver la lista. Su panel va con `keepMounted` (prop de `SidebarSection`, solo en Recientes).
- _Al implementar:_ plegar o desplegar solo cambia atributos, sin cambiar el alto de la columna: `watchColumn` vuelve a repartir al terminar la transición de alto de un panel (`transitionend` con `height`). Sin eso, Recientes desplegada mostraba una sola fila.
- **Mínimo de la columna (estimado antes de implementar):** hoy ~668 px; Recientes con 1 fila suma ~110 (título, fila, "more", separación) y Moderación otro tanto solo para quien modera. Una ventana de 800 px (columna de 739) quedaría justo sin scroll para quien no modera, y con scroll para quien modera (~888). Se mide y se lleva a Juan (SS-11). Plegar secciones lo alivia (SS-09).

## 7. Textos

`interests.recent` ("Recent" / "Recientes" / "Recentes") e `interests.moderation` ("Moderation" / "Moderación" / "Moderação"). `interests` pasa a `CLIENT_NAMESPACES` si la lista diferida lo necesita (lo verifica su test).

## 8. Tests

- **Unitarios:** `recent-places.test.ts` (esquema, cookie inválida o de otra cuenta = vacía, `addRecent` sube y corta en 5, el link se arma desde `kind` y `key`); `record-place.test.tsx` (escribe y avisa); `recent-live.test.tsx` (con el aviso, dibuja la lista de la cookie); `remembered-collapsible.test.tsx` (plegar escribe la clave, desplegar la quita); `interests-sections.test.tsx` (orden de las secciones, moderados fuera de Grupos, sin Moderación si no moderás, sin Recientes vacía, `defaultOpen` desde la cookie); `watch-column.test.tsx` (`data-fit-priority` y el reparto al terminar de plegar); `recent-list.test.tsx` (filas, links armados desde la clave, topes de CSS).
- **E2E** (`e2e/sidebar-sections.spec.ts`, mocks): visitar un grupo y un activo, volver al Home **navegando** y verlos en Recientes en ese orden; recargar y siguen (servidor); plegar Grupos, recargar y sigue plegado (desktop y panel del teléfono); con el demo (modera `#trading-on-chain`), Moderación arriba de Grupos y el grupo no se repite; una cookie inválida no rompe nada; axe en claro y oscuro; el mínimo medido (SS-11); `performance.spec.ts`.
