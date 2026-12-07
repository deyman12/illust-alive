import { useEffect, useRef, useState } from 'react'
import {
  BUILTIN_TEMPLATES,
  loadSavedTemplates,
  parseTemplate,
  persistSavedTemplates,
  templateFromState,
} from './templates'

// True at the lg breakpoint and up, where the panel is a fixed sidebar and
// every section stays expanded. Below lg the panel stacks under the stage
// and sections collapse into an accordion.
function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(min-width: 1024px)').matches,
  )
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const onChange = () => setIsDesktop(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return isDesktop
}

function Section({ title, children, defaultOpen = false }) {
  const isDesktop = useIsDesktop()
  const [open, setOpen] = useState(defaultOpen)
  const expanded = isDesktop || open
  return (
    <section className="border-b border-white/10 px-4 py-4">
      <h2 className="text-[11px] font-semibold tracking-widest text-slate-400 uppercase">
        <button
          type="button"
          className="flex min-h-10 w-full items-center justify-between text-left uppercase lg:min-h-0 lg:cursor-default"
          aria-expanded={expanded}
          onClick={() => setOpen((o) => !o)}
        >
          <span>{title}</span>
          <span aria-hidden="true" className="text-sm text-slate-500 lg:hidden">
            {open ? '▾' : '▸'}
          </span>
        </button>
      </h2>
      {expanded && <div className="mt-3 space-y-3">{children}</div>}
    </section>
  )
}

function Slider({ label, value, min, max, step, onChange, format, stepperStep, disabled = false }) {
  // Steppers nudge by about 1/20 of the range unless told otherwise.
  const nudgeStep = stepperStep ?? (max - min) / 20
  const nudge = (dir) => {
    const clamped = Math.min(max, Math.max(min, value + dir * nudgeStep))
    onChange(parseFloat(clamped.toFixed(6)))
  }
  const stepBtn =
    'flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-white/10 text-base leading-none text-slate-200 transition-colors hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-30 lg:h-7 lg:w-7'
  return (
    <div>
      <span className="mb-0.5 flex items-baseline justify-between text-sm text-slate-300">
        <span>{label}</span>
        <span className="font-mono text-xs text-slate-400">
          {format ? format(value) : value}
        </span>
      </span>
      <div className="flex items-center gap-1.5">
        <input
          type="range"
          className="min-w-0 flex-1"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          aria-label={label}
        />
        <button
          type="button"
          className={stepBtn}
          aria-label={`Decrease ${label}`}
          disabled={disabled || value <= min}
          onClick={() => nudge(-1)}
        >
          −
        </button>
        <button
          type="button"
          className={stepBtn}
          aria-label={`Increase ${label}`}
          disabled={disabled || value >= max}
          onClick={() => nudge(1)}
        >
          +
        </button>
      </div>
    </div>
  )
}

function Toggle({ label, checked, onChange }) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center justify-between text-sm text-slate-300 lg:min-h-0">
      <span>{label}</span>
      <input
        type="checkbox"
        className="h-5 w-5 accent-rose-500 lg:h-4 lg:w-4"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  )
}

const btnBase =
  'rounded-md px-3 py-2.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 lg:py-1.5'
const btnIdle = 'bg-white/10 text-slate-200 hover:bg-white/20'
const btnActive = 'bg-rose-500 text-white hover:bg-rose-400'

function TemplatesSection({ params, eyeRadius, blinkOn, templateName, onApplyTemplate }) {
  const [saveName, setSaveName] = useState('')
  const [saved, setSaved] = useState(() => loadSavedTemplates())
  const [pasteText, setPasteText] = useState('')
  const [loadError, setLoadError] = useState(null)
  const [copied, setCopied] = useState(false)
  const fileRef = useRef(null)

  const rememberSaved = (t) => {
    setSaved((list) => {
      const next = [...list.filter((x) => x.name !== t.name), t]
      persistSavedTemplates(next)
      return next
    })
  }

  const apply = (t) => {
    setLoadError(null)
    onApplyTemplate(t)
  }

  const handleDownload = () => {
    const t = templateFromState(saveName, { params, eyeRadius, blinkOn })
    const blob = new Blob([JSON.stringify(t, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    const slug =
      t.name.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() ||
      'template'
    a.href = url
    a.download = `${slug}.illust-alive.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
    rememberSaved(t)
  }

  const handleCopy = async () => {
    const t = templateFromState(saveName, { params, eyeRadius, blinkOn })
    try {
      await navigator.clipboard.writeText(JSON.stringify(t, null, 2))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
      rememberSaved(t)
    } catch {
      setLoadError(
        'Copy failed — the browser blocked clipboard access. Use Download JSON instead.',
      )
    }
  }

  const handleFile = async (file) => {
    if (!file) return
    const res = parseTemplate(await file.text())
    if (res.ok) apply(res.template)
    else setLoadError(res.error)
  }

  const handlePasteApply = () => {
    const res = parseTemplate(pasteText)
    if (res.ok) {
      apply(res.template)
      setPasteText('')
    } else {
      setLoadError(res.error)
    }
  }

  const deleteSaved = (name) => {
    setSaved((list) => {
      const next = list.filter((x) => x.name !== name)
      persistSavedTemplates(next)
      return next
    })
  }

  return (
    <Section title="5 · Templates">
      <p className="text-xs leading-relaxed text-slate-400">
        Active:{' '}
        <span className="font-semibold text-slate-200">
          {templateName ?? 'Custom'}
        </span>
        {templateName
          ? ''
          : ' — your own tweaks. Pick a template to reset everything at once.'}
      </p>

      <div className="space-y-2">
        {BUILTIN_TEMPLATES.map((t) => (
          <button
            key={t.name}
            className={`${btnBase} w-full ${templateName === t.name ? btnActive : btnIdle}`}
            onClick={() => apply(t)}
          >
            {t.name}
          </button>
        ))}
      </div>

      <div className="space-y-2 border-t border-white/10 pt-3">
        <label className="block">
          <span className="mb-1 block text-sm text-slate-300">
            Save current settings as a template
          </span>
          <input
            type="text"
            className="min-h-10 w-full rounded-md bg-white/10 px-2.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 lg:min-h-0"
            placeholder="Template name, e.g. Gentle Breeze"
            value={saveName}
            onChange={(e) => setSaveName(e.target.value)}
          />
        </label>
        <div className="flex gap-2">
          <button className={`${btnBase} flex-1 ${btnIdle}`} onClick={handleDownload}>
            ⬇ Download JSON
          </button>
          <button className={`${btnBase} flex-1 ${btnIdle}`} onClick={handleCopy}>
            {copied ? '✓ Copied!' : 'Copy JSON'}
          </button>
        </div>
      </div>

      {saved.length > 0 && (
        <div className="space-y-2 border-t border-white/10 pt-3">
          <p className="text-sm text-slate-300">Saved templates</p>
          {saved.map((t) => (
            <div key={t.name} className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate text-sm text-slate-300">
                {t.name}
              </span>
              <button
                className={`${btnBase} ${btnIdle}`}
                onClick={() => apply(t)}
              >
                Apply
              </button>
              <button
                className={`${btnBase} ${btnIdle}`}
                aria-label={`Delete template ${t.name}`}
                onClick={() => deleteSaved(t.name)}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-2 border-t border-white/10 pt-3">
        <p className="text-sm text-slate-300">Load a template</p>
        <button
          className={`${btnBase} w-full ${btnIdle}`}
          onClick={() => fileRef.current?.click()}
        >
          Load from file…
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => {
            handleFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        <textarea
          className="w-full rounded-md bg-white/10 px-2.5 py-2 font-mono text-xs text-slate-100 placeholder:font-sans placeholder:text-sm placeholder:text-slate-500"
          rows={4}
          placeholder="…or paste a template JSON here"
          value={pasteText}
          onChange={(e) => setPasteText(e.target.value)}
        />
        <button
          className={`${btnBase} w-full ${btnIdle}`}
          onClick={handlePasteApply}
          disabled={!pasteText.trim()}
        >
          Apply pasted JSON
        </button>
        {loadError && (
          <p role="alert" className="text-xs leading-relaxed text-red-300">
            {loadError}
          </p>
        )}
      </div>
    </Section>
  )
}

export default function Panel({
  hasImage,
  mode,
  setMode,
  brushSize,
  setBrushSize,
  showMask,
  setShowMask,
  onClearMask,
  eyeRadius,
  setEyeRadius,
  blinkOn,
  setBlinkOn,
  eyeCount,
  onClearEyes,
  params,
  setParams,
  playing,
  setPlaying,
  exportDuration,
  setExportDuration,
  exportFormat,
  setExportFormat,
  mp4Ok,
  recording,
  recordProgress,
  onRecord,
  downloadUrl,
  downloadExt,
  templateName,
  onApplyTemplate,
  onTrySample,
  sampleLoading,
}) {
  const set = (key) => (v) => setParams((p) => ({ ...p, [key]: v }))
  const disabled = !hasImage

  return (
    <div className="flex w-full shrink-0 flex-col border-t border-white/10 bg-[#10141d] lg:w-80 lg:overflow-y-auto lg:border-t-0 lg:border-l">
      {hasImage && (
        <div className="border-b border-white/10 px-4 py-3">
          <button
            type="button"
            className={`${btnBase} w-full ${btnIdle}`}
            onClick={onTrySample}
            disabled={sampleLoading}
          >
            {sampleLoading
              ? 'Loading sample…'
              : '▶ Try Sample — reset to the Teto example'}
          </button>
        </div>
      )}
      <Section title="1 · Hair mask" defaultOpen>
        <div className="flex gap-2">
          <button
            className={`${btnBase} flex-1 ${mode === 'brush' ? btnActive : btnIdle}`}
            onClick={() => setMode('brush')}
            disabled={disabled}
          >
            Brush
          </button>
          <button
            className={`${btnBase} flex-1 ${mode === 'erase' ? btnActive : btnIdle}`}
            onClick={() => setMode('erase')}
            disabled={disabled}
          >
            Eraser
          </button>
          <button
            className={`${btnBase} flex-1 ${mode === 'eyes' ? btnActive : btnIdle}`}
            onClick={() => setMode('eyes')}
            disabled={disabled}
          >
            Eyes
          </button>
        </div>
        {(mode === 'brush' || mode === 'erase') && (
          <Slider
            label="Brush size"
            value={brushSize}
            min={0.005}
            max={0.09}
            step={0.001}
            onChange={setBrushSize}
            format={(v) => `${Math.round(v * 1000) / 10}%`}
          />
        )}
        {mode === 'eyes' && (
          <p className="text-xs leading-relaxed text-slate-400">
            Click on each eye to place a marker, then drag the markers to
            fine-tune. If the character's eyes are closed in the artwork,
            skip this — blinking only applies where markers are placed.
          </p>
        )}
        <Toggle label="Show mask overlay" checked={showMask} onChange={setShowMask} />
        <button
          className={`${btnBase} w-full ${btnIdle}`}
          onClick={onClearMask}
          disabled={disabled}
        >
          Clear mask
        </button>
      </Section>

      <Section title="2 · Eyes & blink">
        <Slider
          label="Eye radius"
          value={eyeRadius}
          min={0.015}
          max={0.12}
          step={0.001}
          onChange={setEyeRadius}
          format={(v) => `${Math.round(v * 1000) / 10}%`}
        />
        <Toggle label="Blink" checked={blinkOn} onChange={setBlinkOn} />
        <p className="text-xs text-slate-500">
          {eyeCount === 0
            ? 'No eye markers placed yet.'
            : `${eyeCount} eye marker${eyeCount > 1 ? 's' : ''} placed.`}
        </p>
        <button
          className={`${btnBase} w-full ${btnIdle}`}
          onClick={onClearEyes}
          disabled={disabled || eyeCount === 0}
        >
          Clear eyes
        </button>
      </Section>

      <Section title="3 · Animation">
        <Slider
          label="Sway amount"
          value={params.swayAmount}
          min={0}
          max={0.06}
          step={0.001}
          onChange={set('swayAmount')}
          format={(v) => `${Math.round(v * 1000) / 10}%`}
        />
        <Slider
          label="Sway speed"
          value={params.swaySpeed}
          min={0.2}
          max={2.5}
          step={0.05}
          onChange={set('swaySpeed')}
          format={(v) => `${v.toFixed(2)}×`}
        />
        <Slider
          label="Gust amount"
          value={params.gustAmount}
          min={0}
          max={1}
          step={0.01}
          onChange={set('gustAmount')}
          format={(v) => `${Math.round(v * 100)}%`}
        />
        <Slider
          label="Breathing"
          value={params.breathAmount}
          min={0}
          max={2}
          step={0.05}
          onChange={set('breathAmount')}
          format={(v) => `${Math.round(v * 50)}%`}
        />
        <div>
          <div className="flex items-center gap-2">
            <button
              className={`${btnBase} flex-1 ${playing ? btnIdle : btnActive}`}
              onClick={() => setPlaying(!playing)}
              disabled={disabled}
              aria-pressed={!playing}
            >
              {playing ? '❚❚ Pause preview' : '▶ Play preview'}
            </button>
            <span
              aria-live="polite"
              className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wide ${
                playing
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'bg-amber-500/15 text-amber-300'
              }`}
            >
              {playing ? '● PLAYING' : '❚❚ PAUSED'}
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            {playing
              ? 'The preview is animating. Motion is subtle until a hair mask is painted — sway only moves the painted area, and breathing is deliberately gentle.'
              : 'The preview is frozen on a single frame — handy for checking mask edges and eye radius without movement.'}
          </p>
        </div>
      </Section>

      <Section title="4 · Export">
        <div className="flex gap-2">
          <button
            className={`${btnBase} flex-1 ${exportFormat === 'mp4' ? btnActive : btnIdle}`}
            onClick={() => setExportFormat('mp4')}
            disabled={disabled || recording || !mp4Ok}
            title={mp4Ok ? 'H.264 MP4 — plays anywhere' : 'This browser cannot encode H.264'}
          >
            MP4
          </button>
          <button
            className={`${btnBase} flex-1 ${exportFormat === 'webm' ? btnActive : btnIdle}`}
            onClick={() => setExportFormat('webm')}
            disabled={disabled || recording}
          >
            WebM
          </button>
        </div>
        {!mp4Ok && (
          <p className="text-xs leading-relaxed text-slate-500">
            MP4 is unavailable in this browser, so WebM is used instead.
          </p>
        )}
        <Slider
          label="Clip length"
          value={exportDuration}
          min={3}
          max={15}
          step={1}
          stepperStep={1}
          onChange={(v) => setExportDuration(Math.round(v))}
          format={(v) => `${v} seconds`}
          disabled={disabled || recording}
        />
        <button
          className={`${btnBase} w-full ${btnActive}`}
          onClick={onRecord}
          disabled={disabled || recording}
        >
          {recording
            ? exportFormat === 'mp4'
              ? `● Encoding MP4… ${Math.round(recordProgress * 100)}%`
              : `● Recording… ${Math.round(recordProgress * 100)}%`
            : 'Record clip'}
        </button>
        {recording && (
          <div className="h-1.5 overflow-hidden rounded bg-white/10">
            <div
              className="h-full bg-rose-500 transition-[width] duration-100"
              style={{ width: `${recordProgress * 100}%` }}
            />
          </div>
        )}
        {downloadUrl && !recording && (
          <a
            href={downloadUrl}
            download={`illust-alive.${downloadExt}`}
            className={`${btnBase} block w-full bg-emerald-600 text-center text-white hover:bg-emerald-500`}
          >
            ⬇ Download {downloadExt.toUpperCase()}
          </a>
        )}
        <p className="text-xs leading-relaxed text-slate-500">
          {exportFormat === 'mp4'
            ? 'MP4 (H.264) plays anywhere — WhatsApp, TikTok, Threads. It renders frame-by-frame, so it takes a few seconds after you press record.'
            : 'WebM captures the live preview, so keep this tab visible while it records.'}
        </p>
      </Section>

      <TemplatesSection
        params={params}
        eyeRadius={eyeRadius}
        blinkOn={blinkOn}
        templateName={templateName}
        onApplyTemplate={onApplyTemplate}
      />
    </div>
  )
}
