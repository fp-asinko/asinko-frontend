# Mensajes directos — Requirements

> **Estado:** aprobado por Juan el 2026-12-29.
> **Fuente:** MVP-200 "[Front] [E7-06] Mensajes directos (DM) entre usuarios" (Jira). Backend listo en MVP-383 (merge `19a4644` a `dev` el 2026-12-02, migración aplicada en asinko-dev). Reglas de producto: DC-08 (2026-11-30), en los comentarios de MVP-200. Contrato: `docs/references/api/E07-notificaciones-y-mensajeria.md` (`/conversations`).
> **Decisiones de Juan (2026-12-29):** se entra por un ícono en la barra; la bandeja es una **ventana flotante**, como el chat de Reddit; los mensajes nuevos llegan consultando seguido; bloquear entra desde la conversación.

## Objetivo

Que dos personas se escriban en privado, sin salir de la página en la que están, con las reglas de DC-08: solo le escribís a quien seguís, y a quien no te sigue le llega un pedido de mensaje.

## User stories

- Como usuario, quiero escribirle a alguien que sigo desde su perfil, para hablar en privado de una tesis o un activo.
- Como usuario, quiero ver mis conversaciones y cuáles tienen mensajes sin leer, para responder.
- Como usuario, quiero decidir si acepto el mensaje de alguien que no sigo, viendo qué dice antes, para que no me escriba cualquiera.
- Como usuario, quiero que se me avise cuando quien me escribe no es un contacto mutuo, y poder bloquearlo, para cuidarme de estafas.

## Reglas de producto (DC-08, ya decididas)

1. Solo le podés escribir a alguien **que seguís**. Sin eso no aparece la opción (`403 NOT_FOLLOWING`).
2. Si se siguen los dos, el mensaje se entrega. Si no, llega como **pedido de mensaje**, con un solo mensaje hasta que lo acepten (`403 REQUEST_PENDING`).
3. Aceptar hace que quien recibe siga a quien escribió, y le entrega el mensaje. Rechazar es silencioso: a quien escribió no se le avisa.
4. Texto y links (de 1 a 2000 caracteres). Sin imágenes. Un mensaje no se edita ni se borra.
5. Un bloqueo, en cualquier sentido, impide escribirse (`403 BLOCKED`).
6. Una cuenta borrada aparece como "cuenta eliminada"; sus mensajes se borran y no se le puede escribir (`403 RECIPIENT_UNAVAILABLE`).
7. Hasta 30 mensajes por minuto (`429 RATE_LIMITED`).

## Criterios de aceptación

### Entrada y número

- [ ] **DM-01** Con sesión, la barra superior tiene un ícono de **Mensajes**: en desktop, al lado de la campana; en mobile, al lado de la lupa (la barra inferior ya tiene cinco ítems). Sin sesión no aparece, igual que la campana.
- [ ] **DM-02** El ícono muestra cuántas conversaciones tienen algo sin leer más los pedidos recibidos (`conversations + requests` de `unread-count`), con "9+" desde 10, y el lector de pantalla lo lee después del nombre ("Mensajes, 3 sin leer"). Sin nada pendiente no muestra número.
- [ ] **DM-03** El número se actualiza solo, sin recargar la página: cada 60 s con la ventana cerrada, cada 5 s con la ventana abierta, al cambiar de página y al volver a la pestaña. Con la pestaña oculta no se consulta.

### La ventana

- [ ] **DM-04** Tocar el ícono abre la **ventana de mensajes**. En desktop (desde `md`) flota abajo a la derecha, sobre la página, con un tamaño fijo, y se puede seguir usando la página detrás. Desde `lg` tiene dos paneles, como Reddit: la lista a la izquierda y la conversación abierta a la derecha, o "Elige una conversación" si no hay ninguna. En mobile ocupa toda la pantalla y muestra una vista a la vez.
- [ ] **DM-05** La ventana sigue abierta, en la misma conversación, al navegar a otra página.
- [ ] **DM-06** Se cierra con su botón ✕ o con Escape, y el foco vuelve a lo que la abrió. En mobile, mientras está abierta, la página de atrás no se puede usar.
- [ ] **DM-07** La ventana tiene dos vistas: la **bandeja** y una **conversación**. Desde una conversación, "Atrás" vuelve a la bandeja.

### Bandeja

- [ ] **DM-08** La bandeja lista las conversaciones, de la más reciente a la más vieja: la foto y el nombre de la otra persona, la última línea del último mensaje ("Vos: …" si es tuyo), cuándo fue y un punto si tiene algo sin leer. Carga de a 20, con "Cargar más".
- [ ] **DM-09** Un pedido que mandaste y todavía no aceptaron se ve en la bandeja con "Pendiente".
- [ ] **DM-10** Arriba de la lista, **Pedidos de mensaje** con su número, si hay alguno: abre la lista de los pedidos recibidos, con la misma forma y la vista previa del mensaje.
- [ ] **DM-11** Sin conversaciones, un estado vacío que explica que se escribe desde el perfil de alguien que seguís (o con "Nuevo mensaje", `specs/message-compose` NM-03). Si la bandeja no carga, un error con "Reintentar"; el resto de la página sigue funcionando.

### Conversación

- [ ] **DM-12** Arriba, la foto y el nombre de la otra persona, con link a su perfil, y un "⋯" con **Bloquear**.
- [ ] **DM-13** Los mensajes van del más viejo (arriba) al más nuevo (abajo), los tuyos a la derecha y los de la otra persona a la izquierda, con la hora. Al abrir se ve el último. Al subir hasta el principio se cargan los anteriores (de a 50) sin que la vista salte.
- [ ] **DM-14** Abrir una conversación la marca como leída, y también cada mensaje nuevo que llega mientras está abierta y visible.
- [ ] **DM-15** Los mensajes nuevos de la otra persona aparecen solos mientras la conversación está abierta (DM-03), sin mover la vista si estás leyendo más arriba; en ese caso, un aviso "Mensajes nuevos" baja hasta el final.
- [ ] **DM-16** El texto se muestra como texto. Los links `http:` y `https:` se pueden tocar: abren en otra pestaña, con `rel="noopener noreferrer nofollow ugc"`, y muestran el dominio real. Cualquier otro esquema queda como texto (`security.md` § 1).
- [ ] **DM-17** Si no se siguen los dos (`isMutualFollow: false`), arriba de los mensajes hay un aviso anti-scam: "Esta persona no es un contacto mutuo. Cuidado con los links y las ofertas de inversión."

### Escribir

- [ ] **DM-18** Abajo, un campo para escribir y el botón **Enviar**. Enter envía y Shift+Enter agrega un salto de línea. Vacío o con solo espacios no se envía. Cerca de los 2000 caracteres aparece un contador, y pasado el límite no se envía.
- [ ] **DM-19** El mensaje aparece apenas se envía y queda marcado hasta que el backend lo confirma. Si falla, queda marcado con el error y la opción **Reintentar**, sin perder el texto.
- [ ] **DM-20** Cada rechazo del backend tiene su aviso, y el campo se deshabilita cuando corresponde:
  - `REQUEST_PENDING`: "Tu pedido espera respuesta. Vas a poder escribir cuando lo acepte."
  - `BLOCKED`: "No pueden escribirse."
  - `RECIPIENT_UNAVAILABLE`: "Esta cuenta ya no existe."
  - `NOT_FOLLOWING`: "Seguí a @x para escribirle."
  - `RATE_LIMITED`: "Estás mandando muchos mensajes. Esperá un momento." El campo no se deshabilita.
- [ ] **DM-21** Con la otra cuenta borrada, su nombre dice "Cuenta eliminada", sin foto ni link, y no hay campo para escribir.

### Pedidos de mensaje

- [ ] **DM-22** Un pedido recibido se abre como conversación, con la vista previa del mensaje, el aviso de DM-17 y, en vez del campo, la pregunta "¿Aceptar el pedido de mensaje de @x?" y tres botones del mismo ancho, como Instagram: **Bloquear**, **Rechazar** y **Aceptar**.
- [ ] **DM-23** Aceptar pasa a seguir a la persona (lo dice el texto sobre los botones, como Instagram: "Si lo aceptas, sigues a @x y puedes responderle") y la conversación queda normal, con el campo para escribir.
- [ ] **DM-24** Rechazar pide confirmación ("@x no se va a enterar"), saca el pedido de la lista y vuelve a los pedidos.
- [ ] **DM-25** Mientras tu propio pedido espera, la conversación dice "Pendiente: @x todavía no aceptó" y el campo está deshabilitado (DM-20).

### Empezar una conversación

- [ ] **DM-26** El perfil de alguien que seguís tiene un botón **Mensaje** al lado de Seguir. Si dejás de seguir a la persona, el botón desaparece; si la seguís en esta visita, aparece. No está en tu propio perfil ni sin sesión.
- [ ] **DM-27** Tocar Mensaje abre la ventana en la conversación con esa persona: la que ya existía, o una nueva, vacía, con el campo listo para escribir. Si no te sigue, la conversación avisa que lo que mandes le llega como pedido.

### Bloquear

- [ ] **DM-28** **Bloquear** (en el "⋯" de la conversación o en un pedido) pide confirmación ("@x no va a poder escribirte, y vos tampoco a @x") y bloquea con el endpoint que ya existe. Después la conversación sale de la bandeja y la ventana vuelve a la bandeja con un aviso "Bloqueaste a @x".

### Calidad

- [ ] **DM-29** Todo funciona con teclado y lector de pantalla:
  - La ventana tiene nombre ("Mensajes").
  - La lista de mensajes es un registro (`role="log"`) que anuncia los mensajes nuevos de la otra persona.
  - Cada mensaje se lee con quién lo mandó y cuándo.
  - Cumple WCAG 2.2 AA, también con 360 px.
- [ ] **DM-30** El navegador nunca llama a la API: todo pasa por Server Actions y por una Route Handler propia, que solo devuelve DTOs mínimos (`security.md` § 3 y § 4). El `userId` sale de la sesión en el servidor.
- [ ] **DM-31** La ventana y su código se cargan diferidos, al primer uso. En todas las rutas solo viaja el ícono con su número, y el presupuesto de JS (`seo.md`) no se supera; si se superara, se para y se consulta al PO.
- [ ] **DM-32** Los textos nuevos están en en, es y pt.

## Fuera de alcance

- **Reportar un DM:** llega con la moderación (MVP-160, P-077).
- **Desbloquear y la lista de bloqueados:** se hacen con P-078 ("bloquear completo"), cuando el backend lo implemente.
- **La notificación de un DM nuevo:** es de MVP-213, del backend, y sigue en curso. Cuando llegue, su link abre la ventana en esa conversación.
- **Una página `/messages` con la bandeja en pantalla completa en desktop.** No es para buscadores (no se indexa).
- **Tiempo real** (WebSocket o Supabase Realtime), "escribiendo…", confirmación de lectura y emojis o reacciones a un mensaje.
- **Buscar en los mensajes.** Escribirle a alguien desde la bandeja, sin pasar por su perfil, llegó con `specs/message-compose` (2026-12-31).
- **Minimizar la ventana** o abrir más de una conversación a la vez.
- La app (`asinko-mobile`).

## Dependencias

- Backend: los endpoints de `/conversations` en `dev` (MVP-383). Se verifican con `pnpm api:smoke` antes de cerrar.
- Seguir y bloquear ya existen en E01 (`PUT`/`DELETE /users/{userId}/follow…`, `PUT /users/{userId}/block/{targetUserId}`).
- El presupuesto de JS: hoy queda 0,3 KB en `/quiz`, y el ícono viaja en todas las rutas (ver `design.md` § 6).
