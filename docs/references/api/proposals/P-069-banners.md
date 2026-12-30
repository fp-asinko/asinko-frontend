# P-069: Banners a 2400×480

**Estado:** implementada en el backend (2026-12-30). Propuesta el 2026-12-22, mandada el 2026-12-23. Sin mock: no cambia ningún endpoint.

**Endpoints:** la subida del banner de un perfil y de un grupo (`POST /uploads/...`, el procesado de `profile-images.ts` en `asinko-app`).

**Motivo:** el front recorta el banner en 5:1 y lo manda en 2400×480 (`specs/edit-group-preview`). El backend lo achica a 1500×300, y la cabecera de escritorio (1080×216, 2160×432 en retina) lo estira un 44 %: se ve borroso.

**Cambio:** el tamaño máximo del banner, de perfil y de grupo, pasa de 1500×375 a 2400×480. `fit: "inside"` y `withoutEnlargement: true` no cambian. El detalle está en [`respuesta-2026-12-23.md`](../respuesta-2026-12-23.md) § 6.
