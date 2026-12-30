# P-079: La versión mínima de la app, desde el backend

**Pide:** app

**Estado:** propuesta (2026-12-28), sin mockear: hoy la cubre un archivo de la web (`specs/versioning`, MVP-246). No bloquea la publicación en las tiendas. Resumida en `para-backend-2026-12-28.md` (fuera del repo); el archivo, mandado el 2026-12-30.

**Endpoint:** `GET /api/v1/app-config` (público, sin sesión).

**Motivo:** la app pide actualizar cuando su versión es menor que la mínima publicada (`asinko-mobile`, `specs/foundation` F-51). Hoy esa mínima la publica la web en `https://<web>/app-config.json`, y subirla es un PR y un deploy de la web. El design de la app (D-8) ya decía que más adelante podía pasar al backend. Así:

- **Se cambia sin deploy**, por ejemplo cuando una versión de la app tiene un bug grave y hay que sacarla de circulación ya.
- **Cada ambiente tiene la suya**, sin depender de que la web de ese ambiente esté al día.
- **La configuración de la app vive en un solo lugar**, junto a lo demás que la app le pide al backend.

**Cambio:** la misma forma que el archivo de hoy, así la app solo cambia la URL:

```
GET /api/v1/app-config
200 {
  "minVersion": { "ios": "1.0.0", "android": "1.0.0" },          // "N", "N.N" o "N.N.N"
  "downloadUrl": {                                               // https; la ficha de cada tienda
    "ios": "https://apps.apple.com/app/id…",
    "android": "https://play.google.com/store/apps/details?id=…"
  }
}
```

- Los valores los cambia quien administra el backend (variables de entorno o una tabla), sin un deploy de la app ni de la web.
- Puede ir cacheado unos minutos (`Cache-Control: public, max-age=300`): la app pregunta como mucho una vez por hora.
- Si falla, la app sigue funcionando: nunca bloquea por no poder preguntar (F-51). No hace falta un formato de error especial.
- Más adelante podría sumar una versión recomendada (avisar sin bloquear), pero no es parte de esta propuesta.

**Mientras tanto:** la web publica `/app-config.json` con esta misma forma (`src/lib/app-config/`, `conventions.md § Versiones`): la mínima en `1.0.0` y, hasta que la app esté en las tiendas, los links a la portada de la web. Cuando el backend tenga el endpoint, la app cambia `EXPO_PUBLIC_APP_CONFIG_URL` y la web puede dejar de publicar el archivo, o mantenerlo como respaldo.
