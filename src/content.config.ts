import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

function dateToString(value: unknown): unknown {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const year = value.getUTCFullYear();
    const month = String(value.getUTCMonth() + 1).padStart(2, "0");
    const day = String(value.getUTCDate()).padStart(2, "0");
    if (
      value.getUTCHours() === 0 &&
      value.getUTCMinutes() === 0 &&
      value.getUTCSeconds() === 0 &&
      value.getUTCMilliseconds() === 0
    ) {
      return `${year}-${month}-${day}`;
    }
    return value.toISOString();
  }
  return value;
}

const dateValue = z.preprocess(dateToString, z.string());

const news = defineCollection({
  loader: glob({ base: "./content/news", pattern: "**/*.md" }),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    type: z.enum(["weekly", "flash", "guide"]),
    draft: z.boolean().optional().default(false),
    date: dateValue,
    updated: dateValue.optional(),
    summary: z.string(),
    week_start: dateValue.optional(),
    week_end: dateValue.optional(),
    highlights: z.array(z.string()).optional(),
    tags: z.array(z.string()).optional(),
    sources: z
      .array(
        z.object({
          name: z.string(),
          url: z.string(),
          date: dateValue.optional(),
        }),
      )
      .optional(),
  }),
});

export const collections = { news };
