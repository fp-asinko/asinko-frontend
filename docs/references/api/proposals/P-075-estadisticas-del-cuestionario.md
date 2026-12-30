# P-075: Cuántos hicieron el cuestionario y a quién se parecen más

**Pide:** web

**Estado:** propuesta (2026-12-27), mockeada con `specs/investor-quiz` QZ-22 (MVP-631). Resumida en `para-backend-2026-12-28.md` (fuera del repo); el archivo, mandado el 2026-12-30.

**Endpoint:** `GET /api/v1/quiz/stats` (público, como `GET /api/v1/quiz`).

**Motivo:** la portada del cuestionario muestra en la columna derecha cuántas personas ya lo hicieron y los inversores que más salen, con su parte de los resultados (QZ-22). Es prueba social para animar a empezar. Hoy el backend no cuenta los cuestionarios terminados ni cómo se reparten los resultados.

**Cambio:**

```
GET /api/v1/quiz/stats
200 {
  "completed": 1240,                       // cuestionarios terminados (un resultado por cuenta)
  "top": [                                 // los que más salen, de más a menos; hasta 3
    { "slug": "buffett", "name": "Warren Buffett", "pct": 24 },   // % de los resultados, 0..100
    { "slug": "jeppe", "name": "Jeppe Kirk Bonde", "pct": 18 },
    { "slug": "satoshi", "name": "Satoshi Nakamoto", "pct": 15 }
  ]
}
```

- `completed` cuenta a cada cuenta una vez, aunque rehaga el cuestionario. `pct` se calcula sobre el resultado actual de cada cuenta.
- Puede ir cacheado (por ejemplo, una hora): no hace falta que sea en tiempo real.
- Con menos de N terminados (lo que decida producto), `top` puede venir vacío: el front muestra solo el número.

**Mientras tanto:** contra el backend real la tarjeta no se muestra (la ruta no existe y la columna deja la sección afuera). Con `API_MOCKS=true` o `missing`, el mock responde 1.240 más los que terminan en esa sesión, con tres inversores fijos.
