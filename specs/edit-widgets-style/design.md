# "Editar widgets" con el estilo del onboarding — Design

## 1. Archivos

```
features/communities/components/widgets/editor/
├── edit-widgets-dialog.tsx      # sin barras, título grande, botones abajo, panel desde lg (EW-04 a EW-07)
├── form-parts.tsx               # ListItem sin caja (EW-02); WIDGET_FIELD para los campos sueltos (EW-01)
├── widget-list.tsx              # filas grises sin borde (EW-03)
├── widgets-preview.tsx          # nuevo: la columna en el panel (EW-07 a EW-09)
└── *-widget-form.tsx            # look="filled" y WIDGET_FIELD; avisan cada cambio (EW-08)
features/communities/lib/
└── widget-drafts.ts             # draftToWidget(draft): el widget de un borrador, para la vista previa
```

## 2. Campos (EW-01)

- `CountedField` ya tiene `look="filled"` (EGP-12): los formularios lo pasan.
- Los campos que no son `CountedField` (el link de un botón o de una imagen, la fecha y la hora de
  un evento, el buscador de grupos) usan `FIELD_FILLED` de `edit-profile-fields.tsx` en lugar de
  `FIELD`, con `h-11` como los rellenos.
- Los textos largos (texto de un widget, descripción de una regla y de un evento) con
  `min-h-16` y `field-sizing-content`, como la bio (EGP-18).

## 3. Ítems y filas (EW-02, EW-03)

- `ListItem`: el `fieldset` pierde `rounded-lg border p-3`; el `legend` y la ✕ quedan en una fila.
  Los ítems se separan con `gap-6` en el formulario (hoy `gap-4`) para que se lean como grupos.
- `WidgetList`: cada fila `rounded-xl bg-surface dark:bg-muted` sin borde (en oscuro, `bg-surface`
  es el fondo de la ventana, el mismo motivo que `FIELD_FILLED`). "Detalles de la comunidad", la
  misma caja con el texto en gris.

## 4. Ventana (EW-04 a EW-06)

Como `edit-group-dialog.tsx`:

- `MODAL` suma `lg:max-w-240 lg:overflow-hidden`; `overlay="solid"`.
- Cabecera: un bloque con padding (`pt-5 pl-5`, `sm:pt-6 sm:pl-6`) con, en el formulario, "← Atrás"
  como botón chico arriba; el `DialogTitle` en `text-[1.75rem] leading-tight font-bold
tracking-tight` y la línea en `type-small text-muted-foreground`. La ✕ (en la lista) a la derecha,
  solo por debajo de `lg`; desde `lg`, en la esquina del panel, como "Editar grupo".
- Pie fuera del scroll, sin `border-t`. En el formulario, "Listo" es `type="submit"` del
  `form={formId}`, igual que hoy, solo cambia de lugar.
- Textos nuevos: `editor.subtitle` ("La columna derecha de {handle}"), `editor.previewLabel`
  ("Así se ve tu columna"), en los tres idiomas. El subtítulo de un formulario reutiliza
  `editor.descriptions.<TYPE>`. La ventana recibe `handle` desde el provider (la página ya lo tiene).

## 5. Vista previa (EW-07 a EW-09)

- `widgets-preview.tsx` dibuja `CommunityAbout` (sin `RulesToWidget`, que ahí no tiene sentido:
  va dentro de un `EditWidgetsContext` vacío) y, por cada borrador, la misma `AsideCard` con los
  cuerpos de la página (`RulesWidgetBody`, `ButtonsWidgetBody`…), que ya funcionan en el cliente.
  _Cambio al implementar:_ en lugar de extraer `Body`, la vista previa tiene su propio `switch`:
  "Comunidades" se dibuja con una lista propia (avatar y handle), porque el borrador no trae
  miembros ni tipo, y así la ventana no carga `JoinButton` ni su action.
- El panel necesita los datos de "Detalles de la comunidad": el provider ya tiene la página; pasa
  a la ventana un `about` con los campos de `CommunityAbout`.
- `draftToWidget(draft)` convierte un borrador al tipo `CommunityWidget` que dibujan los cuerpos
  (salvo "Comunidades": `null`): los links pasan por `toWidgetLink` (inválido → sin link; un botón
  sin link no se dibuja), una regla o un evento todavía vacíos no se dibujan, el texto va como
  texto plano (Q3).
- Lo que se escribe: cada formulario avisa con `onChange` (`useLiveDraft` de `form-parts.tsx`,
  solo cuando cambia algún valor); un evento a medio escribir no tiene fecha. La ventana
  guarda ese borrador "en vivo" aparte del de la lista (no marca nada como guardado hasta "Listo").
  Atrás sin "Listo" vuelve al borrador de antes.
- El widget que se edita lleva `ring-2 ring-primary-foreground/60` (en oscuro, `ring-foreground/40`)
  y `scrollIntoView({ block: 'nearest' })` al abrir su formulario.
- `inert` en el contenedor de la vista previa: nada se puede tocar ni enfocar (EW-09, EW-11).

## 6. Accesibilidad

- `section aria-label={previewLabel}` con el contenido `aria-hidden`, como `GroupPreview`.
- _Cambio al implementar:_ la columna puede ser más alta que el panel, que entonces tiene scroll.
  axe pide que una zona con scroll se pueda alcanzar con el teclado (`scrollable-region-focusable`):
  el `aside` lleva `tabIndex={0}` y el mismo nombre, con su anillo de foco.
- El foco no cambia: entra al primer campo del formulario y vuelve a la fila al salir (CW-08).

## 7. Riesgos

- La ventana diferida crece (los cuerpos de los widgets y `CommunityAbout`): no toca la primera
  carga, pero se mide (EW-13). _Medido el 2026-12-23 en macOS (build con mocks): un grupo que
  moderás, 203,8 KB; otro grupo, 203,8; el perfil, 203,5. Dentro de los 205._
