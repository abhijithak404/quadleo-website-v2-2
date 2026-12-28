# Quadleo website (redesign)

Plain HTML, CSS and JavaScript — no build step, no framework.

## Pages
| File | What's on it |
|---|---|
| `index.html` | Hero with a fanned deck of work cards (reveals from a pile, collapses into a stack on scroll), scroll-spread team tiles, services bento with live mini UIs and tools dock, big scrolling text band, products scroll story, process, stats, testimonial card deck, client marquee, CTA |
| `services.html` | Six service practices with tools used, technology fan carousel, industries |
| `products.html` | BillerQ, 2ndVahan, Cablenine, Healthcare HR, 4Tikets, Personal Accounts Manager, MileTik |
| `about.html` | Story (4 chapters), why Quadleo, office, clients |
| `contact.html` | Contact details, enquiry form, what happens next |

## Files
- `css/style.css` — the whole design system (colours, type, buttons, cards, nav, every section)
- `js/main.js` — nav menus, mobile menu, reveal/split-text engine, hero deck, scroll-linked tiles, bento loops, products story, fan carousel, tools dock, testimonial deck, counters, form validation and sending
- `assets/` — images and client logos from the current site; `assets/img/` holds the resized logo, avatars and share image
- `content/` — every piece of text from the current quadleo.com, for reference

## Brand
- Style: light canvas `#edece8` with white framed panels, one ink panel `#0e0f12`; Quadleo rose `#e2335a` with coral `#ff7a45` as the accent gradient
- Motion: blur-in word reveals, hub lines drawing with travelling pulses, scroll-linked tiles, auto-rotating fans (pause buttons included), all switched off under reduced motion
- Fonts (Google Fonts): Geist, Geist Mono, Instrument Serif italic
- Icons: Font Awesome 6.5.1 (cdnjs); technology logos from Devicon 2.16.0 (jsDelivr)

## Before going live
1. **Contact form:** it posts to `mail/form.php` with the captcha at `mail/captcha.php` — copy the `mail/` folder from the current server into this folder. Without it the form shows an error that points to email and phone.
2. Upload everything except `.claude/` and `content/`.
3. Check the numbers on the site (200+ projects, 98% retention, 20+ products, 50+ launches, 10+ recognitions) are still right.

## Preview locally
```bash
node .claude/serve.mjs
```
Then open http://127.0.0.1:8080
