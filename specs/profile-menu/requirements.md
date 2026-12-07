# Menú del perfil y Ajustes — Requirements

> **Estado:** aprobado por el PO el 2026-12-07 ("si"). **Cerrado el 2026-12-07** (MVP-384). Pedido del PO el 2026-12-07: "que sea como Reddit, perfil debería abrir el desplegable y tener la opción de configuración de settings más otras". Decidido el mismo día: las opciones (perfil y edición, borradores y logros, idioma, tema y salir, Ajustes), una página `/settings`, el "⋯" desaparece con sesión y en mobile se hace como Reddit.

## Objetivo

Que tu foto en la barra abra un menú con todo lo tuyo, como en Reddit, y que haya una página de Ajustes para la configuración de la cuenta. Hoy la foto es un link a tu página, y el idioma, el tema y cerrar sesión están escondidos en el "⋯".

## Cómo lo hace Reddit

- **Desktop:** la foto abre un desplegable. Arriba, tu foto, "Ver perfil" y `u/usuario`. Después, Editar avatar, Borradores, Logros, Modo de visualización y Cerrar sesión. Más abajo, otras cosas de Reddit (anunciarse, Premium) y al final **Ajustes**.
- **Mobile (app y web):** la foto abre un **panel lateral desde la derecha**, de alto completo, con el perfil arriba y las mismas opciones en lista.
- **Ajustes:** una página propia con pestañas (Cuenta, Perfil, Privacidad, Preferencias, Notificaciones, Email).

## Preguntas

| #   | Pregunta                                                | Propuesta                                                                                                                                                                                                                                |
| --- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | ¿Qué opciones lleva el menú?                            | **Decidido (PO, 2026-12-07):** tu perfil (foto, nombre, `@usuario`), Editar perfil, Borradores, Logros, Idioma, Modo oscuro, Ajustes y Cerrar sesión.                                                                                    |
| Q2  | ¿Ajustes es una página o atajos en el menú?             | **Decidido (PO): una página** `/settings`.                                                                                                                                                                                               |
| Q3  | ¿Qué pasa con el "⋯" con sesión?                        | **Decidido (PO): desaparece**, y lo suyo pasa al menú del perfil. Sin sesión sigue: es la única forma de cambiar idioma y tema, y de registrarse.                                                                                        |
| Q4  | ¿Y en mobile?                                           | **Como Reddit (PO):** "Perfil" en la barra de abajo abre el menú como un panel lateral desde la derecha, con las mismas opciones. "Ver perfil" lleva a tu página.                                                                        |
| Q5  | ¿Qué secciones tiene Ajustes?                           | **Cuenta**, **Preferencias** y **Notificaciones**, en una página con pestañas (como Reddit). Lo demás (privacidad, perfil, mails) entra cuando haya algo que configurar: perfil ya se edita en tu página, y los mails esperan a MVP-147. |
| Q6  | ¿Qué hay en Cuenta?                                     | Tu email (solo lectura), **Cambiar contraseña** (te manda el mail de recuperación que ya existe, `specs/password-recovery`, sin escribir la actual) y Cerrar sesión. Borrar la cuenta, cuando el backend lo tenga (P-036).               |
| Q7  | ¿Las preferencias de notificaciones se mudan a Ajustes? | **Están en los dos lugares:** la pestaña Notificaciones de Ajustes muestra los mismos interruptores que el engranaje del panel de la campana (`specs/notification-settings`), con el mismo componente.                                   |
| Q8  | ¿URL de Ajustes?                                        | Traducida, como `submit`/`publicar` y `search`/`buscar`: `/en/settings`, `/es/ajustes`, `/pt/configuracoes`, con la pestaña en `?tab=account\|preferences\|notifications` (Cuenta por defecto). Sin sesión, pide entrar y vuelve ahí.    |
| Q9  | ¿"Borradores" a dónde lleva?                            | A crear post con la ventana de Borradores abierta (`/submit?drafts=1`), que es donde viven hoy (`specs/drafts-tags` DT-02).                                                                                                              |

## User stories

- Como usuario, quiero tocar mi foto y encontrar todo lo mío (mi perfil, mis borradores, mis logros, la configuración), como en Reddit.
- Como usuario, quiero una página de Ajustes donde cambiar el idioma, el tema, la contraseña y los avisos.

## Criterios de aceptación

### El menú (desktop)

- [x] **PM-01** Con sesión, la foto de la barra de arriba (o el ícono, sin foto) es un botón que abre un desplegable alineado a la derecha, como Reddit. Su nombre accesible es "Perfil: menú de tu cuenta" (empieza con lo que dice la barra de abajo, WCAG 2.5.3).
- [x] **PM-02** Arriba, tu foto, tu nombre visible y `@usuario`, todo como un solo link "Ver perfil" a `/user/{username}`.
- [x] **PM-03** Debajo, en este orden y con su ícono: Editar perfil (abre la ventana de edición de tu página), Borradores (Q9), Logros (`/user/{username}/achievements`); separador; Idioma (los tres, con el actual marcado), Modo oscuro (un interruptor); separador; Ajustes; Cerrar sesión.
- [x] **PM-04** Con teclado: Enter o flecha abajo lo abre, las flechas recorren, Esc lo cierra y el foco vuelve a la foto. Elegir un link cierra el menú.
- [x] **PM-05** Con sesión, el "⋯" de la barra no está (Q3). Sin sesión sigue igual: Registrarse, Idioma, Modo oscuro.

### Mobile

- [x] **PM-06** "Perfil" de la barra de abajo abre el mismo menú como panel lateral desde la derecha, de alto completo y con las áreas seguras, como Reddit (Q4). Se cierra con la X, con Esc, tocando fuera o con el botón Atrás del sistema, y el foco vuelve a "Perfil".
- [x] **PM-07** Sin sesión, "Perfil" abre el modal de cuenta, como hoy.

### Ajustes

- [x] **PM-08** `/{locale}/settings` (traducida, Q8) con el H1 "Ajustes" y tres pestañas: Cuenta, Preferencias y Notificaciones. La pestaña va en la URL. Sin sesión, pide entrar y vuelve a la misma pestaña.
- [x] **PM-09** **Cuenta:** tu email (solo lectura), "Cambiar contraseña" (Q6: manda el mail de recuperación y lo confirma debajo del botón) y "Cerrar sesión".
- [x] **PM-10** **Preferencias:** idioma (los tres) y modo oscuro. Cambiar el idioma lleva a la misma pestaña en el idioma nuevo.
- [x] **PM-11** **Notificaciones:** los mismos interruptores del panel de la campana (Q7), guardando al tocar como allá.
- [x] **PM-12** Metadata traducida, `noindex`. Ajustes no tiene columna derecha propia (solo el pie).

### Calidad

- [x] **PM-13** 360 px sin scroll horizontal; teclado en todo; WCAG 2.2 AA con axe, en claro y oscuro, en los tres idiomas.
- [x] **PM-14** Presupuesto de JS (`seo.md`): el menú se carga recién al tocar la foto, como el "⋯" hoy. Ninguna ruta pasa el tope (242 KB; el PO lo subió a 243 el 2026-12-07 por este menú, `seo.md`).
- [x] **PM-15** e2e en mobile y desktop: abrir el menú y llegar a perfil, logros, borradores y Ajustes; cambiar idioma y tema desde el menú; Ajustes en sus tres pestañas; cerrar sesión.

## Fuera de alcance

- Lo propio de Reddit que Asinko no tiene: avatar armable, Premium, Ganar, modo de moderación, anunciarse.
- Privacidad, perfil y mails en Ajustes (Q5), y borrar la cuenta (P-036).
- Cambiar el email.

## Dependencias

- Nada nuevo del backend: el email sale de la sesión; cambiar la contraseña usa la recuperación que ya existe (`specs/password-recovery`), con su misma limitación mientras no esté el SMTP propio (P-050).
- `/submit?drafts=1` es un parámetro nuevo del formulario de crear post: hoy la ventana de Borradores solo se abre con su botón.
- `Sheet` de shadcn para el panel de mobile (ya está en el proyecto).
