# Límites de pedidos: propuesta para el backend

> **Histórico.** El backend respondió el 2026-12-15 ([`responses/2026-12-15-backend.md`](responses/2026-12-15-backend.md)) y el front lo adoptó en `specs/rate-limit-ip`. Lo vigente está en el [README § Límite de pedidos](README.md) y en `api-integration.md`; este documento queda como el registro de lo que propusimos.

> P-062 y P-063 de [`proposals.md`](proposals.md). Front, 2026-12-12. En pausa del lado del front hasta la respuesta del backend.

**Proponemos que el backend limite los pedidos por visitante, con la IP que le reenvía el front.** Hoy todos los pedidos de asinko-web les llegan desde nuestro servidor, con la misma IP. Para que un rate limit no frene a todos juntos, el front les manda la IP real de cada visitante y un secreto que prueba que el pedido es nuestro. **Necesitamos su opinión sobre la forma antes de implementar nada** (ver [Preguntas](#preguntas)).

Cómo se elige la clave del límite, en orden:

| #   | Caso                             | Quién es                              | Clave             |
| --- | -------------------------------- | ------------------------------------- | ----------------- |
| 1   | Hay un `Bearer` válido           | Un usuario con sesión                 | `userId`          |
| 2   | Sin sesión, con el secreto válido | Un visitante que llega por el front   | IP reenviada      |
| 3   | Cualquier otro caso              | Alguien que llama a la API directo    | IP de la conexión |

Un header de IP sin el secreto se ignora: cualquiera puede mandarlo.

## El problema: ustedes ven una sola IP

En asinko-web, las páginas y las Server Actions corren en nuestro servidor de Vercel, que es el que llama a `/api/v1`: el navegador nunca llama a la API. Para el backend, todos los visitantes vienen de la misma IP. Eso deja dos opciones malas:

- **Limitar por IP sin más:** frena a todos los visitantes del front a la vez en cuanto se pasa el tope.
- **No limitar:** cualquiera puede pedir búsquedas caras en un loop. La búsqueda es pública, sin sesión, y la más barata de llamar.

Según su respuesta del 2026-11-25, todavía no hay un rate limit general. Lo que acordemos acá serviría para ese también, no solo para la búsqueda.

## P-062: límites en `GET /api/v1/search`

La respuesta no cambia. Son protecciones del lado del backend, porque una llamada directa no pasa por las validaciones del front.

| Cambio                                | Por qué                                                              | Valor propuesto                                          |
| ------------------------------------- | -------------------------------------------------------------------- | -------------------------------------------------------- |
| Escapar `%`, `_` y `\` en `q`         | Con `LIKE`/`ILIKE`, `q=%%%%` puede forzar recorridos completos       | Se buscan como texto                                     |
| Largo máximo de `q`                   | El front ya corta en 100; una llamada directa no                     | 100 caracteres, se recorta sin error                     |
| Tope del offset del cursor            | Un cursor fabricado con un número enorme hace contar filas hasta ahí | 1.000 resultados (50 páginas), después `nextCursor: null` |
| Índices para "contiene"               | Sin ellos, cada búsqueda recorre las tablas                          | `pg_trgm` en símbolo, nombre, slug y username            |
| Rate limit                            | Lo de arriba abarata cada pedido; esto limita cuántos                | 60 pedidos por minuto por clave, `429 RATE_LIMITED` con `retryAfter` |

El panel de búsqueda espera 200 ms entre teclas: escribiendo normal no se llega a 60 por minuto. El front ya traduce el `429 RATE_LIMITED`.

## P-063: dos headers nuevos en cada pedido del front

| Header               | Valor                                                                                                                                                             |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `X-Asinko-Front-Key` | Un secreto compartido entre los dos servidores, distinto por ambiente. Nunca llega al navegador.                                                                  |
| `X-Asinko-Client-IP` | La IP del visitante: el primer valor de `x-forwarded-for`, que Vercel reescribe y no se puede falsear desde el navegador. Se omite si no hay (desarrollo local). |

- **El secreto:** se compara en tiempo constante. Para rotarlo sin cortar, aceptan dos a la vez durante el cambio. Uno inválido no da error: el pedido se trata como directo (caso 3).
- **IPv6:** se limita por el prefijo `/64`. Una conexión hogareña tiene miles de direcciones, y cambiar de una a otra no debería esquivar el límite.
- **Privacidad:** la IP es un dato personal. Se usa solo para el contador, durante su ventana: no se guarda ni va a logs ni a Sentry.

Nada cambia en las respuestas. Mientras no lo implementen, los headers se ignoran: el front puede empezar a mandarlos antes, una vez que acordemos los nombres.

## Por qué no alcanza con el firewall de Vercel

La alternativa era limitar solo en el borde del front, con una regla del firewall de Vercel. La descartamos por dos razones:

- **No los protege de las llamadas directas.** Igual tendrían que limitar por IP y, para no frenarnos a nosotros, reconocer nuestro servidor. Eso ya es la mitad de P-063.
- **Las Server Actions son difíciles de apuntar.** Son un `POST` a la URL de la página, distinguidas solo por el header `Next-Action`.

El firewall puede sumarse después como escudo grueso contra floods, sin reemplazar esto.

## Qué hace el front

La spec está escrita (`specs/rate-limit-ip`) y en pausa hasta su respuesta. Es chica y no cambia nada visible:

- El cliente HTTP agrega los dos headers en todo pedido que sale a la red. Las rutas mockeadas no salen, así que no los llevan.
- Sin el secreto configurado no manda ninguno de los dos, tampoco la IP.
- La IP se valida como IPv4 o IPv6 antes de mandarla. Si no se puede leer, el pedido sale igual, sin ese header.
- Una variable nueva de servidor, `API_FRONT_KEY`, de 32 caracteres o más, obligatoria en producción. Ustedes necesitarían la misma en su proyecto de Vercel.

## Preguntas

1. **¿Les sirve esta forma?** _(bloquea al front)_ Si prefieren otra (una firma HMAC con timestamp, la identidad OIDC de Vercel, otra cosa), la adaptamos. Es lo único que necesitamos para retomar.
2. **¿Los nombres de los headers están bien?** _(bloquea al front)_ `X-Asinko-Front-Key` y `X-Asinko-Client-IP`. Si tienen una convención propia, usamos esa.
3. **¿Los números les parecen razonables?** 60 pedidos por minuto en la búsqueda, 1.000 resultados de offset, 100 caracteres de `q`. Son un punto de partida: los definen ustedes.
4. **¿Limitar IPv6 por `/64`?** Es lo habitual, pero en algunas redes puede juntar a varias personas detrás del mismo prefijo.
5. **¿Dónde viviría el contador?** Redis/Upstash, Postgres u otro. No nos afecta, pero sí cuándo podría estar.
6. **¿Saben cómo limita Supabase Auth?** El login, el registro y la recuperación de contraseña salen de nuestro servidor directo a Supabase, que también limita por IP. Puede que hoy todos los intentos de login compartan la nuestra. ¿Lo vieron de su lado, o saben si Supabase acepta la IP real reenviada? Lo vamos a investigar aparte.
7. **¿Quién genera y carga el secreto?** Uno por ambiente (dev, QA, producción), en los dos proyectos de Vercel. Nunca por chat ni en el repo.
8. **¿Cuándo podrían implementarlo?** Para saber si sumamos el firewall de Vercel mientras tanto.
