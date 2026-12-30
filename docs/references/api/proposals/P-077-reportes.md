# P-077: Reportar contenido y personas

**Pide:** app (y la web, que lo va a necesitar igual)

**Estado:** propuesta (2026-12-27). Se mockea con `asinko-mobile/specs/report-block`, con esta forma. Resumida en `para-backend-2026-12-28.md` (fuera del repo); el archivo, mandado el 2026-12-30.

**Endpoint:** nuevo, `POST /api/v1/reports`, y dónde los ve quien modera.

**Motivo:** una app con contenido de usuarios tiene que dejar reportar lo ofensivo desde la app, y alguien tiene que actuar sobre esos reportes (Apple 1.2; Google Play, "User Generated Content"). Hoy no existe en ningún lado: ni en el backend, ni en el contrato, ni en la web. Sin esto, la app no pasa la revisión.

**Cambio:**

```jsonc
// POST /api/v1/reports
{
  "userId": "uuid",                  // quien reporta, comparado contra la sesión
  "target": {
    "type": "POST | POLL | THESIS | COMMENT | USER | COMMUNITY",
    "id": "uuid"
  },
  "reason": "SPAM | HARASSMENT | HATE | VIOLENCE | SEXUAL | SCAM | ILLEGAL | OTHER",
  "details": "string | null"         // hasta 500, solo tiene sentido con OTHER
}
```

- **`201 { "id": "uuid" }`**; **`200`** con el mismo `id` si esa persona ya había reportado ese objetivo (idempotente: no se duplica, y la app dice lo mismo).
- **Errores:** `401`; `403 USER_MISMATCH`; `404` si el objetivo no existe o está borrado; `422 VALIDATION_ERROR` con `field` (`reason`, `details` de más de 500, `target.type`); `422 CANNOT_REPORT_SELF` (lo tuyo o a ti); `429` con `retryAfter`. Proponemos 10 por hora por persona; el número es de ustedes.
- **Guardar** el objetivo tal como estaba al reportarlo (el texto, el autor, la comunidad), así quien modera lo ve aunque después se edite o se borre.
- **No le avisa** a la persona reportada.
- **La app no necesita leer los reportes**: ni la lista ni su estado (fuera de alcance por ahora).

**Lo que no es de la app pero hace falta para salir:** quién revisa y dónde.

- Apple, en sus rechazos por 1.2, pide **actuar dentro de 24 horas**: sacar el contenido y, si corresponde, a la persona.
- Para empezar alcanza con algo simple: la tabla en Supabase con una vista, o un mail por cada reporte a una casilla que alguien lea todos los días. Que el backend pueda **sacar un contenido** y **suspender una cuenta** sin tocar la base a mano.
- Lo decide producto (Fede) con ustedes. Preguntamos qué prefieren.

**Mientras tanto:** con `API_MOCKS=true` y `missing`, el mock responde en el orden de arriba (`401`, `403`, `404`, `422`, `429`, `201`/`200`). Con `false`, reportar da error: no se publica sin esto.
