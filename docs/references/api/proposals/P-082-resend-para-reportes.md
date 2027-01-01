# P-082: Resend para los reportes de bugs

**Pide:** web

**Estado:** propuesta (2027-01-01), sin mandar. No es un endpoint: es configuración, a cargo de quien administra el dominio `asinko.com` y la cuenta de Resend. Hace falta **antes de pasar a producción**: sin la key, el build de producción falla.

**Endpoint:** ninguno. El mail lo manda el servidor de la web, no el backend.

**Motivo:** la página **Report a bug** (`/en/report-bug`, `specs/beta` revisión 2) manda cada reporte por mail a `dev@asinko.com` con Resend, desde una Server Action del front (`src/lib/email/send-email.ts`). No pasa por el backend porque no es un dato del producto. Para que el mail salga, al front le faltan tres cosas:

1. **El dominio `asinko.com` verificado en Resend.** El remitente es `Asinko beta <dev@asinko.com>` (`specs/beta` Q3). Mientras el dominio no esté verificado, Resend rechaza el envío.
2. **Una API key por ambiente**, solo con permiso de envío y limitada a `asinko.com`.
3. **Un buzón que reciba en `dev@asinko.com`.**

**Cambio:**

- **Dominio:** en Resend, agregar `asinko.com` y cargar en el DNS los registros que indica (SPF y DKIM; DMARC recomendado). Si la cuenta de Resend ya existe para el SMTP de Supabase ([P-050](P-050-recuperar-contrasena.md), opción B), se usa la misma cuenta y el mismo dominio.
- **Keys:** una por ambiente (DEV, QA y producción), con permiso **Sending access** y el dominio `asinko.com`. Se pasan por un canal privado, nunca por el repo, un issue ni un chat ([`security.md`](../../../ai-guidelines/security.md)).
- **Vercel**, en el proyecto `asinko-frontend`, en cada ambiente, y después un redeploy:

  | Variable          | Valor                                                                              | Obligatoria              |
  | ----------------- | ---------------------------------------------------------------------------------- | ------------------------ |
  | `RESEND_API_KEY`  | La key de ese ambiente                                                             | En producción            |
  | `BUG_REPORT_FROM` | Solo si el remitente cambia. Por defecto `Asinko beta <dev@asinko.com>`            | No                       |

- **Buzón:** que `dev@asinko.com` exista y lo lea el equipo.

**Cómo se verifica:** en DEV, mandar un reporte desde `/en/report-bug`. Tiene que llegar a `dev@asinko.com` con el asunto `Bug report — Asinko beta <versión> — <página>` y, en el texto, la página, la versión, el idioma y el navegador. Si falla, la página dice que no se pudo mandar y Sentry registra el status de Resend (`service: resend`), sin el texto ni ningún mail.

**Mientras tanto:** sin `RESEND_API_KEY`, fuera de producción el envío se simula. La página muestra el "¡Gracias!" y no llega nada (`specs/beta` BT-21). En producción el build falla a propósito (`RESEND_REQUIRED_ERROR` en `src/lib/env-schema.ts`), para que un reporte nunca parezca enviado sin llegar.
