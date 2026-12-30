# Columna izquierda: Recursos (el pie del sitio) — Design

## 1. El pie pasa a ser una sección

- `SiteFooter` sale de `components/organisms/right-column/` a su propio organismo, `components/organisms/site-footer/` (sin negocio: links "Próximamente", copyright y versión). Deja de ser un `<footer>` con borde y relleno propios: es el contenido de la sección. Mismos mensajes (`rightColumn.footer.*` pasa a `siteFooter.*`); el título, `interests.resources`, junto a los de las demás secciones.
- `InterestsSections` la agrega como la última `SidebarSection` (`name="resources"`), **fuera** del reparto: no tiene `data-fit-list`. ~~Va dentro del bloque de abajo (`data-fit-room`)~~ _Al implementar:_ va **después** del bloque de abajo (`data-fit-room`): `watchColumn` mide el lugar libre como el alto de ese bloque menos su mínimo, y adentro contaría como libre lo que ocupa Recursos. Afuera, al abrirse achica el bloque, y `watchColumn` reparte de nuevo (RS-04). Lo dispara el `transitionend` del alto que ya existe (`specs/sidebar-sections` design § 6).
- Sin sesión, la columna de invitado (`specs/guest-sidebar`) también la termina con ella.
- `RightColumn` y `SubmitAside` dejan de dibujar el pie (RS-06). El `mt-auto` que lo empujaba abajo ya no hace falta.

## 2. Plegada por defecto (RS-03)

La cookie de `specs/sidebar-sections` guarda las secciones **plegadas**, y todas arrancan abiertas. Recursos arranca plegada, así que la cookie pasa a guardar las secciones que están **distintas de su estado inicial**:

- `RememberedCollapsible` recibe `defaultOpen` (ya lo recibe) y agrega su clave cuando `open !== defaultOpen`; la quita si vuelve al inicial. `toggleClosed(raw, key, open)` pasa a `toggleRemembered(raw, key, differs)`.
- `InterestsSections`: `section(name, initiallyOpen = true)` devuelve `defaultOpen: initiallyOpen !== remembered.includes(name)`.
- Para las secciones de hoy no cambia nada: su estado inicial es abierto, y la clave sigue significando "plegada". Para Recursos, la clave significa "abierta". Una cookie vieja sigue valiendo.

## 3. Aspecto (RS-02, RS-09 a RS-11)

- ~~Los links, como el pie de hoy: renglones de texto chico.~~ Filas como Reddit (revisión del 2026-12-28). `SiteFooter` arma tres bloques (`<ul>` cada uno) separados por la línea de la columna (`hr`, `border-border/60`, `my-2`):
  - Empresa: About (`InfoIcon`), Careers (`BriefcaseIcon`), Press (`MicIcon`).
  - Descubrir: el cuestionario (`SparklesIcon`), con `aria-current="page"` en esa página. El nombre, `siteFooter.links.quiz`. _Al implementar:_ lo arma la columna con `CommunityLink` (el link que ya marca la página actual en sus filas) y se lo pasa a `SiteFooter` (`discover`): el organismo no conoce rutas del negocio, y no hace falta una variante nueva de `NavLink`. `SiteFooter` exporta `RESOURCE_ROW` y `ResourceIcon` para que la fila sea igual a las suyas.
  - Legales: Rules, Privacy y Terms (`BookOpenTextIcon`, como Reddit usa el libro para los tres) y Accessibility (`AccessibilityIcon`).
- Cada fila: `flex min-h-10 w-full items-center gap-2.5 rounded-md px-1 type-small`, el ícono ~~de 16 px y gris secundario~~ de 20 px con trazo 2,25 (~1,9 px dibujado) y el color de su texto, como Reddit (Juan, 2026-12-28: primero más chicos y sin atenuar; después, "como Reddit, como si fuesen bold") ~~centrado en~~ al borde izquierdo de los avatares ~~en una caja de 32 (`w-8`), con el texto donde los nombres de grupos y personas~~, con el texto a 10 px del ícono y trazo 2, como Reddit (Juan, 2026-12-28: en Reddit hay menos espacio entre ícono y texto), `hover:bg-surface`. Las "Próximamente" son `ComingSoon` con la fila adentro, ~~atenuadas como todo control "Próximamente"~~ _sin atenuar_ (`opacity-100`, Juan 2026-12-28): las distingue el texto gris secundario (`text-muted-foreground`, 4,5:1 o más); el cuestionario, real, va en el color del texto; el aviso abre hacia arriba, centrado en la fila.
- Debajo, el copyright y la versión (`type-meta text-muted-foreground`, `tabular-nums` en la versión), con `px-1`.
- El aviso "Próximamente" abre hacia arriba (`placement="above"`): está al final de la columna. `ComingSoon` ya lo corre hacia adentro si lo cortaría la columna con scroll (`design-system.md`).
- La sección empieza con el separador que hoy tiene Sugeridos arriba (`hr`), sin uno nuevo: Sugeridos y Recursos quedan juntos abajo.

## 4. Presupuesto (RS-08)

- `SiteFooter` es de servidor (los íconos llegan dibujados, sin JavaScript) y `ComingSoon` y el `Link` ya viajan en todas las rutas (los avisos del pie actual y de la barra). `SidebarSection` y `RememberedCollapsible` también. Lo único que cambia en el cliente es la comparación de `RememberedCollapsible`: unos bytes. Se mide con `performance.spec.ts`.

## 5. Tests

- **Unitarios:** `site-footer.test.tsx` (se mueve: links "Próximamente", copyright, versión); `remembered-collapsible.test.tsx` y `sidebar-closed.test.ts` (una sección plegada por defecto guarda su clave al abrirse); `interests-sections.test.tsx` (Recursos última, plegada por defecto, abierta con su clave; también sin sesión); `right-column.test.tsx` (sin pie).
- _Al implementar:_ el test que hace clic en un link espera a que el panel termine de abrirse: con `force`, Playwright no espera a que el elemento esté quieto, y el clic caía en el título mientras la sección subía.
- **E2E** (`e2e/sidebar-resources.spec.ts`): plegada al llegar; abrirla muestra los links y la versión, y recargar la deja abierta; un link muestra "Próximamente"; a 800 px de tablet se ve (sin columna derecha); en el panel del teléfono; abierta, las listas ceden filas y nada queda cortado; axe en claro y oscuro. `e2e/right-column.spec.ts` deja de buscar el pie ahí.
- `docs/ai-guidelines/conventions.md` (§ Versiones) dice "el pie de la columna derecha": pasa a "Recursos, al final de la columna izquierda".

## 6. Revisión 2: el pie vuelve a la derecha (RS-12 a RS-15)

- `site-footer/` queda con dos organismos de servidor, sin negocio:
  - `ResourceRows` (`resource-rows.tsx`, antes `SiteFooter`): las filas de la empresa y, si viene, `discover` (el cuestionario), con la línea entre los dos. Exporta `RESOURCE_ROW` y `ResourceIcon`. Sin `legalPublished`, sin copyright ni versión; el `pb-4` del final de la columna se queda.
  - `SiteFooter` (`site-footer.tsx`): un `<footer>` con `border-t` y `px-3.5 py-4`, como el de antes de RS-06. Una `<ul>` `flex flex-wrap gap-x-3 gap-y-1` con los legales (`LEGAL_LINKS`) y Accessibility: `Link` si `published`, si no `ComingSoon` (`placement="above"`); cada uno `inline-flex min-h-6 items-center type-meta text-muted-foreground hover:text-foreground` (24 px, WCAG 2.5.8). Debajo, el copyright y la versión. Sin `<nav>`: la franja legal ya es la región con ese nombre (dos iguales serían un landmark repetido).
- **Dónde se dibuja:** una sola vez, en el shell. `AppShell` recibe `rightFooter` y lo pone en `StickyColumn` después de `right`, con `mt-auto` (abajo de la columna aunque las tarjetas ocupen poco, como antes). El layout se lo pasa con `legalPublication().published`: las páginas de `@right` no cambian, y los organismos no conocen `features/legal`. `RightColumn` vuelve a `pb-3.5` (el aire entre la última tarjeta y la línea).
- Mismos mensajes (`siteFooter.*`): ningún texto nuevo.
- **Presupuesto:** todo de servidor; `ComingSoon` y `Link` ya viajan en todas las rutas. Se mide igual.
- **Tests:** `resource-rows.test.tsx` (los dos bloques); `site-footer.test.tsx` (links o "Próximamente", copyright, versión, en renglones); `app-shell.test.tsx` (el pie después de la columna); `interests-sections.test.tsx` sin cambios de comportamiento; e2e: `sidebar-resources.spec.ts` busca los legales y la versión en la columna derecha y no en Recursos; `right-column.spec.ts`, el pie de vuelta.
- _RS-16:_ `py-3` y renglones sin `gap-y` (los links ya miden 24 px); el copyright y la versión en un `<p>`, la versión en un `<span>` `whitespace-nowrap` con el punto medio adelante. `siteFooter.version` pasa a `v{version}` en en/es/pt.
