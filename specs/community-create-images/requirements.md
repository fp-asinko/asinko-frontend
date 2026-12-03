# Imágenes en el alta de un grupo — Requirements

> Estado: **aprobado** por el PO el 2026-11-16 ("dale"), con Q1 a Q3 como se recomendaban. Sigue a `specs/community-create` (MVP-204) y cierra la parte de imágenes de P-048.

## Por qué

Hoy el grupo se crea sin imágenes y, después, cada imagen elegida se sube y se guarda con un `PATCH` (`community-create` Q5): el backend no aceptaba imágenes antes de que el grupo existiera. Ya las acepta (`dev`, 22/10):

- `POST /uploads/community-image` pide `{ userId, contentType, size }`, sin el grupo.
- `POST /communities` acepta `avatarUrl` y `bannerUrl` subidos así, y los limpia y achica como la foto del perfil.

Con eso el grupo nace completo en un solo pedido, y desaparece el caso de "el grupo se creó, pero su foto no se guardó".

Además, el front sigue tratando esa ruta como una propuesta (P-029, `implemented: false`, con `communityId` obligatorio en el mock). Con `API_MOCKS=missing`, la subida va al mock en vez de al backend, y la URL falsa que devuelve termina en un `PATCH` real.

## User stories

- Como creador de un grupo, quiero que se cree con su foto y su banner, para no llegar a una página a medio armar.
- Como creador, si una imagen no se puede subir, quiero saberlo antes de crear el grupo, para reintentar o seguir sin ella.

## Preguntas

| #   | Pregunta                                                                               | Recomendación                                                                                                                                                                                             |
| --- | -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | Si una imagen no se puede subir, ¿qué pasa?                                            | **No se crea el grupo.** El error queda en el paso de imágenes, con la imagen elegida, y lo escrito intacto. Se puede reintentar, o quitar la imagen y crear sin ella. Nada queda a medias.               |
| Q2  | Si se crea con error (handle tomado) y se reintenta, ¿se vuelven a subir las imágenes? | **No.** Una imagen ya subida se recuerda mientras no cambie, y el reintento manda la misma URL. Si el grupo nunca se crea, la imagen queda sin usar en el storage (como la de un post que no se publicó). |
| Q3  | ¿Editar un grupo cambia también?                                                       | **No en este spec.** Editar ya sube y guarda con un `PATCH`, que funciona. Solo deja de mandar el `communityId`, que el backend ya no pide.                                                               |

## Criterios de aceptación

### Crear con imágenes

- [x] **CI-01** Al tocar "Create group", primero se sube cada imagen elegida (la foto, después el banner) y después se crea el grupo con `avatarUrl` y `bannerUrl` en el mismo `POST /communities`. Sin imágenes, un solo pedido, como hoy.
- [x] **CI-02** Al crear, la página del grupo ya tiene su foto y su banner, y el aviso es "Your group is ready" (CG-21). El aviso de "la foto no se pudo guardar" (`createGroup.images.failed`) se va.
- [x] **CI-03** Mientras sube y crea, el botón dice "Creating…" y no se puede enviar dos veces (CG-09).

### Errores (Q1, Q2)

- [x] **CI-04** Una imagen que no se puede subir (tipo, tamaño o un fallo) frena el alta: el grupo no se crea, el error se ve en el paso de imágenes con la imagen todavía elegida, y el foco va ahí. Se puede reintentar o quitarla.
- [x] **CI-05** Si el alta falla después de subir (`409 SLUG_TAKEN`, `422`, un fallo inesperado), los errores son los de CG-11 y las imágenes no se vuelven a subir al reintentar, mientras no se cambien.
- [x] **CI-06** Sin sesión, la ventana de cuenta (CG-11), antes de subir nada.

### La ruta del backend

- [x] **CI-07** `POST /uploads/community-image` pasa a ser contrato implementado (`implemented: true`): con `missing` va al backend. El mock acepta el pedido sin `communityId`, como el backend.
- [x] **CI-08** Editar un grupo (`community-edit`) y el widget de Imágenes (`community-widgets`) siguen funcionando sin cambios: su `communityId` el backend lo ignora, y el mock lo usa para el control de moderador del widget.

### Calidad

- [x] **CI-09** Probado contra `dev` con `API_MOCKS=missing`: un grupo creado con foto y banner los muestra en su página. El grupo de prueba se borra o se anota. **2026-12-03:** `#mvp204-test-group`, de `@signup_check_1130`; queda en `dev`.
- [x] **CI-10** El presupuesto de JS de `/en/create-group` no sube más de 0,5 KB.

## Fuera de alcance

- Los límites de los campos en el backend (la otra mitad de P-048).
- El bug de la descripción (P-049).
- Cambiar cómo edita las imágenes `community-edit` (Q3).

## Dependencias

- Backend `dev` desde `4a07959` (22/10): `POST /uploads/community-image` sin el grupo y `avatarUrl` / `bannerUrl` en `POST /communities`.
