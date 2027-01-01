# Votar el resultado de una tesis vencida — Requirements

> Estado: **preguntas decididas** (2026-11-16). **La votación (parte B) queda pospuesta** (Q1 a): el backend la dejó fuera del MVP y hoy no hay tesis que se puedan votar. La parte A se implementó el 2027-01-01 (Juan lo pidió ese día); P-054 ya la había implementado el backend el 2026-12-10.
>
> Fuente: el tablero del sprint 2 ("Votar la resolución de una tesis vencida. El endpoint ya existe"), `specs/thesis-detail` (dejó fuera "el voto de resolución de la comunidad: otro ticket") y `overview.md § Tesis` (Vencida, Disputada).

## Lo que hace el backend (leído en `asinko-app`, `origin/dev` `acc02d0`, 2026-11-12)

- **El endpoint no está implementado.** El contrato (`E11 § Voto de resolución comunitaria`) lo describe, pero no hay route handler. `API-IMPLEMENTATION-NOTES.md`: "`PUT /theses/{id}/resolution-vote` está fuera del alcance del MVP por decisión de diseño (solo aplica a theses cualitativas), no por falta de tiempo". `HANDOFF-frontend.md`: es el único de los 44 endpoints que falta. El tablero decía "ya existe": estaba mal.
- **Solo aplica a tesis cualitativas** (sin `targetPrice`). El worker (`apps/worker/src/resolveThesis.mjs`):
  1. Al pasar el deadline, una tesis **con precio objetivo** se resuelve sola contra el cierre (`CORRECT` / `INCORRECT`, `resolutionSource: AUTOMATIC`). Si el proveedor no da el cierre, **queda `OPEN`** y se reintenta en la próxima corrida: nunca pasa a `EXPIRED`.
  2. Una tesis **sin precio objetivo** pasa a `EXPIRED` y abre la votación.
  3. A los `disputedVotingWindowDays` (7) del deadline, cuenta los votos: con al menos `disputedQuorum` (15) votos en total y la opción ganadora con el `disputedThresholdPct` (60 %) de Sí + No, resuelve `CORRECT` o `INCORRECT` (`resolutionSource: COMMUNITY`). Si no, `DISPUTED`. Los votos "Disputada" cuentan para el quórum, no para la mayoría.
- **Un voto por persona y tesis** (`@@unique([thesisId, profileId])`): `PUT` lo crea o lo cambia. No hay `DELETE`.
- **Hoy no existen tesis votables:** el backend solo crea tesis con precio objetivo (`specs/thesis-create` Q3, obligatorio en `POST /theses`). Las cualitativas solo podrían venir de datos viejos o del seed del worker.
- **El contrato se contradice:** `409 THESIS_NOT_PENDING_RESOLUTION` "si `state != EXPIRED` o la thesis es cualitativa", pero el modelo dice "solo relevante para theses cualitativas". Por el código del worker, lo correcto es al revés: 409 si **no** es cualitativa.
- **Lo que no tiene el contrato:**
  - el voto propio (`viewerResolutionVote`);
  - cuántos votos lleva y cuántos hacen falta;
  - cuándo cierra la votación;
  - si el autor puede votar su propia tesis: hoy nada se lo impide.

**Un hallazgo aparte, que sí pasa hoy:** con precios viejos en 61 de los 100 activos (`overview.md`), una tesis con objetivo cuyo deadline ya pasó queda `OPEN` sin fecha de resolución. El front la sigue mostrando como abierta, con "¿Estás de acuerdo?" y su barra de progreso, aunque ya no se puede cumplir ni fallar.

## Preguntas abiertas

| #   | Pregunta                                                                                                                         | Recomendación                                                                                                                                                                                                                                                                                                                                                                                          |
| --- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Q1  | ¿Qué hacemos con la votación, si en el MVP no hay tesis que se puedan votar?                                                     | **(a) Posponerla**, como decidió el backend, y hacer ahora solo la parte A. Las otras opciones: **(b)** proponerle al backend que una tesis con objetivo **sin cierre** tras N días pase a `EXPIRED` y la decida la comunidad (P-055, un cambio grande en el worker y en la reputación); **(c)** implementarla contra mocks como dice el contrato, sabiendo que no se va a ver nunca con datos reales. |
| Q2  | Una tesis `OPEN` con el deadline vencido (parte A): ¿el front la muestra como "Esperando resolución" o se lo pedimos al backend? | **Las dos:** el front la muestra así (es presentación, no cambia datos) y le proponemos al backend que la marque `EXPIRED` (P-054). Así `canCancel`, las actualizaciones y Sí / No dejan de aceptarla también del lado del servidor.                                                                                                                                                                   |
| Q3  | Si se hace la votación: ¿el autor puede votar su propia tesis?                                                                   | **No**, como en Sí / No (`thesis-agree` AG-07). Se pide en P-055 (`403 OWN_THESIS`).                                                                                                                                                                                                                                                                                                                   |
| Q4  | ¿Se ve cómo va la votación antes de que cierre?                                                                                  | **Solo cuántos votos lleva y cuántos hacen falta** ("9 de 15 votos"), no cómo se reparten, para que nadie se deje llevar por la mayoría (el mismo criterio que `thesis-agree` Q3). El reparto se ve al resolverse.                                                                                                                                                                                     |
| Q5  | ¿Dónde se vota?                                                                                                                  | **Solo en la página de la tesis.** En el feed, la tarjeta de una vencida dice "Votación abierta" y lleva a la página.                                                                                                                                                                                                                                                                                  |

**Decididas el 2026-11-16, todas como se recomienda:**

- **Q1: (a).** La votación se pospone. Se retoma si el backend la suma al MVP o vuelven las tesis sin objetivo.
- **Q2:** el front muestra "Esperando resolución" y se le propone al backend P-054.
- **Q3 a Q5** quedan anotadas para cuando se retome la parte B: el autor no vota, antes de cerrar se ve solo el avance ("9 de 15 votos") y se vota solo en la página de la tesis, con "Votación abierta" en el feed. P-055 se escribe en `proposals.md` recién entonces.

## User stories

- Como lector, quiero saber que una tesis ya venció aunque todavía no tenga resultado, para no leerla como si siguiera abierta.
- Como lector (si se aprueba la parte B), quiero decir si una tesis vencida se cumplió, para que el resultado no dependa solo del autor.
- Como autor, quiero ver cuántos votos faltan para que mi tesis se resuelva.

## Criterios de aceptación

### A. Vencida sin resultado (Q2; sirve con cualquier respuesta a Q1)

- [x] **RV-01** Una tesis `OPEN` con el deadline en el pasado se muestra como **Vencida: "Esperando resolución"**, igual que una `EXPIRED` (`thesis-detail`): la píldora del estado, el ticket sin la barra de progreso hacia el objetivo y sin "Faltan N días".
- [x] **RV-02** En ese estado no se ofrecen "¿Estás de acuerdo?", cancelar ni publicar una actualización. "¿Estás de acuerdo?" pasa a su resultado en solo lectura (`thesis-agree` AG-02).
- [x] **RV-03** P-054 en `proposals.md`: el backend marca `EXPIRED` una tesis con objetivo cuyo deadline pasó sin cierre. Con P-054 implementada, RV-01 sigue funcionando sin cambios.

### B. La votación (pospuesta, Q1)

- [ ] **RV-04** En la página de una tesis vencida que se puede votar, debajo del ticket: **"¿Se cumplió?"** con tres opciones, **Sí**, **No** y **No se puede saber** (`DISPUTED`). Una línea explica la regla: "La comunidad decide hasta el {fecha}. Hacen falta 15 votos y el 60 % de acuerdo."
- [ ] **RV-05** Al elegir, el voto se marca al instante (optimista). Si la action falla, vuelve al estado anterior y lo dice debajo.
- [ ] **RV-06** El voto propio se ve marcado y se puede **cambiar** hasta que cierre. No se puede quitar: el backend no tiene `DELETE`.
- [ ] **RV-07** Debajo, el avance hacia el quórum: "9 de 15 votos" (Q4), sin el reparto.
- [ ] **RV-08** **El autor** no vota (Q3). Ve el avance y "La comunidad está decidiendo tu tesis".
- [ ] **RV-09** **Sin sesión:** ve la pregunta y el avance. Al elegir, se abre el modal de cuenta, que vuelve a la misma tesis.
- [ ] **RV-10** Un doble toque no manda dos votos: las opciones quedan bloqueadas mientras la action corre.
- [ ] **RV-11** **La votación cerró** (`409 THESIS_NOT_PENDING_RESOLUTION`): "La votación ya cerró", y la página se refresca con el resultado.
- [ ] **RV-12** Resuelta por la comunidad (`resolutionSource: COMMUNITY`), la tesis dice "Resuelta por la comunidad" (`thesis-detail` ya lo muestra) y, si P-055 lo trae, el reparto final.
- [ ] **RV-13** En el feed, la tarjeta de una tesis votable lleva "Votación abierta" junto al estado, y lleva a la página (Q5).

### Calidad

- [ ] **RV-14** Accesible: la pregunta nombra el grupo (`role="group"` con `aria-labelledby`), cada opción dice si está elegida (`aria-pressed`), el cambio se anuncia (`aria-live="polite"`). Áreas táctiles de 44 px; funciona con teclado.
- [ ] **RV-15** Mobile first: a 360 px, las tres opciones apiladas a todo el ancho; desde `sm`, en una fila.
- [ ] **RV-16** Textos en en, es y pt.
- [ ] **RV-17** El presupuesto de JS se mantiene (241 KB). La página de la tesis está en 236,8 KB.
- [ ] **RV-18** La parte B, con mock (`API_MOCKS=true` y `missing`). Con `false`, no se muestra mientras el backend no la tenga.

## Fuera de alcance

- Cambiar las reglas de la votación (ventana, quórum, umbral): son del backend (`ResolutionConfig`).
- El proceso de disputa de una tesis ya resuelta (`overview.md`, decisión abierta) y la resolución por un admin.
- Notificar a quienes votaron cuando se resuelve (`THESIS_RESOLVED`, MVP-146).
- Volver a permitir tesis cualitativas al crear (`thesis-create` Q3).
