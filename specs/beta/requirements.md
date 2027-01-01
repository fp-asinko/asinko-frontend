# Beta — Requirements

> Pedido de Juan (2026-12-31), para abrir la beta: que se note que es una beta y qué versión
> corre, una bienvenida que explique Asinko muy por arriba y diga dónde reportar bugs, y una forma
> de reportarlos que mande un mail a `dev@asinko.com`. Decisiones del mismo día:
>
> - ~~**El reporte abre el correo** de la persona (`mailto:`), sin backend ni proveedor de email.~~
>   **Revisión 2 (Juan, 2026-12-31):** abrir el correo externo no convence. El reporte es **una
>   página propia con un formulario**; al tocar Enviar, nuestro servidor manda el mail con
>   **Resend**. Sin sesión también se puede, con un mail opcional para responder. Dos campos (qué
>   pasó, qué esperabas), sin captura.
> - **"Reportar un bug" vive en el menú "⋯"** de la barra superior, en todos los tamaños. Con sesión
>   el "⋯" no existe: va en el menú de tu foto (Juan, mismo día).
> - **La bienvenida aparece una vez por navegador**, con o sin sesión.
> - **"beta" y la versión se ven en todos los tamaños**, también a 360 px.
>
> **Aprobada** por Juan el 2026-12-31, con los textos de Q1. Jira: MVP-701 (T-01 a T-06 = MVP-702 a
> MVP-707). **Revisión 2 aprobada** por Juan el 2026-12-31 (BT-12 a BT-22; T-07 a T-11 = MVP-708 a MVP-712); **revisiones 3 y 4** (BT-23 a BT-26, T-12 y T-13), pedidas y decididas por Juan el mismo día.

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
- [x] **BT-03** Se ve **en todos los tamaños**, también a 360 px, sin empujar los íconos de la barra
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
- [x] **BT-11** No suma peso a la primera carga de quien ya la vio: la ventana se carga diferida y
      solo cuando hace falta.

### Reportar un bug (revisión 2)

> Reemplaza a la versión con `mailto:` (BT-12 a BT-14 de la revisión 1, implementados en T-02 y
> T-03 y que se sacan en T-07).

- [x] **BT-12** **"Report a bug"** sigue en los mismos lugares: el menú "⋯" sin sesión, el menú de tu
      foto con sesión (desplegable y panel de mobile) y el botón secundario de la bienvenida. Ahora
      es un link a la página **Report a bug**, que recuerda de qué página venías.
- [x] **BT-13** La página vive en `/en/report-bug`, `/es/reportar-bug` y `/pt/reportar-bug`, con el
      shell de siempre. La palabra de otro idioma redirige a la del idioma (como Ajustes). No se
      indexa (`noindex`).
- [x] **BT-14** El formulario tiene:
  - **What happened?** (obligatorio, de 10 a 2000 caracteres);
  - **What did you expect?** (opcional, hasta 2000);
  - **Your email** (opcional, solo sin sesión), para poder responderte.

  Debajo, en gris, **lo que se manda además**: la página de la que venías, la versión, el idioma y
  el navegador y, con sesión, el username (ui-reviewer, 2026-12-31). La persona lo ve antes de enviar; nada se manda sin que lo vea.

- [x] **BT-15** Al tocar **Send**, el servidor manda **un mail a `dev@asinko.com`**:
  - **asunto** "Bug report — Asinko beta 0.4.0 — /en/hub/defi";
  - **cuerpo** con las dos respuestas y el bloque de datos (página, versión, idioma, navegador y, con
    sesión, el username);
  - **responder a**: el mail que dejó la persona sin sesión. Con sesión, nadie: se le escribe por
    su username.
- [x] **BT-16** Mientras se manda, el botón muestra que está enviando y no se puede tocar de nuevo.
      Si sale bien, la página muestra **"Thanks! We got your report."** con un link para volver a la
      página de la que venías.
- [x] **BT-17** Errores: cada campo inválido muestra su mensaje debajo, y el foco va al primero. Si el
      envío falla, un aviso dice que no se pudo mandar y que lo intente de nuevo, **sin perder lo
      escrito**.
- [x] **BT-18** La página de la que venías solo puede ser una ruta interna (empieza con `/`, no con
      `//`), sin query ni hash; si no, se manda sin página (`security.md § 5`).
- [x] **BT-19** Contra el spam: un campo trampa invisible (si viene lleno, se responde como si
      hubiera salido bien y no se manda nada) y los largos máximos de cada campo. Ver Q2.
- [x] **BT-20** El mail no lleva HTML de la persona: se manda como texto plano. La clave de Resend
      solo existe en el servidor y nunca llega al navegador ni a los logs.
- [x] **BT-21** Sin la clave de Resend (desarrollo, CI, preview con mocks), el envío se simula: la
      página responde igual y no sale ningún mail. En producción la clave es obligatoria: sin ella
      el build falla.
- [x] **BT-22** Accesible y mobile first: cada campo con su rótulo visible, entra en 360 px sin scroll
      horizontal, campos de 16 px o más. El formulario se carga diferido (zod, `seo.md`).

### Revisión 3: el estilo de la página (Juan, 2026-12-31)

> Pedido de Juan: mejorar el estilo del form, sumar una ilustración arriba y la columna de la
> derecha. Eligió la ilustración arriba y los tips para un buen reporte en la columna.

- [x] **BT-23** Arriba del form, una **tarjeta de cabecera** con el título y la línea de
      introducción y, a la derecha, el bicho (`BugIcon` de lucide) sobre el círculo azul del logo,
      entero y con un halo suave. Decorativo (`aria-hidden`). La primera versión, un escarabajo
      dibujado y cortado por la esquina, "quedó raro" (Juan, 2026-12-31).
- [x] **BT-24** El form por **pasos numerados** como crear un grupo (`StepTitle`): 1 qué pasó, 2 qué
      esperabas y, sin sesión, 3 tu email. Cada paso se marca con ✓ al completarlo. "Qué pasó"
      muestra cuántos caracteres van al acercarse al máximo. El botón va en la barra de acciones,
      fija sobre la barra inferior en el teléfono.
- [x] **BT-25** La **columna derecha** de la página tiene la tarjeta **"How to write a good
      report"**: qué hiciste paso a paso, qué viste, qué esperabas y en qué dispositivo; y una nota
      de que cada reporte llega al equipo. Debajo, el pie de siempre.

### Revisión 4: el estilo de la bienvenida (Juan, 2026-12-31)

> Pedido de Juan: "mejora el modal". Eligió la cabecera con el logo y tres puntos con ícono.

- [x] **BT-26** La bienvenida arranca con una **cabecera** gris con el logo y la píldora
      "beta {version}" (decorativa), y el texto pasa a **tres puntos con ícono**, cada uno con una
      línea en negrita y el detalle: la reputación se gana acertando, es una beta, ¿encontraste un
      bug? (dónde reportarlo, como BT-07). En el teléfono los botones van a lo ancho, Entendido
      arriba.

## Fuera de alcance

- Capturas de pantalla adjuntas (pediría subir archivos).
- Guardar los reportes en una base o un tracker: solo se manda el mail.
- Recordar la bienvenida por cuenta (pediría al backend guardar que la vio).
- Ocultar "beta" al lanzar: se saca con otro cambio cuando llegue el `1.0.0`.
- La app (`asinko-mobile`).

## Dependencias

- La versión de `package.json` (`src/lib/app-version.ts`), que mantiene release-please.
- El menú "⋯" (`MoreMenu`, `specs/header-refresh`).
- El modal de cuenta y el onboarding (`specs/auth`, `specs/onboarding`), para no encimarse.
- **Resend** (revisión 2): una cuenta, el dominio `asinko.com` verificado (registros DNS) y una API
  key por ambiente en Vercel (`RESEND_API_KEY`). El front no crea cuentas: se pide en
  [P-082](../../docs/references/api/proposals/P-082-resend-para-reportes.md) (Juan, 2027-01-01).

## Preguntas abiertas

- **Q1. Los textos de la bienvenida.** Propuesta en inglés (es y pt, en `design.md § 3`):
  - "Welcome to the Asinko beta"
  - "Asinko is a social network for investors where reputation is earned by being right: publish
    theses, discuss in groups and build a public track record."
  - "This is a beta, so some things may break or change."
  - "Found a bug? Open the ⋯ menu at the top and choose Report a bug."

  **Decidido (Juan, 2026-12-31):** van así.

- **Q2. ¿Hace falta un límite de envíos?** El límite del backend no cubre esto: el mail sale de
  nuestro servidor. La propuesta es campo trampa + largos máximos (BT-19) y, si llega spam, una
  regla de límite en el firewall de Vercel para los POST a la página (sin código). Un contador en
  memoria no sirve en Vercel (cada instancia tiene el suyo).

  **Decidido (Juan, 2026-12-31):** así, sin límite en el código.

- **Q3. El remitente.** Propuesta: `Asinko beta <beta@asinko.com>`, del dominio verificado en Resend.

  **Decidido (Juan, 2026-12-31):** `dev@asinko.com`, el mismo que recibe.
