# Grupos en la búsqueda — Requirements

> **Estado:** aprobado por el PO el 2026-12-12 ("si"), con Q1–Q5 como se proponen. **Cerrado el 2026-12-12** (MVP-414). Queda R-08, que depende del backend (P-064). Pedido el 2026-12-12: que los grupos de la búsqueda se vean como las comunidades de la búsqueda de Reddit, **con su descripción**. Alcance: solo los grupos (PO, 2026-12-12); los posts, las personas y las pestañas quedan para otro spec.
>
> Sigue a `specs/search` (cerrado, MVP-145). Cambia SR-18 en lo que toca a los grupos y la columna derecha de `specs/search/design.md`.

## Objetivo

Que un grupo encontrado se entienda sin abrirlo: de qué se trata, cuánta gente tiene y unirse ahí mismo. Hoy cada fila muestra solo el avatar, `#slug`, el nombre y los miembros en una línea.

## Cómo lo hace Reddit (web, 2026-12, capturas del PO)

- **Pestaña Comunidades:** una fila por comunidad, separadas por una línea. Avatar redondo grande a la izquierda; a la derecha el nombre en negrita, debajo la **descripción completa** y debajo las métricas en gris ("228 mil visitantes semanales · 13 mil colaboraciones semanales"). El botón "Unirse" va arriba a la derecha.
- **Todo:** una sección "Comunidades" con "Ver más →" y la primera comunidad con la misma forma, con la descripción cortada a 2 líneas.
- **Columna derecha:** las comunidades con la misma forma, más angosta: nombre y "Unirse" en la primera línea, la descripción cortada a 2 líneas y las métricas. Al final, "Ver más comunidades".

## Lo que hace el backend hoy

`GET /api/v1/search` devuelve cada grupo como `{ id, slug, name, type, avatarUrl, memberCount }`: **sin descripción**. La descripción existe en la página del grupo (`GET /communities/{slug}`, `description: string | null`, hasta 500 caracteres de texto plano).

Asinko no tiene visitantes ni colaboraciones semanales: la métrica es la cantidad de miembros.

## Preguntas

| #   | Pregunta                                                                                                                                                                                 | Recomendación                                                                                                                                                                                                                                                                                |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | ¿De dónde sale la descripción?                                                                                                                                                           | **Del backend, en la misma respuesta de `/search`** (propuesta **P-064**: sumar `description` a cada grupo). No se pide la página de cada grupo desde el front (`api-integration.md § Contrato`: no se compensa en el front).                                                                |
| Q2  | Mientras el backend no la mande, con `API_MOCKS=missing` (contra dev) los grupos reales no tienen de dónde sacar la descripción: un mock no conoce la de un grupo real. ¿Qué se muestra? | **La fila sin descripción**, como un grupo que no la escribió (R-04). Con `API_MOCKS=true` se ve con la descripción de los fixtures. Es un cambio de una línea en el backend: se le pasa a Eugenio junto con P-062 y P-063.                                                                  |
| Q3  | ¿Cuántos grupos van en Todo? Hoy van hasta 3, y en desktop la sección se oculta porque los muestra la columna derecha.                                                                   | **En todos los tamaños** (PO, 2026-12-12, al probarlo: "no tiene sentido que no"): hasta 3 en Todo, también en desktop, y la columna derecha los repite, como Reddit. La recomendación original (ocultarlos en desktop) quedó descartada. Las personas siguen solo en la columna desde `lg`. |
| Q4  | ¿Qué título lleva la fila: `#slug` (hoy) o el nombre (Reddit)?                                                                                                                           | **`#slug`**, como en todo Asinko: es como se menciona un grupo y es estable (`design-system.md § Cabecera de la tarjeta`). El nombre, si es distinto del slug, va en gris al lado de los miembros, como hoy.                                                                                 |
| Q5  | ¿La vista previa del panel (mientras se escribe) también suma la descripción?                                                                                                            | **No.** Es una lista para elegir rápido, igual que la de Reddit, que tampoco la muestra.                                                                                                                                                                                                     |

## User stories

- Como usuario, quiero leer de qué se trata un grupo en los resultados, para decidir si entro o me uno sin abrirlo.
- Como usuario, quiero unirme a un grupo desde los resultados, sin perder la búsqueda.

## Criterios de aceptación

### Fila de un grupo

- [x] **R-01** En la pestaña Grupos, cada grupo es una fila como la de Reddit:
  - avatar de 48 px (cuadrado redondeado, como todo grupo) a la izquierda;
  - `#slug` en negrita (Q4);
  - debajo, la descripción **completa**, en gris (`text-muted-foreground`), respetando los saltos de línea;
  - debajo, "N miembros" y, si el nombre es distinto del slug, el nombre (`type-meta`);
  - "Unirse" (`JoinButton`) arriba a la derecha, si no sos miembro (como hoy, P-060).

  Las filas se separan con una línea `border`. Toda la fila es el link al grupo, menos el botón.

- [x] **R-02** En la columna derecha (desde `lg`), cada grupo tiene la misma forma, más compacta: avatar de 36 px (el tamaño `md` de `UserAvatar`), `#slug` y "Unirse" en la primera línea, la descripción cortada a **2 líneas** con "…" y los miembros debajo.
- [x] **R-03** En Todo, en todos los tamaños (Q3), los grupos tienen la forma de R-02 a todo el ancho, con la descripción cortada a 2 líneas.
- [x] **R-04** Un grupo sin descripción (o con solo espacios) muestra la fila sin esa línea, sin hueco ni texto de reemplazo.
- [x] **R-05** La descripción es texto plano: no se interpreta Markdown ni HTML, y un link escrito en ella no es un link (`security.md § 1`). Una palabra muy larga corta la línea en vez de ensanchar la página.

### Backend y datos

- [x] **R-06** `docs/references/api/proposals.md` suma **P-064**: `description: string | null` en cada grupo de `GET /search` (con `type=community` y sin `type`), el mismo valor que `GET /communities/{slug}`.
- [x] **R-07** El esquema del front acepta `description` opcional y nulo (`searchCommunitySchema`): mientras el backend no la mande, la búsqueda sigue funcionando igual. El mock de `/search` (`API_MOCKS=true`) la manda desde los fixtures. El caso sin descripción lo cubren los tests unitarios (los grupos que busca el mock tienen todos).
- [ ] **R-08** Al implementarla el backend, se apaga la propuesta (pasa al snapshot de E04) y `pnpm api:smoke` la verifica.

### Calidad

- [x] **R-09** 360 px sin scroll horizontal; con teclado, el link de la fila y "Unirse" son dos paradas distintas; el nombre accesible del link es el handle, la descripción y los miembros, con espacios entre partes (`design-system.md § Links con varias partes`). WCAG 2.2 AA con axe, en claro y oscuro y en los tres idiomas.
- [x] **R-10** Sin texto nuevo que no esté en `messages/` en los tres idiomas. Presupuesto de JS sin cambios: las filas son de servidor.

## Fuera de alcance

- Posts, personas, activos y pestañas de la búsqueda con el estilo de Reddit (otro spec, si el PO lo pide).
- Visitantes o colaboraciones semanales: Asinko no los mide.
- La descripción en la vista previa del panel (Q5).

## Dependencias

- Backend: P-064 para ver descripciones reales contra dev. Sin ella, todo lo demás funciona.
- `specs/search` (SR-18, columna derecha) y P-060 (`viewerMembership`, para "Unirse").
