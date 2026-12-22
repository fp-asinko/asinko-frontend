# Acciones de la cabecera — Design

## Componentes

```
features/communities/components/
├── community-actions.tsx        # también el "⋯" (HA-07: un módulo menos)
├── moderation-context.ts        # los contextos de las ventanas: los usa también la columna derecha, que es otra entrada
├── header-more-menu-popup.tsx   # diferido: el desplegable (DropdownMenu de shadcn)
├── community-actions.tsx        # sin la estrella: solo la membresía, como ✓ (HA-01b)
├── community-header.tsx         # orden HA-01; recibe el "⋯" armado
└── edit-group/…, widgets/editor/…  # las ventanas, abiertas desde el menú
```

- **El botón "⋯" es liviano** y el desplegable se carga con `import()` al pasar el mouse, al
  enfocar o al tocar, como el menú del perfil (`specs/profile-menu`). Una vez cargado se monta
  abierto, con el mismo botón como trigger.
- **La estrella sale de `CommunityActions`**: su lógica (optimista, `setFavorite`, refresh,
  `openGate` si no hay sesión) pasa a un hook `useFavorite(slug, initial)` que usa el ítem del menú.
  El ítem dice el estado ("Agregar a favoritos" / "Quitar de favoritos") con el ícono de estrella
  llena o vacía.
- **Las ventanas de moderación viven fuera del menú**, porque el menú se cierra al elegir un ítem:
  - Editar grupo ya tiene `EditGroupProvider` con `useOpenEditGroup()`.
  - Editar widgets pasa al mismo patrón: un `EditWidgetsProvider` con `useOpenEditWidgets()`. La
    página del grupo lo monta y el botón actual desaparece.
  - El foco vuelve al "⋯" (el elemento activo al abrir el menú).
- **La página arma el contenido**: `CommunityHeader` recibe `moderation` como hoy, pero ahora es la
  lista de ítems para el menú, no botones.

## Estados

| Visitante               | A la vista                             | "⋯"                                   |
| ----------------------- | -------------------------------------- | ------------------------------------- |
| Sin sesión / no miembro | Crear post · Unirse · Compartir        | No aparece                            |
| Miembro                 | Crear post · ✓ · Compartir             | Favorito                              |
| Moderador               | Crear post · ✓ · Compartir             | Favorito · — · Editar grupo · Widgets |
| Moderador principal     | Crear post · ✓ (no sale) · Compartir   | Igual que moderador                   |
| Perfil propio           | Crear post · Editar perfil · Compartir | No aparece                            |

## Presupuesto

El perfil mide 242,9 KB (tope 243). Lo que sale de la carga inicial (la estrella y los dos botones
de moderación) compensa el botón "⋯"; el desplegable va diferido. Se mide en la tarea 3 y, si
alguna ruta pasa el tope, se frena y se consulta al PO.

## i18n

Claves nuevas en `communities.actions`: `more` ("Más acciones de {handle}"), `moreHint` ("Más"),
`favoriteAdd` / `favoriteRemove` ya existen.

### Medición (T3, 2026-12-22, macOS, build con `APP_ENV=preview API_MOCKS=true`)

| Ruta   | `develop` | Primera versión | Favorito en el menú diferido | Un módulo menos |
| ------ | --------- | --------------- | ---------------------------- | --------------- |
| Perfil | 242,88    | 243,38          | 243,19                       | **243,05**      |
| Grupo  | 242,57    | 242,78          | 242,59                       | 242,54          |
| Activo | 241,58    | 242,00          | 241,80                       | 241,73          |
| Home   | 239,72    | 239,70          | 239,71                       | 239,71          |

El perfil queda 0,05 KB arriba del tope: se frena y se consulta al PO (HA-07).
