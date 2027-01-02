# P-081: Buscar entre las personas que sigues

**Pide:** web y app

**Estado:** propuesta (2026-12-31), mockeada en la app. El front funciona sin esto: filtra lo que ya cargó (`asinko-mobile` `specs/message-compose` DNM-3). Sin mandar.

**Endpoint:** `GET /api/v1/users/{userId}/following`

**Motivo:** "Nuevo mensaje", desde la bandeja de mensajes (`specs/message-compose`, decidido el 2026-12-31 para la web y la app). Solo se le puede escribir a quien sigues (DC-08), así que la lista son las personas que sigues, con un buscador arriba. `GET /search?type=user` no sirve: trae a cualquiera y no dice a quién sigues. Hoy `following` no busca, y el front tiene que pedir todas las páginas para encontrar a alguien: la app pide hasta 10 (200 personas) y después dice que puede haber más.

**Cambio:**

```
GET /api/v1/users/{userId}/following?q=mar&cursor=
200 { "items": [UserSummary], "nextCursor": string | null }
```

- `q` filtra por `username` y `displayName`, sin acentos ni mayúsculas, con "contiene", como `GET /search`.
- El mismo orden (P-051: favoritos primero para el propio viewer), la misma forma y la misma paginación de 20.
- Sin `q`, o vacío, como hoy. Un `@` al principio lo saca el front. Más de 100 caracteres se cortan, sin error.

**Mientras tanto:** el front manda `q` igual (un backend que no lo conoce lo ignora) y filtra lo que llega, así el resultado es el mismo con y sin esta propuesta.
