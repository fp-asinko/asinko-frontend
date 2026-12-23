# Banner de Season Tokens — Requirements

> Pedido del PO (2026-12-23): reemplazar la tarjeta "Season tokens" de la columna derecha del Home
> (`SeasonTokensTeaser`, `specs/right-column` RC-02) por el banner nuevo del diseño "Banner de
> Season Tokens" (artifact del PO, variante **C · Creadores**). Decisiones del PO del mismo día:
>
> - **Variante C · Creadores**, adaptada al ancho de la **columna derecha** (300 px).
> - **"Notify me at launch" funciona**: se propone el endpoint al backend (P-070) y se mockea.
> - **Azul solo en este banner**, como excepción del design system.
>
> **Estado:** borrador, para aprobar por el PO (Q1 a Q4).

## User stories

- Como persona que usa Asinko, quiero saber que publicar bien me va a dar algo, para tener un
  motivo más para escribir cosas que valga la pena leer.
- Como persona interesada en el Creator Program, quiero anotarme para que me avisen cuando salgan
  los Season Tokens, para no enterarme tarde.

## Criterios de aceptación

### Lugar

- [ ] **ST-01** El banner reemplaza a la tarjeta "Season tokens" en la columna derecha del Home, en
      el mismo lugar: primero, arriba de "Vistos recientemente". Como hoy, la columna derecha solo
      existe desde `lg` (1024 px): en mobile y tablet no se muestra.
- [ ] **ST-02** Solo en el Home, igual que hoy (las columnas de grupo, activo, perfil y detalle no
      cambian).

### Diseño (variante C, en 300 px)

- [ ] **ST-03** **Tarjeta oscura**, `rounded-xl`, sin sombra: casi negra en el tema claro (el
      fondo de la columna del preview de "Editar grupo", `bg-primary`) y `bg-surface` con borde en
      el oscuro, como ese mismo panel. El texto, del color que corresponde a cada fondo.
- [ ] **ST-04** **Arriba**, en una fila: el ícono del hexágono, "TOKENS" (`type-section`) y la
      píldora "Coming soon". **Título** "Post well. Get paid." (h2, 20 px, 700). **Texto**: "Season
      Tokens reward the people worth reading. Creator Program members will be able to exchange
      theirs for money." en gris claro sobre el fondo oscuro. **Botón** "Notify me at launch".
- [ ] **ST-05** **El hexágono azul** del diseño, decorativo: en el ancho de la columna va en la
      esquina superior derecha, cortado por el borde de la tarjeta, sin tapar el texto. Oculto
      para el lector de pantalla.
- [ ] **ST-06** **Azul** (`--brand-dot`, el del punto del logo) en el hexágono y en el botón, solo en
      este banner (Q3). El texto del botón cumple 4,5:1 en los dos temas: blanco en el claro y casi
      negro en el oscuro, con un token nuevo `--brand-dot-foreground` que mide el test de contraste.
- [ ] **ST-07** Sin ✕ para cerrarlo, como la variante C.

### "Notify me at launch"

- [ ] **ST-08** **Sin sesión**, el botón abre el modal de cuenta con un texto propio ("Join Asinko to
      get notified at launch") y, al entrar, vuelve al Home. No se anota solo: después del login, la
      persona lo toca de nuevo (como unirse a un grupo).
- [ ] **ST-09** **Con sesión**, tocarlo anota a la persona (P-070). Mientras se guarda, el botón no se
      puede volver a tocar. Al terminar, el botón se reemplaza por "✓ You're on the list" (texto, no
      un botón) y un lector de pantalla lo anuncia.
- [ ] **ST-10** **Ya anotada**, la tarjeta carga directamente con "✓ You're on the list".
- [ ] **ST-11** **Errores**: si no se pudo anotar, un mensaje debajo del botón con el texto de
      `api.errors.*` y el botón vuelve a estar disponible. Un `401` abre el modal de cuenta.
- [ ] **ST-12** Si no se pudo saber si ya está anotada (el `GET` falla), la tarjeta se muestra igual
      con el botón: es una sección secundaria y el `PUT` es idempotente.
- [ ] **ST-13** Salir de la lista queda fuera de alcance.

### Calidad

- [ ] **ST-14** Textos en `en`, `es` y `pt` (Q2).
- [ ] **ST-15** Accesibilidad: una `section` con su h2; el foco del botón se ve sobre el fondo
      oscuro; contrastes medidos en los dos temas; axe sin errores en claro y oscuro.
- [ ] **ST-16** Presupuesto de JS (`seo.md`): el Home sigue debajo de 205 KB. Lo que se suma es el
      botón (hoja cliente); el resto es de servidor.

## Preguntas

| #   | Pregunta                                                                                                                                                                                                | Recomendación                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Q1  | La variante C dice que el Creator Program va a poder **cambiar los tokens por dinero**. `overview.md` pone la economía (fase 4) como "requiere validación legal antes del spec". ¿Va el texto tal cual? | **Sí, tal cual, como anuncio**: dice "will be able" y lleva "Coming soon"; no muestra saldos ni montos (sigue RC-02 Q1). La decisión del texto queda registrada como del PO; si legal lo pide, se cambia solo el texto.                                                                                                                                                                                                                                                                                                              |
| Q2  | ¿Cómo se traduce? Es copy de marketing (`i18n.md`: no se inventa).                                                                                                                                      | **Proponemos estas y el PO las aprueba**: es "Publica bien. Gana por ello." / "Los Season Tokens premian a quienes vale la pena leer. Los miembros del Creator Program podrán cambiarlos por dinero." / "Avísame del lanzamiento" / "Ya estás en la lista". pt "Publique bem. Seja recompensado." / "Os Season Tokens recompensam quem vale a pena ler. Membros do Creator Program poderão trocá-los por dinheiro." / "Avise-me no lançamento" / "Você está na lista". "Season Tokens", "Creator Program" y "TOKENS" no se traducen. |
| Q3  | El azul en el botón y el hexágono, ¿solo acá?                                                                                                                                                           | **Sí** (PO, 2026-12-23): se documenta en `design-system.md` como cuarta excepción del azul, con su token y su test.                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Q4  | ¿Hace falta el banner en mobile? La columna derecha no existe ahí.                                                                                                                                      | **No, por ahora**: igual que la tarjeta de hoy. Si se quiere en mobile, va en el feed con su propia spec.                                                                                                                                                                                                                                                                                                                                                                                                                            |

## Fuera de alcance

- Saldo, temporada o progreso de tokens (sigue RC-02 Q1).
- Las variantes A y B, el link "How it works" y el ✕ para cerrar.
- Salir de la lista, y el aviso real al lanzar (mail o notificación): lo hace el backend.

## Dependencias

- **P-070** (backend): la lista de espera de Season Tokens. Mientras tanto, mock.
- `specs/right-column` (RC-02 queda reemplazado por esta spec).
