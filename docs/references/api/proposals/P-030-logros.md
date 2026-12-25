# P-030: Logros del perfil

**Estado:** propuesta (2026-10-19), mockeada. **Fase 3 del backend** (2026-10-21).

**Endpoint:** `GET /api/v1/users/{userId}/achievements` (público).

**Motivo:** la vitrina de trofeos del perfil, como Reddit (`specs/profile-achievements`). Quién ganó qué tiene que decidirlo el backend: el front no ve todas las tesis, votos ni seguidores de una persona, y armarlo ahí sería compensar con lógica.

**Cambio:**

```jsonc
{
  "items": [
    { "code": "STREAK_3", "earnedAt": "2026-09-02T14:00:00Z", "level": null, "progress": null },
    { "code": "ANNIVERSARY", "earnedAt": "2026-10-01T00:00:00Z", "level": 1, "progress": null },
    // Solo con la sesión del dueño: los que faltan.
    { "code": "STREAK_5", "earnedAt": null, "level": null, "progress": { "current": 3, "target": 5 } },
  ],
}
```

- `code`, uno de 16:
  - tesis: `FIRST_THESIS`, `FIRST_CORRECT`, `STREAK_3`, `STREAK_5`, `STREAK_10` (acertadas seguidas), `RESOLVED_10` y `ACCURACY_70` (con 10 o más resueltas);
  - comunidad: `FIRST_POST`, `FIRST_COMMENT`, `POST_100_VOTES` (un post con 100 votos), `FOLLOWERS_100`, `GROUP_FOUNDER` y `GROUP_MODERATOR`;
  - antigüedad: `ANNIVERSARY` (`level` = años cumplidos, un solo ítem) y `FOUNDING_MEMBER` (se registró antes del lanzamiento: la fecha la define el backend);
  - `PROFILE_COMPLETE`: foto, titular, "Acerca de", ubicación, links, "Abierto a", banner y al menos un destacado.
- Un logro ganado no se pierde aunque después baje la racha o la precisión.
- `progress` en los que se miden (rachas, resueltas, votos del mejor post, seguidores, precisión en puntos, pasos del perfil); `null` en los de sí o no.
- Orden: los ganados del más nuevo al más viejo; después los que faltan, en el orden de la lista de arriba.
- Sin sesión o de otra persona: solo los ganados. Usuario inexistente, `404`.
