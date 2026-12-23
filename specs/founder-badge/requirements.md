# Punto de founder — Requirements

> Pedido del PO (2026-12-23): cuando salga la app va a haber perfiles **founders**. Su perfil
> muestra el **punto azul** al lado del nombre y, al pasar el mouse, un globo en itálica: "This
> member was part of the founding cohort". Decisiones del PO del mismo día:
>
> - **Solo en la cabecera del perfil** (`/user/{username}`). Tarjetas, comentarios y la tarjeta
>   que flota sobre una mención quedan para después.
> - **En mobile, tocar el punto muestra el mismo globo.**
> - **Quién es founder lo decide el backend**: se le propone el campo (P-071) y, mientras no lo
>   mande, se mockea encima de su respuesta real para una lista de perfiles (el de Juan y el de
>   Federico Piva), así se ve con datos reales en desarrollo.
> - **Azul**: el punto es el del logo (`--brand-dot`). Es una excepción más del design system.
>
> **Borrador** del 2026-12-23: falta la aprobación del PO y las preguntas de abajo.

## User stories

- Como persona que visita un perfil, quiero ver si esa persona fue parte de los primeros miembros
  de Asinko, para darle el contexto de alguien que estuvo desde el principio.
- Como founder, quiero que mi perfil lo muestre, como reconocimiento por haber llegado primero.

## Criterios de aceptación

### Dato

- [ ] **FB-01** El perfil trae si la persona es founder: `isFounder` en
      `GET /api/v1/profiles/:identifier` (P-071, propuesta). Sin el campo, no es founder.
- [ ] **FB-02** Con `API_MOCKS=missing` (desarrollo contra el backend real), el mock agrega
      `isFounder: true` a la respuesta real del perfil de los usernames de una lista
      (`MOCK_EXTENSIONS`), sin tocar el resto. Con `API_MOCKS=true`, `maria` (fixtures) es founder
      para los tests.

### El punto

- [ ] **FB-03** Un founder muestra, al lado de su nombre en la cabecera del perfil, un punto
      `--brand-dot` del tamaño del punto del logo. Va después de la insignia de verificado o
      institucional, si la tiene.
- [ ] **FB-04** Quien no es founder no muestra nada nuevo.
- [ ] **FB-05** El punto no aparece en la tarjeta que flota sobre una mención (`preview-card`)
      ni en tarjetas o comentarios.

### El globo

- [ ] **FB-06** Al pasar el mouse por el punto, o con el foco del teclado en él, aparece el globo
      oscuro de los globos de ayuda (`HoverHint`) con "This member was part of the founding
      cohort", **en itálica**.
- [ ] **FB-07** En una pantalla táctil, tocar el punto muestra el globo y tocarlo de nuevo, o
      tocar afuera, lo cierra. `Escape` también lo cierra.
- [ ] **FB-08** El lector de pantalla siempre lee la frase como nombre del punto, sin abrir nada.
- [ ] **FB-09** El área táctil del punto mide 24×24 px como mínimo (WCAG 2.5.8), aunque el punto
      sea más chico.
- [ ] **FB-10** El globo no se corta en 360 px: se alinea al borde del punto y, si la frase no
      entra en una línea, baja a dos.

### Calidad

- [ ] **FB-11** Textos en en, es y pt (Q1).
- [ ] **FB-12** El punto cumple 3:1 contra el fondo en los dos temas (ya lo mide
      `tokens-contrast.test.ts`: `brand-dot` sobre `background`).
- [ ] **FB-13** El perfil queda dentro del presupuesto de JS (205 KB, `seo.md`).
- [ ] **FB-14** Sin violaciones de axe en el perfil de un founder, claro y oscuro.

## Fuera de alcance

- El punto en tarjetas del feed, comentarios, resultados de búsqueda y la tarjeta de una mención
  (necesita el campo también en `userSummary`; va en otra spec cuando se pida).
- Cómo el backend decide quién es founder (una marca que pone el backend; P-071 lo describe).

## Preguntas

| #   | Pregunta                                                                                         | Propuesta                                                                                                                                                |
| --- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | Traducciones de la frase.                                                                        | es: "Este miembro fue parte de la cohorte fundadora". pt: "Este membro fez parte da turma fundadora".                                                    |
| Q2  | Usernames de la lista del mock (FB-02): el de Juan y el de Federico Piva.                        | **Pendiente**: el de Federico no aparece en el backend de desarrollo (buscando "Piva" no sale nadie; puede ser un perfil privado o tener otro username). |
| Q3  | ¿El punto también tiene que decir algo visible además del globo (por ejemplo "Founder" al lado)? | No: solo el punto, como pidió el PO. La frase la lee el lector de pantalla y la ve quien pasa el mouse o toca.                                           |

## Dependencias

- P-071 (backend): el campo `isFounder` en el perfil. Hasta entonces, el mock.
