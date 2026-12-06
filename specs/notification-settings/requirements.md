# Preferencias de notificaciones — Requirements

> **Estado:** aprobado por el PO el 2026-12-06 ("si"), con Q3 en el panel lateral.
>
> Fuente: MVP-212 (front) y MVP-211 (backend), con las decisiones de producto del 2026-10-23 (comentario en MVP-211). Comparación con Reddit, Instagram y Facebook (2026-12-06): las tres arman la configuración **por tipo de aviso** y eligen el **canal** aparte. Instagram suma "De personas que sigo" para algunos tipos; Reddit, una campana por comunidad.

## Objetivo

Que cada persona elija qué avisos recibe. Hoy el engranaje del panel de notificaciones dice "Próximamente" (`specs/notifications-center` NC-16).

## Lo que ya está decidido (PO, 2026-10-23, MVP-211)

- Cada tipo de aviso se apaga **en cada canal por separado**: en la app y por email. Apagar el de la app hace que ese aviso **no se cree**.
- **Por defecto, todo prendido.**
- Silenciar por comunidad, después del lanzamiento.
- El modo resumen de los mails (E7-05-04) va con MVP-147.

## Lo que hace el backend (`asinko-app`, `origin/dev` `28d2c47`, 2026-12-06)

Todavía **no tiene preferencias**: no hay endpoint ni tabla (MVP-211, sprint MVP-6). El front las mockea con la forma que se le propone (P-058).

## Preguntas

| #   | Pregunta                                                         | Recomendación                                                                                                                                                                                                                                                                                                                         |
| --- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | ¿Email ahora o después?                                          | **Después** (PO, 2026-12-06). Sale solo la columna "En la app". La de email se suma cuando lleguen los mails (MVP-147), con la baja desde el link del mail.                                                                                                                                                                           |
| Q2  | ¿Las menciones llevan "De todos / De personas que sigo"?         | **No, solo prendido o apagado** (recomendado el 2026-12-06). Es lo que decidió producto en MVP-211 y hoy no hay spam de menciones. Se puede sumar después sin romper nada.                                                                                                                                                            |
| Q3  | ¿Dónde viven: en el panel o en una página?                       | **En el mismo panel lateral** (PO, 2026-12-06). El engranaje cambia la lista por las preferencias, con una flecha para volver, sin salir de la página en la que estás. Se cargan recién al abrirlas, como la lista. Cuando lleguen los mails (MVP-147), el link de baja confirma en una página mínima propia: no necesita esta vista. |
| Q4  | ¿"El resultado de tus tesis" también se puede apagar?            | **Sí**, como todo (PO, MVP-211). La fila aclara que es tu track record.                                                                                                                                                                                                                                                               |
| Q5  | ¿Un interruptor general ("Pausar todas")?                        | **No.** Sin push, no hace falta: alcanza con no abrir la campana. Se ve con los mails (MVP-147).                                                                                                                                                                                                                                      |
| Q6  | Las alertas de precio las crea cada persona: ¿van en esta lista? | **Sí.** El interruptor apaga todas juntas; cada alerta se borra en su lugar (MVP-151).                                                                                                                                                                                                                                                |

## User stories

- Como usuario, quiero dejar de recibir un tipo de aviso que no me interesa, para que la campana muestre solo lo que me importa.
- Como usuario, quiero volver a prenderlo cuando quiera.

## Criterios de aceptación

### La vista

- [ ] **NS-01** El engranaje del panel de notificaciones deja de decir "Próximamente": dentro del mismo panel, cambia la lista por las preferencias (Q3). Arriba, una flecha "Volver" lleva de nuevo a la lista, y el foco queda en el título de cada vista al cambiar. Escape o la X cierran el panel, como siempre; al reabrirlo, empieza por la lista.
- [ ] **NS-02** La vista tiene un título ("Preferencias de notificaciones") y los tipos en tres grupos, cada uno con un interruptor "En la app":
  - **Actividad:** respuestas a tus comentarios; menciones (en un post, una tesis o un comentario).
  - **Tesis:** actualizaciones de tesis que votaste; el resultado de tus tesis.
  - **Mercado:** alertas de precio.
- [ ] **NS-03** Cada fila tiene su nombre y una línea que explica qué avisa, en los tres idiomas. El interruptor tiene como nombre accesible el del tipo.
- [ ] **NS-04** Los valores salen del backend. Un tipo que el backend no manda se muestra prendido (por defecto, todo prendido). Un tipo que el front no conoce se ignora.
- [ ] **NS-05** Solo con sesión: sin sesión no hay panel (`specs/notifications-center` NC-04). Si la sesión vence, la action devuelve el error y la vista lo dice.
- [ ] **NS-06** Mientras carga, un esqueleto con la forma de las filas. Si la carga falla, la vista lo dice, con "Reintentar".

### Cambiar

- [ ] **NS-07** Un interruptor se guarda **al tocarlo**, sin botón de guardar. Cambia al instante y avisa con un toast "Preferencias guardadas".
- [ ] **NS-08** Si guardar falla, el interruptor vuelve a como estaba y un toast lo dice. Nunca queda mostrando algo que no se guardó.
- [ ] **NS-09** Mientras un cambio se guarda, ese interruptor no se puede volver a tocar (evita el doble envío).
- [ ] **NS-10** El `userId` sale de la sesión, nunca del cliente. La action valida el tipo y el valor con zod.

### Backend

- [ ] **NS-11** P-058 en `proposals.md`, con la forma de MVP-211, y mockeada (`implemented: false`). Pasada al backend en Jira (MVP-211).

### Calidad

- [ ] **NS-12** 360 px sin scroll horizontal; teclado (Tab y Espacio en cada interruptor); WCAG 2.2 AA con axe, en claro y oscuro y en los tres idiomas.
- [ ] **NS-13** No suma peso a ninguna página (`seo.md`, `e2e/performance.spec.ts`): las preferencias se cargan al tocar el engranaje.

## Fuera de alcance

- La columna de email, la baja desde el mail y el modo resumen (MVP-147, Q1).
- Silenciar por comunidad o por persona (después del lanzamiento).
- Los tipos que todavía no existen (seguidores, votos, mensajes: MVP-213). Cuando lleguen, suman su fila.
- Una página de "Ajustes": no hace falta mientras lo único configurable sean los avisos (Q3).

## Dependencias

- MVP-211 (backend de preferencias). Hasta entonces, mock.
- `Switch` de shadcn (Base UI): se agrega con el CLI.
