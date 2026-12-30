# Carrusel de banners de la columna derecha — Requirements

> **Estado:** aprobado por Juan el 2026-12-30.
> **Fuente:** Juan (2026-12-30), con una captura del banner de Season Tokens: "agregar en esta parte de los banner más banners que vayan pasando como en carrusel con efecto pulso; habría que agregar duels, live streams". Respuestas del mismo día:
>
> - Títulos: los borradores propuestos (en inglés primero).
> - ~~"Efecto pulso": al cambiar, el banner entra con un fundido y un pulso suave; se pausa con el mouse encima o el foco adentro; puntitos para elegir; con "reducir movimiento" no pasa solo.~~ **Corrección del mismo día:** "carrusel" era por el movimiento, no un carrusel de verdad: **sin puntitos ni botones**. Deslizar + pulso. Se frena con el hover.
> - Duels y Live, con su ilustración en el mismo azul del hexágono de Tokens: amplía esa excepción del design system.
> - Donde hoy está el banner de Tokens: la columna derecha del Home y la del cuestionario.

## Objetivo

Anunciar lo que viene en Asinko (Tokens, Duels y Live) en el mismo lugar, sin sumar alto a la columna derecha.

## Criterios de aceptación

### Los banners

- [x] **PC-01** Tres banners con la forma del de Tokens (`specs/season-tokens-banner`: tarjeta clara `bg-surface` con borde, ícono y rótulo en mayúsculas, la píldora "Coming soon" y el título), cada uno con su ilustración azul cortada por la esquina. Un poco más grandes que el de Tokens de antes (Juan, 2026-12-30): 16 px de relleno y la ilustración de 80 px:
  - **Tokens:** el de hoy, sin cambios (sin texto ni botón, ST-17).
  - **Duels** ("Duels" / "Duelos" / "Duelos"): "Call it. Beat them." Ilustración: dos espadas cruzadas sobre un rombo azul.
  - **Live** ("Live" / "En vivo" / "Ao vivo"): "Markets move. Talk it through, live." Ilustración: un círculo azul con las ondas de una señal.
- [x] **PC-02** Son anuncios: no llevan a ninguna página ni piden nada (Duels es de la fase 4, que necesita validación legal; Live, de la fase 3, `docs/product/overview.md`). Nunca un saldo ni un precio.
- [x] **PC-03** Textos en en, es y pt. Los títulos de Duels y Live en es y pt son una propuesta a confirmar por el PO (`TODO(i18n)`, `i18n.md`): es "Haz tu predicción. Gánales." y "El mercado se mueve. Coméntalo en vivo."; pt "Faça sua previsão. Vença." y "O mercado se mexe. Comente ao vivo."

### El carrusel

- [x] **PC-04** Se ve un banner por vez, en el orden Tokens, Duels, Live, y pasa solo al siguiente cada 6 s (después del último, el primero).
- [x] **PC-05** **Movimiento de carrusel con pulso:** el que se va sale hacia la izquierda (150 ms) y el que llega entra desde la derecha y, al llegar, late una vez (crece a 1,02 y vuelve), en 400 ms con `--ease-out`: más que los 300 ms del design system, a pedido de Juan (el pulso va después del deslizamiento, y no responde a un toque). El alto no cambia al pasar (el del más alto): sin saltos en la columna (CLS).
- [x] **PC-06** **Sin controles:** ni puntitos ni botones (Juan, 2026-12-30). ~~Puntitos y pausa.~~ Queda fuera lo que pide WCAG 2.2.2 (un control para detener lo que se mueve solo más de 5 s): se frena con el mouse y el foco (PC-07) y no se mueve con "reducir movimiento" (PC-08). Decisión de Juan, a revisar con el PO.
- [x] **PC-07** Se frena mientras el mouse está encima o el foco está adentro, y sigue al salir.
- [x] **PC-08** Con `prefers-reduced-motion: reduce` no se mueve: queda Tokens.
- [x] **PC-09** Una región "Announcements" con `aria-roledescription="carousel"`; cada banner, un grupo "slide"; los que no se ven, fuera del lector de pantalla y del Tab (`inert`). El cambio no se anuncia. Axe sin violaciones en claro y oscuro.
- [x] **PC-10** Llega dibujado desde el servidor con Tokens visible: sin JavaScript se ve Tokens y nada más.

### Dónde

- [x] **PC-11** En el lugar del banner de Tokens: la columna derecha del Home y la portada del cuestionario (`specs/investor-quiz` QZ-22).

### Calidad

- [x] **PC-12** Presupuesto de JS (`seo.md`, `/quiz` es la ruta más ajustada): solo viaja el carrusel (los banners son de servidor, sus textos le llegan por props). Se mide; si alguna ruta pasa el tope, se para y se decide con el PO.

## Fuera de alcance

- Las páginas de Duels y Live, y anotarse para su lanzamiento (como "Notify me" de Tokens).
- Banners que maneje un CMS o el backend.
- Deslizar con el dedo (la columna derecha no existe en el teléfono).
