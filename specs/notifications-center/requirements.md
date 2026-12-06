# Centro de notificaciones — Requirements

> **Estado:** aprobado por el PO el 2026-12-03 ("approved"), con Q1 a Q8 como se recomiendan.
>
> **Cambio del PO, 2026-12-03 (después de verlo):** las notificaciones van en un **panel que se abre desde la derecha**, en todos los tamaños, como el menú de la columna izquierda pero del otro lado. La página `/notifications` se borra. Reemplaza Q1, y NC-01, NC-05, NC-09 y NC-11 quedan como se leen abajo.
>
> Fuente: MVP-146 (sprint 3), el prototipo (`NotificationsScreen`) y `E07`. Los mails son MVP-147, las preferencias MVP-211 y MVP-212, y los avisos de seguidores, votos y mensajes MVP-213: no entran acá.

## Objetivo

Que cada persona se entere, dentro de Asinko, de que le respondieron, la mencionaron o se movió una tesis que le importa, y llegue ahí con un toque. Hoy la campana dice "Próximamente".

## Lo que hace el backend (leído en `asinko-app`, `origin/dev` `19a4644`, 2026-12-02)

- **Los endpoints ya existen:** la lista (20 por página, `?unreadOnly=true`), `unread-count`, `PUT /{id}/read` y `PUT /read-all`.
- **Cuatro avisos se generan hoy:**

  | Tipo              | Quién lo recibe                                             | Qué trae                                 |
  | ----------------- | ----------------------------------------------------------- | ---------------------------------------- |
  | `COMMENT_REPLY`   | El autor del comentario respondido                          | El comentario, dónde está y `byUsername` |
  | `MENTION`         | La persona mencionada en un post, una tesis o un comentario | El contenido y `byUsername`              |
  | `THESIS_RESOLVED` | El autor de la tesis                                        | La tesis y el resultado                  |
  | `THESIS_UPDATE`   | Quienes votaron la tesis **con las flechas**                | La tesis y su autor                      |

- `PRICE_ALERT_TRIGGERED` está definido, pero nadie lo genera todavía. Van a sumarse tipos: uno desconocido se ignora.
- **Cada aviso trae ids y un username.** No trae foto, título ni texto.

Tres cosas que no se ven en el contrato:

1. **Una encuesta no tiene página propia:** un aviso de un comentario en una encuesta no tiene a dónde llevar.
2. **Los argumentos de una tesis están en dos pestañas** (a favor y en contra) y el aviso no dice en cuál.
3. **Responder "¿Se cumple?" no cuenta como voto:** quien respondió Sí o No no se entera de las actualizaciones de esa tesis.

## Preguntas (decididas el 2026-12-03, todas como se recomienda)

| #   | Pregunta                                                                                 | Recomendación                                                                                                                                                                                                      |
| --- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Q1  | ¿La campana abre una página o un panel?                                                  | ~~Una página~~ **Un panel desde la derecha, en todos los tamaños** (PO, 2026-12-03). Se carga recién al abrirlo: no suma peso a las páginas. Sin JavaScript, la campana no abre nada.                              |
| Q2  | ¿Cuándo queda leído un aviso?                                                            | **Al abrirlo, o con "Marcar todas como leídas".** Entrar a la página no marca nada. En el prototipo, entrar pone el número en 0, pero el backend no distingue "visto" de "leído": se perdería cuáles faltan abrir. |
| Q3  | ¿Cuándo se actualiza el número de la campana?                                            | **Al cambiar de página y al volver a la pestaña**, una vez por minuto como máximo. No en tiempo real (fase 3).                                                                                                     |
| Q4  | El aviso no trae foto, título ni texto. ¿Esperamos?                                      | **No.** Sale con lo que hay ("@wolfy respondió tu comentario") y se le propone al backend sumar el resto (P-056). Cuando llegue, la fila lo muestra. Pedirlo aparte serían hasta 20 pedidos por página.            |
| Q5  | ¿Qué hace un aviso de una encuesta?                                                      | **Se lee y se marca como leído, sin link.** La página de una encuesta sería otro spec.                                                                                                                             |
| Q6  | MVP-146 pide "nueva tesis en una comunidad que seguís", y el backend no tiene ese aviso. | **Dejarlo afuera.** Esas tesis ya salen en "Siguiendo", y en un grupo grande sería mucho ruido. Si lo querés, hay que pedírselo al backend.                                                                        |
| Q7  | ¿Le pedimos al backend que "¿Se cumple?" también avise de las actualizaciones?           | **Sí** (P-057). Quien respondió Sí o No es el más interesado en lo que pase con esa tesis.                                                                                                                         |
| Q8  | ¿Se agrupan ("3 personas te respondieron")?                                              | **No por ahora.** Con páginas de 20, agrupar en el front daría números equivocados. Se ve con MVP-213, que agrupa en el backend.                                                                                   |

## User stories

- Como usuario, quiero ver que me respondieron o me mencionaron, para seguir la conversación.
- Como autor de una tesis, quiero enterarme de cómo se resolvió.
- Como usuario, quiero saber cuántos avisos me faltan leer sin entrar a la lista.

## Criterios de aceptación

### La campana

- [x] **NC-01** Con sesión, la campana de la barra superior (desde `md`) y "Notif" de la barra inferior (mobile) abren el **panel de notificaciones desde la derecha**: todo el ancho en un teléfono, 448 px desde `sm`. Se cierra con la X, con Escape o tocando afuera, y el foco vuelve a la campana. Dejan de decir "Próximamente".
- [x] **NC-02** Con avisos sin leer, un globo con el número: hasta 9, y "9+" de ahí en más. Sin avisos, o si el pedido falla, la campana sola. El lector de pantalla lee "Notificaciones, 3 sin leer".
- [x] **NC-03** El número se actualiza según Q3 y al marcar avisos como leídos. La página nunca espera ese pedido.
- [x] **NC-04** Sin sesión, "Notif" abre el modal de cuenta, como "Perfil". Una cuenta sin username va a elegirlo.

### La lista

- [x] **NC-05** El panel: título, preferencias y cerrar; debajo, el filtro y "Marcar todas como leídas"; después los avisos, del más nuevo al más viejo, con su hora relativa. Se piden cada vez que se abre. Los siguientes se cargan al llegar al final, con un botón como alternativa. Abrir un aviso cierra el panel.
- [x] **NC-06** Cada tipo tiene su ícono y su texto, en los tres idiomas. El resultado de una tesis dice Acertada, Errada o Disputada, nunca solo con color. `PRICE_ALERT_TRIGGERED` ya tiene el suyo.
- [x] **NC-07** Un aviso sin leer se distingue por el punto, el fondo y un texto para el lector de pantalla.
- [x] **NC-08** Un tipo desconocido se ignora **sin reportarlo** a Sentry. Uno conocido pero mal formado se descarta y se reporta (`keepValidItems`). Si una página queda vacía por eso y hay más, se puede seguir cargando.
- [x] **NC-09** Filtro **Todas / Sin leer** dentro del panel (no va en la URL: el panel no tiene dirección).
- [x] **NC-10** Vacío: "Todavía no tenés notificaciones" o "Estás al día" (en Sin leer). Si falla la carga, lo dice en el panel, con "Reintentar".
- [x] **NC-11** Sin sesión no hay campana arriba, y "Notif" abre el modal de cuenta (NC-04).

### Abrir y marcar

- [x] **NC-12** Tocar un aviso lleva a su lugar y lo marca como leído:
  - respuesta o mención en un comentario: al comentario, en su post o en su tesis, en la pestaña correcta (a favor o en contra);
  - mención en un post: al post;
  - tesis resuelta o actualizada: a la tesis;
  - alerta de precio: a la página del activo;
  - en una encuesta: según Q5.
- [x] **NC-13** Si marcar como leído falla, la navegación sigue igual y el aviso queda sin leer.
- [x] **NC-14** "Marcar todas como leídas" responde al instante. Si falla, vuelve atrás y lo dice. No se ofrece sin avisos sin leer.
- [x] **NC-15** El `userId` de las dos escrituras sale de la sesión.
- [x] **NC-16** Un acceso a las preferencias en la cabecera, "Próximamente" hasta MVP-212 (lo pide MVP-146).

### Backend

- [x] **NC-17** P-056 y P-057 en `proposals.md` (según Q4 y Q7). Los datos de P-056 son opcionales: con y sin ellos la fila se ve bien.
- [x] **NC-18** El snapshot de `E07` al día con lo que manda `dev`.

### Calidad

- [x] **NC-19** 360 px, teclado, axe sin errores y los tres idiomas, en los dos temas.
- [x] **NC-20** Todas las rutas dentro de **241 KB**. El perfil está en 240,77 (medido en Windows; el CI mide unos 0,04 más), así que se aliviana antes de sumar la campana (tarea 1).
- [ ] **NC-21** Probado contra `dev` con dos cuentas: una respuesta y una mención llegan, se abren en su lugar y bajan el número. **2026-12-03:** con `@signup_check_1130` en `dev`, la lista vacía y el número responden bien. Falta que otra cuenta le responda y la mencione.

## Fuera de alcance

- Mails, push, sonidos y tiempo real.
- Preferencias (MVP-211, MVP-212); seguidores, votos y mensajes (MVP-213).
- Borrar avisos o volver a marcarlos como no leídos (no hay endpoint).
- La página de una encuesta.

## Dependencias

- Ninguna bloquea: el backend está en `dev`. P-056 y P-057 mejoran el resultado.
