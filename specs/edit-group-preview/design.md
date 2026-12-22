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

## 7. Revisión 1 (PO, 2026-12-22): minimalista, como el onboarding

La primera versión dejaba la barra del título y la del pie, con sus líneas, y una tarjeta con su
propio rótulo dentro del panel. El PO: "no está minimalista como el del onboarding". Queda como los
pasos del onboarding (`onboarding-necesidades.md`, la simulación):

- **Sin barras ni líneas.** El título grande (28 px, negrita) arriba de la columna del formulario, y
  debajo, en gris, el handle con su aclaración (`editGroup.subtitle`: "#handle · El handle no se
  puede cambiar."). Sale el bloque "Handle" del formulario.
- **El panel va de arriba a abajo** desde `lg`: el logo de Asinko (decorativo), el rótulo chico en
  mayúsculas ("Así lo ven los demás") y la tarjeta. La ✕ flota arriba a la derecha del panel; por
  debajo de `lg`, al lado del título.
- **`GroupPreview` suma la variante `panel`:** sin su rótulo ni borde (el panel ya dice qué es), con
  un banner más bajo (5:1).
- Cancelar y Guardar abajo de la columna del formulario, sin línea.
- En oscuro, el panel `bg-surface` lleva una línea a la izquierda: sin ella casi no se distingue de
  la ventana.

## 8. Banner 5:1 (EGP-10, Q3)

- `CROP_SIZES` y `BANNER_ASPECT` en `src/lib/prepare-image.ts`, que usan los dos recortadores
  (`ImageCropper` del perfil y `GroupImageCropper`): foto 400×400, banner 2400×480 a 5:1.
- La cabecera (`CommunityHeader`, y `AssetWithoutCommunity`) pasa de `h-24 md:h-30` a
  `aspect-5/1`. `IdentityBanner` suma `sizes`: la cabecera pide 1080 px desde `lg` (antes, 780 para
  todas, y en una pantalla 1x se servía una de 828 estirada).
- El editor de imágenes y las vistas previas, también a 5:1.
- **El backend** achica cada banner hasta entrar en 1500×375 sin recortarlo (`fit: inside`,
  `profile-images.ts` en `asinko-app`): uno de 2400×480 queda en 1500×300, todavía 5:1. Para que no
  se pixele en una pantalla 2x hace falta que acepte 2400×480: **propuesta para el backend**.
- Los banners que ya están subidos en 4:1 se ven con `object-cover` en 5:1: pierden un poco arriba y
  abajo (de 375 a 300 de alto), menos que hoy en desktop.

## 9. Revisión 2 (PO, 2026-12-22: "apliquemos todos")

- **Campos rellenos** (EGP-12): `CountedField` tiene `look` (`line` | `filled`); las dos ventanas
  usan `filled`, que es `FIELD_BOX` con `dark:bg-muted`: en oscuro, el gris de crear post es el
  mismo que el fondo de la ventana (`popover`) y no se veía. Los formularios de widgets siguen con
  línea. País, links y "Abierto a" (solo los usa "Editar perfil") van rellenos directo; las
  opciones de "Abierto a", píldoras grises, negras al elegirlas.
- **Cámaras en el panel** (EGP-13): de `edit-profile-images.tsx` salen `ImageCamera` (el botón con
  su menú) y `useImageFiles` (el input oculto y qué lo abre). Las vistas previas reciben
  `bannerAction` y `avatarAction`. El editor del formulario va `lg:hidden`. Como hay dos cámaras
  por imagen y CSS muestra una, `findCamera` elige la que está en pantalla para el foco inicial,
  la vuelta del recorte y la de la confirmación de quitar.
- **"Falta"** (EGP-17): `EditPanelMissing`, con `format.list` de next-intl; cada ventana arma su
  lista con lo que tiene el formulario (no con lo guardado).
- `ProfilePreview` ya no tiene variante `compact` (EGP-14).
