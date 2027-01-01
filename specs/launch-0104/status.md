# Lanzamiento del 04/01 — Estado

> **Implementado el 2026-12-30** en `feature/launch-0104-spec` (MVP-674). Faltan tres cosas que dependen de otros: los textos legales finales, el favicon y la dirección del backend de desarrollo. La prueba contra producción también espera las plantillas de Supabase. El detalle sigue en `requirements.md`, `design.md` y `tasks.md`.

## Qué está hecho

| Parte                   | Qué incluye                                                                                                                                                                                                                                                                |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Confirmación del correo | Registro con y sin confirmación. "Check your email" con reenvío cada 60 s. El link guarda el `token_hash` en `asinko-confirm` y "Confirm your email" lo gasta al tocar Continue. Para un link vencido, un link nuevo. Un login sin confirmar ofrece reenviar (T-01 a T-04) |
| Páginas legales         | `/terms`, `/privacy`, `/rules`, `/cookies` y `/risk` en inglés en los tres idiomas. Se publican con `LEGAL_PUBLISHED_ON`: sin la fecha, en producción dan 404 y sus links dicen "Próximamente" (T-05, T-06)                                                                |
| Links y franja          | La franja del final de cada página (la frase y, publicadas, las cinco páginas), el pie de "Recursos" y los links del modal de cuenta (T-07)                                                                                                                                |
| Tesis                   | La frase bajo cada tesis y en la página del activo; el checkbox nuevo al publicar (T-08)                                                                                                                                                                                   |
| Google                  | `NEXT_PUBLIC_GOOGLE_LOGIN=off` saca el botón y el "or", y `/auth/google` da 404 (T-09)                                                                                                                                                                                     |
| Idioma de la cuenta     | `locale` en la metadata de Supabase al registrarse, al cambiar de idioma desde los menús con sesión y al entrar con Google sin uno (T-10)                                                                                                                                  |
| Season Tokens           | El banner claro en los dos temas, a la mitad de alto (T-11)                                                                                                                                                                                                                |

- **Tests:** unitarios de cada componente, action, ruta y función de `lib/`. E2E: `email-confirmation`, `legal-pages`, `legal-links`, y las tesis con el checkbox nuevo.
- **E2E completo** contra el build (2026-12-30): 1093 pasaron. Falló uno, "a short page does not scroll on a tall window": la franja agregaba su alto debajo de la columna derecha. Se arregló y se volvieron a correr las suites del layout, el peso y las tesis: 177 pasaron.
- **Peso (2026-12-30, macOS, sobre `develop` con los mensajes):**
  - Un grupo, 206,1 KB; el perfil, 205,3; el activo, 204,7.
  - `/quiz`, 205,9; `/onboarding`, 204,7; el Home, 201,3.
  - Las páginas legales, 188,2.
  - **Margen: 0,9 KB en un grupo** sobre el tope de 207 (`seo.md`).
- **E2E completo después del rebase:** 1107 pasaron.
- **Guías:** `structure.md` (`features/legal`, `(legal)/` y `scripts/`), `api-integration.md § Sesión` (la confirmación, el idioma, el flag de Google), `security.md § 3` (los links de correo) y `seo.md` (el peso).

## Arreglos que salieron del `ui-reviewer`

- **Las frases en inglés** llevan `lang="en"` en páginas de otro idioma: la de las tesis, la de la franja y el checkbox. Así el lector de pantalla las lee con voz en inglés (WCAG 3.1.2). La marca se va sola cuando llegue la traducción.
- **Los links de la franja** miden 24 px de alto (WCAG 2.5.8): son una lista para tocar, no palabras de una oración.
- **"Send it again"** dice la espera una vez, como descripción. La cuenta regresiva sigue oculta para el lector de pantalla.
- **El link vencido** se lee una vez, por el foco, sin `role="alert"`.
- **Tests nuevos:** reenviar desde un login sin confirmar, en el modal.

Los tres puntos que el reviewer dejó abiertos, cerrados el 2027-01-01:

- **Los títulos de las pestañas legales** siguen el idioma de la URL, como dice LA-03 (Juan): "Términos de uso · ASINKO" en `/es/terms`. Salen de `siteFooter.links`, los mismos nombres del pie. El texto y su `h1` siguen en inglés; la descripción también, porque `/es` y `/pt` no se indexan.
- **La fecha legal** queda con `Intl` en inglés, no con `getFormatter`: va dentro del texto, que es siempre inglés, y en `/es` diría "4 de enero de 2027" en medio de una frase en inglés.
- **`page-forms.tsx`** tiene su test (`page-forms.test.tsx`): los modos de la página, que antes estaban en el del modal, y "Check your email" después de registrarse, desde un login sin confirmar y con otro correo.

## Qué espera de afuera

| Tarea | Qué falta                                                                                                                                                                    | De quién               |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| T-05  | La revisión de un abogado finlandés (el "Start here" del doc lista los puntos), con la duda de los "recientes" de la política de cookies, y la fecha en `LEGAL_PUBLISHED_ON` | Federico, abogado y PO |
| T-12  | El archivo del favicon                                                                                                                                                       | Federico               |
| T-15  | Las plantillas "Confirm signup" y `/auth/confirm` en las Redirect URLs de Supabase; después, la prueba con los registros abiertos                                            | Eugenio                |

- **Los textos (2026-12-30):** la versión de trabajo del 04/01 que armó Federico ("ASINKO legal texts", revisada con IA contra la ley finlandesa y de la UE el 28/12). Solo en inglés, mayores de 18, contacto info@asinko.com. Sin la sección final de Risk Disclosure, que son las frases de la interfaz: el pie y la de cada tesis ya coincidían, y el checkbox de publicar sumó "and that I cannot edit or delete it later". **No es asesoramiento legal: falta la revisión de un abogado antes del lanzamiento público.**
- **La lista de cookies** (Cookie Policy § 4) sale del código: 12 cookies propias (la última, `asinko-beta-welcome`, de `specs/beta`, sumada el 2027-01-01) y el `localStorage`, todas esenciales. Sin la columna de categoría, que a 360 px partía las palabras. `asinko-recent`, "Recently viewed" y las búsquedas recientes se guardan solas según lo que la persona mira: si el abogado no las considera esenciales, hace falta un aviso de consentimiento o dejar de guardarlas entre visitas.
- `sitemap.xml` y `robots.txt` se generan en el build: cambiar `LEGAL_PUBLISHED_ON` en Vercel necesita un redeploy para que el sitemap sume las páginas.
