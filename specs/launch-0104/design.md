# Abrir la beta el 04/01 — Design

> **Spec:** `launch-0104` · **Rama:** `feature/launch-0104-spec` · **Estado:** ✅ aprobado (Juan, 2026-12-30)
> **Fase:** 2 de 3 · Requirements aprobados por Juan el 2026-12-30, con las cinco propuestas de las preguntas (Q1 a Q5).

## 0. Lo que se encontró en el código

- **Con la confirmación activada, el registro hoy falla.** Supabase responde `200` con el usuario y **sin tokens**. `tokensSchema` no lo acepta, y el formulario muestra "el servicio no está disponible" (`supabase-auth.ts`, `signUp`). No es un caso borde: así es todo registro en producción.
- **El login sin confirmar** llega como `400` con `error_code: email_not_confirmed`, y hoy se lee como "email o contraseña incorrectos" (`failure`, `refused: 'credentials'`).
- **La recuperación de contraseña ya resuelve un link de Supabase** con `token_hash` (`specs/password-recovery` § 1). El link no llama a Supabase: guarda el token en una cookie y abre un paso del modal. La confirmación usa el mismo camino.
- **Los links legales** viven en el pie de "Recursos" (`site-footer.tsx`, columna izquierda y panel de mobile), como "Próximamente". El modal de cuenta y el onboarding ya tienen el texto de aceptación con `<terms>` y `<privacy>`.
- **No había `remark-gfm`:** `react-markdown` sin él no dibuja tablas. Se sumó con los textos finales, que las tienen (§ 1.3).

## 1. Páginas legales

### 1.1 Rutas

Cinco páginas en `src/app/[locale]/(legal)/{terms,privacy,rules,cookies,risk}/page.tsx`, iguales en los tres idiomas (Q4), fuera de `pathnames`. Cada `page.tsx` solo compone: `<LegalPage slug="terms" />`.

- `(legal)` es un grupo sin `loading.tsx`: la página se resuelve en el servidor y no hay nada que esperar (y un 404 es real, `i18n.md § 404`).
- Van con el shell. Al principio sin columna derecha propia (`@right` caía en su `default.tsx`); desde `specs/legal-pages-polish` LP-01 llevan la del Home.

### 1.2 El contenido

```
src/features/legal/
├── content/
│   ├── terms.md            # Los archivos del backend, tal cual (fuente)
│   ├── …
│   └── legal-content.ts    # Generado: export const LEGAL = { terms: "…", … }
├── lib/
│   ├── legal-pages.ts      # slug → título, archivo y orden (el del pie)
│   ├── legal-links.ts      # Las menciones a otras páginas, como links (LA-04)
│   └── legal-published.ts  # Si se publican y con qué fecha (LA-05, LA-06)
├── components/
│   ├── legal-page.tsx      # Server Component: título, fecha y el texto
│   └── legal-markdown.tsx  # react-markdown con server-only y lista blanca
└── index.ts
scripts/legal-import.mjs    # pnpm legal:import: md → legal-content.ts
```

- **El texto va en un módulo de TypeScript, no se lee del disco.** Leer los `.md` con `fs` en cada pedido depende de que Vercel los incluya en la función (`outputFileTracingIncludes`), y un error ahí recién se ve en producción. `pnpm legal:import` convierte los cinco `.md` en `legal-content.ts` (`JSON.stringify`, sin plantillas que se rompan con un backtick).
- **Un test verifica que `legal-content.ts` es igual a los `.md`:** si alguien cambia un `.md` sin correr el script, falla el CI.
- **Cuando Eugenio confirme el texto final:** se reemplazan los `.md`, se corre `pnpm legal:import` y se commitea.

### 1.3 Cómo se dibuja

`LegalMarkdown` sigue las reglas de `post-markdown.tsx` (`security.md § 1`):

- `import 'server-only'`: no llega al navegador (LA-71).
- Sin HTML crudo (`skipHtml`). Lista blanca: `h1`–`h3`, `p`, `ul`, `ol`, `li`, `strong`, `em`, `a`, `blockquote`, `hr` y, si hace falta, `table`.
- **Links:** los internos (`/privacy`, `/rules`…) con el `Link` localizado; los externos (`mailto:info@asinko.com`, `https:`) con `rel="noopener noreferrer"`. Cualquier otro esquema queda como texto.
- **Títulos:** el `#` del archivo es el H1 de la página. Los demás bajan sin saltos, como los escribió Federico. Si un archivo salta de nivel, se corrige en el `.md`.
- **Tablas:** privacidad y cookies las tienen, así que se sumó `remark-gfm` (MIT, solo servidor, sin peso en el cliente; anotado en `libraries.md`). Tres columnas entran en 360 px con el texto partido; una tabla que igual no entre se desplaza sola, nunca la página (2026-12-30).
- **Estilos:** `type-post-body` con interlineado amplio, ancho máximo de lectura (`max-w-prose`), `type-page-title` para el H1. Mobile first, sin scroll horizontal a 360 px (las tablas, con `overflow-x-auto`).

### 1.4 Las menciones a otras páginas (LA-04)

`linkLegalMentions(markdown, current)` recorre el texto antes de dibujarlo y convierte en link cada nombre de otra página:

| Texto             | Va a       |
| ----------------- | ---------- |
| `Terms of Use`    | `/terms`   |
| `Privacy Policy`  | `/privacy` |
| `Community Rules` | `/rules`   |
| `Cookie Policy`   | `/cookies` |
| `Risk Disclosure` | `/risk`    |

- Solo fuera de títulos (`#`) y de links que ya existen, y nunca la página a sí misma.
- La ruta es relativa (`/privacy`): `LegalMarkdown` le agrega el idioma de la URL.
- Con tests: cada nombre, un título que no se toca, un link existente que no se duplica.
- Si el texto final usa otras formas ("our Terms"), se suman a la tabla cuando lleguen los archivos.

### 1.5 Publicar y la fecha (LA-05, LA-06, Q1)

**Una variable con la fecha:** `LEGAL_PUBLISHED_ON=2027-01-04` (servidor, `env.ts`, formato `AAAA-MM-DD`).

- **Con fecha:** las páginas se ven en todos los ambientes y `[date of publication]` se reemplaza por esa fecha, escrita en inglés ("January 4, 2027").
- **Sin fecha:** en producción dan 404 y los links siguen como "Próximamente". En preview y desarrollo se ven igual, con `[date of publication]` como "Not published yet", para revisarlas.
- Es una sola variable en vez de dos (`LEGAL_PUBLISHED` y la fecha): publicar es poner la fecha del día y hacer un deploy, sin tocar código. Es un cambio menor a lo aprobado en Q1.
- El pie y el modal necesitan saber si se publicaron, y son componentes de cliente. El layout lo lee del servidor y lo pasa por props (es un booleano): no hace falta una variable `NEXT_PUBLIC_*`.

### 1.6 SEO (LA-07, Q2)

- `generateMetadata`: el título de la página en el idioma de la URL, con los nombres del pie (`siteFooter.links`: "Terms of Use · ASINKO", "Términos de uso · ASINKO"; LA-03, Juan 2027-01-01), una descripción corta en inglés y el canonical.
- **El canonical de las tres apunta a `/en/<slug>`**, con `hreflang` de los tres idiomas. `/es/<slug>` y `/pt/<slug>` llevan `noindex, follow`.
- El sitemap incluye solo las cinco en inglés, y solo si están publicadas. Se genera en el build, como `robots.txt`: en Vercel, cambiar la variable ya pide un deploy nuevo, que lo vuelve a generar.

### 1.7 Dónde van los links

| Dónde                                 | Qué                                                                                                                                                    |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Pie de "Recursos" (`site-footer.tsx`) | Las cinco, en el orden de la tabla del pedido. Reemplazan a "Rules", "Privacy" y "Terms" (LA-12). Con las páginas sin publicar, "Próximamente" (LA-13) |
| La franja legal (§ 1.8)               | La frase del pie y Términos y Privacidad, visibles sin sesión en la home a cualquier tamaño (LA-10, LA-15)                                             |
| Modal de cuenta, email y Google       | El texto "By continuing, you agree to our Terms and Privacy Policy", ya existe: sus `<terms>` y `<privacy>` pasan a ser links (LA-11)                  |
| Checkbox del onboarding               | Lo mismo                                                                                                                                               |

- **"Rules" del pie hoy son las reglas de la comunidad:** pasan a ser `Community Rules` (`/rules`).
- Los links del modal abren en otra pestaña (`target="_blank"`): quien se está registrando no pierde lo que escribió.

### 1.8 La franja legal y las frases (LA-15 a LA-18)

**Una franja al final de la columna central** (`LegalStrip`, organismo en `components/organisms/site-footer/`), en todas las páginas:

```
Not financial advice. Investing involves risk of loss.
Terms of Use · Privacy Policy · Community Rules · Cookie Policy · Risk Disclosure
```

- `type-meta text-muted-foreground`, separada por un borde arriba. Es un `<footer>` fuera de `<main>`, en una tercera fila de la grilla bajo la columna central (`AppShell`, prop `footer`): adentro de `<main>`, la subgrilla del banner de un grupo no le deja lugar.
- Está en el HTML desde el servidor: Google la ve en la home sin sesión, en mobile y en desktop (`seo.md § Mobile first indexing`).
- Al final de un feed con "Cargar más" queda abajo de todo, y no molesta.
- Sin las páginas publicadas, la frase se ve igual y los links no.

**Las otras dos frases:**

- **Debajo de cada tesis** (tarjeta y página, `thesis-card.tsx` y la página de la tesis) y **en la página de un activo**, bajo su cabecera: "This is the author’s opinion, not financial advice. The author may hold a position in this asset." En la página del activo, sin "the author": "Theses here are their authors’ opinions, not financial advice." (Q6).
- **El checkbox de publicar una tesis** (`composer.thesis.confirm.disclaimer`): el texto de Federico. Cambia la etiqueta, así que se ajustan la fixture `publishThesis` (`e2e/fixtures/theses.ts`) y los tests del diálogo.
- Las tres en inglés en los tres idiomas, con `TODO(i18n)` (LA-18, Q3).

## 2. Datos para los textos (LA-30)

Hecho: `/Users/juanse/programming/asinko/para-backend-2026-12-30-datos-legales.md`. Si el § 3 o el § 5 de este design suman una cookie o un dato, se actualiza ese documento (la cookie `asinko-confirm`).

## 3. Confirmación del email

### 3.1 El camino

```
Registro ─► Supabase: 200 sin tokens ─► "Check your email" (en el modal)
                                             │ Reenviar (cada 60 s)
Correo ─► /auth/confirm?token_hash=…&next=…  │
            │ guarda el token en asinko-confirm (HttpOnly) y redirige
            ▼
        <next>?confirm=1 ─► el modal abre "Confirm your email" ─► [Continue]
            │ confirmEmail(): POST /auth/v1/verify { type: 'signup', token_hash }
            ├─ ok ─► sesión ─► paso de bienvenida (username, foto, términos) ─► onboarding
            └─ vencido o usado ─► "This link has expired or was already used"
                                   Log in · Send a new link (con el email)
```

**Por qué un botón y no confirmar al abrir el link:** los escáneres de correo (Outlook, algunos antivirus) abren los links antes que la persona. Si `/auth/confirm` llamara a Supabase, el escáner gastaría el token, y la persona llegaría a "link vencido". Es la misma decisión de la recuperación (`specs/password-recovery` § 1). Cuesta un toque más y evita el caso más confuso.

### 3.2 Supabase

`supabase-auth.ts`:

| Función                         | Llamada                                                                      | Resultado                                                                          |
| ------------------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `signUp(email, password, opts)` | `POST /signup?redirect_to=<confirm>` `{ email, password, data: { locale } }` | Tokens → `{ ok, tokens }` (como hoy). Usuario sin tokens → `{ ok, confirm: true }` |
| `verifySignup(tokenHash)`       | `POST /verify` `{ type: 'signup', token_hash }`                              | Tokens, o `expired`                                                                |
| `resendConfirmation(email, to)` | `POST /resend?redirect_to=<confirm>` `{ type: 'signup', email }`             | `ok`, o `rateLimited` (429, `over_email_send_rate_limit`)                          |
| `failure`                       | `error_code: email_not_confirmed`                                            | Nuevo motivo: `emailNotConfirmed`                                                  |

- **`redirect_to`** es `https://<sitio>/auth/confirm?next=<next>&landing=<landing>`, armado en el servidor con `NEXT_PUBLIC_SITE_URL` y `safeNext`.
- **Un email que ya tiene cuenta:** con la confirmación activada, Supabase responde como si la creara, para no decir si existe. La web muestra "Check your email" igual: no se distingue.
- **`resendConfirmation`**, como `recover`: un rechazo por el email nunca se muestra (no dice si existe). Solo `rateLimited` y `unavailable`.

**Lo que tiene que hacer el backend** (se lo pasamos con el § 2):

1. La plantilla **"Confirm signup"**, en los tres idiomas, con este link (igual a la de recuperación):

   ```html
   <a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=signup">Confirm your email</a>
   ```

2. `https://beta.asinko.com/auth/confirm` en las **Redirect URLs** de Supabase (y la de preview, para probar).

### 3.3 Las piezas

| Pieza                                | Qué hace                                                                                                                                                                                                                                                                                        |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `signUp` (action)                    | Si Supabase pide confirmar: no escribe la sesión y devuelve `{ confirm: true, email }`. El `locale` sale de `getLocale()` (LA-55)                                                                                                                                                               |
| `/auth/confirm` (Route Handler)      | Valida `token_hash` (zod) y `next` (`safeNext`). Guarda en `asinko-confirm` (`HttpOnly`, `Lax`, 1 h) el token, `next` y `landing` (así [Continue] no necesita nada de la página) y redirige a `<next>?confirm=1`. Sin token válido, redirige igual: el paso dice "vencido". No llama a Supabase |
| `confirmEmail()` (action)            | Lee la cookie, llama a `verifySignup`, escribe la sesión y borra la cookie. Devuelve el destino: `welcomePath(next, landing)`, como el login con Google                                                                                                                                         |
| `resendConfirmation(email)` (action) | Valida el email y llama a Supabase. Devuelve `ok` o `rateLimited`                                                                                                                                                                                                                               |
| Vista `checkEmail` del modal         | "Check your email", el email, "Didn't get it? Send it again" con 60 s de espera visible, y "Use another email" (vuelve al registro)                                                                                                                                                             |
| Vista `confirm` del modal            | Se abre con `?confirm=1` (como `?reset=1`). "Confirm your email" y [Continue]. Vencido: el mensaje, "Log in" y el formulario para reenviar                                                                                                                                                      |
| `logIn` (action) y el formulario     | `emailNotConfirmed` → "Confirm your email first. We sent you a link when you signed up." con "Send it again" (el email del campo)                                                                                                                                                               |

- **Las vistas viven en el chunk diferido de los formularios** del modal, como la recuperación: no suman peso a la primera carga, salvo la entrada del manifiesto (§ 6).
- **La espera de 60 s** se cuenta en el cliente desde el último envío; si Supabase igual responde 429, se dice "Wait a minute and try again".
- **Sin JavaScript** (`/login?mode=signup`): el registro muestra "Check your email" en la página; reenviar necesita JavaScript.

### 3.4 Mocks (LA-45, LA-46)

En el Supabase simulado (`src/mocks/auth.ts`):

- Un email que empieza con `confirm-` (`confirm-ana@asinko.dev`) **necesita confirmar**: el registro responde sin tokens y el login, `email_not_confirmed`.
- El token del link es `mock-confirm:<email>`; `verify` lo acepta una vez. `mock-confirm-expired` responde vencido.
- Para probarlo a mano: `/auth/confirm?token_hash=mock-confirm:confirm-ana@asinko.dev&type=signup&next=/en`.
- Cualquier otro email sigue como hoy (confirmación apagada).

## 4. Botón de Google (LA-50 a LA-52)

- **`NEXT_PUBLIC_GOOGLE_LOGIN`**: `on` (por defecto) u `off`. Se valida en `env.ts` y el navegador la lee de `env.client.ts`.
- **`SocialLogins`** no dibuja el botón con `off`. Lo usan el modal, la página de login y la tarjeta para unirse: ninguno necesita cambiar.
- **`/auth/google`** responde 404 con `off` (lee la misma variable desde `env.ts`).
- Es `NEXT_PUBLIC_*` porque el botón vive en componentes de cliente. Se inyecta en el build: un cambio en Vercel necesita un deploy nuevo, que el backend ya dice que hace falta para cualquier variable.

## 5. Idioma de los correos (LA-55 a LA-58)

| Cuándo                          | Dónde                                      | Cómo                                                                                        |
| ------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------- |
| Al registrarse con email        | `signUp` (action)                          | `data: { locale }` en el `POST /signup`, con `getLocale()`                                  |
| Primer login con Google         | `/auth/callback`                           | Si `user_metadata.locale` no está, `PUT /user { data: { locale } }` con el idioma de `next` |
| Al cambiar de idioma con sesión | Menú del perfil y "⋯" (`*-menu-popup.tsx`) | Una action `saveLocale(locale)`, sin esperarla. Sin sesión, no hace nada                    |

- **`updateLocale(accessToken, locale)`** en `supabase-auth.ts`: `PUT /auth/v1/user` `{ data: { locale } }`. Supabase junta `data` con la metadata que ya existe.
- **Nunca interrumpe nada (LA-58):** si falla, `reportError` sin email ni id, y el flujo sigue.
- **El valor es siempre `en`, `es` o `pt`:** sale de `routing.locales`, validado con zod.
- **Por qué una action y no el proxy:** el proxy podría actualizarla al ver otro idioma en la URL, pero un link compartido en `/es/…` cambiaría el idioma de los correos de alguien que no lo eligió.

## 6. Banner de Season Tokens (LA-60, LA-61, Q5)

En `season-tokens-banner.tsx`:

- **Fondo claro en los dos temas:** el de hoy en el tema oscuro (`bg-surface`, borde y `text-foreground`) pasa a ser el de los dos. Los chips internos, con `bg-muted`.
- **Más chico:** menos relleno (`p-3`), el título en `type-post-title` (17 px) en vez de `text-xl`, y el hexágono decorativo a la mitad (`size-16`). Queda cerca de la mitad del alto de hoy.
- El azul del logo sigue solo en el hexágono (`design-system.md`). El contraste lo mide `tokens-contrast.test.ts` (ya cubre `surface` y `foreground`).
- No cambia el JS: es el mismo componente de servidor.

## 7. Favicon (LA-65)

- `src/app/favicon.ico` se reemplaza por el de Federico. Si viene en PNG o SVG, además `src/app/icon.png` (o `icon.svg`) y `apple-icon.png` (180 × 180), que Next sirve solos.
- Si viene en un solo tamaño, se generan los demás desde ese archivo, sin redibujarlo.

## 8. Desarrollo contra el backend (LA-72)

`asinko-app-web.vercel.app` ahora es producción. Se actualizan:

- `api-integration.md` (tabla de configuración y `pnpm api:smoke`) y el default de `API_SMOKE_BASE_URL` a la dirección `-git-dev-`. **Pendiente:** la dirección exacta (está en Preview, en Vercel).
- `.env.example`.

Cada uno cambia su `.env.local`: no se toca desde acá.

## 9. Estados y errores

| Caso                              | Qué ve la persona                                                               |
| --------------------------------- | ------------------------------------------------------------------------------- |
| Legal sin publicar, en producción | 404; los links, "Próximamente"                                                  |
| Legal en `/es/…`                  | El texto en inglés, con el shell en español                                     |
| Registro con confirmación         | "Check your email"                                                              |
| Reenviar antes de 60 s            | El botón espera, con los segundos que faltan                                    |
| Supabase limita el reenvío        | "Wait a minute and try again"                                                   |
| Link vencido o usado              | "This link has expired or was already used", Log in y Send a new link           |
| Login sin confirmar               | "Confirm your email first…" y Send it again                                     |
| Supabase caído                    | El error de siempre: "We couldn't reach the server" (`auth.errors.unavailable`) |
| Falla guardar el idioma           | Nada visible; se reporta                                                        |
| Google apagado                    | Sin botón; `/auth/google`, 404                                                  |

## 10. Accesibilidad y performance

- Las páginas legales: un H1, jerarquía sin saltos, links con nombre propio (el de la página), legibles a 200 % de zoom.
- La espera de 60 s se anuncia una vez (`aria-live="polite"`), no cada segundo.
- La vista "Check your email" toma el foco en su título al aparecer.
- **Peso de JS:** las páginas legales y la franja son de servidor. Las vistas nuevas del modal van en el chunk diferido; el manifiesto suma su entrada en todas las rutas (unos 0,1 KB). `saveLocale` en los dos menús, unos 0,1 KB más. Se mide con `e2e/performance.spec.ts` y se anota en `seo.md`. Hoy el margen es 1,4 KB en un grupo y 0,2 KB en `/quiz`: **`/quiz` puede pasarse.** Si se pasa, se mide qué lo empuja antes de proponer subir el tope.

## 11. Tests

| Qué                                    | Test                                                                                                                                                                                                |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `linkLegalMentions`, `legal-published` | Unitarios                                                                                                                                                                                           |
| `legal-content.ts` igual a los `.md`   | Unitario                                                                                                                                                                                            |
| `LegalMarkdown`                        | Unitario: lista blanca, links internos con idioma, esquemas no permitidos como texto                                                                                                                |
| `supabase-auth.ts`                     | Unitarios con `fetch` falso: signup con y sin tokens, `verifySignup`, `resend`, `email_not_confirmed`, `updateLocale`                                                                               |
| Actions                                | `signUp`, `confirmEmail`, `resendConfirmation`, `logIn`, `saveLocale`: input inválido, sin sesión, fallos                                                                                           |
| `/auth/confirm`, `/auth/google`        | Unitarios del Route Handler (cookie, redirección, 404 con Google apagado)                                                                                                                           |
| Vistas del modal                       | Unitarios: "Check your email", la espera, vencido                                                                                                                                                   |
| Flujos                                 | e2e: las cinco páginas (sin sesión, en los tres idiomas, 360 px, axe), los links del pie y de la franja, registro con confirmación con los mocks, login sin confirmar, link vencido, Google apagado |

## 12. Preguntas

- **Q6.** En la página de un activo, la frase de Federico habla de "the author" y la página tiene varios. Propuesta: "Theses here are their authors’ opinions, not financial advice." en la cabecera del activo, y la frase de Federico tal cual debajo de cada tesis. ¿Se la pasamos a Federico o la dejamos así?
- **Q7.** Para publicar, una sola variable con la fecha (`LEGAL_PUBLISHED_ON`) en vez de `LEGAL_PUBLISHED=true` (§ 1.5). ¿Va?
