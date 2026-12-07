// Animation templates for illust-alive.
//
// A template is a small JSON object holding one value for every animation
// parameter. Shape (version 1):
//
//   {
//     "app": "illust-alive",
//     "version": 1,
//     "name": "My template",
//     "swayAmount": 0.042,   // 0 .. 0.06
//     "swaySpeed": 1.0,      // 0.2 .. 2.5
//     "gustAmount": 0.8,     // 0 .. 1
//     "breathAmount": 0.8,   // 0 .. 2
//     "blinkOn": true,
//     "eyeRadius": 0.05      // 0.015 .. 0.12
//   }
//
// The built-in presets are grounded in our two real productions. Their
// values were specified as fractions of each parameter's range and mapped
// onto the ranges below: sway amount as a fraction of its 0.06 maximum,
// breathing as a fraction of its 0..2 range, speed as the plain multiplier.

export const PARAM_LIMITS = {
  swayAmount: [0, 0.06],
  swaySpeed: [0.2, 2.5],
  gustAmount: [0, 1],
  breathAmount: [0, 2],
  eyeRadius: [0.015, 0.12],
}

export const DEFAULT_EYE_RADIUS = 0.05

export const BUILTIN_TEMPLATES = [
  {
    name: 'Override — Teto',
    // Lively: sway 0.7 of max, speed 1.0x, gust 0.8, breathing 0.4 of range.
    swayAmount: 0.042,
    swaySpeed: 1.0,
    gustAmount: 0.8,
    breathAmount: 0.8,
    blinkOn: true,
    eyeRadius: DEFAULT_EYE_RADIUS,
  },
  {
    name: 'Lucky Bon Bon — Pomme',
    // Gentle: sway 0.45 of max, speed 0.7x, gust 0.35, breathing 0.6 of range.
    swayAmount: 0.027,
    swaySpeed: 0.7,
    gustAmount: 0.35,
    breathAmount: 1.2,
    blinkOn: true,
    eyeRadius: DEFAULT_EYE_RADIUS,
  },
]

const clamp = (key, v) => {
  const [min, max] = PARAM_LIMITS[key]
  return Math.min(max, Math.max(min, v))
}

/** Build a template object from the app's current state. */
export function templateFromState(name, { params, eyeRadius, blinkOn }) {
  return {
    app: 'illust-alive',
    version: 1,
    name: name?.trim() || 'My template',
    swayAmount: params.swayAmount,
    swaySpeed: params.swaySpeed,
    gustAmount: params.gustAmount,
    breathAmount: params.breathAmount,
    blinkOn: !!blinkOn,
    eyeRadius,
  }
}

const REQUIRED_NUMBERS = ['swayAmount', 'swaySpeed', 'gustAmount', 'breathAmount']

/**
 * Parse and validate template JSON text.
 * Returns { ok: true, template } or { ok: false, error } with a friendly
 * message. Out-of-range numbers are clamped rather than rejected; the
 * animation parameters are required, eyeRadius and blinkOn fall back to
 * the defaults when absent.
 */
export function parseTemplate(text) {
  let obj
  try {
    obj = JSON.parse(text)
  } catch {
    return {
      ok: false,
      error: 'That text is not valid JSON — check that the whole template was pasted, including the { } braces.',
    }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return { ok: false, error: 'A template must be a JSON object starting with { and ending with }.' }
  }
  for (const key of REQUIRED_NUMBERS) {
    if (typeof obj[key] !== 'number' || Number.isNaN(obj[key])) {
      return { ok: false, error: `This template is missing a number for "${key}". Only illust-alive templates can be loaded here.` }
    }
  }
  if (obj.eyeRadius !== undefined && typeof obj.eyeRadius !== 'number') {
    return { ok: false, error: '"eyeRadius" must be a number.' }
  }
  const template = {
    name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : 'Imported template',
    swayAmount: clamp('swayAmount', obj.swayAmount),
    swaySpeed: clamp('swaySpeed', obj.swaySpeed),
    gustAmount: clamp('gustAmount', obj.gustAmount),
    breathAmount: clamp('breathAmount', obj.breathAmount),
    blinkOn: typeof obj.blinkOn === 'boolean' ? obj.blinkOn : true,
    eyeRadius:
      typeof obj.eyeRadius === 'number'
        ? clamp('eyeRadius', obj.eyeRadius)
        : DEFAULT_EYE_RADIUS,
  }
  return { ok: true, template }
}

// ---- saved templates (localStorage) ----

const STORAGE_KEY = 'illust-alive.templates.v1'

export function loadSavedTemplates() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const list = JSON.parse(raw)
    if (!Array.isArray(list)) return []
    // Re-validate everything that comes back out of storage.
    return list
      .map((item) => {
        const res = parseTemplate(JSON.stringify(item))
        return res.ok ? res.template : null
      })
      .filter(Boolean)
  } catch {
    return []
  }
}

export function persistSavedTemplates(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  } catch {
    /* storage full or blocked — the in-memory list still works */
  }
}
