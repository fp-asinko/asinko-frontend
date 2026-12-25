# P-046: El historial de precios de un activo

**Estado:** propuesta (2026-11-05, `specs/thesis-chart`). Mockeada con `API_MOCKS=true` y `missing`; con `false` y sin el endpoint, la página de la tesis no muestra el gráfico.

**Motivo:** en la página de una tesis, un gráfico del precio desde que se publicó hasta hoy, con la entrada y el objetivo (pedido del PO, 2026-11-05). El contrato no tiene historial (E14): solo el precio de hoy.

**Cambio:** `GET /api/v1/assets/{symbol}/prices?from=<iso>&to=<iso>`, público.

```jsonc
{
  "symbol": "BTC",
  "interval": "HOUR", // "DAY" cuando 200 puntos por hora no alcanzan para el rango
  "items": [{ "at": "2026-10-13T00:00:00Z", "price": 83584.01 }],
}
```

- Ordenado del más viejo al más nuevo; como mucho unos 200 puntos, cada hora mientras entren (el backend elige el intervalo). El gráfico se ve como el de un broker, con su recorrido real, no un punto por día.
- Errores: `404 NOT_FOUND` si el activo no existe; `422 VALIDATION_ERROR` si las fechas son inválidas o `from` es posterior a `to`.

**Pregunta:** ¿Twelve Data da el historial con el plan actual, o hay que guardarlo nosotros día a día?

**Respuesta del 2026-11-25:** Twelve Data da el historial con el plan actual, pero el plan gratis no permite mostrarlo en público. Se implementa con esta forma cuando se contrate el plan pago, para el lanzamiento. Mantener el mock.
