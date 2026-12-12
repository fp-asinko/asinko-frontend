# Grupos en la búsqueda — Design

> **Estado:** aprobado por el PO el 2026-12-12 ("si").

## 1. Piezas y dónde viven

| Pieza                     | Dónde                                             | Cambio                                                                                                 |
| ------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `GroupResult` (nuevo)     | `src/features/search/components/group-result.tsx` | La fila de un grupo, con dos variantes: `full` (pestaña Grupos) y `compact` (columna derecha y Todo)   |
| `HitItems`                | `src/features/search/components/hit-list.tsx`     | Un grupo se dibuja con `GroupResult`; activos y personas, con `HitRow` como hoy. Recibe `groupVariant` |
| `SearchAside`             | `src/features/search/components/search-aside.tsx` | Los grupos con `GroupResult compact`                                                                   |
| `AllResults`              | `src/features/search/components/search-page.tsx`  | La sección de grupos (mobile y tablet) con `groupVariant="compact"`                                    |
| `GroupHit` + `toGroupHit` | `search.types.ts`, `lib/search-api.ts`            | Suma `description: string \| null`                                                                     |
| `searchCommunitySchema`   | `src/lib/api/contract/search.ts`                  | Suma `description` opcional y nulo (P-064)                                                             |
| Mock de `/search`         | `src/mocks/search.ts`                             | Manda `description` de los fixtures                                                                    |
| P-064                     | `docs/references/api/proposals.md`                | La propuesta                                                                                           |

`HitRow` (la vista previa del panel) no cambia (Q5).

Todo es de servidor: `GroupResult` no lleva `'use client'` y usa `useTranslations` en un componente síncrono, como `HitRow`. El único cliente es `JoinButton`, que ya viaja en la página. "Cargar más" de la pestaña Grupos ya devuelve las filas dibujadas por su Server Action (`load-more-hits.action.ts`, que usa `HitItems`): pasa `groupVariant="full"` y no suma nada al navegador.

## 2. Datos

### Contrato

```ts
// src/lib/api/contract/search.ts
export const searchCommunitySchema = z.object({
  // …lo de hoy
  /** P-064 (proposal): the group's description, as GET /communities/{slug}. */
  description: z.string().nullable().optional(),
})
```

Opcional: mientras el backend no la mande (Q2), la respuesta sigue validando igual.

### Dominio

```ts
export type GroupHit = {
  // …lo de hoy
  /** Plain text, trimmed; null when the group has none or the backend does not send it (R-04). */
  description: string | null
}

// toGroupHit
description: raw.description?.trim() || null,
```

El mismo recorte que usa la página del grupo (`features/communities/lib/mappers.ts`).

### Mock

`mockSearch` (`src/mocks/search.ts`) suma `description` de cada grupo del fixture (`COMMUNITIES`, que ya la tiene). Los grupos que se pueden buscar tienen todos descripción (los `null` son canales personales, que la búsqueda no trae): el caso sin descripción lo cubren los tests unitarios y, contra `dev`, todos los grupos hasta P-064 (R-07). `fixtures.test.ts` ya valida la respuesta contra el esquema.

Con `API_MOCKS=missing` no hay `MockExtension`: un mock no conoce la descripción de un grupo real (Q2). La fila sale sin descripción hasta que el backend implemente P-064.

### P-064

En `proposals.md`, con la forma exacta: `description: string | null` en cada ítem de `communities`, con y sin `type`, el mismo valor que `GET /communities/{slug}`. El motivo: los resultados como Reddit (este spec). **Numeración:** P-063 está en la rama `docs/rate-limit-proposal`, sin mergear. Si se mergea antes, este número sigue; si no, se renumera al mergear el segundo.

## 3. La fila (`GroupResult`)

```
full (pestaña Grupos)                                     compact (columna derecha, Todo)
┌──────────────────────────────────────────────────────┐  ┌───────────────────────────────┐
│ [48]  #btc                                  [Unirse] │  │ [36] #btc              [Unirse]│
│       When r/Bitcoin moderators began censoring       │  │      When r/Bitcoin moderat…  │
│       content and banning users they disagreed…       │  │      began censoring conten…  │
│       (completa, con sus saltos de línea)             │  │      228 miembros             │
│       228 miembros · r/btc                            │  └───────────────────────────────┘
├──────────────────────────────────────────────────────┤
```

```tsx
<li className="flex items-start gap-2 border-b py-3 last:border-b-0 …">
  <Link href={hit.href} className="flex min-w-0 flex-1 items-start gap-3 rounded-lg … hover:bg-surface focus-visible:ring-3 …">
    <UserAvatar size={full ? 'xl' : 'md'} className="shrink-0 rounded-md" … />
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="truncate type-ui font-bold text-foreground">#{slug}</span>{' '}
      {description && (
        <span className={cn('type-small text-muted-foreground break-words whitespace-pre-line', !full && 'line-clamp-2')}>
          {description}
        </span>
      )}{' '}
      <span className="type-meta text-muted-foreground">{members}{name && ` · ${name}`}</span>
    </span>
  </Link>
  {joinable && <JoinButton variant="card" … />}
</li>
```

- **El link no envuelve al botón:** son dos paradas de teclado (R-09). Con `items-start`, "Unirse" queda arriba a la derecha, a la altura del handle, como Reddit.
- **El nombre accesible** del link es el texto de adentro: handle, descripción y miembros, separados por `{' '}` (`design-system.md § Links con varias partes`). La descripción completa en la pestaña puede ser larga (hasta 500 caracteres); se acepta porque es lo que se ve.
- **Texto plano (R-05):** la descripción va como texto de React, sin Markdown ni autolinks. `whitespace-pre-line` respeta los saltos que escribió el moderador. `break-words` corta una palabra larga sin ensanchar.
- **Separadores:** `border-b` entre filas en las dos variantes, como Reddit, sin línea después de la última.
- **"Unirse":** la píldora negra de las tarjetas del Home (`variant="card"`), como la búsqueda de Reddit, también en la columna derecha (PO, 2026-12-12: la gris chica se veía chica).
- **Hover:** `bg-surface` en la página (como hoy), `bg-muted` en la columna derecha, que ya es `bg-surface`.
- **Tokens:** todo con los existentes (`type-ui`, `type-small`, `type-meta`, `text-muted-foreground`, `border`). Nada nuevo en `globals.css`.

## 4. Dónde se usa cada variante

| Lugar                                 | Variante  | Notas                                    |
| ------------------------------------- | --------- | ---------------------------------------- |
| Pestaña Grupos (y su "Cargar más")    | `full`    | R-01                                     |
| Columna derecha (`lg` en adelante)    | `compact` | R-02. Las personas siguen con `HitRow`   |
| Todo, sección Grupos (debajo de `lg`) | `compact` | R-03. A todo el ancho, hasta 3 (Q3)      |
| Vista previa del panel                | —         | Sigue con `HitRow`, sin descripción (Q5) |

## 5. Textos

Ninguno nuevo: "N miembros" ya es `search.members` en los tres idiomas. "Unirse" es de `JoinButton`.

## 6. Tests

| Qué                       | Test                                                                                                                                                                                                       |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GroupResult`             | `group-result.test.tsx`: con y sin descripción (R-04), el nombre distinto del slug, el link y "Unirse" separados (R-09), una descripción con `https://…` y `**negrita**` queda como texto, sin link (R-05) |
| `toGroupHit`              | `search-api.test.ts`: recorta, espacios → `null`, sin el campo → `null`                                                                                                                                    |
| Esquema                   | `search-api.test.ts`: una respuesta sin `description` sigue siendo válida (R-07)                                                                                                                           |
| Mock                      | `fixtures.test.ts` (ya existe) y `search.test.ts`: los grupos llevan la descripción del fixture                                                                                                            |
| `HitItems`, `SearchAside` | Sus tests de hoy, con la descripción en la fila                                                                                                                                                            |
| e2e                       | `e2e/search.spec.ts`: la pestaña Grupos muestra la descripción y "Unirse"; Todo en mobile y la columna en desktop la cortan; axe en claro y oscuro (R-09). Mobile y desktop                                |
| JS                        | `e2e/performance.spec.ts` (la página de resultados ya está en la lista): sin cambio (R-10)                                                                                                                 |

## 7. Riesgos

- **Contra dev no se ve hasta P-064** (Q2). Se avisa en el comentario de Jira y se le pasa a Eugenio con P-062 y P-063.
- **La descripción completa puede alargar mucho la pestaña.** Son 500 caracteres como máximo, unas 5 líneas en desktop y 10 a 360 px. Si molesta, se corta a 3 líneas con el mismo `line-clamp` (un cambio de una clase).
