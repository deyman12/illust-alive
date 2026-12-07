import { useEffect, useState } from 'react'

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

function Slider({ label, value, min, max, step, onChange, format }) {
  return (
    <label className="block">
      <span className="mb-1 flex items-baseline justify-between text-sm text-slate-300">
        <span>{label}</span>
        <span className="font-mono text-xs text-slate-400">
          {format ? format(value) : value}
        </span>
      </span>
      <input
        type="range"
        className="w-full"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </label>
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
}) {
  const set = (key) => (v) => setParams((p) => ({ ...p, [key]: v }))
  const disabled = !hasImage

  return (
    <div className="flex w-full shrink-0 flex-col border-t border-white/10 bg-[#10141d] lg:w-80 lg:overflow-y-auto lg:border-t-0 lg:border-l">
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
        <button
          className={`${btnBase} w-full ${playing ? btnIdle : btnActive}`}
          onClick={() => setPlaying(!playing)}
          disabled={disabled}
        >
          {playing ? '❚❚ Pause preview' : '▶ Play preview'}
        </button>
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
        <label className="block">
          <span className="mb-1 block text-sm text-slate-300">Clip length</span>
          <select
            className="min-h-10 w-full rounded-md bg-white/10 px-2 py-2.5 text-sm text-slate-200 lg:min-h-0 lg:py-1.5"
            value={exportDuration}
            onChange={(e) => setExportDuration(parseInt(e.target.value, 10))}
            disabled={disabled || recording}
          >
            {[3, 5, 8, 10, 15].map((s) => (
              <option key={s} value={s} className="bg-slate-900">
                {s} seconds
              </option>
            ))}
          </select>
        </label>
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
    </div>
  )
}
