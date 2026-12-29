# Tarjetas para compartir — Requirements

> **Estado:** aprobado por Juan el 2026-12-28; implementado el 2026-12-29 (ajustes en `design.md` § 8).
> **Fuente:** pedido de Juan (2026-12-28): "tenemos que mejorar la parte de compartir los post, perfiles y grupos en redes sociales como Reddit, WhatsApp, Telegram, X y Discord […] énfasis en textos y tesis", con el ejemplo de un link de Mercado Libre en WhatsApp (imagen grande, título, descripción y dominio). Amplía `specs/share-preview` (que dejó fuera de alcance las imágenes de grupos, activos y perfiles, Q1, y la imagen del post, Q2) y `specs/share-menu` (SM-03).

## Por qué hoy se ve mal

1. **El deploy de dev está protegido.** `asinko-frontend-dev.vercel.app` responde `302` al login de Vercel (Deployment Protection) a quien no tiene sesión de Vercel. Los bots de WhatsApp, Telegram, X y Discord reciben esa página y muestran "Protected Deployment – Vercel". No es código: se resuelve en la configuración de Vercel (ver Dependencias).
2. **Las tarjetas son solo texto.** Post, encuesta y tesis tienen la suya (logo, comunidad, título y una línea gris); la tesis no muestra su ticket. Perfiles, grupos y activos usan la genérica de la marca.
3. **Faltan redes.** El menú de compartir tiene X, WhatsApp, Telegram y Email; no tiene Reddit.

## Objetivo

Que un link de Asinko pegado en WhatsApp, Telegram, X, Reddit o Discord se vea como una tarjeta grande que cuenta de qué se trata antes de abrirlo: el texto del post, la apuesta de una tesis, quién es una persona y qué es un grupo.

## User stories

- Como usuario, quiero que el post o la tesis que comparto se entienda desde el chat, para que otros lo abran.
- Como usuario, quiero compartir mi perfil y que se vea mi historial, para mostrar mi track record.
- Como moderador, quiero compartir mi grupo y que se vea qué es y cuántos son, para sumar miembros.

## Criterios de aceptación

### Todas las tarjetas

- [x] **SC-01** Siguen de 1200 × 630 px, `summary_large_image` en X, claras, con Figtree y los colores del tema (`specs/share-preview` SP-03, SP-05). Llevan el logo de Asinko y el dominio no se dibuja (lo pone cada app).
- [x] **SC-02** El texto de cada una (`og:title`, `og:description`) dice lo mismo que la imagen, en el idioma del link, y la imagen tiene su `alt` (SP-02).
- [x] **SC-03** Lo que no se puede mostrar (borrado, inexistente, perfil privado, error del backend) usa la genérica de la marca, sin datos (SP-06).
- [x] **SC-04** Las imágenes de usuarios (foto, banner, imagen de un post, logo de un activo) solo se piden a los dominios permitidos (`REMOTE_IMAGE_HOSTS`), con tiempo y tamaño máximos. Si no llega o su formato no se puede dibujar, la tarjeta usa las iniciales o el degradé de identidad, igual que la app. Nunca falla por una imagen (`security.md` § 6).
- [x] **SC-05** El texto de los usuarios se dibuja como texto, sin interpretar HTML ni Markdown; los títulos largos se cortan con "…" (SP-07).
- [x] **SC-06** No suman JavaScript al navegador (presupuesto de `seo.md`).
- [x] **SC-07** Discord pinta el borde de su tarjeta con el color de la marca (`theme-color`).

### Post y encuesta

- [x] **SC-08** Un post de texto muestra su título y, debajo, las primeras líneas del cuerpo en gris (sin Markdown). Un pensamiento (_Thought_) muestra su texto, más grande, sin título.
- [x] **SC-09** Un post con imagen la muestra a un costado del título, recortada para llenar su lugar, como el ejemplo de Mercado Libre. Sin imagen dibujable, se ve como un post de texto.
- [x] **SC-10** Una encuesta muestra su pregunta y hasta 3 opciones con su porcentaje y su barra; si todavía no tiene votos, las opciones sin porcentaje.
- [x] **SC-11** Abajo, la comunidad (su avatar y su handle), el autor y los votos y comentarios, como hoy.

### Tesis

- [x] **SC-12** Una tesis muestra su claim (o su apuesta, sin claim) y el **ticket** de la app: el activo, la convicción con sus barras y su nombre, y el objetivo en verde o rojo con su flecha. Debajo, el plazo, o el resultado (Acertada, Errada, Disputada, Vencida, Cancelada) con su sello si está cerrada. El color nunca es la única señal.
- [x] **SC-13** Su autor y su precisión, si la tiene ("@maria · 72 % de precisión").

### Perfil

- [x] **SC-14** Un perfil público muestra su cabecera dibujada (no una captura de la página): el banner (el suyo o el degradé de su identidad), su foto, su nombre, @usuario, el punto de founder si lo es, y su titular si lo tiene.
- [x] **SC-15** Debajo, sus números: precisión, tesis resueltas (acertadas y erradas) y seguidores. Sin tesis resueltas, en lugar de la precisión dice "Sin tesis resueltas todavía".
- [x] **SC-16** Un perfil privado usa la genérica (SC-03): no muestra nada que su página no mostraría.

### Grupo y activo

- [x] **SC-17** Un grupo muestra su banner (el suyo o el degradé), su avatar, su handle, su nombre si dice más que el handle, su descripción (hasta 2 líneas) y sus miembros.
- [x] **SC-18** Un activo muestra lo mismo que un grupo y, si tiene precio, el precio y la variación del día con su flecha y su color.

### Menú de compartir

- [x] **SC-19** El menú de compartir suma **Reddit**, que abre su página para publicar un link con el link y el título, en otra pestaña y sin scripts de terceros (SM-03). Va después de X.
- [x] **SC-20** Discord no tiene página para compartir: se comparte pegando el link (Copiar link), y Discord arma su tarjeta con nuestra imagen (SC-07). No hay botón de Discord.
- [x] **SC-21** Textos nuevos en en, es y pt.

## Fuera de alcance

- Una captura real de la página (necesita un navegador en el servidor: lento y pesado).
- Tarjetas para comentarios, la página de resultados de búsqueda y los logros de un perfil (siguen con la genérica o la de su página).
- Medir cuántas veces se comparte.
- Pedirle algo nuevo al backend: todo sale de las lecturas que ya usan las páginas.

## Dependencias

- **Vercel (no es código):** para probarlo en dev, alguien con acceso al proyecto desactiva Deployment Protection en el ambiente de dev, o lo prueba en uno sin protección. Además, `NEXT_PUBLIC_SITE_URL` de cada ambiente tiene que ser su propia URL: la imagen se anuncia con esa base.
- **robots.txt de dev y QA:** dice `Disallow: /` (`security.md`). X respeta robots.txt y no arma la tarjeta en esos ambientes aunque no haya protección; WhatsApp y Telegram sí la arman. En producción no aplica.
- Las apps guardan la tarjeta de un link por un tiempo: un link ya compartido puede seguir viéndose viejo.

## Preguntas resueltas (2026-12-28, Juan)

- **Perfil:** tarjeta dibujada con la cabecera y los números, no una captura.
- **Tesis:** el ticket, como en la app.
- **Post con imagen:** sí, imagen y título; un post de texto suma el comienzo del cuerpo.
- **Redes:** se suma Reddit; Discord por el link, sin botón propio.
