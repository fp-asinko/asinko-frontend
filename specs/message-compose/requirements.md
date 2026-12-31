# Nuevo mensaje desde la bandeja — Requirements

> **Spec:** `message-compose` · **Rama:** `feature/message-compose-spec` · **Estado:** ✅ aprobado (Juan, 2026-12-31), con Q3 en el panel derecho
> **Origen:** Juan (2026-12-31): desde la bandeja no hay forma de escribirle a alguien. `specs/direct-messages` lo dejó fuera de alcance. Decidido el mismo día que va en la web y en la app; la app ya lo tiene (`asinko-mobile` `specs/message-compose`, aprobado).
> **Backend:** sin cambios. Lo que haría mejor la búsqueda va como propuesta (P-081, `docs/references/api/proposals/P-081-buscar-en-a-quien-sigues.md`), sin bloquear.

## Objetivo

Que desde la ventana de mensajes se pueda empezar una conversación con alguien que sigues, buscándolo por su nombre o su username, sin ir a su perfil.

## Lo que se tomó de otras apps

- **Reddit** (el chat flotante que ya sigue la ventana): un botón de "nuevo chat" arriba de la lista; con dos paneles, el buscador ocupa el panel de la conversación.
- **Instagram**: "Nuevo mensaje" con un buscador arriba y las personas debajo; elegir a alguien abre la conversación.
- **WhatsApp**: sin escribir nada, la lista muestra a tus contactos; escribiendo, se filtra.

## Stakeholders

- **Tech Lead:** Juan
- **Product Owner:** Fede
- **Backend:** Euge, solo por P-081, que no bloquea.

## User stories

- **NM-US1.** Como usuario, quiero escribirle a alguien que sigo desde la ventana de mensajes, sin ir a su perfil, para empezar una conversación más rápido.
- **NM-US2.** Como usuario, quiero buscar a esa persona por su nombre o su username, para encontrarla aunque siga a muchas.

## Reglas de producto

Las de `specs/direct-messages` (DC-08), sin cambios. La que manda acá: **solo le escribes a quien sigues** (`403 NOT_FOLLOWING`). Por eso la lista son las personas que sigues y no cualquiera: nunca se ofrece a alguien a quien no se le puede escribir.

## Criterios de aceptación

**La entrada**

- [ ] **NM-01** La cabecera de la bandeja lleva un lápiz al lado del título, "Nuevo mensaje" para el lector y en el globo de ayuda al pasar el mouse, con el área de los otros botones de la ventana. Solo en la bandeja: no en Pedidos de mensaje ni en una conversación.
- [ ] **NM-02** El lápiz abre la vista **Nuevo mensaje**:
  - con dos paneles (desde `lg`), en el panel de la derecha, con la lista a la izquierda;
  - con un panel (desde `md`) y en mobile, en lugar de la bandeja, con "Atrás" a la bandeja.
- [ ] **NM-03** La bandeja vacía (DM-11) también ofrece "Nuevo mensaje", y su texto dice que se puede escribir desde ahí o desde el perfil.

**La lista**

- [ ] **NM-04** Arriba, un buscador ("Buscar a quien sigues") con el foco al abrir la vista.
- [ ] **NM-05** Sin texto, las personas que sigues en el orden del backend (tus favoritos primero), de a 20, con "Cargar más" como la bandeja.
- [ ] **NM-06** Cada fila: la foto (o sus iniciales), del tamaño de la bandeja, el nombre y el `@username` debajo, cada uno en una línea cortada. Es un botón que se lee "María Gómez, @maria" (o "@maria" sin nombre), de 48 px o más de alto.
- [ ] **NM-07** Escribiendo, la lista se filtra por nombre o username, sin acentos ni mayúsculas, poco después de dejar de escribir. Un `@` al principio y los espacios de los bordes se ignoran. Una respuesta vieja nunca pisa a una nueva.
- [ ] **NM-08** Con texto se buscan hasta 200 personas. Si quedan más sin revisar, al final: "Puede haber más: búscalo desde su perfil".
- [ ] **NM-09** No aparece nadie que bloqueaste (bloquear deja de seguir en los dos sentidos en el backend).

**Al elegir**

- [ ] **NM-10** Elegir a alguien abre la conversación que ya tenías con esa persona o, si no hay, la nueva (la misma que abre Mensaje en su perfil, DM-27). "Atrás" desde ahí vuelve a la bandeja, no a Nuevo mensaje.

**Los estados**

- [ ] **NM-11** Mientras carga, tres filas de esqueleto con la forma de las filas.
- [ ] **NM-12** Si no sigues a nadie: "Todavía no sigues a nadie" y por qué ("Solo puedes escribirle a quien sigues"), sin buscador, que no llevaría a nada.
- [ ] **NM-13** Si nadie coincide: "Nadie que sigues coincide con «x»", anunciado al lector una vez.
- [ ] **NM-14** Si falla, el error con "Reintentar", adentro de la vista; el resto de la ventana sigue funcionando.

**Calidad**

- [ ] **NM-15** El buscador está en un `role="search"` con su rótulo. Los resultados no se anuncian en cada letra; solo "nadie coincide" (NM-13). Se usa con teclado: Tab del campo a las filas y Escape cierra la ventana, como en el resto (DM-06). WCAG 2.2 AA, también a 360 px.
- [ ] **NM-16** El navegador no llama a la API: una Server Action, con el `userId` de la sesión en el servidor y un DTO mínimo (id, username, nombre y foto). Todo va en el código diferido de la ventana: el presupuesto de JS de las rutas no cambia (DM-31).
- [ ] **NM-17** Los textos nuevos están en en, es y pt.

## Preguntas

- **Q1. ¿Solo a quien sigues, o a cualquiera?** _(decidido en la app: solo a quien sigues)_ `GET /search?type=user` trae a cualquiera y no dice a quién sigues: ofrecería personas a las que el backend no deja escribir (`NOT_FOLLOWING`).
- **Q2. ¿Mutuos primero?** _(decidido en la app: no, el orden del backend)_ El backend ya pone a tus favoritos primero; separar los mutuos pide un dato que la lista no trae.
- **Q3. ¿Dónde va con dos paneles?** _(decidido: en el panel derecho, Juan, 2026-12-31)_ En el panel de la derecha, como el "nuevo chat" de Reddit, así la bandeja queda a la vista. La alternativa es reemplazar la lista de la izquierda, que deja el panel derecho con "Elige una conversación" mientras se busca.

## Fuera de alcance

- Mensajes a varias personas o grupos.
- Buscar personas que no sigues, y seguir a alguien desde esta vista.
- Buscar dentro de los mensajes.
- Sugerencias ("con quién hablaste hace poco") arriba de la lista.
- La app (`asinko-mobile`), que ya lo tiene.

## Dependencias

- `specs/direct-messages`, en `develop`: la ventana, la conversación nueva (DM-27) y `findConversationWith`.
- `GET /api/v1/users/{userId}/following` (E01, P-051), ya en el backend.
- Sin bloquear: **P-081** (`q` en `following`). Mientras no esté, el servidor de la web filtra lo que trae (DNM-3).
