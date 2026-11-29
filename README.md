# Drips homepage — Astro build

Astro build of the Drips homepage redesign (Figma: Redesigns → "Homepage — Redesign", node 2186:2).

## Run

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # static output in dist/
```

## Structure

```
src/
  pages/index.astro        page composition (one component per Figma section)
  layouts/Base.astro       <head>, SEO meta, global CSS, motion script
  components/              Nav, Hero, Proof, Industries, Results, WhyDrips,
                           Resources, Faq, Contact, Footer, Button
  data/industries.ts       industry tab content
  scripts/motion.ts        scroll reveal, ring pulse, number count-up
  styles/global.css        design tokens (colours, fonts, spacing) + shared UI
public/assets/             every image/SVG exported from the Figma file
```

Section order and names match the Figma frames (01 Hero … 09 Footer), so a request like
"change the Results headline" maps to one file.

## Interactions

- Hero: entrance animation from the Figma motion timeline (played once), looping play-button halo.
  Set `videoEmbedUrl` in `Hero.astro` to a Vimeo/YouTube embed URL and the play button loads it in place.
- Proof + Results: counters run up from 0 when scrolled into view.
- Industries: accessible tabs (arrow keys work).
- Why Drips: hover lifts the photo/phone; chat bubbles type in when the card enters.
- FAQ: single-open accordion.
- Contact: client-side validation and a thank-you state. **Not wired to a backend yet**:
  hook the submit handler in `Contact.astro` to HubSpot (or another form endpoint) before launch.
- Nav: fixed, blurred, collapses into a menu under 960px.

## To confirm with Drips before launch

- Industry tabs 2–5 (Providers, Insurance, Finance, Higher ed): copy and photos are placeholders;
  only "Healthcare payers" was designed.
- FAQ answers 2–4 are placeholders; answer 1 is from the design.
- All "Learn more" / "Read article" links point to `#`.
