# Imágenes en el alta de un grupo — Design

> Para `requirements.md` (aprobado el 2026-11-16). Cambia poco: el orden de `use-create-group.ts`, una action de subida sin `PATCH` y el registro del mock.

## 1. Flujo nuevo (CI-01 a CI-06)

```
submit(values, images)
  ├─ sin sesión → openGate('login')                         (CI-06: getViewer en la action, antes de subir)
  ├─ por cada imagen elegida, en orden (avatar, banner):
  │    ya subida y sin cambios → su URL guardada              (CI-05, Q2)
  │    si no → uploadNewGroupImage(form) → { imageUrl }
  │    falla → error en el paso de imágenes, foco ahí, fin   (CI-04, Q1)
  └─ createGroup({ ...values, avatarUrl, bannerUrl })        (CI-01)
       ok → notify('ready'), router.push(/hub/slug)          (CI-02)
       error → CG-11 como hoy, las URLs se conservan         (CI-05)
```

- **Por qué subir primero:** el grupo nace completo en un pedido, y un fallo de imagen no deja un grupo sin foto (Q1). El costo es una imagen huérfana en el storage si el alta nunca se completa (Q2): el mismo trato que la imagen de un post que no se publicó.
- **Una action por imagen,** como hoy: dos de 4 MB no entran en una sola Server Action.

## 2. Server Actions

### `upload-new-group-image.action.ts` (nueva)

- Input: `FormData` con `file`. Sin `communityId` ni `slug`.
- Verifica la sesión, el tamaño (`MAX_UPLOAD_BYTES`) y los bytes (`sniffImage`), como `uploadGroupImage`.
- `uploadSignedImage('/api/v1/uploads/community-image', { userId, body, contentType })` y devuelve `{ imageUrl }`. **No** hace `PATCH`.
- Errores: los mismos de `UPLOAD_ERRORS` (`createGroup.errors.imageType`, `imageTooLarge`, `imageUpload`, `api.errors.UNAUTHENTICATED`).

### `create-group.action.ts`

- `createGroupRequestSchema` (el del formulario más `avatarUrl` y `bannerUrl` opcionales, de 1 a 2048 caracteres, como la imagen de un post): el backend decide si son suyas (`resolveProfileImage` rechaza las que no subió esa persona). El formulario sigue con `createGroupSchema`.
- `createGroupAs` los manda en el body tal cual.

### `upload-group-image.action.ts` (editar) y `upload-widget-image.action.ts`

- Sin cambios (CI-08): siguen mandando el `communityId`, que el backend ignora y el mock usa para el control de moderador del widget.

## 3. Estado en el hook (`use-create-group.ts`)

- `uploaded: Partial<Record<'avatar' | 'banner', { blob: Blob; url: string }>>` en un `useRef`. Se reusa la URL si el `Blob` es el mismo objeto (`===`); el recorte crea un `Blob` nuevo cada vez, así que cambiar la imagen la vuelve a subir.
- `CreateGroupState` suma `{ status: 'imageError'; kind: 'avatar' | 'banner' }`. El formulario lo muestra en el paso 4 con `role="alert"` y mueve el foco al botón de esa imagen. Un solo mensaje para todo fallo (ajuste de la implementación, 2026-11-16): la imagen llega recortada y preparada en el navegador, así que un rechazo por tipo o tamaño no es un caso real. Quitar o cambiar esa imagen borra el error (`clearImageError`).
- Queda para después: asociar el aviso al botón de la imagen con `aria-describedby` (pide una prop nueva en `ProfileImages`, compartida con editar). Hoy se anuncia una vez, con `role="alert"`.
- Se quita el `notify` de `images.failed` y su clave en los tres idiomas.

## 4. Mocks y contrato (CI-07)

- `src/mocks/handlers.ts`: la ruta `POST /api/v1/uploads/community-image` pasa a `kind: 'contract'`, `implemented: true`. El `example` pierde `communityId`.
- `signCommunityImageUpload`: sin `communityId` valida `userId` contra la sesión (`USER_MISMATCH`), como `POST /uploads/avatar`; con él, igual que hoy (lo usa el widget de Imágenes con `API_MOCKS=true`).
- `src/mocks/community-create.ts`: ya guarda `avatarUrl` y `bannerUrl`. Sin cambios.
- `docs/references/api/E02-comunidades.md`: el body de `POST /uploads/community-image` y `avatarUrl` / `bannerUrl` en `POST /communities`.
- `proposals.md`: P-029 pasa a "Implementado en el backend"; en P-048, la parte de imágenes queda adoptada.

## 5. Accesibilidad

- El error de la imagen va con `role="alert"` dentro del grupo del paso 4 (`role="group"`, ya etiquetado por su título), y el foco al botón de la imagen que falló.
- "Creating…" ya se anuncia con `role="status"` (cierre de `community-create`).

## 6. Performance

- Una action nueva suma su entrada al manifiesto (0,1 a 0,2 KB). `/en/create-group` está en 225,0 KB: hay margen.
