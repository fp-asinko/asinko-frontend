# La columna izquierda reparte su alto con prioridad para los grupos — Requirements

> **Estado:** aprobado por Juan el 2026-12-28 ("dale"); implementado el mismo día.
> **Fuente:** pedido de Juan (2026-12-28): "si no hay suggested, debería no mostrarse, y mostrar más cantidad de grupos, users y assets, pero siempre dándole más prioridad a la cantidad de grupos". Respuestas del mismo día:
>
> - Sugeridos se esconde solo si la lista llega **vacía**. Si falla, sigue mostrando su error, como toda sección secundaria (`engineering-principles.md § Manejo de errores`).
> - El alto que sobra se reparte en orden: **primero grupos** hasta su tope, después personas, después activos.
> - Topes nuevos: **10 grupos, 6 personas y 8 activos** (antes 6 / 5 / 8).
>
> Revisa `specs/sidebar-fill` SF-02 y SF-03. El resto de ese spec (orden, scroll bajo el mínimo, lo escondido fuera del teclado) y `specs/sidebar-more` siguen igual.

## Objetivo

Que la columna use el alto que tiene para mostrar más de lo tuyo, con los grupos primero, y que no quede el título de Sugeridos solo cuando no hay sugerencias.

## Criterios de aceptación

### Sugeridos

- [x] **SP-01** Con sesión, si las sugerencias llegan vacías, no se muestran ni la sección Sugeridos ni la línea que la separa. Su espacio pasa a las listas (SP-03).
- [x] **SP-02** Sin sesión, igual: sin sugerencias, la columna muestra solo la invitación (sin la línea ni el título). Si las sugerencias fallan, con o sin sesión, se sigue viendo el error de la sección.

### Reparto del alto

- [x] **SP-03** En la columna de desktop, Grupos, Personas y Activos muestran primero sus mínimos (3 / 3 / 3, o los que haya). El alto que sobra se reparte **en orden de prioridad**: se agregan grupos hasta el tope (10) o hasta que no entre uno más; después personas (hasta 6); después activos (hasta 8). Si un grupo ya no entra pero una persona o un activo sí (filas más bajas), se usa ese lugar.
- [x] **SP-04** Con sugerencias, Sugeridos sigue siendo la última prioridad: se queda con lo que sobra, con al menos una sugerencia entera (como hoy, SF-02). Sin sugerencias, las listas pueden usar todo el alto.
- [x] **SP-05** Lo que no entra queda en "more" (`specs/sidebar-more`), que aparece solo si algo quedó afuera. Ningún ítem se ve a medias y la columna no hace scroll mientras entren los mínimos.
- [x] **SP-06** Se recalcula al cambiar el alto de la ventana o el zoom, al unirte a un grupo o salir, y al marcar un favorito (que reordena), sin recargar. Mientras una sección tiene "more" abierto, las demás no cambian.
- [x] **SP-07** En el panel lateral del teléfono no hay reparto por alto (hace scroll, como hoy): cada lista muestra hasta su tope y el resto queda en "more".

### Calidad

- [x] **SP-08** Antes de que cargue el JavaScript, la columna se ve como hoy (escalones por alto de `specs/sidebar-fill` § 3, nunca más de lo que entra); al cargar, solo puede sumar ítems, sin cortar ninguno.
- [x] **SP-09** Lo escondido no se lee ni se alcanza con Tab (`display: none`, SF-06). Axe sin violaciones en claro y oscuro. Sin textos nuevos.
- [x] **SP-11** **Cambio de Juan (2026-12-30), "aparece medio lageado":** al plegar o desplegar una sección, el reparto acompaña el movimiento cuadro a cuadro, no recién cuando termina: las filas que entran en el lugar que se libera (en Sugeridos y en las demás listas) aparecen a medida que hay lugar, con un fundido de 200 ms, y las que ya no entran se van a medida que se ocupa. Sin fundido con `prefers-reduced-motion`.
- [x] **SP-10** Presupuesto de JS (`seo.md`): se mide en todas las rutas. Hoy `/quiz` tiene 0,2 KB de margen y este cambio suma código cliente en todas las páginas: si lo pasa, se para y se decide con el PO (ver design § 5). _Medido (2026-12-28): `/quiz` 205,6 KB (antes 205,8), un grupo 204,4 (antes 204,6). Sin subir el tope._

## Fuera de alcance

- Cambiar el orden de las secciones o los mínimos (3 / 3 / 3).
- Recordar qué secciones quedaron desplegadas.
- La columna derecha.
