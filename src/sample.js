// The built-in "Try Sample" example: a ready-made Kasane Teto illustration
// with its hair mask, eye points and animation preset all prepared, so a
// first-time visitor can see the app working in one click — no painting or
// setup needed. The assets live in `public/sample/` and are served under
// the Vite base path.
//
// The mask PNG is grayscale (white = hair). App.jsx converts its luminance
// into the alpha channel of the app's alpha-based mask canvas when loading.
// Eye points are normalised fractions of width/height, origin top-left,
// y down — the same convention the Stage uses for its eye markers. They sit
// exactly on Teto's pupils in this artwork.

import { BUILTIN_TEMPLATES } from './templates'

const base = import.meta.env.BASE_URL

export const SAMPLE = {
  imageUrl: `${base}sample/teto.jpg`,
  maskUrl: `${base}sample/teto-mask.png`,
  imageName: 'teto.jpg (sample)',
  eyes: [
    { x: 0.393, y: 0.533 },
    { x: 0.606, y: 0.539 },
  ],
  templateName: 'Override — Teto',
}

/** The built-in template the sample applies, looked up by name. */
export function sampleTemplate() {
  return (
    BUILTIN_TEMPLATES.find((t) => t.name === SAMPLE.templateName) ??
    BUILTIN_TEMPLATES[0]
  )
}
