# Editar grupo con vista previa — Design

## 1. Estructura de la ventana

`edit-group-dialog.tsx` mantiene sus tres partes (cabecera, cuerpo, pie). Cambia el cuerpo:

```
<form>                                   flex-1 min-h-0, lg:grid lg:grid-cols-[1fr_22rem]
  <div campos>                           overflow-y-auto (el scroll, como hoy)
    <GroupPreview size="compact" lg:hidden />   EGP-04
    ProfileImages, handle, CountedField × 4, error
  </div>
  <aside panel hidden lg:flex>           EGP-01/03: bg-primary text-primary-foreground dark:bg-surface dark:text-foreground
    <p aria-hidden>Así lo ven los demás</p>
    <GroupPreview size="full" />
  </aside>
</form>
```

- `MODAL` pasa de `max-w-140` a `max-w-140 lg:max-w-240` (960 px). El alto (`max-h-[84dvh]`) no
  cambia: el panel no scrollea, la tarjeta entra entera (las reglas ya van cortadas en 4 líneas).
- El pie sigue fuera del `<form>`, ligado con `form=` como hoy.

## 2. `GroupPreview`

- Nueva variante `size: 'full' | 'compact'` con `cva` (no un booleano, `engineering-principles.md`).
  `compact`: sin banner ni rótulo, la foto de 40 px a la izquierda, handle + nombre al lado y la
  descripción en 2 líneas; sin reglas ni sitio.
- La píldora "Joined" se reemplaza por un ✓ redondo decorativo (`size-7 rounded-full bg-muted`,
  `CheckIcon`), como la cabecera (EGP-05). La clave `createGroup.preview.joined` sale de los tres
  idiomas.
- Se queda en `create-group/`; la ventana de edición ya importa de ahí (`NO_NAME`).

## 3. Datos

- Los valores salen del mismo `useWatch` que ya usa la ventana; las imágenes, de `shown(kind)`.
- El dominio, con `toProfileLink(mainUrl)?.host` solo si el campo es válido (como crear grupo).
- Nada nuevo en el servidor ni en la action.

## 4. Textos

- `communities.editGroup.previewLabel`: en "How others see it", es "Así lo ven los demás",
  pt "Assim os outros veem". Va en el panel (`aria-hidden`: el nombre de la sección ya es
  `createGroup.preview.label`).

## 5. Movimiento

- Sin animaciones nuevas: la vista previa cambia con lo que escribís (cientos de veces), y animar eso
  distrae (skill `animate`, frecuencia alta).

## 6. Presupuesto

- La ventana es un chunk diferido; `GroupPreview` ya viaja en el de crear grupo, y entra en el de la
  ventana. La primera carga no cambia. Se mide con `e2e/performance.spec.ts`.
