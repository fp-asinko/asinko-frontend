# Menú del perfil y Ajustes — Design

> **Estado:** aprobado por el PO el 2026-12-07 ("si").

## 1. Piezas y dónde viven

```
src/components/organisms/app-shell/
├── profile-menu.tsx            # 'use client': el botón de la foto (barra de arriba) y "Perfil" (barra de abajo)
├── profile-menu-popup.tsx      # diferido: el desplegable (desktop), el panel lateral (mobile) y sus links, en un solo módulo
├── site-header.tsx             # con sesión: la foto abre el menú y no hay "⋯"
└── bottom-nav.tsx              # con sesión: "Perfil" abre el panel

src/features/settings/          # feature nuevo
├── actions/send-password-email.action.ts   # "Cambiar contraseña": el mail de recuperación
├── schemas/settings-params.schema.ts       # ?tab=
└── components/
    ├── settings-page.tsx       # H1, pestañas, la pestaña activa y la sección Cuenta
    ├── settings-tabs.tsx
    ├── account-actions.tsx     # cambiar contraseña y cerrar sesión (cliente)
    └── preferences-section.tsx # idioma y modo oscuro

src/lib/auth/account-email.ts  # server-only: el email de la cuenta (GET /auth/v1/user); en lib porque con mocks usa el email demo, y un feature no importa de mocks
src/features/notifications/components/notification-settings-loader.tsx   # las preferencias, diferidas para Ajustes (traen sonner)
src/i18n/settings-path.ts      # SETTINGS_SEGMENT y settingsPath(): en i18n, como submit-path, porque el menú (un organismo) lo usa
src/lib/arrival-flag.ts        # ?edit=1 / ?drafts=1: los lee una vez y los saca de la URL (§ 4)

src/app/[locale]/{settings,ajustes,configuracoes}/page.tsx   # tres carpetas, como search/buscar/busca
```

- **El menú es un organismo:** no conoce el negocio. El layout le pasa `profileHref`, `username` y la foto, como hoy a la barra. Cerrar sesión, el idioma y el tema ya son del shell (`useAuthGate`, next-intl, next-themes).
- **La pestaña Notificaciones:** `NotificationSettings` es del feature `notifications`, y los features no se importan entre sí. La página (`app/`) lo pasa como slot a `SettingsPage`, como la búsqueda hace con los posts del feed.
- **Cambiar de idioma** (conservando la página y los filtros) queda escrito en el "⋯", en el menú y en Preferencias, tres líneas cada uno. Un módulo compartido entre cargas diferidas suma una entrada al manifiesto de todas las rutas (`seo.md`); se probó y se volvió atrás. El "⋯" queda solo sin sesión.

## 2. El menú

### Desktop (PM-01 a PM-05)

- **El botón:** la foto (o el ícono de persona) dentro de un `<button>` con `aria-haspopup="menu"` y el nombre "Perfil: menú de tu cuenta", que empieza con lo que dice la barra de abajo (WCAG 2.5.3). Su `HoverHint` dice "Tu perfil", como hoy.
- **El desplegable:** el `DropdownMenu` de shadcn (Base UI), alineado a la derecha, de 260 px. Lo mismo que el "⋯": se carga al primer toque y se precarga al pasar el mouse o con el foco (`seo.md`).
- **Encabezado (PM-02):** tu foto, "Ver perfil" y `@usuario`, como Reddit. El nombre visible no está en la sesión: mostrarlo pediría el perfil en cada página, y Reddit tampoco lo muestra ahí.
- **Opciones (PM-03):**

  | Opción        | Ícono (lucide)  | Hace                                                                            |
  | ------------- | --------------- | ------------------------------------------------------------------------------- |
  | Ver perfil    | (tu foto)       | `/user/{username}`                                                              |
  | Editar perfil | `PencilIcon`    | `/user/{username}?edit=1`: tu página abre la ventana de edición al llegar (§ 4) |
  | Borradores    | `FileTextIcon`  | `/submit?drafts=1`: crear post abre su ventana de Borradores al llegar (§ 4)    |
  | Logros        | `TrophyIcon`    | `/user/{username}/achievements`                                                 |
  | Idioma        | `LanguagesIcon` | Los tres, como `DropdownMenuRadioGroup`, con el actual marcado                  |
  | Modo oscuro   | `MoonIcon`      | Un `DropdownMenuCheckboxItem` dibujado como interruptor                         |
  | Ajustes       | `SettingsIcon`  | `settingsPath(locale)`                                                          |
  | Cerrar sesión | `LogOutIcon`    | `logOut()` del `AuthGate`                                                       |

  Los links son `DropdownMenuItem` con `render={<Link />}`: se abren con Enter y ctrl/⌘ abre otra pestaña.

### Mobile (PM-06, PM-07)

- **El panel:** el `Sheet` de shadcn con `side="right"`, de alto completo (`h-dvh`) y ancho `min(320px, 85vw)`, con las áreas seguras. Arriba, la X ("Cerrar"). Las mismas opciones (en el mismo módulo que el desplegable), como lista de links y botones de 48 px de alto. Idioma y modo oscuro van como un grupo de opciones (`role="radiogroup"`) y un `Switch` de shadcn.
- **El botón Atrás del sistema:** el mismo mecanismo que la pantalla completa de búsqueda: `history.pushState(null, …)` al abrir y `popstate` para cerrar (`specs/search` § 6).
- **Un solo módulo diferido** para el desplegable y el panel (`profile-menu-popup.tsx`, con un `mode`), como el buscador. Cada carga diferida suma al manifiesto de todas las rutas.
- **Sin sesión**, "Perfil" sigue abriendo el modal de cuenta (`GatedComingSoon`), y el "⋯" sigue en la barra de arriba.

## 3. Ajustes (PM-08 a PM-12)

- **Rutas:** `/en/settings`, `/es/ajustes` y `/pt/configuracoes`, en tres carpetas. `checkSettingsSegment` redirige con 308 la palabra de otro idioma, como la búsqueda. Fuera de `(main)` y sin `loading.tsx`.
- **Sin sesión:** `redirect` al modal de cuenta con `?next=` relativo a la misma pestaña, como las otras páginas privadas (`specs/auth`).
- **Pestañas:** links con `aria-current`, como las de la búsqueda (`?tab=account|preferences|notifications`). Lo que no se reconoce cae en Cuenta.
- **Cuenta:**
  - **Email:** `account-email.ts` (`src/lib/auth`) pide `GET /auth/v1/user` a Supabase con el access token de la sesión, desde el servidor. Si falla, la fila dice que no se pudo cargar y lo demás sigue andando. Con mocks responde el Supabase simulado (`src/mocks/auth.ts`).
  - **Cambiar contraseña:** `sendPasswordEmail()` (Server Action) busca el email de la sesión en el servidor, nunca uno que mande el cliente, y llama a `supabaseAuth.recover()` con la vuelta a `/reset-password` (`specs/password-recovery`). Lo confirma con un mensaje debajo del botón (`role="status"`), no con un toast: sonner no puede viajar con lo que una página carga de entrada (`seo.md`) y el botón queda deshabilitado mientras sale. Hasta P-050, el mail sale del SMTP de Supabase, con su límite por hora.
  - **Cerrar sesión:** un botón con `logOut()`.
- **Preferencias:** idioma como `RadioGroup` de shadcn (cambia de idioma en la misma pestaña) y modo oscuro como `Switch`.
- **Notificaciones:** el slot con `NotificationSettings`, tal cual (`specs/notification-settings`).
- **Metadata:** "Ajustes", `noindex`, canonical y `hreflang` a las tres carpetas.
- **Columna derecha:** la de siempre, solo el pie (`@right/[...rest]`).

## 4. Dos aperturas al llegar

- **`/user/{username}?edit=1`:** si la página es la tuya, abre la ventana de edición al montar (`useOpenEditProfile`) y saca el parámetro con `history.replaceState(null, '', …)`, así un recargar no la vuelve a abrir. En la página de otro se ignora.
- **`/submit?drafts=1`:** abre la ventana de Borradores al montar, y saca el parámetro igual. Sin borradores, muestra su vacío.

## 5. Textos

Namespace `profileMenu` (cliente: se suma a `CLIENT_NAMESPACES`) y `settings` (servidor y la sección de preferencias, cliente).

| Clave                           | en                                            |
| ------------------------------- | --------------------------------------------- |
| `profileMenu.label`             | Your account menu                             |
| `profileMenu.viewProfile`       | View profile                                  |
| `profileMenu.editProfile`       | Edit profile                                  |
| `profileMenu.drafts`            | Drafts                                        |
| `profileMenu.achievements`      | Achievements                                  |
| `profileMenu.language`          | Language                                      |
| `profileMenu.darkMode`          | Dark mode                                     |
| `profileMenu.settings`          | Settings                                      |
| `profileMenu.close`             | Close                                         |
| `settings.title`                | Settings                                      |
| `settings.tabs.*`               | Account / Preferences / Notifications         |
| `settings.account.email`        | Email                                         |
| `settings.account.password`     | Change password                               |
| `settings.account.passwordSent` | We sent you an email to choose a new password |
| `settings.account.unavailable`  | We couldn’t load your email                   |

"Cerrar sesión", "Idioma", los idiomas y "Modo oscuro" reusan las claves que ya existen (`authGate.menu`, `common`).

## 6. Presupuesto de JS

El menú reemplaza al link del perfil y, con sesión, al "⋯": un botón chico más un módulo diferido, como el "⋯" hoy. Se mide en la tarea 3, antes de seguir. Si el perfil (241,3 KB, tope 242) pasa el tope, se frena y se le pregunta al PO.

**Medido el 2026-12-07:** +1 KB en todas las rutas (perfil 242,3, grupo 242,1). Juntar el desplegable, el panel y sus links en un solo módulo no lo bajó. **El PO subió el tope a 243 KB.**

## 7. Accesibilidad

- **Desplegable:** el patrón de menú de WAI-ARIA (Base UI): flechas, Home/End, Esc devuelve el foco al botón.
- **Panel:** diálogo modal con el foco atrapado, título "Menú de tu cuenta" solo para el lector de pantalla y el foco de vuelta en "Perfil".
- **Interruptores:** `Switch` con su nombre ("Modo oscuro"). Áreas táctiles de 44 px o más en mobile.
