# Páginas legales más fáciles de leer — Requirements

> **Spec:** `legal-pages-polish` · **Rama:** `feature/legal-pages-polish` · **Estado:** ✅ aprobado (Juan, 2027-01-01), con Q1 cerrado · Jira MVP-718 a MVP-721 (bajo MVP-674)
> **Origen:** Juan (2027-01-01), viendo `/en/terms` en el preview: traer la columna derecha del Home a las páginas legales y mejorarlas. Eligió las cuatro mejoras propuestas el mismo día.
> **Backend:** sin cambios. Los textos siguen siendo los de `specs/launch-0104`, sin tocar una palabra.

## Objetivo

Que las cinco páginas legales (`specs/launch-0104` LA-01) se lean y se recorran como el resto del sitio: con la columna derecha del Home, una cabecera clara, un índice de secciones, el paso de un documento a otro y un aviso cuando el texto no está en el idioma de la URL.

## Lo que se tomó de otras apps

- **Reddit** (sus páginas de políticas): el título, la fecha de vigencia chica debajo y los documentos hermanos a mano.
- **Stripe y GitHub** (sus términos): un índice de las secciones al principio, con un link a cada una.

## Stakeholders

- **Tech Lead:** Juan
- **Product Owner:** Fede, que confirma que las tarjetas del Home vayan también acá (cambia `specs/community-widgets` CW-02).

## User stories

- **LP-US1.** Como usuario, quiero ir directo a la sección que busco (por ejemplo, "Your rights"), para no recorrer 14 secciones.
- **LP-US2.** Como usuario, quiero pasar de los términos a la política de privacidad sin bajar hasta el pie.
- **LP-US3.** Como usuario que navega en español o portugués, quiero saber por qué el texto está en inglés.
- **LP-US4.** Como equipo, queremos que las páginas legales no sean un callejón: la columna derecha sigue mostrando Season Tokens, los banners y lo que viste.

## Criterios de aceptación

**La columna derecha**

- [ ] **LP-01** Las cinco páginas llevan la columna derecha del Home: Season Tokens y los banners (`PromoCarousel`), después "Vistos recientemente" y el pie. Es la misma del Home, no una copia: un cambio allá se ve acá.
- [ ] **LP-02** Como en el Home, solo desde el ancho en que hay tres columnas; en tablet y mobile no aparece.

**La cabecera**

- [ ] **LP-03** Arriba, el título del documento como único `h1` y, debajo, "Effective date: …" en gris chico (`type-meta text-muted-foreground`), en inglés como el texto. Un borde la separa del resto.
- [ ] **LP-04** La fecha es la misma de hoy (`LEGAL_PUBLISHED_ON`, o "Not published yet" fuera de producción). El texto de los archivos no cambia: la cabecera sale de sus dos primeras líneas.

**Pasar entre documentos**

- [ ] **LP-05** Debajo de la cabecera, una fila de píldoras con los cinco documentos en el orden del pie (Terms, Privacy, Rules, Cookies, Risk), con los nombres del pie en el idioma de la URL. La actual va rellena (`bg-primary text-primary-foreground`) y con `aria-current="page"`; las demás, píldora gris (`bg-muted`).
- [ ] **LP-06** Es un `<nav>` con nombre ("Legal documents"). En 360 px las píldoras pasan a una segunda fila, sin desplazamiento horizontal. Cada una mide 32 px o más de alto.

**El aviso de idioma**

- [ ] **LP-07** En `/es` y `/pt`, debajo de las píldoras, una línea en el idioma de la URL: "Este documento está disponible solo en inglés." / "Este documento está disponível apenas em inglês.". En `/en` no hay aviso.

**El índice**

- [ ] **LP-08** Debajo, una caja plegable "On this page" (en el idioma de la URL) con un link a cada sección del texto (los títulos `##`), en el orden del texto y con su número. Empieza cerrada.
- [ ] **LP-09** Cada título de sección tiene un `id` estable sacado de su texto (`your-rights` para "9. Your rights"), así un link a `/en/privacy#your-rights` abre en esa sección. Al llegar, el título no queda tapado por la barra superior.
- [ ] **LP-10** Los títulos del índice están en inglés, como el texto, y se lo dicen al lector de pantalla (`lang="en"`).

**Lo que no cambia**

- [ ] **LP-11** Los textos, los links entre documentos (LA-04), la metadata (LA-07), el 404 sin publicar (LA-06) y el pie: todo igual.
- [ ] **LP-12** Sin violaciones de axe en las cinco páginas, en mobile y desktop, y cada una dentro del presupuesto de JS (207 KB).

## Fuera de alcance

- Traducir los textos legales (LA-03 sigue: en inglés en todos los idiomas).
- La página de Accesibilidad, que sigue como "Próximamente".
- Un índice fijo al costado mientras se baja: la columna derecha es la del Home.
- Marcar en el índice la sección que se está leyendo.

## Dependencias

- `specs/launch-0104` (las páginas y sus textos).
- `specs/community-widgets` CW-02: hoy dice que las tarjetas del Home no aparecen en otras páginas. Este spec la cambia para las legales.

## Preguntas

- **Q1. El índice, ¿abierto o cerrado?** Propuesta: cerrado en todos los tamaños, como los desplegables del sitio. Abierto en desktop ocuparía media pantalla en los términos (18 secciones).
