# Punto de founder — Design

> **Borrador** del 2026-12-23, junto con `requirements.md`.

## 1. Contrato (P-071, propuesta)

```
GET /api/v1/profiles/:identifier
  200 { ..., "isFounder": boolean }    true si la persona es parte de la cohorte fundadora
```

- En `src/lib/api/contract/users.ts`, `profileSchema` suma
  `isFounder: z.boolean().optional()`, con su comentario de propuesta (como P-019 y P-020).
  Opcional hasta que el backend lo mande: sin el campo, no es founder (FB-01).
- **Por qué un booleano y no una lista de insignias:** el perfil ya tiene `badgeStatus` (verificado,
  institucional), que es otra cosa (una credencial). Founder es una marca fija que no cambia ni se
  pierde. Si después hay más marcas así, se agrupan; hoy es una (YAGNI).
- **Quién la pone:** el backend (una columna que se marca para la cohorte, a mano o con un script).
  El front solo la lee. Va en `docs/references/api/proposals.md` como P-071, con el motivo y la
  pregunta de si también la manda en `userSummary` (para las tarjetas, fuera de alcance acá).

## 2. Mock

- `src/mocks/founders.ts`: `FOUNDERS`, los usernames de la lista (Q2), y
  `withFounder(response)`, que agrega `isFounder: true` a un perfil `200` cuyo `username` está en
  la lista. El resto de la respuesta queda igual.
- `MOCK_EXTENSIONS` (`handlers.ts`) suma `GET /api/v1/profiles/:identifier` con `withFounder`: con
  `API_MOCKS=missing` el perfil real de esa lista sale como founder (FB-02).
- Con `API_MOCKS=true`, el fixture de `maria` (`fixtures/users.ts`) lleva `isFounder: true`, para
  los tests y el e2e. `fixtures.test.ts` ya valida el perfil contra el esquema.
- `src/mocks/README.md`: la fila de P-071.

## 3. Dominio

- `ProfileDetails` (`communities.types.ts`) suma `founder: boolean`.
- `toProfileDetails` (`lib/profile-api.ts`): `founder: profile.isFounder === true`.

## 4. El punto (`FounderMark`)

`features/communities/components/founder-mark.tsx`, `'use client'`: lo único cliente es abrir el
globo al tocar (FB-07). Recibe solo `label` (el texto ya traducido): no necesita un namespace en el
cliente.

```
span.group/hint.relative.inline-flex [data-open]
  button[type=button][aria-label={label}] .size-6 .grid .place-items-center .rounded-full .tap
     focus-visible:ring  onClick: toggle · onBlur: cerrar · Escape: cerrar
    span[aria-hidden] .size-2.5 .rounded-full .bg-brand-dot          ← el punto
  HintBubble label side="top" align="start"
     className: italic · whitespace-normal · w-max max-w-56 · group-data-[open]/hint:opacity-100
```

- **El globo es el de `HoverHint`** (`HintBubble`, molécula): mismo fondo, tipografía y
  transición (FB-06). Se le suma una prop `className` para la itálica, el corte en dos líneas y el
  estado abierto. Es un cambio chico en una molécula compartida, con su test.
- **Hover y foco** los resuelve el CSS que ya tiene `HintBubble` (`group-hover`, `focus-visible`).
  **Tocar** cambia `data-open` (FB-07): Tailwind no aplica `hover:` en pantallas táctiles y un toque
  no da `focus-visible`.
- **El lector de pantalla** lee el `aria-label` del botón (FB-08). El globo es `aria-hidden`,
  como en todos los globos de ayuda.
- **Área táctil** de 24 px (`size-6`) con el punto de 10 px adentro (FB-09).
- **Por qué un `button`:** es algo que se toca y abre algo. Un `span` con `tabIndex` no avisa al
  lector de pantalla que se puede activar.
- **Alineado al borde del punto** (`align="start"`) y con `max-w-56`: en 360 px el nombre va a la
  izquierda y el globo no se sale de la pantalla (FB-10).

### Dónde va

- `community-header.tsx`, al lado del `h1`, después de `ProfileMarks`, solo si
  `profile.founder` (FB-03, FB-04). No se toca `ProfileMarks`, que también usa la tarjeta de una
  mención (FB-05).
- El texto: `communities.profile.founder` en `messages/{en,es,pt}.json` (Q1).

## 5. Azul

`design-system.md § Tokens de Asinko` suma la excepción: el punto de un founder es el del logo
(`--brand-dot`), siempre con su frase para el lector de pantalla. El contraste ya lo mide
`tokens-contrast.test.ts` (`brand-dot` sobre `background`, 3:1, claro y oscuro; FB-12).

## 6. Peso

Un componente cliente chico en el perfil. **El perfil está a 0,6 KB del tope** (204,4 de 205 KB,
`seo.md`): se mide al terminar (FB-13). Si no entra, la alternativa sin JavaScript es un `span`
con `tabIndex={0}` que abre el globo con `focus-within` (un toque le da el foco en iOS y Android),
perdiendo el cerrar con un segundo toque.

## 7. Tests

| Qué                    | Test                                                                                                                    |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Mock y extensión       | `founders.test.ts` (en la lista → `true`; fuera → igual; un 404 no se toca)                                             |
| Mapper                 | `profile-api.test.ts` (`isFounder` ausente → `false`)                                                                   |
| `FounderMark`          | `founder-mark.test.tsx` (nombre accesible, tocar abre y cierra, `Escape`, `blur`)                                       |
| `HintBubble` con clase | `hover-hint.test.tsx`                                                                                                   |
| Cabecera               | `community-header.test.tsx` (con y sin founder); `preview-card.test.tsx` (sin punto)                                    |
| Flujo                  | `e2e/founder-badge.spec.ts`: el perfil de `maria` en mobile y desktop, tocar, axe claro y oscuro; `performance.spec.ts` |
