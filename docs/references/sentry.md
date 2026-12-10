# Sentry: beneficios y precios

> Para decidir el plan antes de crear la cuenta (Jira MVP-259) y cargarlo en el presupuesto de servicios (MVP-302). Precios tomados de [sentry.io/pricing](https://sentry.io/pricing/) y [docs.sentry.io/pricing](https://docs.sentry.io/pricing/) el 2026-12-10, en dólares y sin impuestos. Pueden cambiar: verificar antes de contratar.

## Qué nos da

Sentry avisa cuando algo se rompe en producción, con el contexto para arreglarlo, antes de que un usuario lo reporte (o en vez de que se vaya sin reportarlo).

- **Errores agrupados:** el mismo error de mil usuarios es un solo "issue", con cuántas veces pasó, a cuántas personas, desde qué versión y en qué navegador o teléfono.
- **El código legible:** con los source maps que subimos en el build, la traza muestra nuestro archivo y nuestra línea, no el JavaScript minificado.
- **Fallos del backend, vistos desde el front:** el cliente de la API reporta solo los fallos inesperados (5xx, timeouts, respuestas que no cumplen el contrato, ítems descartados de una lista). Así nos enteramos cuando el backend cambia un contrato sin avisar (`api-integration.md § Errores`).
- **Alertas** por mail (todos los planes) o por Slack y otras herramientas (desde Team).
- **Qué commit lo rompió** ("suspect commits") con la integración de GitHub.
- **Web y mobile en un solo lugar:** un proyecto por app (`asinko-web`, `asinko-mobile`) en la misma organización.
- **Reportes de usuarios** (User Feedback): lo que se pensó para "Reportar un problema" en mobile (MVP-261) llega con la versión y lo último que hizo la app.

### Cómo lo usamos hoy (web)

Solo errores, a propósito:

- Sin tracing (`tracesSampleRate: 0`) y sin session replay: por privacidad y por el presupuesto de JS (`seo.md`).
- En el navegador se carga diferido y solo si hay DSN: sin DSN la app funciona igual y no reporta.
- Sin datos personales: `sendDefaultPii: false`, y `scrubEvent` saca cookies, headers, cuerpos, el usuario y la query de las direcciones, también las del historial de navegación del error (`src/lib/observability/sentry-options.ts`).

Por eso lo que más consumimos es la cuota de **errores**; spans y replays casi no se usan.

## Planes

| | Developer | Team | Business | Enterprise |
| --- | --- | --- | --- | --- |
| **Precio por mes** | Gratis | US$ 26 (anual) / US$ 29 (mensual) | US$ 80 (anual) / US$ 89 (mensual) | A medida |
| **Usuarios** | 1 | Ilimitados | Ilimitados | Ilimitados |
| **Errores incluidos por mes** | 5.000 | 50.000 | 50.000 | A medida |
| Spans | 5 M | 5 M | 5 M | A medida |
| Session replays | 50 | 50 | 50 | A medida |
| Logs | 5 GB | 5 GB | 5 GB | A medida |
| Monitores de uptime y de cron | 1 y 1 | 1 y 1 | 1 y 1 | A medida |
| Historial | 30 días | Hasta 90 días | Hasta 90 días + retención muestreada | A medida |
| Alertas | Mail | Mail + Slack y otras integraciones | Igual + detección de anomalías | — |
| Integraciones (GitHub, Slack) y API | No | Sí | Sí | Sí |
| Tope de gasto y avisos de gasto | No | Sí | Sí | Sí |
| Login con Google o GitHub | No | Sí | Sí | Sí |
| SAML + SCIM, Code Owners, Relay | No | No | Sí | Sí |
| Seer (IA para depurar) | No | US$ 5 de crédito por mes | US$ 5 de crédito por mes | — |

Todos los planes tienen proyectos ilimitados, filtros de entrada, manejo de datos personales, SOC 2, ISO 27001 y HIPAA. La región de los datos (Estados Unidos o Europa) se elige al crear la organización y **no se puede cambiar después**.

Las cuentas nuevas arrancan con 14 días de Business gratis; si no se paga, pasan a Developer.

## Lo que pasa de la cuota

Lo que excede lo incluido se paga por uso ("pay-as-you-go"), de un presupuesto mensual que fija la organización y que comparten todas las categorías. Precio por error de más:

| Errores en el mes | Team | Business |
| --- | --- | --- |
| 50.001 a 100.000 | US$ 0,0003625 | US$ 0,0011125 |
| 100.001 a 500.000 | US$ 0,0002188 | US$ 0,0006250 |
| 500.001 a 10 M | US$ 0,0001875 | US$ 0,0003750 |

Ejemplo en Team: 100.000 errores en un mes son los 50.000 incluidos más 50.000 × 0,0003625 = **US$ 18,13 extra**.

Con presupuesto de uso en cero, lo que excede la cuota **se descarta y no se cobra**: no hay sorpresas en la factura, pero se deja de ver errores hasta el mes siguiente.

### Cómo no gastar de más

- **Spike protection**, por proyecto: si un error se dispara muy por encima de lo normal (un loop, un bug masivo), Sentry descarta el excedente y no lo cobra.
- **Límite por proyecto** (en la clave del DSN): por ejemplo, que la web no pueda gastarse la cuota de mobile.
- **Filtros de entrada**: descartar extensiones del navegador, bots y navegadores viejos antes de que cuenten.
- **Tope de gasto** del presupuesto de uso (desde Team).

## Recomendación

**Team, con facturación anual (US$ 26 por mes, US$ 312 por año).**

- Developer no alcanza: es para **una sola persona**, y la cuenta la crea Fede e invita a Juan (MVP-259). Tampoco tiene integraciones ni GitHub para ver qué commit rompió algo.
- 50.000 errores por mes sobran para amigos y familia y las primeras olas: reportamos solo errores, no trazas. La cuota es de la organización: web y mobile la comparten.
- Business se justifica recién si hace falta SAML, Relay o más historial. No es el caso del MVP.
- Configurar al crear la cuenta: presupuesto de uso en **US$ 0** al principio (o un tope chico), spike protection activado en los dos proyectos, y en Security & Privacy los scrubbers de datos y "Prevent Storing of IP Addresses".
- Si al mes de lanzar se acerca a los 50.000 errores, primero revisar qué error se repite (casi siempre es uno solo) antes de subir el presupuesto.

Seer (IA que propone la causa y el arreglo) viene con US$ 5 de crédito por mes en Team; más allá se paga aparte y se puede limitar por día. No hace falta para el MVP.
