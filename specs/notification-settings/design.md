# Preferencias de notificaciones — Design

> **Estado:** aprobado por el PO el 2026-12-06 ("si").

## 1. Arquitectura

```
NotificationsSheet (ya diferido: se carga al tocar la campana)
├── view = 'list'      → cabecera: título · engranaje · X   → NotificationsPanel (como hoy)
└── view = 'settings'  → cabecera: ← Volver · título · X    → NotificationSettings
                                                                 ├── loadPreferences()   (action)
                                                                 └── setPreference()     (action)
```

- **Dos vistas en el mismo `Sheet`** (Q3). El estado `view` vive en `NotificationsSheet` y vuelve a `'list'` al cerrarse: al reabrir, arranca por la lista (NS-01).
- **`NotificationSettings` va en el mismo chunk que el panel**, sin `next/dynamic` propio. El panel ya se carga diferido; un chunk diferido más sumaría su entrada al manifiesto de **todas** las rutas (`seo.md`: 0,1 a 0,2 KB, y al perfil le quedan 0,3). Así no suma nada a la primera carga (NS-13). El `Switch` y los textos viajan con el panel.
- **Los datos se piden al abrir la vista**, con una Server Action (`loadPreferences`), como la lista (`loadNotifications`). El navegador nunca habla con la API.

## 2. Contrato (P-058, propuesta)

La forma de MVP-211, con la ruta que ya propone ese ticket:

```
GET   /api/v1/users/{userId}/notification-preferences
200 → { "preferences": [ { "type": "COMMENT_REPLY", "inApp": true, "email": true }, … ] }

PATCH /api/v1/users/{userId}/notification-preferences
body  { "type": "MENTION", "inApp": false }          // un tipo; "email" opcional, como "inApp"
200 → { "preferences": [ … ] }                         // todas, ya guardadas
401 · 403 USER_MISMATCH · 422 (tipo desconocido o sin "inApp" ni "email")
```

- **Un tipo por `PATCH`**: cada interruptor se guarda solo (NS-07), y dos cambios seguidos no se pisan.
- `type` usa los nombres de los avisos (`COMMENT_REPLY`, `MENTION`, `THESIS_UPDATE`, `THESIS_RESOLVED`, `PRICE_ALERT_TRIGGERED`). Un tipo nuevo del backend (MVP-213) llega en la lista y el front lo ignora hasta tener su fila (NS-04).
- Un tipo que falta en la respuesta vale `true` (por defecto, todo prendido; MVP-211).
- `email` ya va en la forma aunque el front no lo muestre (Q1): así MVP-147 no cambia el contrato.
- El backend no crea un aviso con `inApp: false` (MVP-211). El front no filtra nada.

**Esquemas** en `src/lib/api/contract/notification-preferences.ts`: `preferenceSchema` (`type: z.string()`, `inApp`, `email` booleanos) y `preferencesSchema` (`{ preferences: z.array(z.unknown()) }`, con `keepValidItems`: un ítem mal formado se descarta y se reporta, la lista sigue).

## 3. Mock

- Dos rutas en `src/mocks/handlers.ts`, `kind: 'proposal'`, `implemented: false` (`API_MOCKS=missing` las mockea contra el backend real).
- Guarda en memoria lo de cada `userId`, como las lecturas de las notificaciones: los e2e usan una cuenta propia por test.
- `PATCH` con un `userId` que no es el de la sesión → `403 USER_MISMATCH`; con un tipo desconocido → `422`. `example` de cada ruta para `fixtures.test.ts`.

## 4. Dominio y `lib/`

```ts
// notifications.types.ts
export type PreferenceType = 'reply' | 'mention' | 'thesisUpdate' | 'thesisResolved' | 'priceAlert'
export type Preferences = Record<PreferenceType, boolean> // solo "en la app", por ahora (Q1)
```

`features/notifications/lib/preferences-api.ts` (`server-only`):

- `getPreferences(userId): Promise<ApiResult<Preferences>>`: pide la lista, descarta los tipos desconocidos y completa los que faltan con `true`.
- `savePreference(userId, type, inApp): Promise<ApiResult<Preferences>>`: el `PATCH`, devuelve todas.
- Un mapa `PREFERENCE_TYPES` traduce el nombre del backend al del dominio, en los dos sentidos.

## 5. Actions

- `load-preferences.action.ts`: sin input. Sin sesión → `api.errors.UNAUTHENTICATED`. Devuelve `ActionResult<Preferences>`.
- `set-preference.action.ts`: input `{ type, inApp }`, validado con zod (`z.enum` de los tipos del dominio y `z.boolean()`). El `userId` sale de `getViewer()` (NS-10). Devuelve `ActionResult<Preferences>`: la UI se queda con lo que confirmó el backend.

## 6. UI

### Cabecera (`notifications-sheet.tsx`)

- **Lista:** como hoy, con el engranaje como `<button>` ("Preferencias de notificaciones") en lugar de `ComingSoon`.
- **Preferencias:** `ArrowLeftIcon` ("Volver a las notificaciones"), el título y la X. El `SheetTitle` cambia con la vista, así el nombre del diálogo también.
- **Foco (NS-01):** al cambiar de vista, el foco va al título (`tabIndex={-1}`), que el lector de pantalla lee. Al volver a la lista, va al engranaje: es de donde salió.

### `notification-settings.tsx` (organismo del feature, cliente)

```
Actividad
  Respuestas                                         [●  ]
  Cuando alguien responde a tu comentario.
  Menciones                                          [●  ]
  Cuando alguien te menciona en un post, una tesis o un comentario.
Tesis
  Actualizaciones                                    [●  ]
  Cuando el autor de una tesis que votaste publica una actualización.
  Resultado de tus tesis                             [●  ]
  Cuando se resuelve una tesis tuya: es tu track record.
Mercado
  Alertas de precio                                  [●  ]
  Cuando un activo llega al precio de una alerta tuya.
```

- Cada grupo es una `<section>` con su `<h3>` (`type-section`); cada fila, nombre (`type-ui` `font-semibold`), descripción (`type-meta text-muted-foreground`) y el `Switch` a la derecha. El `Switch` se nombra con `aria-labelledby` (el nombre) y `aria-describedby` (la descripción) (NS-03).
- Área de toque: toda la fila es el `<label>` del interruptor, de 44 px de alto o más.
- **Cargando:** cinco filas de `Skeleton` con la misma altura (sin CLS). **Error:** `StatusMessage` con "Reintentar" (NS-06).
- **Guardar (NS-07 a NS-09):** al tocar, el valor cambia al instante y ese `Switch` queda `disabled` hasta la respuesta. OK → `notify('Preferencias guardadas')` y se toma el valor que devolvió el backend. Error → vuelve al valor anterior y `notify` con "No se pudo guardar. Probá de nuevo." (variante de error): un solo texto para todo error, como "Marcar todas" (implementación, 2026-12-06). Con dos interruptores guardando a la vez, cada respuesta toca solo el suyo.
- El estado vive en el componente (`useState`); nada en la URL (el panel no tiene dirección).

### `Switch`

`pnpm dlx shadcn@latest add switch` (Base UI). Sin cambios propios: el CLI lo escribe y queda fuera del umbral de cobertura (`testing.md`).

## 7. Textos (`notifications.settings.*`, en los tres idiomas)

| Clave                                   | en                                        | es                                  | pt                                          |
| --------------------------------------- | ----------------------------------------- | ----------------------------------- | ------------------------------------------- |
| `title`                                 | Notification settings                     | Preferencias de notificaciones      | Preferências de notificações                |
| `back`                                  | Back to notifications                     | Volver a las notificaciones         | Voltar às notificações                      |
| `groups.activity` / `theses` / `market` | Activity / Theses / Market                | Actividad / Tesis / Mercado         | Atividade / Teses / Mercado                 |
| `types.<tipo>.name` y `.description`    | (los de la § 6)                           | (los de la § 6)                     | (los de la § 6)                             |
| `saved`                                 | Settings saved                            | Preferencias guardadas              | Preferências salvas                         |
| `failed` / `retry`                      | Could not load your settings. / Try again | No se pudieron cargar. / Reintentar | Não foi possível carregar. / Tentar de novo |

`notifications.preferences` (la etiqueta del engranaje) ya existe como texto suelto y pasa a nombrar un botón: por eso el bloque nuevo es `notifications.settings` (implementación, 2026-12-06). Suma `saveFailed`. `notifications` ya está en `CLIENT_NAMESPACES`.

## 8. Errores

| Caso                       | Qué pasa                                                        |
| -------------------------- | --------------------------------------------------------------- |
| Carga: `5xx`, red, timeout | Error local con "Reintentar"; lo reporta el cliente de la API.  |
| Carga: un ítem mal formado | Se descarta y se reporta (`keepValidItems`); su fila, prendida. |
| Guardar: cualquier error   | El interruptor vuelve atrás y el toast "No se pudo guardar".    |
| `401` (sesión vencida)     | Igual que un error.                                             |

## 9. Tests

- `preferences-api.test.ts`: tipos desconocidos, faltantes en `true`, ítem mal formado, `PATCH` con el nombre del backend.
- `notification-preferences-actions.test.ts`: input inválido, sin sesión, `userId` de la sesión.
- `notification-settings.test.tsx`: carga, error y reintento, guardar OK, guardar con error (vuelve atrás), `disabled` mientras guarda, nombres accesibles.
- `notifications-sheet.test.tsx` (nuevo): engranaje → preferencias → Volver, foco en cada cambio, reabrir arranca por la lista.
- `fixtures.test.ts`: las dos rutas del mock contra su esquema.
- `e2e/notifications.spec.ts`: apagar un tipo, cerrar y reabrir el panel, sigue apagado; teclado; 360 px; axe en claro y oscuro y en los tres idiomas.
