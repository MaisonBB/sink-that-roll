# Sink That Roll website

The website for **sink-that-roll.com**, the sushi strategy game for date night.

- `site/` is the website (Cloudflare Pages project **sink-that-roll**, build output `./site`, no build step)
  - `index.html`, `style.css`, `app.js`: the page, its look, and its behaviour (countdown, videos, gallery, form)
  - `assets/`: logo, photos, fonts; `assets/video/`: web-size reels (720p) with cover images
  - `privacy/`: privacy page (Meta Pixel, cookie choices, creator applications)
- `functions/api/creators.js` handles the creator sign-up form: saves to D1, then emails Philippe
- `mailer/` is the **sink-that-roll-mailer** Worker that sends those emails (Workers Builds, root `/mailer`)
- `wrangler.toml` holds the Pages settings and bindings (it is the source of truth for them)
- `schema.sql` is the D1 table for creator applications

Saving to the `main` branch publishes the site within about a minute.
