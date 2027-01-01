# Beta — Design

> Cómo se construye `requirements.md`. Todo es del front: sin endpoints nuevos ni propuestas. La
> revisión 2 (§ 7) suma el envío del mail con Resend, desde nuestro servidor.

## 1. "beta 0.4.0" (BT-01 a BT-05)

- `SiteHeader` recibe la versión por prop (`version`), que le pasa el layout desde `APP_VERSION`
  (`server-only`): `package.json` no llega al navegador.
- Un `<span>` al lado del `Link` del logo, fuera de él: `type-meta italic text-muted-foreground`,
  con `whitespace-nowrap`. Texto: `t('beta', { version })` en `common`, "beta {version}" en los tres
  idiomas.
- A 360 px la barra tiene el menú, el logo y, a la derecha, la lupa, los mensajes, la campana y el
  perfil. "beta 0.4.0" mide unos 60 px a 12 px: entra. Se verifica en el e2e a 360 px (BT-03).
- Sin `HoverHint` ni link: no es un control.

## 2. Reportar un bug (BT-12 a BT-14)

- `src/lib/bug-report.ts`: `bugReportHref({ subject, intro, path, version, locale, userAgent })`
  arma el `mailto:` con `encodeURIComponent` en el asunto y el cuerpo. Con test.
- Cuerpo:

  ```
  What happened?


  What did you expect?


  ---
  Page: /en/hub/defi
  Version: 0.4.0
  Language: en
  Browser: <navigator.userAgent>
  ```

  Las dos preguntas, en el idioma de la página; el bloque de abajo, siempre en inglés (BT-14).

- `path` es `window.location.pathname`, la URL que ve la persona (con el idioma y la ruta
  traducida): sin query ni hash, que pueden llevar lo que alguien buscó (`security.md § 7`).
- En el menú "⋯" (`more-menu-popup.tsx`, que ya se carga diferido): un `DropdownMenuItem` con
  `render={<a href={...} />}` y el ícono `BugIcon` de lucide, debajo del tema. Lo mismo en el panel
  de mobile si el menú tiene uno propio.
- La versión llega al menú por prop desde `SiteHeader`.

## 3. Bienvenida (BT-06 a BT-11)

- **Cookie** `asinko-beta-welcome=1`, un año, `SameSite=Lax`, `path=/`. No es `HttpOnly`: la pone el
  navegador al cerrar. No lleva datos personales.
- **El layout decide** con `cookies()`: sin la cookie, renderiza `<BetaWelcome />`; con ella, nada.
  Así quien ya la vio no carga ni una línea más.
- `BetaWelcome` (cliente, `components/organisms/beta-welcome/`) es un stub que carga la ventana con
  `next/dynamic` después de montar (BT-11). Antes de abrirla mira que no haya otro diálogo abierto
  (`document.querySelector('[role="dialog"]')`) ni estar en `/onboarding`; si lo hay, no abre y no
  pone la cookie (BT-09).
- La ventana es el `Dialog` de shadcn, modal, centrada; a 360 px con márgenes de 16 px.
  - Título (`DialogTitle`), los tres párrafos y la línea de "⋯" con el ícono `EllipsisIcon` en el
    texto (`t.rich`).
  - Pie: "Report a bug" (`bg-muted`, píldora) y "Got it" (`bg-primary`), `initialFocus` en "Got it".
  - Al cerrar por cualquier camino (`onOpenChange(false)`), pone la cookie.
- No conoce el negocio, por eso es un organismo de `components/`: recibe la versión y no llama a
  ninguna action.

### Textos

| Clave                | en                                                                                                                                                     | es                                                                                                                                           | pt                                                                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `betaWelcome.title`  | Welcome to the Asinko beta                                                                                                                             | Te damos la bienvenida a la beta de Asinko                                                                                                   | Boas-vindas à beta da Asinko                                                                                                                            |
| `betaWelcome.what`   | Asinko is a social network for investors where reputation is earned by being right: publish theses, discuss in groups and build a public track record. | Asinko es una red social de inversores donde la reputación se gana acertando: publica tesis, conversa en grupos y arma un historial público. | A Asinko é uma rede social de investidores onde a reputação se conquista acertando: publique teses, converse em grupos e construa um histórico público. |
| `betaWelcome.beta`   | This is a beta, so some things may break or change.                                                                                                    | Es una beta: algunas cosas pueden fallar o cambiar.                                                                                          | É uma beta: algumas coisas podem falhar ou mudar.                                                                                                       |
| `betaWelcome.report` | Found a bug? Open the <menu></menu> menu at the top and choose Report a bug.                                                                           | ¿Encontraste un bug? Abre el menú <menu></menu> de arriba y elige Reportar un bug.                                                           | Encontrou um bug? Abra o menu <menu></menu> no topo e escolha Reportar um bug.                                                                          |
| `betaWelcome.ok`     | Got it                                                                                                                                                 | Entendido                                                                                                                                    | Entendi                                                                                                                                                 |
| `bugReport.label`    | Report a bug                                                                                                                                           | Reportar un bug                                                                                                                              | Reportar um bug                                                                                                                                         |
| `bugReport.subject`  | Bug report — Asinko beta {version}                                                                                                                     | Reporte de bug — Asinko beta {version}                                                                                                       | Relato de bug — Asinko beta {version}                                                                                                                   |
| `bugReport.happened` | What happened?                                                                                                                                         | ¿Qué pasó?                                                                                                                                   | O que aconteceu?                                                                                                                                        |
| `bugReport.expected` | What did you expect?                                                                                                                                   | ¿Qué esperabas?                                                                                                                              | O que você esperava?                                                                                                                                    |

`es` en "tú", `pt` de Brasil (`i18n.md`). Los namespaces nuevos que usa un componente cliente se
suman a `CLIENT_NAMESPACES`.

## 4. Tests de punta a punta

- **Todos los e2e de hoy verían la bienvenida** en cada contexto nuevo y se trabarían. La config de
  Playwright agrega la cookie `asinko-beta-welcome=1` a todos los contextos (`storageState` base o un
  fixture compartido), y `e2e/beta.spec.ts` la saca para probar la primera visita.
- `e2e/beta.spec.ts`, en mobile y desktop:
  - "beta 0.4.0" al lado del logo, sin scroll horizontal a 360 px (BT-01, BT-03);
  - la bienvenida aparece en la primera visita, se cierra con "Got it" y no vuelve al recargar
    (BT-06, BT-08); chequeo de axe;
  - "Report a bug" del menú "⋯" tiene un `href` `mailto:dev@asinko.com` con el asunto y la ruta
    (BT-12). No se cliquea: abriría la app de correo.

## 5. Presupuesto de JS

- La versión y el `<span>` son del servidor. El ítem del menú va en el menú diferido. La ventana va
  diferida y solo sin la cookie (BT-11).
- Lo que sí viaja en todas las rutas para quien no la vio: el stub `BetaWelcome` (unas líneas). Se
  mide con `e2e/performance.spec.ts`, que corre **con** la cookie (lo que pesa para quien vuelve).
  Si el stub suma, se mide también sin ella y se anota en `seo.md`.

## 6. Ajustes de la implementación

- **Con sesión, en el menú de tu foto (T-03, Juan 2026-12-31).** El "⋯" solo existe sin sesión
  (`specs/profile-menu` PM-05). "Report a bug" va en el "⋯" y en el menú de la foto, en el
  desplegable y en el panel de mobile. La versión baja por props desde la barra superior y la
  inferior (`version`), y el `mailto:` lo arma `useBugReportHref` (`app-shell/use-bug-report-href.ts`).
- **Los textos del reporte van en `common.bugReport`**, no en un namespace propio: `common` ya llega
  al navegador.
- **El ítem del menú es un `<a>` por `render` con función** (Base UI le pasa los hijos por props);
  `jsx-a11y/anchor-has-content` no lo ve y se desactiva en esa línea con su motivo.
- **La bienvenida dice el menú que corresponde**: el "⋯" sin sesión y tu foto con sesión (BT-07).
- **Los textos de la bienvenida los traduce el servidor (T-04).** El layout pasa a `BetaWelcome` sus
  textos ya armados (`betaWelcome`, con el ícono del "⋯" por `t.rich`): solo viajan en las páginas
  que la muestran, y el namespace no se suma a `CLIENT_NAMESPACES`. "Report a bug" usa
  `common.bugReport.label`.
- **Espera 600 ms antes de abrir (T-04)**, para que un modal de cuenta que abre la URL ya esté en la
  página y la bienvenida no se le encime (BT-09).
- **El título usa clases sueltas** (`text-xl font-bold`), como las otras ventanas: `type-step-title`
  no le gana al tamaño que trae `DialogTitle` (`design-system.md § Tipografía`).
- **La cookie de la bienvenida en los e2e (T-05)** vive en `e2e/fixtures/welcome.ts` (`WELCOME_SEEN`):
  la suma la config de Playwright y las dos specs que reemplazan el `storageState` entero
  (`thesis-create` y `local-time`). `e2e/beta.spec.ts` arranca sin ella.
- **Revisión de UI (ui-reviewer, sin bloqueantes).** Los botones de la bienvenida miden 44 px
  (`min-h-11`); el globo del "⋯" dice que ahí también se reportan bugs; el reporte toma la URL real
  (`usePathname()` de next-intl devolvía la ruta interna, `/hub/defi`, y en español perdía la
  traducción); el layout solo traduce los textos de la bienvenida si la va a mostrar.

- **"beta 0.4.0" debajo del logo en el teléfono (T-05).** La suite entera mostró que sin sesión, a
  360 px, la barra (con "Log in", y en español "Iniciar sesión") se pasaba 15 a 55 px. Por debajo de
  `md` el texto va debajo del logo, en `type-caption` y con posición absoluta (no ocupa ancho); desde
  `md`, al lado como antes.

## 7. Revisión 2: el formulario (BT-12 a BT-22)

### Rutas

- `src/i18n/bug-report-path.ts`: `BUG_REPORT_SEGMENT = { en: 'report-bug', es: 'reportar-bug', pt:
'reportar-bug' }` y `bugReportPath(locale, from?)`, como `settings-path.ts`. Dos carpetas,
  `app/[locale]/report-bug/` y `app/[locale]/reportar-bug/` (sirve a `es` y `pt`); cada una chequea
  que su palabra sea la del idioma y si no redirige con 308. Fuera de `(main)`, sin `loading.tsx`.
- `?from=/en/hub/defi`: la página de la que venías. Lo arman los links de los menús y de la
  bienvenida con `window.location.pathname` (la URL real, § 6). La página lo valida con zod: ruta
  interna, sin `//`, sin `?` ni `#`, hasta 300 caracteres; si no cumple, `from` queda vacío (BT-18).
- Metadata: título "Report a bug", `robots: noindex` (BT-13).

### Feature `bug-report`

```
src/features/bug-report/
├── actions/send-bug-report.action.ts   # valida, arma el mail, llama a sendEmail
├── schemas/bug-report.schema.ts        # happened, expected, email, from, website (trampa)
├── lib/bug-report-email.ts             # asunto y cuerpo en texto plano (puro, con test)
├── components/bug-report-page.tsx      # servidor: título, datos que se mandan, el form diferido
├── components/bug-report-form.tsx      # cliente: react-hook-form + zodResolver, diferido
└── index.ts
```

- **Esquema** (BT-14, BT-19): `happened` 10–2000 (trim), `expected` 0–2000, `email` vacío o
  `z.email()` hasta 254, `from` como arriba, `website` (trampa) cualquier string hasta 200. Mensajes
  como claves (`bugReport.errors.*`).
- **La action** (`security.md § 5`): `safeParse` del input; si `website` viene lleno, devuelve
  `{ ok: true }` sin mandar. Con sesión (`getViewer()`) suma el username y descarta `email`. La
  versión (`APP_VERSION`), el idioma (`getLocale()`) y el navegador (`headers().get('user-agent')`,
  hasta 300 caracteres) los pone el servidor, no el form. Devuelve `ActionResult<null>`:
  `bugReport.errors.invalid` con `fieldErrors` o `bugReport.errors.send`.
- **El mail** (BT-15, BT-20): `bugReportEmail({...})` devuelve `{ subject, text }`. Texto plano, sin
  HTML: `text` en Resend.

  ```
  What happened?
  <respuesta>

  What did you expect?
  <respuesta o "—">

  ---
  Page: /en/hub/defi
  Version: 0.4.0
  Language: en
  Browser: <user agent>
  User: @federicopiva          (solo con sesión)
  ```

  Las etiquetas del mail van en inglés, para el equipo (sigue BT-14 de la revisión 1).

### Envío: `src/lib/email/`

- `send-email.ts` (`server-only`): `sendEmail({ to, subject, text, replyTo? })` hace un `POST
https://api.resend.com/emails` con `fetch`, `Authorization: Bearer RESEND_API_KEY`, timeout de 10 s.
  **Sin el SDK de Resend**: son unas 30 líneas (criterio 2 de `libraries.md`), y no suma dependencia.
  Devuelve `{ ok: true }` o `{ ok: false }`; un fallo (red, timeout, `4xx`/`5xx`) se reporta a Sentry
  con el status, nunca con el contenido del mail ni el email de la persona.
- Sin `RESEND_API_KEY` (BT-21) devuelve `{ ok: true }` sin llamar a la red.
- Por Dependency Inversion la action llama a `sendEmail`, y su test la mockea en el borde.

### Variables de entorno (`src/env.ts`)

| Variable          | Dónde    | Para qué                                                                                    |
| ----------------- | -------- | ------------------------------------------------------------------------------------------- |
| `RESEND_API_KEY`  | Servidor | Clave de Resend. Opcional fuera de producción; obligatoria con `APP_ENV=production` (BT-21) |
| `BUG_REPORT_FROM` | Servidor | Remitente, de un dominio verificado. Por defecto `Asinko beta <dev@asinko.com>` (Q3)        |

- Se suman a `.env.example` con placeholders. La key nunca lleva `NEXT_PUBLIC_`.
- CSP: sin cambios. El navegador no habla con Resend.

### El formulario (BT-14, BT-16, BT-17, BT-22)

- `BugReportPage` (servidor) dibuja el título, una línea corta, la lista de lo que se manda además
  (página, versión, idioma; el navegador como "your browser") y un esqueleto con el alto del form
  mientras carga `BugReportForm` (`next/dynamic`), como crear post: zod no viaja en la primera carga.
- Campos con los mismos estilos que crear post (`FIELD_BOX`, rótulo visible, `text-base`),
  `Textarea` de shadcn. El campo trampa va fuera de la vista (`sr-only`-like con `aria-hidden`,
  `tabIndex={-1}`, `autoComplete="off"`), no con `display: none`, que algunos bots saltan.
- `useTransition` + la action: el botón "Send" pasa a "Sending…" y queda `disabled` (BT-16). Con
  `ok`, el form se reemplaza por el mensaje de gracias (`role="status"`) y el link "Back to where you
  were" (a `from`, o al Home). Con error de campos, `setError` y foco al primero; con
  `bugReport.errors.send`, un aviso `role="alert"` arriba del botón y los textos quedan (BT-17).

### Lo que se saca

- `bugReportHref` (`src/lib/bug-report.ts`) y `useBugReportHref` con sus tests; las claves
  `common.bugReport.subject`, `happened` y `expected` pasan a `bugReport.*` (formulario).
- Los menús y la bienvenida usan `Link` de `@/i18n/navigation` (el ítem del menú por `render`, igual
  que hoy con el `<a>`) y ya no necesitan `version` para el link: la versión deja de bajar a los
  menús.

### Textos (`bugReport.*`)

| Clave              | en                                                                      | es                                                                 | pt                                                             |
| ------------------ | ----------------------------------------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------- |
| `title`            | Report a bug                                                            | Reportar un bug                                                    | Reportar um bug                                                |
| `intro`            | Tell us what went wrong and we'll look into it.                         | Cuéntanos qué falló y lo revisamos.                                | Conte o que deu errado e vamos verificar.                      |
| `happened`         | What happened?                                                          | ¿Qué pasó?                                                         | O que aconteceu?                                               |
| `expected`         | What did you expect? (optional)                                         | ¿Qué esperabas? (opcional)                                         | O que você esperava? (opcional)                                |
| `email`            | Your email (optional)                                                   | Tu email (opcional)                                                | Seu e-mail (opcional)                                          |
| `emailHint`        | Only to reply to you about this report.                                 | Solo para responderte sobre este reporte.                          | Só para responder a você sobre este relato.                    |
| `context`          | We'll also send: this page, the version, the language and your browser. | También mandamos: la página, la versión, el idioma y tu navegador. | Também enviamos: a página, a versão, o idioma e seu navegador. |
| `send` / `sending` | Send / Sending…                                                         | Enviar / Enviando…                                                 | Enviar / Enviando…                                             |
| `thanks`           | Thanks! We got your report.                                             | ¡Gracias! Recibimos tu reporte.                                    | Obrigado! Recebemos seu relato.                                |
| `back`             | Back to where you were                                                  | Volver a donde estabas                                             | Voltar para onde você estava                                   |
| `errors.*`         | `happened`, `email`, `invalid`, `send`                                  |                                                                    |                                                                |

### Tests

- `bug-report.schema.test.ts`, `bug-report-email.test.ts`, `send-email.test.ts` (fetch falso: ok,
  status de error, timeout, sin key), `send-bug-report.action.test.ts` (input inválido, trampa, con y
  sin sesión, el username sale de la sesión, fallo del envío), `bug-report-form.test.tsx`,
  `bug-report-path.test.ts`, `env` (key obligatoria en producción).
- `e2e/beta.spec.ts`: desde el menú (con y sin sesión) se llega a la página con `from`; se manda un
  reporte (simulado, sin key) y se ve el gracias; errores de campos; axe; 360 px.
- `e2e/performance.spec.ts`: la ruta nueva en la lista del presupuesto.

### Ajustes de la implementación (revisión 2)

- **Los textos del formulario los traduce el servidor (T-09)**, como la bienvenida: `BugReportPage`
  arma `BugReportTexts` y el form los recibe por props. `bugReport` no se suma a
  `CLIENT_NAMESPACES`, así no viaja en el HTML de todas las páginas.
- **"También mandamos…" va dentro del form**, arriba de Enviar: se ve antes de mandar y se va con el
  gracias.
- **El gracias toma el foco** (lo tenía el form que reemplaza) y "Volver" es un `<a>` a `from`, que
  ya trae el idioma; sin `from`, al Home del idioma.
- **`fetch` se lee al enviar** (`create-send-email.ts`): un default `fetch = fetch` quedaba atado al
  global de cuando se creó, y un test llegó a llamar a Resend de verdad (401, sin mail).
- **Presupuesto de JS (T-06, T-11).** Con y sin la cookie pesa lo mismo: el stub de la bienvenida
  viaja en todas las rutas igual, y la ventana se carga diferida solo sin la cookie. Sobre lo medido
  al cerrar `launch-0104` suma entre 0,4 y 0,9 KB: el Home, 202,2 KB; un grupo, 206,5; `/quiz`,
  206,8 (queda 0,2 KB); `/en/report-bug`, 189,1. Anotado en `seo.md`.
- **Revisión de UI de la revisión 2 (ui-reviewer, sin bloqueantes, T-11).** `aria-describedby` solo
  con ids que existen; "Send" con `aria-disabled` mientras manda, para no perder el foco; el
  esqueleto sabe si viene el email (por un contexto: `next/dynamic` no le pasa props); sin `from`
  en la propia página de reporte; los números de los textos con ICU (`{max, number}`: "2,000" en
  inglés, "2.000" en portugués); con sesión, "También mandamos…" nombra el username y el gracias no
  habla del email; "Volver" sin `from` es un `Link` al Home. El hook queda en `app-shell/`: en
  `hooks/` no podría importar de `i18n/` (boundaries).

## 8. Revisión 3: el estilo de la página (BT-23 a BT-25)

- **Cabecera** (`bug-report-hero.tsx`, servidor): tarjeta `bg-surface` con borde y `rounded-2xl`,
  el h1 y la intro a la izquierda y el círculo `bg-brand-dot` (64 px, 72 desde `md`) con
  `ring-8 ring-brand-dot/15` a la derecha. El azul es una excepción anotada en `design-system.md`.
- **Pasos** (`bug-report-form.tsx`): `StepTitle` dentro de cada `FieldLabel`, así el nombre
  accesible lleva "Step 1 of 3:" (los tests buscan las etiquetas con regex). El ✓ sale de
  `useWatch`: qué pasó con 10 caracteres o más, qué esperabas con algo escrito y el email válido.
- **Contador** desde el 80 % de `TEXT_MAX` (como crear un grupo), sumado al `aria-describedby`; en
  rojo pasado el máximo.
- **Barra de acciones**: `ACTIONS_BAR` de `field-styles`, fija sobre la barra inferior en el teléfono
  y estática desde `md`.
- **Esqueleto** con las alturas medidas en el navegador: 182, 124 y 102 px por campo, la línea de
  contexto (dos renglones en el teléfono) y la misma barra de acciones.
- **"beta X" como badge** (Juan, 2027-01-01; antes, texto suelto sobre el renglón del logo): la
  píldora gris de la bienvenida (`rounded-full bg-muted`, `type-meta` en itálica). Desde `md`, su
  texto apoya en el renglón de las letras del logo (`items-baseline`, no centrada: Juan lo pidió
  dos veces); la píldora sobresale un poco por debajo. En el teléfono va debajo del logo, a 11 px, y entra en la barra de 60 px.
- **Columna derecha**: `@right/report-bug` y `@right/reportar-bug` con `RightColumn` y
  `BugReportTips` (servidor, `bugReport.tips.*`). No suma JS: `/en/report-bug` sigue en unos
  189 KB.
