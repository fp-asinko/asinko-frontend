# P-026: "Abierto a"

**Estado:** fuera de amigos y familia (backend, 2026-12-30). Propuesta (2026-10-19), mockeada (un `PATCH /users` con `openTo` va al mock). **Backend, 2026-10-20:** lo define producto con el equipo, incluida la lista de valores. **PO, 2026-12-24:** se queda, con los cinco valores de abajo: es la tarjeta "Abierto a" del perfil (píldoras grises debajo de la presentación) y la sección de "Editar perfil". Va en la próxima respuesta al backend.

**Endpoint:** `PATCH /api/v1/users/{userId}`, el `User` y el `Profile`.

**Motivo:** "Tengo interés en…", como LinkedIn (`specs/profile-showcase`): para qué está disponible la persona. Valores fijos, para traducirlos y, más adelante, filtrar por ellos.

**Cambio:** `"openTo": string[]` con valores de `QUESTIONS`, `COLLABORATIONS`, `MENTORING`, `AMAS`, `COMMISSIONED_ANALYSIS`, sin repetir; `[]` lo borra. `422 INVALID_OPEN_TO` con otro valor o repetido.
