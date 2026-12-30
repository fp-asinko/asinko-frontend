# Columna izquierda: Recursos (el pie del sitio) — Requirements

> **Estado:** aprobado por Juan el 2026-12-28 ("si"); implementado el mismo día. **Revisión 2** (RS-12 a RS-15): aprobada por Juan el 2026-12-30, después de verla con Fede.
> **Fuente:** Juan (2026-12-28), con una captura de la columna de Reddit: "¿qué opinás de agregar los shortcuts abajo como hace Reddit?" → "dale" a moverlos (no duplicarlos). Respuestas del mismo día:
>
> - ~~Los links, en texto chico en renglones, como el pie de hoy (no filas con ícono).~~ **Revisión del mismo día:** "¿y los otros links?" → solo lo que ya existe, "la idea es no pedirle más cosas al back" → "en base a Reddit" → **filas con ícono, en tres bloques como Reddit** (RS-09 a RS-11).
> - El **copyright y la versión**, **dentro** de la sección: plegada, no le quita alto a las listas.
>
> Se apoya en `specs/sidebar-sections` (secciones que se recuerdan), que todavía no está en `develop`: esta rama sale de la suya.

## Objetivo

Que los links del sitio (reglas, privacidad, términos, accesibilidad, la empresa), el copyright y la versión se vean en **todos los tamaños**. Hoy viven solo en el pie de la columna derecha, que no existe en tablet (768 a 1023 px) ni en el teléfono. Reddit los tiene al final de la columna izquierda.

## Criterios de aceptación

### La sección

- [x] **RS-01** La última sección de la columna izquierda es **Recursos** ("Resources" / "Recursos" / "Recursos"), después de Sugeridos. La ven todos: con sesión y sin ella (`specs/guest-sidebar`).
- [x] **RS-02** Adentro, lo que hoy tiene el pie de la columna derecha, con los mismos textos: Rules, Privacy, Terms, Accessibility, About, Careers y Press (~~en renglones de texto chico~~ en filas, RS-09), y debajo el copyright y la versión que corre (`specs/versioning` VR-07). Ninguna de esas páginas existe todavía: cada link sigue siendo "Próximamente" (H-26, `specs/right-column` RC-03).
- [x] **RS-03** Llega **plegada** la primera vez. Abrirla o plegarla se recuerda en ese dispositivo, como las demás secciones (`specs/sidebar-sections` SS-08), y la página llega desde el servidor como la dejaste.
- [x] **RS-04** Plegada ocupa solo su título. Abierta, el alto que necesita sale de las listas, empezando por la de menor prioridad (`specs/sidebar-sections` SS-10); si con los mínimos no alcanza, la columna hace scroll (SF-04). Nunca una fila a medias. _Medido (2026-12-28, con Recursos plegada): el mínimo de la columna pasa de ~603 a ~711 px con el demo (Moderación con un grupo). A 800 px de ventana (739) entra sin scroll; con Recientes visible (~795) hace scroll por unos 56 px, como ya había aceptado Juan en `specs/sidebar-sections` SS-11._

### Dónde se ve

- [x] **RS-05** En desktop y en tablet, al final de la columna izquierda. En el teléfono, al final del panel lateral, también plegada y recordada.
- [x] **RS-06** La columna derecha **ya no tiene pie**: termina con lo que trae cada página (también la de crear post, `specs/related-aside`). Sin columna izquierda (plegada, `specs/sidebar-toggle`), los links no se ven, como en Reddit.

### Como Reddit (revisión de Juan, 2026-12-28)

- [x] **RS-09** Cada link es una **fila con ícono**, como las de Reddit: 40 px de alto, ícono de 20 px (lucide) en el lugar de los avatares y el nombre en `type-small`. En **tres bloques**, separados por una línea como las de la columna: la empresa (About, Careers, Press), descubrir (el cuestionario) y los legales (Rules, Privacy, Terms, Accessibility). Al final, el copyright y la versión, en texto.
- [x] **RS-10** **Cuestionario del inversor** ("Investor quiz" / "Cuestionario del inversor" / "Questionário do investidor"): el único link real, a `/quiz` (`specs/investor-quiz`), que hoy solo se alcanza desde la columna derecha del Home y el perfil. Es lo que en Reddit es "Lo mejor de Reddit": algo para descubrir. En `/quiz`, marcado como la página actual.
- [x] **RS-11** Solo páginas que ya existen: Ayuda, Blog, Anunciarse y los demás de Reddit quedan fuera hasta que tengan su página (Juan: no pedirle más cosas al back). Abierta, la sección ocupa ~380 px: con poco alto, las listas ceden filas hasta sus mínimos y la columna hace scroll (RS-04).

### Calidad

- [x] **RS-07** Un texto nuevo en en, es y pt (el título). La sección es una región con título, como las demás. Los avisos "Próximamente" no se cortan contra el borde de la columna. Axe sin violaciones en claro y oscuro.
- [x] **RS-08** Presupuesto de JS (`seo.md`; `/quiz` está en el tope de 206 KB): no suma JavaScript propio, porque la sección plegable y los avisos ya viajan en todas las rutas. Se mide; si pasa el tope, se para y se decide con el PO. _Medido (2026-12-28, macOS): baja, porque el pie ya no viaja en cada columna derecha. `/quiz` 205,7 KB (antes 206,0); un grupo 205,2 (antes 205,5); el Home 201,3 (antes 201,6)._

### Revisión 2: los legales vuelven a la derecha (Juan con Fede, 2026-12-30)

> Fuente: Juan, 2026-12-30, con una captura del pie de la columna derecha de Reddit: "pasar todo lo del sidebar debajo del investor quiz, a la derecha como estaba antes, pero con este formato, obviamente agregándole el separador". Respuestas del mismo día: se mueve solo lo que está debajo del cuestionario; en tablet y teléfono, el copyright y la versión no se ven, como Reddit.

- [x] **RS-12** Recursos se queda con la empresa (About, Careers, Press) y el cuestionario, en filas con ícono (RS-09, RS-10), separados por la línea. Ya no tiene los legales, el copyright ni la versión. Sigue plegada al llegar y recordada (RS-03).
- [x] **RS-13** Los legales (Terms, Privacy, Rules, Cookies, Risk, en el orden de `specs/launch-0104` LA-12) y Accessibility, el copyright y la versión vuelven al **pie de la columna derecha**, como antes de RS-06: al final de la columna, con una línea arriba (el separador), en todas las páginas que la tienen (también crear post).
- [x] **RS-14** Con el formato de Reddit: los links en texto chico gris (`type-meta`), **seguidos en renglones** que se cortan donde no entran, y debajo el copyright y la versión. Los legales publicados son links (LA-12); sin publicar, y Accessibility siempre, "Próximamente" (H-26), con el aviso hacia arriba sin cortarse contra el borde.
- [x] **RS-16** Ocupa poco (Juan, 2026-12-30: "que ocupe menos espacio"): renglones de links sin aire extra entre ellos y el copyright y la versión **en un mismo renglón**, con la versión corta (`v0.3.0`, igual en los tres idiomas) después de un punto medio. Si en un idioma no entra (en español y portugués, "Todos los derechos reservados" es más largo), el punto y la versión bajan juntos, nunca partidos.
- [x] **RS-15** En tablet y en el teléfono, donde no hay columna derecha, el copyright y la versión no se ven, como en Reddit. Los legales se siguen viendo en la franja del final de cada página (`specs/launch-0104` LA-10).

## Fuera de alcance

- Las páginas de esos links (siguen "Próximamente").
- Ayuda, Blog, Anunciarse, la plataforma de desarrolladores y "Lo mejor de" en otros idiomas: no tienen página (RS-11).
- Los otros grupos de Reddit ("Lo mejor de Reddit", idiomas): el idioma y el tema siguen en el menú "⋯" de la barra superior.
