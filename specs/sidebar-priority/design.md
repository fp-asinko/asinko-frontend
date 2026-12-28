# La columna izquierda reparte su alto con prioridad para los grupos — Design

## 1. Sugeridos vacío (SP-01, SP-02)

`InterestsSections` (servidor) decide con los datos: si `suggested.ok` y la lista está vacía, no dibuja la línea ni la sección, con o sin sesión. Con error, la dibuja como hoy (con su `EmptyState` de error).

Con sesión, el contenedor de abajo (`md:flex-1 md:justify-end`) sigue estando, sin contenido y sin su `min-h-30.25`: es el espacio que sobra, el que mide el reparto (§ 3).

## 2. Por qué JavaScript

Los escalones de CSS (`column-short|mid|tall`) preguntan solo por el alto de la columna. No saben cuántos grupos tiene cada cuenta (con 2, el lugar de los demás debería pasar a personas), ni si hay sugerencias, ni si cada lista tiene "more". Repartir con prioridad necesita medir. Ya hay dos piezas que miden en la columna (`FitList` en Sugeridos y `MoreToggle`); esta es la tercera.

## 3. `ColumnFit` (molécula cliente) y `fitCounts` (función pura)

**`fitCounts`** (`src/lib/column-fit.ts`, sin DOM, con su test):

```ts
type FitInput = { total: number; min: number; max: number; row: number; gap: number }
fitCounts(lists: FitInput[], room: number, moreRow: number): number[]
```

- Arranca cada lista en `min(min, total)`.
- El costo de mostrar `c` ítems es `c × row + (c − 1) × gap`, más `moreRow` si `c < total` (la fila de "more").
- Con lo que sobra (`room` menos el costo de los mínimos), recorre las listas **en orden** y suma de a un ítem mientras el costo extra entre y no llegue al tope. Cuando una lista ya no puede sumar, pasa a la siguiente con lo que queda (SP-03). Mostrar el último ítem quita la fila de "more", así que puede costar menos que los anteriores.
- Si ni los mínimos entran, devuelve los mínimos: la columna hace scroll (SF-04).

**`ColumnFit`** (`src/components/molecules/column-fit.tsx`, `'use client'`, no conoce el negocio; _al implementar,_ la medición vive en `watch-column.ts` y se carga diferida, § 5): no dibuja nada visible. Lo pone `InterestsSections` dentro de la columna, después de las listas.

- Las listas se marcan con `data-fit-list`, `data-fit-min` y `data-fit-max`. El orden de prioridad es el orden en la página (Grupos, Personas, Activos, SF-01).
- **Lo que mide:** la columna es el contenedor de tamaño (`[container-type:size]`). El lugar para las listas es lo que ocupan hoy (ítems visibles + filas de "more") más lo que sobra: el alto del contenedor de abajo menos su `min-height` o, si la columna ya hace scroll, menos lo que se pasa. El alto de una fila y el `gap`, del primer ítem de cada lista; la fila de "more" (28 px), de una que se vea, o 28.
- **Lo que hace:** pone `data-cut` a los ítems desde el número que le tocó a cada lista y `data-fitted` a la lista. La lista los esconde con `[&>li[data-cut]]:hidden`; "more" abierto los vuelve a mostrar (`group-has-data-[more=open]/section:[&>li]:flex!`, como hoy). `MoreToggle` ya mira `display: none`, así que no cambia.
- **Cuándo recalcula** (SP-06): `ResizeObserver` sobre la columna y las listas (zoom, ventana, "more" que aparece) y `MutationObserver` sobre los hijos de cada lista (unirte o salir, favoritos que reordenan). Si hay un "more" abierto (`[data-more=open]`), no toca nada. Recalcular con el mismo resultado no cambia el DOM, así que no hay bucle.
- **Teléfono** (SP-07): si la columna no es contenedor de tamaño (el panel lateral), cada lista hasta su tope (`data-fit-max`). _Al implementar:_ marca con `data-cut` lo que pasa el tope (en vez de quitar las marcas) porque "more" aparece por las marcas (§ 5). Los topes de CSS (`[&>li:nth-child(n+11)]:hidden` y equivalentes) siguen para antes de que cargue.

## 4. CSS antes del JavaScript (SP-08)

- Los escalones de `sidebar-fill` § 3 quedan, pero solo mientras la lista no tiene `data-fitted` (`not-data-fitted:column-short:[&>li:nth-child(n+4)]:hidden`, etc.). Como son conservadores, el HTML del servidor nunca muestra más de lo que entra, y al hidratar solo se suman ítems.
- Los topes pasan a 10 / 6 / 8 (`nth-child(n+11)`, `(n+7)`, `(n+9)`) y valen siempre.
- Escalones nuevos para el tope de 10 grupos: no hacen falta, el escalón más alto sigue mostrando 6 hasta que mide el JavaScript.

## 5. Presupuesto de JS (SP-10)

_Resultado (2026-12-28, medido en macOS con `performance.spec.ts`):_

| Paso                                                       | `/quiz`   | Un grupo  |
| ---------------------------------------------------------- | --------- | --------- |
| `develop`                                                  | 205,8     | 204,6     |
| `ColumnFit` en la primera carga, con `FitList` adentro     | 206,3     | 205,1     |
| + "more" por CSS (`MoreToggle` ya no mide)                 | 206,2     | 204,9     |
| + la medición diferida (`watch-column.ts`, con `import()`) | **205,6** | **204,4** |

- **`FitList` se borró:** `watchColumn` recorta también la lista `data-fit-wrap` (Sugeridos).
- **"more" aparece por CSS:** el contenedor del botón es `hidden [ul:has(>li[data-cut])+&]:flex`. `MoreToggle` ya no mide; siempre dibuja el botón y su contenedor decide si se ve. En el teléfono, `watchColumn` marca con `data-cut` lo que pasa el tope, así "more" también aparece ahí (SP-07).
- **La medición se carga después de la página:** `ColumnFit` es un stub que hace `import('./watch-column')` al montar. Hasta que llega, valen los escalones de CSS (SP-08) y el recorte de `flex-wrap` de Sugeridos (nunca un ítem a medias; un ítem recortado puede tomar el foco en ese instante, como antes de hidratar).

Plan original:

`ColumnFit` viaja en todas las rutas (la columna está en el layout). Se estima entre 0,4 y 0,7 KB gzip. Márgenes de hoy (`seo.md`): 0,2 KB en `/quiz` y 1,4 KB en un grupo. Lo más probable es que `/quiz` pase el tope de 206.

- Primero se intenta compensar: `FitList` y `ColumnFit` comparten casi todo (observar la columna, marcar ítems); si `ColumnFit` también recorta Sugeridos (último en la prioridad, solo ítems enteros), `FitList` se borra.
- Si igual no entra, se para antes del merge y se decide con el PO: subir el tope o alivianar otra cosa. No se sube el tope sin esa decisión.

## 6. Tests

- **Unitarios:** `column-fit.test.ts` (`fitCounts`: mínimos, prioridad de grupos, una lista corta que cede su lugar, la fila de "more" que se va con el último ítem, topes, sin lugar ni para los mínimos). `watch-column.test.tsx` con jsdom: sin contenedor de tamaño marca lo que pasa el tope, y el recorte de Sugeridos (los tests de `FitList`). `column-fit.test.tsx`: no dibuja nada y carga la medición. `interests-sections.test.tsx`: Sugeridos vacío no se dibuja (con y sin sesión); con error, sí.
- **E2E** (`e2e/sidebar-priority.spec.ts`, desktop, `API_MOCKS=true`): el demo tiene 3 grupos, así que para ver la prioridad ~~se suman grupos al usuario demo en los fixtures (al menos 11) o el test crea los suyos~~ el test copia filas de Grupos en la página (_al implementar:_ sumar membresías al demo movía decenas de tests; copiar filas además prueba que reparte de nuevo cuando cambia una lista). Con una ventana alta, hay más de 6 grupos y nunca más de 10, y no hay scroll ni ítems a medias; al bajar la ventana, los grupos son los últimos en achicarse (personas y activos llegan antes a su mínimo); sin sugerencias (cookie o fixture del mock), no hay título "Suggested". `sidebar-fill.spec.ts` y `sidebar-more.spec.ts` se ajustan a los números nuevos. Axe en claro y oscuro; `performance.spec.ts`.

_Nota (`specs/sidebar-sections`, 2026-12-28):_ la prioridad pasa a leerse de `data-fit-priority` (Moderación, Grupos, Recientes, Personas, Activos); sin él, el orden de la página.
