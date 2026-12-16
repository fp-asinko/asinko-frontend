# IP del visitante en los pedidos a la API — Tasks

> **Estado:** 1 a 6 hechas (2026-12-16). El backend respondió P-063 el 2026-12-15 (opción B, los mismos headers, sin firma: la key viaja de servidor a servidor por HTTPS). Falta la 7.

| #   | Tarea                                                                                                                      | Criterios           | Test                                | Tamaño | Depende | Estado    |
| --- | -------------------------------------------------------------------------------------------------------------------------- | ------------------- | ----------------------------------- | ------ | ------- | --------- |
| 1   | `API_FRONT_KEY` en `env-schema.ts` (mín. 32, `refineEnv` en producción), `env.ts` y `.env.example`                         | RL-05               | `env-schema.test.ts`                | S      | —       | Hecha     |
| 2   | `visitor-ip.ts`: `parseForwardedFor` y `visitorIp`                                                                         | RL-02, RL-03, RL-07 | `visitor-ip.test.ts`                | S      | —       | Hecha     |
| 3   | `front-headers.ts`: los dos headers según secreto e IP                                                                     | RL-01, RL-02        | `front-headers.test.ts`             | S      | —       | Hecha     |
| 4   | Sumar `frontHeaders` al `getHeaders` de `index.ts`                                                                         | RL-01, RL-04, RL-06 | `index.test.ts` (nuevo)             | M      | 1, 2, 3 | Hecha     |
| 5   | `api-integration.md` (Configuración y Cliente HTTP); verificar peso sin cambios                                            | RL-08, RL-09        | `e2e/performance.spec.ts`           | S      | 4       | Hecha     |
| 6   | Pasar P-062 y P-063 al backend (MVP-409); con su respuesta, actualizar P-063 (respondida el 2026-12-15: P-063 al snapshot) | —                   | Manual                              | S      | —       | Hecha     |
| 7   | Cargar `API_FRONT_KEY` en Vercel (front y backend, por ambiente), quien administra los secretos                            | RL-05               | Manual: el build de producción pasa | S      | 4, 6    | Pendiente |

## Notas

- **La 6 no espera al código:** se puede mandar ya. Las tareas 1 a 5 pueden mergearse antes de que el backend implemente P-063 (ignora los headers), pero no antes de que acuerde sus nombres (`requirements.md § Dependencias`).
- **La 7 va antes del primer deploy a producción con la tarea 1:** sin la variable, el build de producción falla a propósito (RL-05).
- Antes de la 2, leer la guía de `headers()` en `node_modules/next/dist/docs/` (CLAUDE.md, regla 6).
