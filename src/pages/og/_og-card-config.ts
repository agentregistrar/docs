/**
 * Shared visual config for build-time OG cards.
 *
 * Obsidian palette: #090a0c background, #f4f6f8 title, #a0aab6 description,
 * subtle border, monospace typography.
 *
 * Leading underscore tells Astro to skip routing for this file.
 */

import type { OGImageOptions } from "astro-og-canvas";

export const ogCardConfig = {
  bgGradient: [[9, 10, 12]],
  border: { color: [35, 39, 46], width: 1, side: "inline-start" },
  padding: 72,
  fonts: [
    "./public/fonts/IBMPlexMono-Regular.ttf",
    "./public/fonts/IBMPlexMono-SemiBold.ttf",
  ],
  font: {
    title: {
      color: [244, 246, 248],
      size: 52,
      weight: "SemiBold",
      families: ["IBM Plex Mono"],
      lineHeight: 1.2,
    },
    description: {
      color: [160, 170, 182],
      size: 24,
      weight: "Normal",
      families: ["IBM Plex Mono"],
      lineHeight: 1.4,
    },
  },
  format: "PNG",
} satisfies Partial<OGImageOptions>;
