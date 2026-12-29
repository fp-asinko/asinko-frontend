# Mensajes directos — Tasks

> Cada tarea lleva sus tests (`testing.md`). Orden: de abajo hacia arriba, de la API a la UI.

- [x] **T-01 (M)** Contrato y mocks. Agregar los esquemas crudos de `/conversations` en `src/lib/api/contract/messages.ts`, los fixtures y handlers con las reglas de DC-08 (`design.md` § 8), sin `liveExample`: piden sesión (`design.md` § 10). Tests: `fixtures.test.ts` y los del mock (pedido, aceptar, rate limit). → DM-20, DM-23, DM-25
- [x] ~~**T-02 (S)** `ifNoneMatch` y `304` en `apiRequest`, con sus tests.~~ Descartada (`design.md` § 10). → DM-03
- [x] **T-03 (M)** `messages-api.ts` y sus mappers (`to-conversation.ts`), `splitLinks` y `messageBodySchema`. Tests unitarios: `mine`, el orden de los mensajes, cuenta borrada, ítems mal formados, links válidos e inválidos (`javascript:`, puntuación final) y los bordes de largo. → DM-08, DM-13, DM-16, DM-18, DM-21
- [x] **T-04 (M)** Las Server Actions (§ 1). Tests: input inválido, sin sesión, `userId` tomado de la sesión y el error de cada código. → DM-19, DM-20, DM-30
- [x] **T-05 (M)** El store compartido (`lib/unread-poll.ts` y `lib/messages/messages-store.ts`) junto con `unread-store`, la Route Handler `/api/messages/unread` y `UnreadBadge` generalizado. Tests: el ritmo de 5 y 60 s, la pestaña oculta, el `304` y que la campana siga igual. → DM-02, DM-03
- [x] **T-06 (S)** `MessagesLauncher` en `SiteHeader` (desktop y mobile), solo con sesión. Tests: render, número, "9+" y sin sesión. Medir el presupuesto de JS con `performance.spec.ts`; si pasa de 206, parar y consultar al PO. → DM-01, DM-02, DM-31
- [x] **T-07 (L)** La ventana: el marco flotante y el de mobile, las vistas, Escape, el foco y la persistencia al navegar. La bandeja y los pedidos, con su estado vacío y de error. Tests de componente. → DM-04 a DM-11, DM-29
- [x] **T-08 (L)** La conversación: `use-conversation`, las burbujas, los separadores, cargar anteriores sin salto, los nuevos con el aviso "Mensajes nuevos", el marcado como leído, el aviso anti-scam, el campo con su contador y el envío optimista con Reintentar. Tests de componente y del hook. → DM-12 a DM-21
- [x] **T-09 (M)** Pedidos (aceptar y seguir, rechazar con confirmación, tu pedido pendiente) y Bloquear con confirmación. Tests. → DM-22 a DM-25, DM-28
- [ ] **T-10 (M)** El botón Mensaje del perfil y el abridor (`open-conversation-with`, la conversación nueva). Tests: aparece y desaparece al seguir y dejar de seguir, y no está en tu propio perfil. → DM-26, DM-27
- [ ] **T-11 (S)** Textos en en, es y pt; `directMessages` en `CLIENT_NAMESPACES`; la cuarta superficie con sombra en `design-system.md`. → DM-32
- [ ] **T-12 (L)** E2E `e2e/direct-messages.spec.ts`, en mobile y desktop:
  - abrir desde el ícono, la bandeja, entrar a una conversación, mandar un mensaje y verlo;
  - el número que baja al leer;
  - el aviso anti-scam y un link;
  - aceptar un pedido;
  - rechazar uno;
  - bloquear;
  - Mensaje desde un perfil;
  - la ventana que sigue abierta al navegar;
  - teclado y Escape;
  - axe con la ventana abierta.

  Sumar el chequeo de `performance.spec.ts`. → DM-03, DM-05, DM-06, DM-29, flujos de DM-08 a DM-28

- [ ] **T-13 (S)** `pnpm api:smoke` contra dev; ui-reviewer; actualizar `docs/references/api/README.md` (E07 con DMs adoptado) y, si siguen haciendo falta, anotar en `proposals.md` las dos propuestas de `design.md` § 7. → DM-30
