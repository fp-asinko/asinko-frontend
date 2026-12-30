# P-074: Saber si alguien ya respondió las preguntas del onboarding

**Pide:** web

**Estado:** propuesta (2026-12-25), mockeada con `specs/onboarding` revisión 3 (MVP-152). Resumida en `para-backend-2026-12-28.md` (fuera del repo); el archivo, mandado el 2026-12-30, antes que los demás: la web la quiere para el 04/01.

**Endpoints:** el recurso `User` del dueño (E01): `GET /users/{userId}` y la respuesta de `PATCH /users/{userId}`.

**Motivo:** "Completa tu perfil" suma el paso "Responde 3 preguntas" para quien todavía no las respondió (`specs/onboarding` OB3-19). Hoy el backend no dice si una cuenta tiene respuestas guardadas: `PUT /users/{userId}/onboarding-answers` las guarda, pero ninguna lectura lo cuenta. Mostrar el paso sin saberlo molestaría a quien ya respondió.

**Cambio:**

```
User (solo para el dueño; para cualquier otro, null)
{ …, "onboardingAnsweredAt": "ISO 8601 | null" }   // la última vez que guardó respuestas; null, nunca
```

- Igual que `onboardingCompletedAt`: lo pone `PUT /users/{userId}/onboarding-answers` cuando responde bien.
- Si prefieren un booleano (`hasOnboardingAnswers`), el front lo toma.

**Mientras tanto:** contra el backend real el paso no se muestra (el campo no viene). Con `API_MOCKS=true`, `GET /users/{userId}` lo trae y el paso se ve.
