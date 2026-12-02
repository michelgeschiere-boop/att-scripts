# att-scripts

Scripts voor [aviationtalenttraining.nl](https://aviation-talent-training-bf5388.webflow.io/) (Webflow), geladen via jsDelivr.

## Gebruik (Webflow → Site settings → Custom code → Footer)

```html
<script defer src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js"></script>
<script defer src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/ScrollTrigger.min.js"></script>
<script defer src="https://cdn.jsdelivr.net/npm/lenis@1.3.4/dist/lenis.min.js"></script>
<script defer src="https://cdn.jsdelivr.net/gh/michelgeschiere-boop/att-scripts@97ff92f/att-v1.js"></script>
```

Nieuwe versie = nieuwe commit; zet de korte commit-hash in de footer-URL (geen `@main`, dan cachet jsDelivr tot 12 uur).

## Modules in `att-v1.js`

Elke module draait los in `safe()`; waarschuwingen hebben prefix `[att]`.

| Module | Attributen |
|---|---|
| Lenis + ankerlinks | — |
| Navbar mobiel | `data-nav-toggle` → zet `data-nav-open` op de nav |
| Marquee | `data-marquee`, `data-marquee-track`, optioneel `data-marquee-speed` (px/s) |
| Prijsschakelaar 30/60/90 | `data-pricing-root` (+ `data-period`), `data-pricing-option`, `data-pricing-period` |
| FAQ-accordion | `data-accordion` (groep, één tegelijk open; `data-accordion-multiple="true"` voor meerdere), `data-accordion-item`, `-toggle`, `-icon`, `-content`; open = `data-open` |
| Platform-tabs | `data-platform-tab` (`aria-selected`) |
| Reviews-carousel | `data-carousel`, `data-carousel-track`, `data-carousel-dots`, `data-carousel-prev`, `data-carousel-next` |
| Reveal on scroll (Osmo) | `data-reveal-group`, `data-reveal-group-nested`, `data-stagger`, `data-distance`, `data-start`, `data-ignore` |
| Step timeline | `data-step-timeline`, `-line`, `-fill`, `-item`, `-marker`; status via `data-status` / `data-current` |

De bijbehorende CSS staat in Webflow, in het component **[Global] Styles**.
