# Respuesta del front a "lo que ya está y lo que falta del front" (2026-12-30)

**31/12/2026.** Responde a [`responses/2026-12-30-backend.md`](responses/2026-12-30-backend.md). La web lo adoptó en `specs/backend-answer-1230`.

## En corto

| Tema                                     | Estado en la web                                                    | Qué les pedimos                     |
| ---------------------------------------- | ------------------------------------------------------------------- | ----------------------------------- |
| Punto 2 de su tabla                      | **Ya está en producción**, en la 0.4.0 (§ 1)                        | Nada                                |
| Cuenta borrada (P-076)                   | La web lee `deleted` en autores, personas y avisos (§ 2)            | Los valores por defecto del tipo nuevo |
| `GROUP_OWNERSHIP_RECEIVED`               | Se muestra y lleva al grupo; tiene su preferencia (§ 3)            | Nada                                |
| `onboardingAnsweredAt` (P-074)           | Conectado: con el backend real ya no se mockea (§ 4)                | Nada                                |
| La dirección de desarrollo               | La usamos en la web y en el smoke: 23 de 23 contra `dev` (§ 5)     | Nada                                |
| Borrar la cuenta, la APK, rutas del § 6  | La web no tiene esa pantalla: lo contesta la app (§ 6)             | —                                   |

## 1. Lo que ya está en producción (punto 2)

La 0.4.0 de la web está en producción desde el 31/12, con:

- la confirmación del email al registrarse, con el link a `/auth/confirm`;
- el login con Google, que se apaga con `NEXT_PUBLIC_GOOGLE_LOGIN=off`;
- el idioma de la cuenta (`locale` en la metadata de Supabase), que elige el idioma de los mails;
- el banner de Season Tokens en la columna derecha.

## 2. Una cuenta borrada (P-076)

La web lee `deleted` donde llega una persona:

- **Posts, encuestas, tesis y comentarios:** el autor se muestra como "Deleted account", sin foto, sin link y sin la tarjeta al pasar el mouse. El nombre `del_…` nunca llega a la página. Un comentario borrado sigue diciendo `[deleted]`.
- **Listas de personas** (seguidores, seguidos, miembros, búsqueda y sugerencias del onboarding): la cuenta borrada no aparece. Una página puede quedar con menos de 20; "Cargar más" sigue con `nextCursor`.
- **Perfil:** `/user/del_…` da 404 sin pedir nada, y un perfil con `status: "DELETED"` también.
- **Avisos:** el actor borrado se muestra como "Deleted account", sin foto. Un `NEW_FOLLOWER` de una cuenta borrada no lleva a ningún lado; los que llevan a un contenido siguen llevando. En uno agrupado, las cuentas borradas no se nombran entre los otros, y el número de `count` no cambia.
- Un aviso viejo con `actor: null` y `del_…` en el `payload` también se muestra como "Deleted account".

## 3. `GROUP_OWNERSHIP_RECEIVED`

- **El texto:** "You now run {communityName}. The person who ran it deleted their account." (en español, "Ahora administras {communityName}: quien lo administraba borró su cuenta."). Lleva a `/hub/{communitySlug}`, con el ícono de un grupo. Un `communitySlug` que no es un slug válido deja el aviso sin link.
- **En las preferencias:** "Groups handed to you", en el grupo Actividad, con su switch como los otros siete.
- **Una pregunta:** ¿qué valores por defecto tiene en `inApp`, `email` y `push`? En el mock lo pusimos en los tres prendidos, como una respuesta. La web solo usa `inApp`.

Los textos en español y portugués esperan la aprobación del PO; el inglés es el que va.

## 4. `onboardingAnsweredAt` (P-074)

Con el backend real lo leemos de `GET /users/{userId}`: el paso "Responde 3 preguntas" aparece solo con `null`. Si un ambiente no lo manda, el paso no aparece. Con los mocks (`API_MOCKS=true`) sigue el mock.

## 5. La dirección de desarrollo

- `.env.example`, `api-integration.md` y el smoke usan `https://asinko-app-web-git-dev-asinko1.vercel.app`, y dicen que `asinko-app-web.vercel.app` es producción y que la API y Supabase van juntos por ambiente.
- **El smoke contra `dev` (31/12) pasa 23 de 23.** Suma una verificación: cada `creator` del feed trae `deleted` como booleano.

## 6. Lo que contesta la app

La web no tiene la pantalla de borrar la cuenta ni la de elegir quién se queda con cada grupo. Los puntos 0, 2b, 6, 7 y 8 de su tabla, y las rutas del § 6, se contestan desde `asinko-mobile`.
