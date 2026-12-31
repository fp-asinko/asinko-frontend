# Carrusel de banners de la columna derecha — Tasks

Rama: `feature/promo-carousel`, desde `feature/sidebar-resources-right-footer` (se mergean en orden).

- [x] **T-01 (S)** `PromoCard` y `SeasonTokensBanner` sobre ella; tests. → PC-01
- [x] **T-02 (S)** `DuelsBanner` y `LiveBanner` con sus ilustraciones; textos en en/es/pt; `design-system.md`. → PC-01 a PC-03
- [x] **T-03 (M)** `BannerCarousel` (pasa deslizándose con pulso, sin controles, frena con hover y foco, movimiento reducido, ARIA); `--animate-promo-in`; tests. → PC-04 a PC-10
- [x] **T-04 (S)** `PromoCarousel` en el Home y el cuestionario; e2e; presupuesto. → PC-11, PC-12

| Criterio      | Test                                               |
| ------------- | -------------------------------------------------- |
| PC-01, PC-02  | `promo-card.test.tsx`, `promos.test.tsx`           |
| PC-03         | test de claves de i18n                             |
| PC-04 a PC-08 | `banner-carousel.test.tsx`, e2e                    |
| PC-09         | `banner-carousel.test.tsx`, e2e (axe)              |
| PC-10         | e2e (el HTML del servidor trae Tokens visible)     |
| PC-11         | e2e (Home y cuestionario)                          |
| PC-12         | `performance.spec.ts`                              |
| PC-13         | `promos.test.tsx`, `season-tokens-banner.test.tsx` |
