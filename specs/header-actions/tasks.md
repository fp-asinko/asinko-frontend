# Acciones de la cabecera — Tasks

- [x] **T1 (M)** `useFavorite`; la estrella sale de `CommunityActions`, que en la cabecera muestra el ✓ (HA-01b). El ítem del menú va en T2.
      Tests: HA-02 (alternar, error, sin sesión abre el modal).
- [x] **T2 (M)** `HeaderMoreMenu` + `header-more-menu-popup.tsx` diferido. Tests: HA-02, HA-03,
      HA-06 (teclado, nombre, Escape).
- [x] **T3 (S)** Orden de la cabecera (HA-01, HA-04) en grupo, activo y perfil; medir el JS
      (HA-07). Tests: `community-header.test.tsx`.
- [x] **T4 (M)** `EditWidgetsProvider`; Editar grupo y Editar widgets como ítems del menú, foco al
      "⋯" (HA-05). Tests: los de los dos botones pasan a los ítems.
- [x] **T5 (S)** e2e: moderador abre las dos ventanas desde el "⋯"; 360 px sin scroll horizontal
      (HA-08); axe. Actualizar CP-06, CE-01 y CW-08.
