# Beta — Requirements

> Pedido de Juan (2026-12-31), para abrir la beta: que se note que es una beta y qué versión
> corre, una bienvenida que explique Asinko muy por arriba y diga dónde reportar bugs, y una forma
> de reportarlos que mande un mail a `dev@asinko.com`. Decisiones del mismo día:
>
> - **El reporte abre el correo** de la persona (`mailto:`), sin backend ni proveedor de email.
> - **"Reportar un bug" vive en el menú "⋯"** de la barra superior, en todos los tamaños. Con sesión
>   el "⋯" no existe: va en el menú de tu foto (Juan, mismo día).
> - **La bienvenida aparece una vez por navegador**, con o sin sesión.
> - **"beta" y la versión se ven en todos los tamaños**, también a 360 px.
>
> **Aprobada** por Juan el 2026-12-31, con los textos de Q1. Jira: MVP-701 (T-01 a T-06 = MVP-702 a
> MVP-707).

## User stories

- Como persona que entra a la beta, quiero saber que es una beta y qué versión estoy usando, para
  entender que algo puede fallar y poder decir en qué versión pasó.
- Como persona que entra por primera vez, quiero una explicación corta de qué es Asinko y dónde
  avisar si algo no anda, para empezar sin perderme.
- Como persona que encontró un bug, quiero reportarlo en pocos pasos, para que el equipo lo
  arregle.
- Como equipo, queremos que cada reporte llegue a `dev@asinko.com` con la página, la versión y el
  navegador, para poder reproducirlo.

## Criterios de aceptación

### "beta" y la versión, al lado del logo

- [x] **BT-01** Al lado del logo de la barra superior dice **"beta 0.4.0"**: la palabra "beta" y la
      versión que corre, en **itálica**, chica (`type-meta`) y en gris (`text-muted-foreground`).
- [x] **BT-02** La versión sale de `package.json`, la misma que muestra Recursos
      (`specs/sidebar-resources`). Cambia sola con cada release (`conventions.md § Versiones`).
- [ ] **BT-03** Se ve **en todos los tamaños**, también a 360 px, sin empujar los íconos de la barra
      ni provocar scroll horizontal.
- [x] **BT-04** Es texto, no un link: el link del logo sigue llevando al Home con su nombre de
      siempre. Un lector de pantalla lee "beta 0.4.0" después del logo.
- [x] **BT-05** "beta" se escribe igual en los tres idiomas.

### Bienvenida

- [x] **BT-06** La **primera visita** de un navegador muestra una **ventana de bienvenida**, con o sin
      sesión, en cualquier página.
- [x] **BT-07** Contenido (textos en Q1):
  - un título, "Welcome to the Asinko beta";
  - qué es Asinko, en una o dos frases;
  - que es una beta: puede haber errores y cosas que cambien;
  - **dónde reportar un bug**: sin sesión, el menú "⋯" de la barra superior, con su ícono dibujado
    en el texto; con sesión, el menú de tu foto (BT-12);
  - un botón principal, "Got it", que la cierra, y un botón secundario "Report a bug" que abre el
    mismo correo que el menú (BT-12).
- [x] **BT-08** Se cierra con "Got it", con la ✕ y con Escape. Cerrarla de cualquier forma la
      recuerda: **no vuelve a aparecer en ese navegador** (un año).
- [x] **BT-09** No se encima con otra ventana: si al cargar está abierto el modal de cuenta o el
      onboarding, la bienvenida espera a la próxima página que se cargue sin ellos. Tampoco aparece en
      `/onboarding`.
- [x] **BT-10** Accesible: diálogo con su título como nombre, el foco entra en "Got it" y vuelve a la
      página al cerrar. A 360 px entra entera, sin scroll horizontal.
- [ ] **BT-11** No suma peso a la primera carga de quien ya la vio: la ventana se carga diferida y
      solo cuando hace falta.

### Reportar un bug

- [x] **BT-12** **"Report a bug"** está en el menú "⋯" de la barra superior sin sesión y, con sesión,
      en el menú de tu foto (el desplegable desde `md` y el panel de mobile), donde están idioma y
      tema (Juan, 2026-12-31: el "⋯" solo existe sin sesión, PM-05). Abre la app de correo de la
      persona con un mail nuevo:
  - **para** `dev@asinko.com`;
  - **asunto** "Bug report — Asinko beta 0.4.0";
  - **cuerpo** con dos preguntas para completar ("What happened?", "What did you expect?") y, abajo,
    los datos para reproducirlo: la página (la ruta, sin la parte de la query), la versión, el
    idioma y el navegador.
- [x] **BT-13** La persona ve y puede editar todo antes de mandarlo: nada se manda solo. El cuerpo no
      lleva datos de la cuenta (ni username ni email).
- [x] **BT-14** El asunto y las preguntas van en el idioma de la página. Los datos de abajo van
      siempre en inglés, para el equipo.

## Fuera de alcance

- Un formulario dentro de la web o un servidor que mande el mail (se eligió `mailto:`).
- Capturas de pantalla adjuntas automáticamente: la persona puede adjuntarlas en su correo.
- Recordar la bienvenida por cuenta (pediría al backend guardar que la vio).
- Ocultar "beta" al lanzar: se saca con otro cambio cuando llegue el `1.0.0`.
- La app (`asinko-mobile`).

## Dependencias

- La versión de `package.json` (`src/lib/app-version.ts`), que mantiene release-please.
- El menú "⋯" (`MoreMenu`, `specs/header-refresh`).
- El modal de cuenta y el onboarding (`specs/auth`, `specs/onboarding`), para no encimarse.

## Preguntas abiertas

- **Q1. Los textos de la bienvenida.** Propuesta en inglés (es y pt, en `design.md § 3`):
  - "Welcome to the Asinko beta"
  - "Asinko is a social network for investors where reputation is earned by being right: publish
    theses, discuss in groups and build a public track record."
  - "This is a beta, so some things may break or change."
  - "Found a bug? Open the ⋯ menu at the top and choose Report a bug."

  **Decidido (Juan, 2026-12-31):** van así.
