# Beta — Design

> Cómo se construye `requirements.md`. Todo es del front: sin endpoints nuevos ni propuestas.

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
