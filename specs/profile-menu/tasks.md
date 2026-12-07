# Menú del perfil y Ajustes — Tasks

> **Estado:** aprobado por el PO el 2026-12-07 ("si"). En Jira, MVP-385 a MVP-392, bajo MVP-384 (una subtarea por fila, en orden).

| #   | Tarea                                                                                                            | Criterios           | Test                                                                        | Tamaño | Depende | Estado    |
| --- | ---------------------------------------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------- | ------ | ------- | --------- |
| 1   | `use-switch-locale` (sale de `more-menu-popup`), `settingsPath` y `?edit=1` / `?drafts=1` al llegar              | PM-03               | `use-switch-locale`, `settings-path`, `edit-profile-button`, `drafts` tests | S      | —       | Hecho     |
| 2   | `ProfileMenu` y su desplegable de desktop: encabezado, opciones, idioma, tema, cerrar sesión; sin "⋯" con sesión | PM-01 a PM-05       | `profile-menu.test.tsx`, `site-header.test.tsx`                             | M      | 1       | Hecho     |
| 3   | El panel de mobile (`Sheet` desde la derecha, Atrás del sistema); **medir el presupuesto**                       | PM-06, PM-07, PM-14 | `profile-menu.test.tsx`, `bottom-nav.test.tsx`, `performance.spec.ts`       | M      | 2       | Hecho     |
| 4   | `account-email` (email) y `sendPasswordEmail`                                                                    | PM-09               | `account-api.test.ts`, `send-password-email.action.test.ts`                 | S      | —       | Hecho     |
| 5   | Ajustes: tres carpetas, pestañas, Cuenta, Preferencias y Notificaciones (slot), metadata                         | PM-08 a PM-12       | `settings-page`, `account-section`, `preferences-section` tests             | L      | 1, 4    | Hecho     |
| 6   | Textos en los tres idiomas y `CLIENT_NAMESPACES`                                                                 | PM-03, PM-08        | El test de claves y el de namespaces de cliente                             | S      | 2, 5    | Hecho     |
| 7   | e2e mobile y desktop, tres idiomas, axe, 360 px, presupuesto con Ajustes                                         | PM-13 a PM-15       | `e2e/profile-menu.spec.ts`, `e2e/performance.spec.ts`                       | M      | 3, 5, 6 | Hecho     |
| 8   | `ui-reviewer`, guías y cierre                                                                                    | —                   | Manual                                                                      | S      | 7       | Pendiente |

## Notas

- La tarea 3 mide antes de seguir (design § 6).
- Rama `feature/profile-menu`, desde `develop`, en su propio worktree (`asinko-web-profile-menu`).
