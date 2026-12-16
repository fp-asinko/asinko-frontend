# IP del visitante en los pedidos a la API — Requirements

> **Estado:** aprobado por el PO el 2026-12-12 ("dale"), con las recomendaciones de Q1 a Q4. El backend implementó P-063 el 2026-12-15 con los mismos headers ([`responses/2026-12-15-backend.md`](../../docs/references/api/responses/2026-12-15-backend.md) § 4): implementado el 2026-12-16.
>
> Fuente: MVP-410 (decidido el 2026-12-12: el backend limita los pedidos con la IP que le reenvía el front) y las propuestas P-062 y P-063 de `docs/references/api/proposals.md`. Sale de la revisión de seguridad de la búsqueda (MVP-405).

## Objetivo

Que el backend pueda limitar los pedidos por visitante. Hoy el navegador nunca llama a la API (`api-integration.md`): todo sale del servidor del front, así que el backend ve la misma IP para todos. Si limitara por IP, frenaría a todos los visitantes juntos; si no limita, cualquiera puede llamar a la búsqueda en un loop.

## Lo que hace el backend (`asinko-app`)

- **Todavía no tiene un rate limit general** (respuesta del 2026-11-25). Solo topes puntuales: 10 tesis en 24 horas (`429 RATE_LIMITED` con `retryAfter`), el cambio de username y de slug.
- P-063 le propone cómo armar la clave del límite: `userId` con sesión; sin sesión, la IP reenviada si el secreto es válido; si no, la IP de la conexión. Hasta que lo implemente, los headers nuevos no cambian nada en sus respuestas.

## Preguntas

| #   | Pregunta                                                                    | Recomendación                                                                                                                                                                                                                                                               |
| --- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | ¿`API_FRONT_KEY` es obligatoria en todos los ambientes?                     | **Solo en producción**, como `SUPABASE_URL` (`refineEnv`). En desarrollo y preview es opcional: sin ella no se mandan los headers y el backend trata el pedido como uno directo. Así el CI y los mocks no necesitan el secreto.                                             |
| Q2  | ¿De qué header sale la IP?                                                  | **El primer valor de `x-forwarded-for`**, que Vercel reescribe con la IP real del visitante (no se puede falsear desde el navegador). Si no viene, como en desarrollo local, no se manda `X-Asinko-Client-IP`. No se lee `x-real-ip` ni ningún otro: uno solo, documentado. |
| Q3  | ¿Y los pedidos a Supabase Auth (entrar, registrarse, recuperar contraseña)? | **Fuera de este spec.** Salen de nuestro servidor directo a Supabase, que también limita por IP: hoy todos los intentos de login comparten la nuestra. Es el mismo problema con otro destino y otra solución (lo que Supabase acepte). Se investiga en un ticket aparte.    |
| Q4  | ¿Hace falta UI nueva para el `429`?                                         | **No.** `api.errors.RATE_LIMITED` ya existe en los tres idiomas y el cliente ya lo mapea como error esperado. Si una pantalla necesita decirlo distinto (por ejemplo, el panel de búsqueda), se ve en su spec.                                                              |

## User stories

- Como visitante, quiero que la búsqueda y el resto del sitio sigan respondiendo aunque alguien los esté abusando, para no pagar yo el costo de un ataque.
- Como backend, quiero saber qué visitante hizo cada pedido que llega del front, para limitar por visitante y no frenar a todos juntos.

## Criterios de aceptación

### Los headers

- [x] **RL-01** Todo pedido del cliente HTTP a la red (`src/lib/api/`) lleva `X-Asinko-Front-Key` con el valor de `API_FRONT_KEY` y `X-Asinko-Client-IP` con la IP del visitante (Q2), con o sin sesión.
- [x] **RL-02** Sin `API_FRONT_KEY` no se manda ninguno de los dos (Q1). Sin IP del visitante (no hay `x-forwarded-for`, o se llama fuera de un request) no se manda `X-Asinko-Client-IP`, pero sí el secreto.
- [x] **RL-03** La IP se valida antes de mandarla (IPv4 o IPv6, con zod). Un valor que no es una IP no se manda.
- [x] **RL-04** Las rutas que responden los mocks no llevan los headers: nunca salen a la red.

### El secreto y la IP

- [x] **RL-05** `API_FRONT_KEY` es una variable de servidor (sin `NEXT_PUBLIC_`), validada en `src/env.ts` y obligatoria cuando `APP_ENV` es `production` (Q1): sin ella, el build falla. Está en `.env.example` con un valor de ejemplo.
- [x] **RL-06** Ni el secreto ni la IP llegan al navegador, a los logs ni a Sentry. Un test verifica que los reportes de fallos inesperados no los incluyen.

### Calidad

- [x] **RL-07** El cliente sigue sin lanzar por el resultado de un pedido (`api-integration.md`): un problema al leer la IP no corta el pedido, solo omite el header.
- [x] **RL-08** No suma peso a ninguna página: todo vive en código de servidor (`server-only`).
- [x] **RL-09** `api-integration.md § Configuración` documenta `API_FRONT_KEY` y los headers.

## Fuera de alcance

- El límite en sí, sus números y la respuesta `429`: los define e implementa el backend (P-062, P-063).
- Los pedidos a Supabase Auth (Q3).
- Una regla del firewall de Vercel. Se puede sumar después como escudo grueso, sin reemplazar esto (P-062).
- Rotar el secreto: es operación (cargar el nuevo en los dos lados); el backend acepta dos a la vez (P-063).

## Dependencias

- P-063 acordada con el backend. El front puede mandar los headers antes, porque el backend los ignora hasta implementarlo, pero los nombres tienen que estar acordados.
- El secreto de cada ambiente, cargado en Vercel en los dos proyectos por quien administra los secretos (`security.md`). Nunca en el repo ni en un prompt.
