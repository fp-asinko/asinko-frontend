# Abrir la beta el 04/01 — Tasks

> **Spec:** `launch-0104` · **Rama:** `feature/launch-0104-spec` · **Jira:** MVP-674 (T-01 a T-15: MVP-675 a MVP-689) · **Estado:** ✅ aprobado (Juan, 2026-12-30)
> **Fase:** 3 de 3 · Design aprobado por Juan el 2026-12-30, con Q6 y Q7 como se propusieron.

## Orden

El orden lo marcan las fechas del pedido. Primero la **confirmación del email**: sin ella nadie se puede registrar en producción (design § 0), y el backend quiere probarla el 30/12. Después las **páginas legales**, que el backend necesita para publicar la app en Google. Al final, lo que es para antes del 04/01.

Cada tarea incluye sus tests y deja la suite en verde. Las que esperan algo de afuera lo dicen: se arman con lo que hay y se completan cuando llega.

## Confirmación del email

- [x] **T-01 Supabase: registro con y sin confirmación** (M) — LA-40, LA-43, LA-45, LA-55
  - `supabase-auth.ts`:
    - `signUp(email, password, { locale, redirectTo })` manda `data: { locale }` y `redirect_to`, y responde `{ ok, tokens }` o `{ ok, confirm: true }`.
    - `verifySignup(tokenHash)`, `resendConfirmation(email, redirectTo)` y `updateLocale(accessToken, locale)`.
    - El motivo nuevo `emailNotConfirmed`.
  - El Supabase simulado (`src/mocks/auth.ts`): los emails `confirm-…` necesitan confirmar; `verify` con `mock-confirm:<email>` (una vez) y `mock-confirm-expired`; `resend`; `PUT /user` con `data`.
  - Tests unitarios con `fetch` falso, y los del mock.

- [x] **T-02 El link del correo y las actions** (M) — LA-41, LA-42, LA-43, LA-44, LA-55 · Depende de T-01
  - `/auth/confirm` (Route Handler): valida `token_hash` y `next`, guarda `asinko-confirm` (`HttpOnly`, `Lax`, 1 h) y redirige a `<next>?confirm=1` (o `welcome` según `landing`).
  - Actions:
    - `signUp`: el `locale` con `getLocale()`, el `redirect_to` a `/auth/confirm`, y `{ confirm: true, email }` sin escribir la sesión.
    - `confirmEmail()` devuelve el destino (`welcomePath`) o `expired`.
    - `resendConfirmation(email)`.
    - `logIn` con `emailNotConfirmed`.
  - Tests: el Route Handler (cookie, redirección, token inválido) y cada action (input inválido, ok, vencido, `rateLimited`, Supabase caído).

- [x] **T-03 Las vistas del modal** (L) — LA-40, LA-42, LA-43, LA-44 · Depende de T-02
  - "Check your email" después del registro: el email, "Send it again" con la espera de 60 s anunciada una vez y "Use another email".
  - "Confirm your email" con `?confirm=1`: [Continue] y, vencido, el mensaje con "Log in" y el formulario para reenviar.
  - En el login: "Confirm your email first…" con "Send it again".
  - Sin JavaScript (`/login?mode=signup`): "Check your email" en la página.
  - En el chunk diferido de los formularios (`auth-gate-forms`), sin importar nada nuevo desde el módulo que viaja en todas las rutas (`seo.md`).
  - Textos en `en`, `es` y `pt`.
  - Tests unitarios de cada vista y estado.

- [x] **T-04 E2E de la confirmación** (M) — LA-40 a LA-46 · Depende de T-03
  - Con los mocks: registrarse con `confirm-…`, ver "Check your email", reenviar y ver la espera, abrir el link, [Continue] y llegar al paso de bienvenida y al onboarding.
  - Link vencido; login sin confirmar con su reenvío; un email común sigue entrando directo.
  - En mobile y desktop, con axe.
  - Al terminar: el texto de las dos plantillas para el backend queda en el documento del punto 2 (hecho) y se prueba contra producción con Eugenio (T-15).

## Páginas legales

- [x] **T-05 El contenido y cuándo se publica** (M) — LA-01, LA-04, LA-05, LA-06
  - Los cinco `.md` en `src/features/legal/content/`. **Hasta tenerlos,** un texto de prueba con la misma forma (un título, secciones y una mención a otra página), marcado como tal.
  - `scripts/legal-import.mjs` y `pnpm legal:import`, que escribe `legal-content.ts`.
  - `legal-pages.ts`, `linkLegalMentions` (`legal-links.ts`) y `legal-published.ts`.
  - `LEGAL_PUBLISHED_ON` en `env.ts` (formato `AAAA-MM-DD`, opcional) y en `.env.example`.
  - Tests: el contenido igual a los `.md`, cada mención, títulos y links existentes sin tocar, publicada o no según el ambiente, la fecha en inglés.

- [x] **T-06 Las cinco páginas** (M) — LA-01 a LA-03, LA-07, LA-08, LA-70, LA-71 · Depende de T-05
  - `LegalMarkdown` (`server-only`, lista blanca, links internos con el idioma, externos con `rel`) y `LegalPage`.
  - Las rutas en `src/app/[locale]/(legal)/`, el 404 sin publicar en producción, `generateMetadata` con el canonical a `/en/<slug>` y `noindex` en `es` y `pt`, y el sitemap.
  - Si los textos tienen tablas: `remark-gfm`, en `libraries.md`.
  - Las cinco suman a `e2e/performance.spec.ts`.
  - Tests unitarios de `LegalMarkdown`, y un e2e: las cinco sin sesión, en los tres idiomas, a 360 px, en los dos temas y con axe.

- [x] **T-07 Los links y la franja** (M) — LA-10 a LA-13, LA-15 · Depende de T-06
  - El layout lee si están publicadas y lo pasa por props.
  - El pie de "Recursos" con las cinco ("Próximamente" sin publicar).
  - `LegalStrip` al final de la columna central, con la frase y los links.
  - Los `<terms>` y `<privacy>` del modal y del onboarding, como links en otra pestaña.
  - Tests unitarios de `LegalStrip` y del pie (publicadas o no), y un e2e: en la home sin sesión se ven la frase y los links a Términos y Privacidad, y llevan a sus páginas.

- [x] **T-08 Las frases de las tesis** (S) — LA-16 a LA-18
  - Debajo de cada tesis (tarjeta y página) y en la cabecera de un activo (Q6).
  - El checkbox de publicar una tesis, con el texto de Federico; se ajustan `publishThesis` (`e2e/fixtures/theses.ts`) y los tests del diálogo.
  - En inglés en los tres idiomas, con `TODO(i18n)`.
  - Tests unitarios de cada lugar.

## Para antes del 04/01

- [x] **T-09 Ocultar Google** (S) — LA-50 a LA-52
  - `NEXT_PUBLIC_GOOGLE_LOGIN` (`on`/`off`) en `env.ts`, `env.client.ts` y `.env.example`.
  - `SocialLogins` sin el botón y `/auth/google` con 404.
  - Tests unitarios de los dos, y un e2e con un build con `off`, si entra en el CI sin otro build: si no, solo unitarios.

- [x] **T-10 El idioma al entrar con Google y al cambiarlo** (S) — LA-56 a LA-58 · Depende de T-01
  - `/auth/callback` guarda `locale` si la cuenta no tiene uno.
  - La action `saveLocale(locale)`, llamada sin esperarla desde el menú del perfil y el "⋯".
  - Tests: el callback con y sin `locale`, la action con y sin sesión y con un idioma inválido, y que un fallo se reporta sin cortar nada.

- [x] **T-11 El banner de Season Tokens** (S) — LA-60, LA-61
  - Fondo claro en los dos temas y la mitad de alto (design § 6).
  - El test del banner, y el de contraste en los dos temas.

- [ ] **T-12 El favicon** (S) — LA-65 · **Espera el archivo de Federico**
  - `favicon.ico` y, según el formato, `icon` y `apple-icon` en `src/app/`.
  - Se verifica con `curl` que el build los sirve.

- [x] **T-13 El backend de desarrollo** (S) — LA-72 · Hecha en `specs/backend-answer-1230` (la dirección llegó el 2026-12-30)
  - `api-integration.md`, el default de `API_SMOKE_BASE_URL` y `.env.example`.

## Cierre

- [x] **T-14 Peso, revisión y guías** (M) · Depende de T-03 a T-11
  - `e2e/performance.spec.ts` y los números en `seo.md`. Si `/quiz` u otra ruta se pasa, se busca qué la empuja antes de proponer subir el tope.
  - `ui-reviewer` sobre las páginas, la franja y las vistas del modal, y sus hallazgos aplicados.
  - Las guías:
    - `security.md § 3`: la confirmación por `token_hash`.
    - `api-integration.md § Sesión`: la confirmación y el idioma en la metadata.
    - `structure.md`: `features/legal` y `scripts/`.
  - `status.md` con lo hecho y lo que espera de afuera.

- [ ] **T-15 Probar contra producción con Eugenio** (S) — LA-47 · Depende de T-04 y de las plantillas del backend
  - Con los registros abiertos un rato: registrarse, recibir el correo en el idioma de la página, confirmar desde otro navegador, link usado, login sin confirmar.
  - El resultado va a `status.md`.

## Criterios → tests

| Criterio      | Test                                                                                                                           |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| LA-01         | `legal-content.test.ts`; e2e de las cinco páginas                                                                              |
| LA-02, LA-03  | e2e: sin sesión, en `en`, `es` y `pt`                                                                                          |
| LA-04         | `legal-links.test.ts`; `legal-markdown.test.tsx`                                                                               |
| LA-05, LA-06  | `legal-published.test.ts`; e2e: el 404 en producción no se puede probar con mocks (`APP_ENV=preview`), se cubre en el unitario |
| LA-07         | e2e: canonical, `hreflang` y `noindex`                                                                                         |
| LA-08         | `legal-markdown.test.tsx`; e2e a 360 px con axe                                                                                |
| LA-10 a LA-13 | `legal-strip.test.tsx`, `site-footer.test.tsx`; e2e de la home sin sesión                                                      |
| LA-15 a LA-18 | Tests de la franja, de la tarjeta y la página de la tesis, de la cabecera del activo y del diálogo de publicar                 |
| LA-30, LA-31  | El documento del punto 2 (hecho)                                                                                               |
| LA-40 a LA-46 | `supabase-auth.test.ts`, tests de las actions y de `/auth/confirm`, de las vistas, y el e2e de la confirmación                 |
| LA-47         | T-15, en `status.md`                                                                                                           |
| LA-50 a LA-52 | `social-logins.test.tsx`, el test de `/auth/google`                                                                            |
| LA-55 a LA-58 | `supabase-auth.test.ts`, `sign-up` y `save-locale` (actions), el test del callback                                             |
| LA-60, LA-61  | `season-tokens-banner.test.tsx`, `tokens-contrast.test.ts`                                                                     |
| LA-65         | T-12, `curl` contra el build                                                                                                   |
| LA-70, LA-71  | e2e con axe en los dos temas; `e2e/performance.spec.ts`                                                                        |
| LA-72         | T-13                                                                                                                           |
