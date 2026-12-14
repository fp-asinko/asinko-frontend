# A dónde lleva terminar el registro — Requirements

> **Estado:** aprobado por el PO el 2026-11-30 ("dale approved").
>
> Viene de la prueba del registro contra `dev` (2026-11-30, `specs/backend-answer-1125`): al terminar la bienvenida, el PO esperaba llegar a su perfil. Hoy se vuelve a la página donde estaba (`specs/auth` AU-07, AU-10). El PO eligió, entre tres opciones, ir al perfil **solo cuando no había nada que retomar** (opción 2).

## Objetivo

Que quien crea una cuenta sin estar en medio de algo llegue a su perfil, donde "Completá tu perfil" le dice qué sigue. Quien se registró para hacer algo (votar, comentar, unirse) vuelve a donde estaba, como hoy, para terminarlo.

## Criterios de aceptación

### Al perfil

- [x] **SL-01** El registro termina en el perfil propio (`/user/{username}`) cuando empezó sin una acción pendiente:
  - desde "Crear cuenta" o "Entrar" de la barra superior, la columna de invitado o el menú "⋯" (el modal abierto con `signup` o `login`);
  - desde `/login` o `/welcome` sin `?next=` (un link directo a la página).
- [x] **SL-02** El perfil se abre con la sesión y el perfil nuevos: nombre, foto (si la subió) y "Completá tu perfil". Nada de la página anterior queda abierto (el modal se cierra).

### De vuelta a la página

- [x] **SL-03** El registro que empezó por una acción (votar un post, una encuesta o una tesis, "¿Se cumple?", comentar, publicar, unirse a un grupo) vuelve a esa página, como hoy (AU-07). La acción no se repite sola (`specs/auth`, fuera de alcance).
- [x] **SL-04** `/login` y `/welcome` con `?next=` vuelven a esa ruta, como hoy (AU-03). `next` sigue aceptando solo rutas internas (`security.md § 5`).

### Desde el mail de recuperar la contraseña

Decidido por el PO el 2026-12-02: queda como funciona.

- [x] **SL-08** Una cuenta sin username que elige su contraseña nueva desde el mail (`specs/password-recovery` PR-10) pasa por la bienvenida y **vuelve a la página donde pidió el mail**, no al perfil: el link nombra esa página.

### Con Google

- [x] **SL-05** Al volver de Google sin username, el paso de la bienvenida sabe cómo empezó: sin acción pendiente, termina en el perfil (SL-01); con una, en la página (SL-03). Hoy la vuelta de Google pierde la acción y abre siempre como `signup`.

### Entrar no cambia

- [x] **SL-06** Entrar con una cuenta que ya tiene perfil (email o Google) no pasa por la bienvenida y sigue donde estaba, como hoy. Este spec cambia solo el final del registro.

> **2026-12-14, `specs/onboarding` OB-01:** entre la bienvenida y ese destino ahora está el onboarding (`/onboarding?next=<destino>`). SL-01, SL-03 y SL-05 deciden el destino igual; el onboarding termina ahí, también si se saltea. En el modal ya no hay `router.refresh()` sobre la página: con una acción pendiente, `next` es la página con su query.

## Calidad

- [x] **SL-07** Tests unitarios de la decisión (con y sin acción, con y sin `next`) y e2e del registro con mocks en mobile y desktop: desde la barra superior termina en el perfil; desde un voto, en la página. Presupuesto de JS dentro de 241 KB. **2026-11-30:** unitarios y e2e de auth, del registro y del presupuesto en verde; un grupo, 240,96 KB.

## Fuera de alcance

- Repetir sola la acción que abrió el modal (sigue fuera, como en `specs/auth`).
- Un aviso de bienvenida (toast) en la página (opción 3, descartada).
- Cambiar "Completá tu perfil" o el perfil nuevo.

## Dependencias

- Ninguna del backend: es solo navegación del front.
- Actualiza `specs/auth` AU-03, AU-07 y AU-10 con la excepción.
