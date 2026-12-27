# Sink That Roll website: notes for future changes

## Hosting
- Repo MaisonBB/sink-that-roll, branch `main` → Cloudflare Pages project `sink-that-roll`
  (account philbelan.kontrol@gmail.com). Custom domains: sink-that-roll.com, www.sink-that-roll.com.
- `wrangler.toml` is the source of truth for Pages settings: output dir `./site`, D1 binding `DB`,
  service binding `MAILER` (once the mailer Worker exists). Dashboard can't edit these.
- Plain static site, no build step. Bump `?v=` on style.css / app.js in HTML after editing them
  (returning visitors keep old copies otherwise).
- Videos live in `site/assets/video/` (720p H.264, CRF 27, faststart; each < 6 MB; Pages max 25 MiB/file).
  Source reels are in Philippe's Dropbox: `Sink That Roll/Video clips/`.

## Brand rules
- Never mention "Battleship" anywhere (trademark).
- The game works with any bite-size food (same number of pieces each), not only sushi.
- Colors: ocean #091e2e, salmon #f18a43, seafoam #a8d8d1, rice #f6f1e6, nori #0e2b3d. Fonts: Baloo + Nunito.
- Round hit/miss tokens are the visual motif (countdown digits, step numbers, food icons).

## Box-front artwork and animation (Dec 2026)
- Shapes come from Philippe's Illustrator file `Sink That Roll/shapes and artwork.ai` (one shape per layer),
  exported to `site/assets/art/` as WebP: orange, orange-light, grey, outline-warm, blue-dark, blue-light,
  outline-cool, wave-slab (tilted water), water (full-width waterline), and the logo pieces logo-sink/roll/that/
  torpedo/tm (all on the same 1100×904 canvas so they stack into the full logo).
- Header + hero sit on a white "box front" stage (`.hero-art`): shapes sweep in on load, then float. The
  `.waterline` below the hero sinks the page into the dark ocean. Small floating `.accent` shapes in #how and #board.
- The last call to action (`#endcard`) mirrors the ads' logo ending: app.js adds `.armed`, then `.play` when it
  scrolls into view (SINK drops, ROLL rises, THAT stamps, torpedo zooms in). With reduced motion or no JS,
  everything simply shows, fully built.
- The wave artwork (wave-slab, water) must always bleed off the frame: never show its cut ends or bottom edge.
  In #endcard it is sized and placed so the foam line enters at the bottom and exits on the right.
- Matching videos (logo animation 16:9 / 9:16, background loop) are in Dropbox `Video clips/Brand animations/`.

## Date-night sale (ends Feb 14, 2027, Valentine's Day, 11:59 PM Pacific)
- Amazon price $32.95 since Dec 27 (was $39.95 from mid-Dec), regular $48.95. `window.SALE_END` in the
  <head> of site/index.html. Philippe set the Amazon deal to run until Feb 14
  (was a Dec 31 "holiday price"; reworded to "date-night price" on Dec 27). A reminder scheduled for
  Feb 15, 10 AM Pacific asks to check Amazon and offer the cleanup below.
- Everything marked `data-sale` hides automatically after the deadline; `data-after-sale` shows instead.
- The sale section's reel is now `the-game.mp4` (the 9:16 Meta ad video, silent, no price on screen).
  The old reviews reel (`reviews-new-price.mp4`) announces "$39.95" on screen, so it is no longer used;
  don't put it back while the price differs.
- Cleanup after the sale: remove the sale strip, price card, #holiday-price section and the
  data-sale / data-after-sale pairs, and update the meta description (it mentions the sale price).

## Meta Pixel
- Dataset "Sink That Roll Website", ID 2655173974987644 (business portfolio "Sink That Roll").
- Loads immediately except for visitors in the EU/EEA, UK and Switzerland (asks via cookie banner,
  country from /cdn-cgi/trace) and browsers sending Global Privacy Control. Choice key: localStorage
  `str_cookie_choice`.
- Events: PageView, ShopOnAmazon (any amazon.com link click), CreatorApplication (form sent).

## Creator applications
- Form on the homepage (#creators) → POST /api/creators (functions/api/creators.js).
- Saved in D1 database `sink-that-roll-creators` (id a9abf38f-8ce2-43c4-80b0-5f60d650a980), table `creators`
  (see schema.sql). Columns status/notes are for Philippe's follow-up; emailed = 1 once the email went out.
- Email: via the `sink-that-roll-mailer` Worker (folder /mailer), from creators@sink-that-roll.com to
  philbelan.kontrol@gmail.com, reply-to = the applicant. Its send_email binding is locked to that one
  recipient, and the Worker has no public URL.
- Offer: free game for a post, or paid collabs. No commission (sales are on Amazon only). US shipping only.
