# Adoptar la respuesta del backend del 2026-12-15 — Design

> **Estado:** borrador, 2026-12-16.

## 1. Búsqueda (BA-01, BA-02)

- `src/lib/api/contract/search.ts`: en el grupo, `description: z.string().nullable()` y `viewerMembership: membershipSchema.nullable()`, sin `.optional()`. Se borran los comentarios de "proposal".
- El mapper de la búsqueda ya maneja `null` en los dos campos (`specs/search-groups`): no cambia. Sin sesión, el backend manda `viewerMembership: null`, y el front ya lo ignora en ese caso.
- `src/mocks/search.ts`: se cambian los comentarios "(proposal)" por "(P-060/P-064, implemented 2026-12-15)". La forma no cambia.
- Riesgo: si `dev` mandara un grupo sin uno de los dos campos, `keepValidItems` lo descarta y lo reporta. Lo cubre BA-14 (`api:smoke`).

## 2. Temas (BA-03 a BA-05)

```ts
// features/auth/onboarding/lib/onboarding-api.ts
export async function getTopics(): Promise<Loaded<Topic[]>> {
  const result = await apiRequest({
    method: 'GET',
    path: '/api/v1/interests',
    query: { locale: await getLocale() }, // en | es | pt (routing.ts)
    schema: interestsSchema,
  })
  …
}
```

- `getLocale` de `next-intl/server`, como `create-profile.action.ts`. Las dos llamadas a `getTopics` son de servidor: la vista `onboarding-view.tsx` y la action `load-onboarding-step.action.ts`. Una Server Action tiene el idioma de la página que la llamó.
- `topic-chips.tsx`: muestra `topic.name`. Se borran `named`, `translated` y el tipo `TranslatedTopic`.
- Mensajes: se borra `onboarding.topics` de `en`, `es` y `pt`. La lista de namespaces del cliente no cambia, porque `onboarding` sigue ahí por otras claves.
- `src/mocks/onboarding.ts`: `INTERESTS` pasa a tener los nombres por idioma, con la tabla del backend (los cinco que cambian, y los otros ocho iguales). El handler lee `query.locale`: con uno desconocido o sin él, español, en el orden alfabético de ese idioma, como el backend.
- La ruta del mock declara `example` y `liveExample` con `{ query: { locale: 'en' } }`, así el smoke prueba el parámetro.

## 3. Los dos tipos que se van (BA-06 a BA-08)

| Dónde                                                       | Qué sale                                                                                      |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `src/lib/api/contract/notifications.ts`                     | Los miembros `THESIS_UPDATE` y `FOLLOWED_THESIS_RESOLVED` de la unión discriminada            |
| `src/lib/api/contract/notification-preferences.ts`          | Los dos de `NOTIFICATION_PREFERENCE_TYPES` (quedan 6)                                         |
| `features/notifications/lib/to-notification.ts`             | Sus casos, `ABOUT_CONTENT`, los estados de `followedThesis*` y el `authorUsername` del update |
| `features/notifications/notifications.types.ts`             | Los kinds `thesisUpdate` y `followedThesis*`, y los dos `PreferenceType`                      |
| `components/notification-rows.tsx`                          | Sus textos e íconos                                                                           |
| `messages/{en,es,pt}.json`                                  | Las claves de esos avisos y de sus preferencias                                               |
| `src/mocks/notifications.ts`, `notification-preferences.ts` | Sus avisos y sus dos filas                                                                    |

- **El filtro `isKnown` de `notifications-api.ts`** deja pasar solo los tipos de la unión: al sacarlos de ahí, un `THESIS_UPDATE` que todavía mande `dev` se descarta antes de validar, sin reporte (BA-06). Lo verifica un test con un aviso de cada uno.
- **Las actualizaciones de una tesis no se tocan** (BA-08): `thesis-update.schema.ts`, `thesis-update-form.tsx`, la action y su endpoint siguen igual.

## 4. Preferencias desde el `GET` (BA-09, BA-10)

Hoy `Preferences = Record<PreferenceType, boolean>`, con todos los tipos (lo que no llega, prendido). Pasa a ser parcial:

```ts
/** The types the backend sends that the front can name, on or off in the app (Q2). */
export type Preferences = Partial<Record<PreferenceType, boolean>>
```

- `toPreferences` arma el objeto solo con los tipos que llegaron y que están en `BACKEND_TYPE`. Uno que no llega no aparece. Uno desconocido ya se ignora: `type` es `z.string()` en el esquema.
- `notification-settings.tsx`: cada grupo dibuja `group.types.filter((type) => type in preferences)`, y un grupo vacío no se dibuja. El esqueleto de carga sigue con todas las filas conocidas: con 6 tipos y 2 grupos el salto es chico, y no vale la pena adivinar qué llega.
- El grupo de tesis queda con `thesisResolved` solo.
- **`422` al guardar** (BA-10): la action ya devuelve el error de la API y la vista vuelve el interruptor atrás (`specs/notification-settings`). Se agrega un test con ese status.

## 5. Documentación (BA-11 a BA-13)

- `proposals.md`: P-060, P-064 y P-065 salen. La línea de arriba nombra esta spec, como hizo `backend-answer-1210`.
- `E07-notificaciones-y-mensajeria.md` (el snapshot): una nota arriba con la decisión del 15/12 y el link a la respuesta. El contrato nuevo se copia cuando llegue (BA-12).
- `docs/references/api/respuesta-2026-12-15.md`: la respuesta del front, corta, con los cinco puntos. Es la que Juan le pasa al backend.

## 6. Tests

| Archivo                                                                       | Qué verifica                                                          | Criterios    |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------- | ------------ |
| `search.test.ts` (contrato/mocks)                                             | Un grupo sin `description` o sin `viewerMembership` no valida         | BA-01        |
| `onboarding-api.test.ts`                                                      | `getTopics` manda `?locale=` con el idioma de la página               | BA-03        |
| `topic-chips.test.tsx`                                                        | Muestra el `name` tal como llega                                      | BA-04        |
| `onboarding.test.ts` (mocks)                                                  | `locale=en`, `pt`, sin `locale` y uno desconocido                     | BA-05        |
| `notifications-api.test.ts`                                                   | `THESIS_UPDATE` y `FOLLOWED_THESIS_RESOLVED` se ignoran sin reporte   | BA-06        |
| `to-notification.test.ts`, `notification-rows.test.tsx`                       | Sin los casos borrados; el resto igual                                | BA-06        |
| `preferences-api.test.ts`                                                     | Solo los tipos que llegan; un conocido que falta no aparece           | BA-09        |
| `notification-settings.test.tsx`                                              | Un grupo sin filas no se muestra; el `422` vuelve el interruptor      | BA-09, BA-10 |
| `fixtures.test.ts`, `notification-preferences.test.ts`                        | Los mocks con 6 tipos                                                 | BA-07        |
| `e2e/notifications.spec.ts`, `e2e/onboarding*.spec.ts`, `e2e/search*.spec.ts` | Los flujos de siempre, mobile y desktop                               | BA-15        |
| `pnpm api:smoke`                                                              | El esquema de búsqueda obligatorio y `interests?locale=` contra `dev` | BA-14        |

## 7. Performance y accesibilidad

Se borra código y mensajes: el peso baja o queda igual (BA-15). Las preferencias pierden dos filas: el orden de foco y los nombres accesibles del resto no cambian.
