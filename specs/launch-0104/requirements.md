# Abrir la beta el 04/01 — Requirements

> **Spec:** `launch-0104` · **Rama:** `feature/launch-0104-spec` · **Jira:** MVP-674 · **Estado:** ✅ aprobado (Juan, 2026-12-30)
> **Fase:** 1 de 3 (requirements → design → tasks)

## Objetivo

`beta.asinko.com` ya funciona contra producción (Supabase y API de producción). El backend pidió el 29/12 siete cosas para abrir el lunes 04/01 (`pedido-front-2026-12-29.md`, fuera del repo). Este spec las junta, porque comparten fecha y casi todas tocan la cuenta o el pie:

1. **Las páginas legales** (Términos, Privacidad, Reglas, Cookies y Riesgos) y sus links. Hoy los links del pie, del modal de cuenta y del onboarding no llevan a ningún lado.
2. **Los datos que necesitan los textos legales**: qué guarda la web, qué servicios reciben datos. Se contesta en un documento aparte, no en el código (LA-30).
3. **La confirmación del email al registrarse.** En producción está activada y en dev no: el front asume que el registro vuelve con la sesión iniciada (`src/lib/auth/supabase-auth.ts`), y ese camino nunca se probó.
4. **Poder ocultar el botón de Google**, para abrir solo con email si Google no publica la app a tiempo.
5. **El idioma de los correos de la cuenta**: Supabase los manda en el idioma de `locale` en la metadata del usuario, y hoy no se manda.
6. **El banner de Season Tokens** más chico y con fondo claro. El botón y la explicación ya se ocultaron (`b03a302e`).
7. **El favicon** nuevo de Federico.

## Stakeholders

| Rol                                 | Quién                                                                                   |
| ----------------------------------- | --------------------------------------------------------------------------------------- |
| Product Owner y Tech Lead (aprueba) | Juan                                                                                    |
| Backend (`asinko-app`) y Supabase   | Eugenio: confirma el texto final de las legales y abre los registros para probar el § 3 |
| Textos legales                      | Federico (MVP-161): aprueba los cambios a los textos                                    |

## User stories

1. Como **visitante sin cuenta**, quiero leer los Términos y la Privacidad antes de registrarme, para saber qué acepto.
2. Como **Google**, necesito ver los links a Términos y Privacidad en la home sin sesión, para habilitar el login con Google.
3. Como **persona que se registra con email**, quiero que la web me diga que revise el correo, y que el link me deje adentro y siga con el onboarding.
4. Como **persona con un link vencido o ya usado**, quiero entender qué pasó y poder pedir otro.
5. Como **persona que habla español o portugués**, quiero recibir los correos de la cuenta en mi idioma.
6. Como **equipo**, queremos poder ocultar el botón de Google en producción sin tocar código.

## Criterios de aceptación

### 1. Páginas legales

- [ ] **LA-01** Cinco páginas, con los textos de los archivos que pasó el backend (`terms.md`, `privacy.md`, `rules.md`, `cookies.md` y `risk.md`), no los del documento de Federico:

  | Página          | Ruta          |
  | --------------- | ------------- |
  | Terms of Use    | `/en/terms`   |
  | Privacy Policy  | `/en/privacy` |
  | Community Rules | `/en/rules`   |
  | Cookie Policy   | `/en/cookies` |
  | Risk Disclosure | `/en/risk`    |

- [ ] **LA-02** **Públicas:** se abren sin sesión, con el shell del sitio.
- [ ] **LA-03** **Solo en inglés.** `/es/terms` y `/pt/terms` (y las demás) muestran el texto en inglés, no un 404. La ruta es la misma en los tres idiomas, como las de comunidad, activo y perfil (`i18n.md § URLs`). Lo que rodea al texto (el shell, el título de la pestaña) sigue el idioma de la URL.
- [ ] **LA-04** **Los textos nombran a los otros** ("our Privacy Policy", "our Community Rules"): esas menciones son links a la página correspondiente, en el mismo idioma de la URL.
- [ ] **LA-05** **La fecha:** `[date of publication]` se reemplaza por la fecha del día en que se publican.
- [ ] **LA-06** **No se publican hasta que Eugenio confirme el texto final.** Hasta entonces, en producción dan 404; en preview y desarrollo se ven, para revisarlas. Publicar no necesita un deploy de código (ver Preguntas, Q1).
- [ ] **LA-07** Cada página tiene su título, su descripción, el canonical de su idioma y `hreflang` (`seo.md`). Como el contenido es el mismo en los tres idiomas, el canonical de `/es/terms` y `/pt/terms` apunta a `/en/terms` (Q2).
- [ ] **LA-08** El texto se renderiza como Markdown desde el servidor, sin HTML crudo (`security.md § 1`). Lee bien a 360 px y en los dos temas, con un H1 y H2 sin saltos.

### 1b. Dónde van los links

- [ ] **LA-10** **En la home, visibles sin sesión:** Términos y Privacidad, como mínimo. El link de Privacidad es el mismo que se carga en Google (`https://beta.asinko.com/en/privacy`).
- [ ] **LA-11** **En el registro, con email y con Google:** un texto que dice que al crear la cuenta se aceptan los Términos, con links a Términos y Privacidad. Hoy el modal ya tiene "By continuing, you agree to our Terms and Privacy Policy" y el checkbox del onboarding; sus links llevan a las páginas nuevas.
- [ ] **LA-12** **En el pie de página:** las cinco. El pie de la columna derecha hoy tiene "Rules", "Privacy" y "Terms" como "Próximamente": pasan a ser links, y se suman Cookies y Riesgos.
- [ ] **LA-13** Mientras las páginas no están publicadas (LA-06), los links siguen como "Próximamente" en producción: nunca un link a un 404.

### 1c. Frases cortas (de Federico)

- [ ] **LA-15** **Pie de todas las páginas:** "Not financial advice. Investing involves risk of loss." Es la prioridad si no llegan las tres.
- [ ] **LA-16** **Debajo de cada tesis y en las páginas de activos:** "This is the author’s opinion, not financial advice. The author may hold a position in this asset."
- [ ] **LA-17** **El checkbox antes de publicar una tesis** pasa a decir: "I understand that this is my personal opinion, not financial advice, and that it becomes part of my public track record." Hoy dice "I understand this is not financial advice".
- [ ] **LA-18** Las tres frases van en inglés en todos los idiomas hasta que haya traducción aprobada (`TODO(i18n)`, `i18n.md`), igual que las páginas (Q3).

### 2. Datos para los textos

- [ ] **LA-30** Un documento para el backend, fuera del repo (`/Users/juanse/programming/asinko/`), con:
  - Las cookies, `localStorage` y `sessionStorage` que usa la web, con nombre, tipo, quién la pone, para qué, categoría y duración.
  - Si hay aviso de cookies, analítica, envío de errores y otros servicios externos que reciban datos.
  - Si se puede borrar la cuenta desde la web.
- [ ] **LA-31** El documento sale del código de `develop`, no de suposiciones. Lo que no se puede saber desde el código se dice como pendiente.

### 3. Confirmación del email

- [ ] **LA-40** **Después de registrarse con email**, si Supabase pide confirmar, la web no inicia la sesión: avisa que revise el correo, con el email al que se mandó, y ofrece reenviarlo.
- [ ] **LA-41** **El link del correo vuelve a la web**, inicia la sesión y sigue con el onboarding, como hoy después de registrarse (`specs/onboarding`). Funciona en el mismo navegador o en otro (el teléfono donde se lee el correo).
- [ ] **LA-42** **Link vencido o ya usado:** una pantalla que dice qué pasó y deja pedir otro correo.
- [ ] **LA-43** **Entrar sin haber confirmado:** el login explica que falta confirmar el email y ofrece reenviarlo, en vez de "email o contraseña incorrectos".
- [ ] **LA-44** **Reenviar** no deja mandar más de un correo cada 60 s (el límite de Supabase), y lo dice.
- [ ] **LA-45** Con la confirmación apagada (dev y los mocks), el registro sigue como hoy: vuelve con la sesión iniciada.
- [ ] **LA-46** Los mocks simulan la confirmación activada (un usuario de prueba que la necesita), para cubrir el camino en los e2e sin Supabase real.
- [ ] **LA-47** Se prueba contra producción con Eugenio, con los registros abiertos un rato. El resultado se anota en el status.

### 4. Botón de Google

- [ ] **LA-50** Una variable de entorno de servidor oculta el botón "Continue with Google" en el login y en el registro. Por defecto se muestra.
- [ ] **LA-51** Con el botón oculto, `/auth/google` responde 404: no se puede empezar el login con Google escribiendo la URL.
- [ ] **LA-52** Cambiar la variable en Vercel y hacer un deploy nuevo alcanza (no hace falta tocar código).

### 5. Idioma de los correos

- [ ] **LA-55** Al registrarse con email, la cuenta guarda `locale` en su metadata de Supabase, con el idioma de la URL: `en`, `es` o `pt`, exacto.
- [ ] **LA-56** Al cambiar de idioma desde el menú "⋯" con sesión, se actualiza `locale` en la metadata.
- [ ] **LA-57** Después del primer login con Google, se guarda `locale` con el idioma de la URL, si la cuenta no tiene uno.
- [ ] **LA-58** Si guardar el idioma falla, no se interrumpe nada (el registro, el login, el cambio de idioma): se reporta a Sentry sin datos personales.

### 6. Banner de Season Tokens

- [ ] **LA-60** Más chico y con fondo claro, sin botón ni explicación (ya ocultos en `b03a302e`). El tamaño y el fondo exactos salen de lo que se habló el 28/12 (Q5).
- [ ] **LA-61** Sigue cumpliendo el contraste en los dos temas (`tokens-contrast.test.ts`) y no suma peso de JS.

### 7. Favicon

- [ ] **LA-65** El favicon de Federico reemplaza al actual, con los tamaños que pide Next (`app/icon`, `apple-icon`). El archivo lo pasa Juan.

### General

- [ ] **LA-70** Todo funciona a 360 px y en desktop, con teclado, y pasa axe en los dos temas.
- [ ] **LA-71** El presupuesto de JS no se pasa (`seo.md`): las páginas legales son de servidor y no suman JS propio.
- [ ] **LA-72** El snapshot del contrato y las guías se actualizan: `asinko-app-web.vercel.app` ahora es producción, y desarrollo usa la dirección `-git-dev-` (`api-integration.md`, `pnpm api:smoke`).

## Fuera de alcance

- **Traducir las páginas legales y las frases** al español y al portugués. Llegan en inglés.
- **Aviso de cookies** ("aceptar todas o solo las esenciales") y el link "Cookie settings": la web solo usa cookies esenciales y de preferencias, y el backend ajusta el texto (LA-30).
- **Borrar la cuenta desde la web:** depende de la P-076 del backend.
- **Publicar la app en Google** y el resto de la configuración de Supabase y de Vercel: lo hace el backend.

## Dependencias

- **Los cinco archivos `.md`** de las legales, del backend. Hasta tenerlos, las páginas se arman con un texto de prueba.
- **El favicon**, de Federico por Slack.
- **El texto final de las legales**, que confirma Eugenio, para publicarlas (LA-06).
- **Los registros abiertos en producción** un rato, con Eugenio, para probar el § 3 (LA-47).

## Preguntas abiertas

- **Q1. Cómo se publican las legales sin un deploy de código.** Propuesta: una variable de entorno de servidor, `LEGAL_PUBLISHED=true`. Con un deploy nuevo en Vercel (lo pide el backend para cualquier cambio de variables) se publican, y los links del pie dejan de ser "Próximamente". ¿O se prefiere que salgan con el merge, sin variable?
- **Q2. El canonical de `/es/terms` y `/pt/terms`.** Propuesta: apuntan a `/en/terms`, porque el texto es el mismo (contenido duplicado, `seo.md`), y las tres van con `noindex` salvo la de inglés. ¿O cada una con su canonical?
- **Q3. Las frases cortas en español y portugués.** Propuesta: en inglés hasta que Federico apruebe una traducción. ¿O las traducimos nosotros?
- **Q4. Las rutas.** Las que propone el backend (`/en/terms`, …) son iguales en los tres idiomas. ¿Van así o traducidas (`/es/terminos`)? El backend pide avisar antes de publicar si cambian, porque Términos y Privacidad se cargan en Google. Propuesta: así, sin traducir.
- **Q5. El banner:** ¿cuánto más chico y qué fondo? Propuesta: la mitad de alto, con el fondo `bg-surface` de las tarjetas de la columna y el texto en `--foreground`.
