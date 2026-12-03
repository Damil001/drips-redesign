# Drips design system

Every Drips page is built from the tokens and blocks below. You can see them all rendered at **/design-system**.

New pages are **content, not code**: a page is one JSON file in `src/content/pages/<slug>.json` that lists blocks in order. The schema in `src/content.config.ts` checks every page at build time, so a page that doesn't fit the system fails the build instead of shipping off-brand.

## Tokens

Defined in `src/styles/global.css`. Use the variables; never hard-code colours or fonts.

| Token | Value | Use |
|---|---|---|
| `--navy` | `#0b1b3a` | Text, dark sections |
| `--blue` | `#0f66f0` | Buttons, active states |
| `--blue-accent` | `#1672fd` | Highlighted words in titles |
| `--blue-light` | `#5c9eff` | Highlights on navy |
| `--blue-tint` | `#d6e5ff` | Tags, icon chips |
| `--soft` | `#f6f8fc` | Light section backgrounds |

- **Display font:** Funnel Display 600, for titles and stats.
- **Body font:** Plus Jakarta Sans 400/500/600/700.
- **Layout:** 1280px content width, 80px gutters (40px tablet, 20px mobile), breakpoints 1100 / 960 / 760px.
- **Shapes:** pill buttons and tabs, 24–32px card radius, the Drips drop icon, and ring outlines as decoration.

## Page file

```json
{
  "slug": "financial-services",
  "seo": { "title": "Drips | Financial Services & Banking", "description": "50 to 170 characters." },
  "sections": [ { "type": "hero", ... }, { "type": "useCaseTabs", ... }, { "type": "contactCta", ... } ]
}
```

- `slug` becomes the URL (`/financial-services`). Lowercase words joined by hyphens. Don't use `design-system`.
- A page starts with `hero` and ends with `contactCta`. In between, use the blocks that fit the content, in the order the doc gives.

### Shared fields

Most blocks take `eyebrow` (short section label, max 40 characters), `title` (max 90) and an optional `highlight` (max 60): words shown after the title in brand blue. Split a headline so the second, punchier half is the highlight:
`"title": "Every Account Has a Next Step.", "highlight": "Drips Starts It."`

A **CTA** is `{ "label": "See a Demo", "href": "#contact" }`. Use `#contact` for demo, contact and talk-to-us CTAs. Use `#` when the doc names a link but gives no URL.

A **conversation** is 2 to 4 messages: `{ "from": "drips" | "customer", "text": "…" }`. Drips sends the first message.

## Blocks

| `type` | Use it for | Fields |
|---|---|---|
| `hero` | Page title, the main promise and primary CTA | `eyebrow`, `title`, `highlight`, `subhead` (max 320), `primaryCta`, `secondaryCta`?, `conversation`? (shows a phone beside the copy) |
| `useCaseTabs` | Several use cases or stages, each with detail: the doc's "cards" with bullets and sample messages | `eyebrow`, `title`, `highlight`, `intro`?, `items` (2–6): `label` (tab name, max 24), `title`, `body` (max 360), `bullets` (max 4), `conversation`?, `cta`? |
| `cardGrid` | Short benefits or features without sample messages | `eyebrow`, `title`, `highlight`, `intro`?, `cards` (2–6): `title`, `body` (max 260), `cta`? |
| `proofBand` | Proof, results, outcomes | `eyebrow`, `title`, `highlight`, `body`, `stats`? (max 4: `value`, `label`), `cta`? |
| `complianceFaq` | Compliance, security, certifications, and the FAQs | `eyebrow`, `title`, `highlight`, `body` (max 600), `badges` (certification names like "ISO 27001"), `note`?, `faqs` (`q`, `a`) |
| `contactCta` | The closing call to action with the contact form | `eyebrow`, `title`, `highlight`, `body`?, `ctaLabel` |

## Turning a content doc into a page

1. Use the doc's **SEO metadata** for `seo.title` and `seo.description`.
2. Map each doc section to the block whose "use it for" matches. Card lists with bullets and example messages → `useCaseTabs`. Proof or results → `proofBand`. Compliance plus FAQs → `complianceFaq`. Final CTA → `contactCta`.
3. **Keep the copy exactly as written.** Fix only obvious typos and broken sentences (a sentence cut off mid-word, a duplicated phrase). Don't rewrite, shorten or add marketing copy.
4. **Leave out notes to the team.** Docs contain instructions like "Align section to where Higher Education page lands", "leave off actual stats" or "do not publish". They are not page copy. Follow them where the system allows (for example, no `stats` when told to leave them off) and leave them out of the page.
5. Example conversations in the doc are written as `“message” -> “reply” -> “message”`. Split them into messages, alternating `drips` and `customer`, and remove the wrapping quotes.
6. Never invent numbers, stats, customer names or certifications that aren't in the doc.
7. If text is longer than a field allows, put the overflow in the next sensible field (title → highlight, body → intro). Only shorten as a last resort, and say so in your summary.
8. Run `npm run build`. Schema errors name the field that's wrong.
