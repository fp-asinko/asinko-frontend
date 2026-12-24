# Ventanas de edición sin el panel oscuro — Design

> **Aprobado** el 2026-12-23, junto con `requirements.md`.

## 1. Un panel para las tres (`EditPreviewPanel`)

Hoy las tres ventanas repiten el mismo `aside` oscuro con el logo (`edit-profile-dialog.tsx`,
`edit-group/edit-group-dialog.tsx`, `widgets/editor/edit-widgets-dialog.tsx`). Con tres usos se
extrae (regla de tres, `engineering-principles.md`):

```
features/communities/components/edit-preview-panel.tsx
  aside.hidden.lg:flex.w-88.shrink-0.flex-col.gap-3.5.border-l.bg-surface.px-7.pt-8.pb-7
    p.type-section.text-muted-foreground[aria-hidden]   ← label
    {children}                                          ← la tarjeta, en bg-background con borde
    {close}                                             ← la ✕, absolute top-3 right-3
```

- Props: `label`, `children`, `close?: ReactNode`, `className?` (Editar widgets le suma su scroll
  y su foco).
- Sin `AsinkoLogo`: sale el import de las tres ventanas y la clave `brand` si no la usa nadie más.
- La ✕ con los colores de siempre (`text-muted-foreground hover:bg-muted`), sin las variantes
  `primary-foreground`.
- La tarjeta: `ProfilePreview` y `GroupPreview` (tamaño `panel`) ya tienen borde y fondo propios;
  se verifica que sea `bg-background border` en los dos temas. `WidgetsPreview` se envuelve en una
  caja `rounded-xl border bg-background`.
- `EditPanelMissing` y sus textos (`communities.edit.missing`) se borran (EL-08) si no los usa
  otra cosa.

## 2. Foto y banner en el formulario

- `ProfileImages` pierde el `lg:hidden` en las dos ventanas (EL-05).
- Se borran `panelCamera`, `useImageFiles` del panel, `PANEL_AVATAR_CAMERA`,
  `PANEL_BANNER_CAMERA` y `panelPrefix` si quedan sin uso; `ProfilePreview` y `GroupPreview`
  conservan las props `avatarAction` / `bannerAction` solo si otra vista las usa, si no salen
  (EL-06).
- El foco inicial "en la foto" o "en el banner" (`initialFocus`, PP-04) ya busca la cámara del
  formulario por debajo de `lg`: ahora es la única, en todos los tamaños.

## 3. Líneas al hacer scroll (`useScrollEdges`)

`features/communities/hooks/use-scroll-edges.ts`: las tres ventanas son del mismo feature. Si otro
feature lo necesita, sube a `src/hooks/`.

```ts
function useScrollEdges(ref: RefObject<HTMLElement | null>): { top: boolean; bottom: boolean }
```

- `top`: el contenido bajó (`scrollTop > 0`). `bottom`: queda contenido debajo
  (`scrollTop + clientHeight < scrollHeight - 1`).
- Escucha `scroll` (pasivo) y un `ResizeObserver` del contenedor y su contenido (el formulario
  crece al agregar un link o una regla).
- La cabecera suma `border-b` con `top`; el pie, `border-t` con `bottom`. Siempre con un borde
  transparente para que aparecer no mueva nada (`border-transparent` → `border-border`), con
  `transition-colors` de 150 ms.

## 4. Editar widgets vacío

En la vista de lista, si `drafts.length === 0`, debajo de la fila de "Detalles de la comunidad":

```
ul.grid.gap-2.sm:grid-cols-2
  li > button.flex.items-start.gap-3.rounded-xl.bg-surface.p-3.text-left.tap.min-h-11
         Icon (size-5, text-muted-foreground)
         span.type-small.font-bold  {types.X}
         span.type-meta.text-muted-foreground  {editor.descriptions.X}
```

- Íconos de `lucide-react`: Texto `TextIcon`, Reglas `ListOrderedIcon`, Botones
  `MousePointerClickIcon`, Comunidades `UsersIcon`, Imágenes `ImagesIcon`, Calendario
  `CalendarIcon`. Un mapa `WIDGET_TYPE_ICONS` en `widgets/editor`, usado también por el menú del
  pie (que gana el ícono, por consistencia).
- Al tocar una, lo mismo que el ítem del menú: `newDraft(type)`, `change({ type: 'add' })`,
  `show({ kind: 'edit', isNew: true })`. Se extrae a `addWidget(type)` para no repetirlo.
- Con widgets, sin tarjetas; el menú del pie como hoy (EL-10). El menú del pie se oculta mientras
  están las tarjetas, para no ofrecer lo mismo dos veces.

## 5. Vista previa por debajo de `lg`

- Estado `view: 'form' | 'preview'` en cada ventana. El botón va en la cabecera, al lado de la ✕
  (`lg:hidden`): píldora gris "Vista previa" / "Editar", que dice lo que hace (sin `aria-pressed`, EL-15).
- Con `preview`, el formulario queda **`hidden`, no desmontado** (lo escrito sigue, como con el
  recorte) y en su lugar va la vista previa grande (el mismo `ProfilePreview` / `GroupPreview` de
  tamaño `panel`, o `WidgetsPreview`), en el cuerpo con scroll.
- El pie (Cancelar / Guardar) sigue visible: se puede guardar desde la vista previa.
- Volver a "Editar" devuelve el foco al botón (que no se mueve), y el formulario aparece donde
  estaba.
- En Editar grupo se borra la vista previa `compact` (EL-14); si `GroupPreview` deja de usar ese
  tamaño en otro lado, sale.
- Mientras se recorta una imagen, sin el botón (el recorte ocupa el cuerpo, como hoy la ✕).
- En Editar widgets, el botón solo en la vista de lista y en el formulario de un widget; la vista
  previa marca el widget que se edita, como el panel (EW-08).

## 6. Textos

`communities.edit.previewToggle` / `editToggle` (o una clave compartida en `communities`):

| en      | es           | pt               |
| ------- | ------------ | ---------------- |
| Preview | Vista previa | Pré-visualização |
| Edit    | Editar       | Editar           |

Si el namespace ya está en `CLIENT_NAMESPACES` (las ventanas son cliente), no hay que sumarlo.

## 7. Specs que cambian

- `specs/edit-group-preview`: nota en EGP-01, EGP-03, EGP-04, EGP-11, EGP-13, EGP-14 y EGP-17 que
  apunta acá.
- `specs/edit-widgets-style`: nota en EW-07 y EW-10.
- `design-system.md`: si menciona el panel oscuro de estas ventanas, se corrige.

## 8. Tests

| Qué                         | Test                                                                                                                                                             |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Panel                       | `edit-preview-panel.test.tsx` (rótulo, sin logo, la ✕)                                                                                                           |
| Scroll                      | `use-scroll-edges.test.ts` (arriba, abajo, sin scroll)                                                                                                           |
| Foto y banner, sin cámaras  | `edit-profile-dialog` / `edit-group-dialog` tests: el editor en el formulario, ninguna cámara en la vista previa                                                 |
| Sin "Te falta"              | los mismos tests                                                                                                                                                 |
| Widgets vacío               | `edit-widgets-dialog.test.tsx`: seis tarjetas sin widgets, abrir una, sin tarjetas con uno                                                                       |
| Descartar                   | los tests de las tres ventanas (ya existen; se verifica cada una)                                                                                                |
| Vista previa en el teléfono | tests de las tres ventanas con `layout` mobile: el botón, su texto, el foco, lo escrito sigue                                                                    |
| Flujo                       | e2e de las ventanas existentes (`profile-edit`, `community-edit`, `community-widgets`) ajustados; axe en claro y oscuro, desktop y mobile; `performance.spec.ts` |
