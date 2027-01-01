# Variables de entorno

> Qué variables usa `asinko-web`, cuáles hacen falta en cada ambiente y, en detalle, **cómo configurar el ambiente DEV** (la rama `develop`) en Vercel.
> Las valida el build con zod (`src/lib/env-schema.ts`, aplicado en `src/env.ts`). Si falta una obligatoria o una regla no se cumple, **el build falla** y dice cuál.

## Reglas generales

- **Nunca** se pegan valores reales en el repo, en un issue, en un chat ni en un prompt de IA ([`security.md`](../ai-guidelines/security.md)). Viven en las variables del proyecto de Vercel o en el gestor de secretos del equipo.
- Las `NEXT_PUBLIC_*` llegan al navegador: nunca un secreto con ese prefijo. Next las escribe en el código al compilar. El resto solo existen en el servidor.
- En Vercel, **cualquier cambio de una variable pide un redeploy** para aplicarse.
- `APP_ENV` es el que manda, no `NODE_ENV`: los deploys de Vercel corren siempre con `NODE_ENV=production`.

## Todas las variables

| Variable                   | Obligatoria | Qué es                                                                                                                                                                                                          |
| -------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `APP_ENV`                  | Sí          | `development`, `preview` o `production`. Decide si el sitio se indexa (solo en `production`) y si se permiten los mocks y el login de desarrollo (en `production`, no).                                         |
| `NEXT_PUBLIC_SITE_URL`     | Sí          | URL pública de ese deploy, sin barra al final. Canonical, `metadataBase`, sitemap e imágenes para compartir.                                                                                                    |
| `API_BASE_URL`             | Sí          | URL base del backend `asinko-app`, sin `/api/v1`.                                                                                                                                                               |
| `API_MOCKS`                | No          | `true`, `missing` o `false` (por defecto `false`). Ver [`api-integration.md § Mocks`](../ai-guidelines/api-integration.md). Con `APP_ENV=production` tiene que ser `false`.                                     |
| `API_TIMEOUT_MS`           | No          | Cuánto espera cada pedido al backend, en ms (1000 a 60000; por defecto 10000).                                                                                                                                  |
| `SENTRY_DSN`               | No          | DSN de Sentry para el servidor. Sin él, Sentry queda apagado.                                                                                                                                                   |
| `NEXT_PUBLIC_SENTRY_DSN`   | No          | DSN de Sentry para el navegador (el mismo proyecto).                                                                                                                                                            |
| `SUPABASE_URL`             | Producción  | URL del proyecto Supabase **del backend**, para el login (specs/auth).                                                                                                                                          |
| `SUPABASE_ANON_KEY`        | Producción  | La anon key de ese proyecto (la pública, **nunca** la `service_role`).                                                                                                                                          |
| `API_FRONT_KEY`            | Producción  | Secreto compartido con el backend para su límite de pedidos (`specs/rate-limit-ip`). 32 caracteres o más, uno por ambiente; lo genera el backend.                                                               |
| `RESEND_API_KEY`           | Producción  | Key de Resend para mandar los reportes de bugs (`specs/beta`). Sin ella, fuera de producción el envío se simula y no llega nada.                                                                                |
| `BUG_REPORT_FROM`          | No          | Remitente de los reportes de bugs, de un dominio verificado en Resend. Por defecto `Asinko beta <dev@asinko.com>`.                                                                                              |
| `LEGAL_PUBLISHED_ON`       | No          | Día en que se publicaron las páginas legales, `YYYY-MM-DD` (`specs/launch-0104`). Sin ella, en producción dan 404 y sus links dicen "Próximamente". El sitemap se arma en el build: cambiarla pide un redeploy. |
| `NEXT_PUBLIC_GOOGLE_LOGIN` | No          | `on` (por defecto) u `off`. Con `off` no está "Continue with Google" y `/auth/google` da 404.                                                                                                                   |
| `QUIZ_ENABLED`             | No          | `true` o `false`. Sin valor, el cuestionario del gran inversor está prendido en development y preview, y apagado en producción (`specs/investor-quiz`).                                                         |

Sin `SUPABASE_URL` y `SUPABASE_ANON_KEY`, el login dice que no está disponible y la app funciona igual, sin sesión. En producción son obligatorias: el build falla sin ellas.

Con `APP_ENV=production`, el build también falla sin `API_FRONT_KEY` ni `RESEND_API_KEY`. Para `RESEND_API_KEY`, antes hay que verificar en Resend el dominio del remitente (asinko.com).

## Ambiente DEV (`develop`): lo que hace falta hoy

Objetivo: el backend real de `dev` para todo lo que ya existe, y mocks solo para lo que el backend todavía no tiene (logros, widgets de los grupos, "abierto a", marcas), con el login real para probar escrituras.

| Variable               | Valor en DEV                                                                                                   | ¿Secreto?                           |
| ---------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `APP_ENV`              | `development`                                                                                                  | No                                  |
| `NEXT_PUBLIC_SITE_URL` | La URL del deploy de `develop` en Vercel (por ejemplo `https://asinko-web-dev.vercel.app`)                     | No                                  |
| `API_BASE_URL`         | `https://asinko-app-web-git-dev-asinko1.vercel.app` (la rama `dev`; `asinko-app-web.vercel.app` es producción) | No                                  |
| `API_MOCKS`            | `missing`                                                                                                      | No                                  |
| `SUPABASE_URL`         | La `NEXT_PUBLIC_SUPABASE_URL` de `asinko-app` en su ambiente `dev`                                             | No                                  |
| `SUPABASE_ANON_KEY`    | La `NEXT_PUBLIC_SUPABASE_ANON_KEY` de `asinko-app` en su ambiente `dev`                                        | Pública, pero no se pega en el repo |

**No hacen falta en DEV:** `API_TIMEOUT_MS` (el default alcanza contra el backend en Vercel), `SENTRY_DSN` y `NEXT_PUBLIC_SENTRY_DSN` (opcionales; si se cargan, los errores de DEV llegan a Sentry).

Para probar con sesión, cada dev crea su cuenta con el propio "Crear cuenta" del sitio (o entra con Google).

### Qué se ve con esta configuración

- Feed, comunidades, perfiles, activos, comentarios, votos, borradores y destacados: contra el backend real de `dev`.
- **Logros** y **widgets**: desde los mocks, con los usuarios y grupos reales (cada persona tiene una vitrina de ejemplo; cada grupo de `dev`, sus widgets). Lo que un moderador guarda en un widget vive en la memoria de esa instancia: puede perderse en un redeploy o no verse desde otro dispositivo, hasta la fase 3 del backend.
- **Log in** y **Crear cuenta** en la barra superior, contra el Supabase de `dev`. Todo lo que escribe una cuenta (posts, votos, perfil) va a la base de `dev`.
- El sitio no se indexa: `noindex` y `robots.txt` cerrado.

### Configuración del proyecto en Vercel

- **Node.js:** 24.x (Settings → General → Node.js Version). El repo pide `>=24 <25`.
- **Gestor de paquetes:** pnpm, tomado de `packageManager` (`pnpm@11.1.3`) con Corepack. Si Vercel usa otra versión, agregar la variable `ENABLE_EXPERIMENTAL_COREPACK=1`.
- **Build:** los comandos por defecto de Next (`pnpm install`, `pnpm build`). No hace falta token de Sentry: el build no sube source maps.
- **Rama:** `develop` como rama del ambiente DEV (Preview con dominio fijo, o un proyecto propio).
- Cargar las variables **en el ambiente que construye `develop`** (Preview, si DEV es un deploy de preview) y hacer un redeploy después de cada cambio.

### Cómo verificar que quedó bien

1. Abrir el deploy: el pie de la columna derecha dice **Version 0.1.0** y arriba aparecen **Log in** y **Crear cuenta**.
2. Entrar con una cuenta (email o Google): la barra muestra el acceso al perfil.
3. El perfil de esa cuenta muestra la tarjeta de **Logros**; un grupo como `#macro`, sus **widgets**.
4. Crear un post con imagen y verlo en su página. La imagen tiene que salir del Storage de Supabase de `dev`.
5. Si el build falla, el log de Vercel dice qué variable falta o qué regla no se cumple (por ejemplo `API_MOCKS must be false when APP_ENV is production`).

## Los otros ambientes

| Variable                               | QA (`staging`)         | Producción (`main`)      |
| -------------------------------------- | ---------------------- | ------------------------ |
| `APP_ENV`                              | `preview`              | `production`             |
| `NEXT_PUBLIC_SITE_URL`                 | La URL de QA           | El dominio final         |
| `API_BASE_URL`                         | El backend de QA       | El backend de producción |
| `API_MOCKS`                            | `missing`              | `false` (obligatorio)    |
| `SUPABASE_*`                           | Las del Supabase de QA | Obligatorias             |
| `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN` | Recomendadas           | Recomendadas             |
| `API_FRONT_KEY`                        | La de QA               | Obligatoria              |
| `RESEND_API_KEY`                       | Recomendada            | Obligatoria              |
| `LEGAL_PUBLISHED_ON`                   | Opcional               | El día de la publicación |

Producción todavía no tiene login real ni la fase 3 del backend: logros y widgets no deberían publicarse ahí hasta entonces.
