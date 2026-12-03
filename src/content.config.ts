import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Drips page schema. A page is an ordered list of blocks from the design system
 * (see DESIGN_SYSTEM.md). The build fails if a page doesn't match, so a bad page never ships.
 */

const cta = z.object({
  label: z.string().min(2).max(60),
  href: z.string().default('#contact'),
});

const message = z.object({
  from: z.enum(['drips', 'customer']),
  text: z.string().min(1).max(220),
});

const heading = {
  eyebrow: z.string().max(40).optional(),
  title: z.string().min(3).max(90),
  /** Optional words shown after the title in brand blue, e.g. title "Tailored outreach for" + highlight "your industry." */
  highlight: z.string().max(60).optional(),
};

const hero = z.object({
  type: z.literal('hero'),
  ...heading,
  subhead: z.string().max(320),
  primaryCta: cta,
  secondaryCta: cta.optional(),
  /** Optional sample text conversation shown in a phone beside the copy. */
  conversation: z.array(message).min(2).max(4).optional(),
});

const useCaseTabs = z.object({
  type: z.literal('useCaseTabs'),
  ...heading,
  intro: z.string().max(320).optional(),
  items: z
    .array(
      z.object({
        label: z.string().min(2).max(24),
        title: z.string().min(3).max(80),
        body: z.string().max(360),
        bullets: z.array(z.string().max(90)).max(4).default([]),
        conversation: z.array(message).min(2).max(4).optional(),
        cta: cta.optional(),
      }),
    )
    .min(2)
    .max(6),
});

const cardGrid = z.object({
  type: z.literal('cardGrid'),
  ...heading,
  intro: z.string().max(320).optional(),
  cards: z
    .array(z.object({ title: z.string().max(70), body: z.string().max(260), cta: cta.optional() }))
    .min(2)
    .max(6),
});

const proofBand = z.object({
  type: z.literal('proofBand'),
  ...heading,
  body: z.string().max(360),
  stats: z.array(z.object({ value: z.string().max(12), label: z.string().max(60) })).max(4).default([]),
  cta: cta.optional(),
});

const complianceFaq = z.object({
  type: z.literal('complianceFaq'),
  ...heading,
  body: z.string().max(600),
  /** Short certification or regulation names shown as pills, e.g. "ISO 27001". */
  badges: z.array(z.string().max(24)).max(6).default([]),
  note: z.string().max(200).optional(),
  faqs: z.array(z.object({ q: z.string().max(160), a: z.string().max(700) })).max(8).default([]),
});

const contactCta = z.object({
  type: z.literal('contactCta'),
  ...heading,
  body: z.string().max(320).optional(),
  ctaLabel: z.string().max(60).default('Get in touch'),
  benefits: z.array(z.string().max(80)).max(4).optional(),
});

export const sectionSchema = z.discriminatedUnion('type', [hero, useCaseTabs, cardGrid, proofBand, complianceFaq, contactCta]);

const pages = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/pages' }),
  schema: z.object({
    /** URL path segment: "financial-services" → /financial-services */
    slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    seo: z.object({
      title: z.string().min(5).max(70),
      description: z.string().min(50).max(170),
    }),
    sections: z.array(sectionSchema).min(2),
  }),
});

export const collections = { pages };
