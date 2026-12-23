# Adoptar la respuesta del backend del 2026-12-23 — Requirements

> **Estado:** implementada (2026-12-23), aprobada con las recomendaciones (Juan, 2026-12-23).
> **Jira:** MVP-546 (historia); subtareas MVP-547 a MVP-554, una por tarea (1 a 8).
> **Fuente:** `respuesta-backend-2026-12-23.md` del backend, con su E07 actualizado. Responde a `proposals.md` (21/12), `respuesta-2026-12-17.md` (18/12) y `onboarding-necesidades.md` (22/12). Se guarda en `docs/references/api/responses/2026-12-23-backend.md`. Todo está en `dev` desde el 23/12.

## Objetivo

Conectar lo que el backend ya construyó (los widgets y el slug en CamelCase), poner al día los snapshots del contrato y responderle lo que pregunta o espera de nosotros. El onboarding nuevo (§ 5) no se construye acá: se registra lo que cambió para su propia spec.

## Qué dice el backend, en corto

| §   | Punto                                                       | Estado en el front                                                                                                                                        |
| --- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `best` de los comentarios, con el intervalo de Wilson       | Nada en el código: el front ya manda `sort=best` siempre. Se verifica contra `dev` y P-014 pasa a adoptada                                                |
| 2   | Slug en CamelCase (P-068), aceptado. La regla vieja convive | Falta el formulario de crear grupo. Cuando esté, avisarles para que saquen la regla vieja                                                                 |
| 3   | E07 actualizado                                             | Coincide con lo que ya usamos (`specs/backend-answer-1210`, `-1215`, `-1217`), salvo el `payload` de una mención en un comentario (Q1). Falta el snapshot |
| 3   | `MESSAGE_REQUEST` y mails, con MVP-147                      | Nada por ahora                                                                                                                                            |
| 4   | Widgets (P-028, P-029) listos, con la forma propuesta       | Falta apagar el mock, `updatedAt` / `ifUpdatedAt` y los errores nuevos                                                                                    |
| 5   | Onboarding nuevo: backend listo salvo los logins            | Fuera de esta spec (lo construye la spec del onboarding nuevo). Se anota qué cambió respecto de nuestro documento                                         |

## Preguntas

| #   | Pregunta                                                                                                                                                                                 | Recomendación                                                                                                                                                                                                                                                                         |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | El E07 nuevo dice que una mención en un comentario trae `{ contentType, contentId, byUsername }`, sin `parentContentType` ni `parentContentId`, que mandan desde el 13/10. ¿Qué hacemos? | **Preguntarles y, mientras tanto, aceptar las dos formas:** los dos campos pasan a opcionales y, sin ellos, el link al hilo sale de `target` (`kind` e `id`), que trae lo mismo. Así no se descarta ninguna mención si de verdad los sacaron                                          |
| Q2  | ¿Cómo sugiere el formulario el slug a partir del nombre?                                                                                                                                 | **CamelCase sin acentos ni símbolos:** "Dividendos LatAm!" → `DividendosLatAm`; "group one" → `GroupOne`. Los dígitos del principio pasan al final ("2024 picks" → `Picks2024`), porque tiene que empezar con una letra. Quien lo escribe a mano puede usar las mayúsculas que quiera |
| Q3  | Un slug ocupado: ¿qué alternativas ofrece?                                                                                                                                               | **Las mismas tres, sin guion:** `GroupOne2`, `GroupOne2026` y `GroupOneHub` (CG-19)                                                                                                                                                                                                   |
| Q4  | Si otro moderador guardó los widgets mientras editabas (`409 WIDGETS_CONFLICT`), ¿qué pasa?                                                                                              | **Se avisa y no se pierde lo tuyo:** "Otro moderador cambió los widgets. Recargá para ver sus cambios; lo tuyo sigue acá hasta que recargues." con un botón **Recargar**. Pisar sin avisar borraría el trabajo del otro                                                               |
| Q5  | Para probar "Editar widgets" en `#Macro`, `#Crypto` y `#Acciones` de `dev`, el backend ofrece hacer moderadora a nuestra cuenta de prueba. ¿Se la pasamos?                               | **Sí, la cuenta de prueba del equipo** (no la personal). Mientras tanto se prueba con un grupo creado por nosotros, donde quedamos como moderador principal. Lo decide Juan                                                                                                           |
| Q6  | El backend dejó Reddit afuera por ahora. ¿Sacamos el botón "Continuar con Reddit" (hoy "Próximamente") del modal de cuenta?                                                              | **Sí:** un botón que no va a llegar pronto promete algo que no hay. Se saca en esta spec; vuelve si el backend lo retoma                                                                                                                                                              |
| Q7  | El contrato nuevo de E01, E02, E05, `entities.md` y `openapi.yaml` está en `main` del repo de docs del backend, que no tenemos. ¿Cómo lo traemos?                                        | **Pedírselo a Euge en la respuesta,** como el E07. Hasta que llegue, los snapshots de esos tres quedan con una nota que dice qué cambió según esta respuesta                                                                                                                          |

## User stories

- Como moderador, quiero que los widgets que edito se guarden en el backend real, para que todos los vean.
- Como moderador, quiero enterarme si otro moderador cambió los widgets mientras los editaba, para no borrar su trabajo.
- Como creador de un grupo, quiero un handle que se lea bien dentro de un texto (`#GroupOne`).

## Criterios de aceptación

### `best` (§ 1)

- [x] **BA-01** `pnpm api:smoke` contra `dev` pide los comentarios de un post con `sort=best` y valida la respuesta. P-014 pasa a "Adoptado por el front" en `proposals.md`. El comentario de `comments-api.ts` que dice que sin orden el backend ordena por antigüedad dice `top`.

### Slug en CamelCase (§ 2, Q2, Q3)

- [x] **BA-02** El formulario de crear grupo acepta de 3 a 30 letras y dígitos, empezando con una letra (`^[A-Za-z][A-Za-z0-9]{2,29}$`), sin guiones. Otro formato muestra el error de formato, con el texto nuevo en los tres idiomas.
- [x] **BA-03** El slug se sugiere en CamelCase a partir del nombre, como dice Q2, mientras quien crea el grupo no lo haya tocado.
- [x] **BA-04** Un slug ocupado ofrece las alternativas de Q3. Ocupado se compara sin mayúsculas (lo resuelve el backend: `GroupOne` ocupa `groupone`).
- [x] **BA-05** El grupo se muestra con las mayúsculas que eligió quien lo creó: `#GroupOne` en el título, las menciones y los links. Entrar a `/hub/groupone` redirige con 308 a `/hub/GroupOne` (ya lo hace `community-route.ts`).
- [x] **BA-06** Los grupos que ya existen (`trading-on-chain`, `meme-stocks`) siguen funcionando igual.
- [x] **BA-07** El mock de crear grupo valida la regla nueva y compara sin mayúsculas.

### Notificaciones (§ 3, Q1)

- [x] **BA-08** Una mención en un comentario sin `parentContentType` ni `parentContentId` se muestra y lleva al hilo, armado desde `target`. Con los dos campos, como hoy.
- [x] **BA-09** El snapshot de E07 se reemplaza por el que mandó el backend, y `notifications.md` saca las notas de "se van" y de "sin desplegar".

### Widgets (§ 4, Q4)

- [x] **BA-10** `GET` y `PUT /communities/{slug}/widgets` van al backend real (`implemented: true`). Con `API_MOCKS=true` siguen mockeados.
- [x] **BA-11** El `GET` lee `updatedAt`, y el `PUT` lo manda como `ifUpdatedAt`. El mock hace lo mismo y responde `409 WIDGETS_CONFLICT` si no coincide.
- [x] **BA-12** Un `409 WIDGETS_CONFLICT` muestra el aviso de Q4 con **Recargar**, sin cerrar el editor ni borrar lo editado. Recargar trae la lista del backend.
- [x] **BA-13** `403 NOT_MODERATOR` y `422 WIDGETS_NOT_SUPPORTED` muestran un error general del editor. `422 INVALID_WIDGET` con `index` y `field` marca ese widget, como ya hace con el mock.
- [x] **BA-14** `pnpm api:smoke` lee los widgets de `#Macro` en `dev` y los valida con el mismo esquema. Una imagen de un widget se sube con `communityId`.

### Onboarding y logins (§ 5, Q6)

- [x] **BA-15** El modal de cuenta ya no muestra "Continuar con Reddit".
- [x] **BA-16** `onboarding-necesidades.md` (fuera del repo, para el equipo) suma una sección "Respuesta del backend (23/12)" con lo que cambió: rutas `/users/{userId}/...` en vez de `/me/...`, `identity` en `REAL` por defecto (la sugerencia viene en `signup-prefill`), `savedDisplayName`, `badges` en vez de `verifiedVia`, Reddit afuera y lo que falta del PO.

### Documentación y respuesta

- [x] **BA-17** `proposals.md`: P-028, P-029 y P-068 pasan a "Adoptado por el front" cuando estén conectadas; P-014 también (BA-01).
- [x] **BA-18** Los snapshots de E01, E02 y E05 llevan una nota con lo que cambió según esta respuesta, hasta que llegue su versión (Q7).
- [x] **BA-19** Una respuesta al backend (`docs/references/api/respuesta-2026-12-23.md`) les dice:
  - que el E07 coincide, y la pregunta de Q1;
  - que el formulario ya usa CamelCase y pueden sacar la regla vieja;
  - que los widgets están conectados;
  - lo decidido en Q5 y Q6;
  - el pedido de Q7.

### Calidad

- [x] **BA-20** Los e2e de crear grupo, widgets y notificaciones pasan en mobile y desktop, con axe. El peso de JS queda dentro de los 205 KB.

## Fuera de alcance

- El onboarding nuevo (§ 5): identidad, precargado, las tres preguntas, temas, personas y el cuestionario. Tiene su propia spec, cuando el PO apruebe el diseño (`onboarding-necesidades.md`).
- Los logins de Apple y LinkedIn: esperan la configuración de Supabase.
- Mensajes directos (las rutas de `conversations` del E07) y el `ETag` del contador de avisos.
- Cambiar el slug de un grupo que ya existe: el front no tiene esa pantalla.

## Dependencias

- La respuesta de Euge a Q1 y Q7. No bloquean: BA-08 acepta las dos formas.
- Los widgets de ejemplo en `dev`, para BA-14.
