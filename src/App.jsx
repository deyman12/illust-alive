import { useEffect, useRef, useState } from 'react'
import Stage from './Stage'
import Panel from './Panel'
import Footer from './Footer'
import GuidePage from './GuidePage'
import { AliveRenderer, computeMaskBBox } from './gl/renderer'
import { encodeMp4, mp4Supported } from './exportMp4'
import { SAMPLE, sampleTemplate } from './sample'

const MAX_SIDE = 2048 // must match the renderer's cap

// Hash routing: '#/guide' is the guide page, everything else is the studio.
// Hash-based so it works on GitHub Pages and the back button behaves.
function routeFromHash() {
  return window.location.hash.startsWith('#/guide') ? 'guide' : 'studio'
}

export default function App() {
  const [route, setRoute] = useState(routeFromHash)
  const [templateName, setTemplateName] = useState(null) // null = Custom
  const [image, setImage] = useState(null) // { el, width, height, name } — width/height are working-res px
  const [mode, setMode] = useState('brush')
  const [brushSize, setBrushSize] = useState(0.03)
  const [showMask, setShowMask] = useState(true)
  const [maskVersion, setMaskVersion] = useState(0)
  const [eyes, setEyes] = useState([]) // [{ x, y }] normalised, y down
  const [eyeRadius, setEyeRadius] = useState(0.05) // fraction of image height
  const [blinkOn, setBlinkOn] = useState(true)
  const [params, setParams] = useState({
    swayAmount: 0.02,
    swaySpeed: 1,
    gustAmount: 0.7,
    breathAmount: 1,
  })
  const [playing, setPlaying] = useState(true)
  const [exportDuration, setExportDuration] = useState(5)
  const [exportFormat, setExportFormat] = useState('mp4')
  const [mp4Ok, setMp4Ok] = useState(false)
  const [recording, setRecording] = useState(false)
  const [recordProgress, setRecordProgress] = useState(0)
  const [downloadUrl, setDownloadUrl] = useState(null)
  const [downloadExt, setDownloadExt] = useState('mp4')
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [sampleLoading, setSampleLoading] = useState(false)
  const [dragOver, setDragOver] = useState(false)

  const glCanvasRef = useRef(null)
  const rendererRef = useRef(null)
  const maskCanvasRef = useRef(null)
  // A decoded grayscale mask image waiting to be drawn into the fresh mask
  // canvas the next time an image is set up (used by Try Sample).
  const pendingMaskRef = useRef(null)
  const maskBBoxRef = useRef(null)
  const clockRef = useRef(0)
  const fileInputRef = useRef(null)
  // True while the MP4 encoder owns the canvas; the live loop skips
  // rendering then so the two never fight over the same frame.
  const exportingRef = useRef(false)

  // Detect H.264 WebCodecs support once; without it the UI offers WebM.
  useEffect(() => {
    let cancelled = false
    mp4Supported().then((ok) => {
      if (cancelled) return
      setMp4Ok(ok)
      if (!ok) setExportFormat('webm')
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const onHash = () => setRoute(routeFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  // Scroll the guide back to the top each time it is opened. On desktop the
  // guide has its own scroll container; on mobile the page itself scrolls.
  const guideScrollRef = useRef(null)
  useEffect(() => {
    if (route === 'guide') {
      if (guideScrollRef.current) guideScrollRef.current.scrollTop = 0
      window.scrollTo(0, 0)
    }
  }, [route])

  // Mirror of everything the render loop needs, so the loop never restarts.
  const liveRef = useRef({})
  liveRef.current = { params, eyes, eyeRadius, blinkOn, playing, route }

  // ---- render loop ----
  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const tick = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      const live = liveRef.current
      // While the guide is open the studio is hidden: freeze the clock and
      // skip rendering entirely (the canvas keeps its last frame).
      if (!exportingRef.current && live.route !== 'guide') {
        if (live.playing) clockRef.current += dt
        rendererRef.current?.render(
          {
            ...live.params,
            blinkOn: live.blinkOn,
            eyeRadius: live.eyeRadius,
            // Stage stores eyes y-down; the shader works y-up.
            eyes: live.eyes.map((e) => ({ x: e.x, y: 1 - e.y })),
          },
          clockRef.current,
        )
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  // ---- image loading ----
  // Shared by file uploads and Try Sample: adopts a decoded image as the
  // current work and resets the per-image state.
  const setupImage = (img, name) => {
    const scale = Math.min(
      1,
      MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight),
    )
    setImage({
      el: img,
      width: Math.round(img.naturalWidth * scale),
      height: Math.round(img.naturalHeight * scale),
      name,
    })
    setEyes([])
    setDownloadUrl(null)
    setError(null)
    setNotice(null)
    clockRef.current = 0
  }

  const loadFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return
    pendingMaskRef.current = null
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => setupImage(img, file.name)
    img.onerror = () => setError('That image could not be loaded.')
    img.src = url
  }

  const decodeBlob = (blob) =>
    new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob)
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = reject
      img.src = url
    })

  // ---- Try Sample ----
  // One click loads the prepared Teto example end to end: image, painted
  // hair mask, eye points and the Override preset, already playing.
  const loadSample = async () => {
    if (sampleLoading) return
    setSampleLoading(true)
    setError(null)
    try {
      const [imgRes, maskRes] = await Promise.all([
        fetch(SAMPLE.imageUrl),
        fetch(SAMPLE.maskUrl),
      ])
      if (!imgRes.ok || !maskRes.ok) throw new Error('sample fetch failed')
      const [imgBlob, maskBlob] = await Promise.all([
        imgRes.blob(),
        maskRes.blob(),
      ])
      const [img, maskImg] = await Promise.all([
        decodeBlob(imgBlob),
        decodeBlob(maskBlob),
      ])
      // The image effect below draws this into the fresh mask canvas.
      pendingMaskRef.current = maskImg
      setupImage(img, SAMPLE.imageName)
      setEyes(SAMPLE.eyes.map((e) => ({ ...e })))
      setShowMask(true)
      const t = sampleTemplate()
      if (t) applyTemplate(t)
      setPlaying(true)
      setNotice(
        'Sample loaded — Teto with the Override preset. Paint, tweak, or press Export.',
      )
    } catch {
      pendingMaskRef.current = null
      setError(
        'The sample could not be loaded — check your connection and try again.',
      )
    } finally {
      setSampleLoading(false)
    }
  }

  // Set up the renderer + a fresh mask whenever a new image arrives.
  useEffect(() => {
    if (!image || !glCanvasRef.current) return
    try {
      if (!rendererRef.current) {
        rendererRef.current = new AliveRenderer(glCanvasRef.current)
      }
      rendererRef.current.setImage(image.el)
    } catch (err) {
      setError(err.message)
      return
    }
    const mc = document.createElement('canvas')
    mc.width = image.width
    mc.height = image.height
    // Left fully transparent: in the mask, alpha *is* the paint strength.
    maskCanvasRef.current = mc
    maskBBoxRef.current = null
    rendererRef.current.setMask(null, null)
    // Try Sample leaves a decoded grayscale mask image behind: convert its
    // luminance into alpha (white paint at full strength) and upload it, so
    // the overlay tint and the renderer's mask texture both see it.
    const pendingMask = pendingMaskRef.current
    pendingMaskRef.current = null
    if (pendingMask) {
      const tmp = document.createElement('canvas')
      tmp.width = mc.width
      tmp.height = mc.height
      const tctx = tmp.getContext('2d', { willReadFrequently: true })
      tctx.drawImage(pendingMask, 0, 0, mc.width, mc.height)
      const frame = tctx.getImageData(0, 0, mc.width, mc.height)
      const px = frame.data
      for (let i = 0; i < px.length; i += 4) {
        const lum = px[i] // grayscale source: r == g == b
        px[i] = 255
        px[i + 1] = 255
        px[i + 2] = 255
        px[i + 3] = lum
      }
      mc.getContext('2d').putImageData(frame, 0, 0)
      maskBBoxRef.current = computeMaskBBox(mc)
      rendererRef.current.setMask(mc, maskBBoxRef.current)
    }
    setMaskVersion((v) => v + 1)
  }, [image])

  // ---- mask plumbing ----
  const uploadMask = (final) => {
    const renderer = rendererRef.current
    const mask = maskCanvasRef.current
    if (!renderer || !mask) return
    if (final) maskBBoxRef.current = computeMaskBBox(mask)
    renderer.setMask(mask, maskBBoxRef.current)
    setMaskVersion((v) => v + 1)
  }

  const clearMask = () => {
    const mask = maskCanvasRef.current
    if (!mask) return
    const mctx = mask.getContext('2d')
    mctx.clearRect(0, 0, mask.width, mask.height)
    maskBBoxRef.current = null
    rendererRef.current?.setMask(null, null)
    setMaskVersion((v) => v + 1)
  }

  // ---- templates ----
  // Applying a template sets every animation value at once and remembers
  // its name; any manual tweak afterwards marks the state as Custom.
  const applyTemplate = (t) => {
    setParams({
      swayAmount: t.swayAmount,
      swaySpeed: t.swaySpeed,
      gustAmount: t.gustAmount,
      breathAmount: t.breathAmount,
    })
    setEyeRadius(t.eyeRadius)
    setBlinkOn(t.blinkOn)
    setTemplateName(t.name)
  }
  const markCustom = () => setTemplateName(null)
  const handleSetParams = (updater) => {
    markCustom()
    setParams(updater)
  }
  const handleSetEyeRadius = (v) => {
    markCustom()
    setEyeRadius(v)
  }
  const handleSetBlinkOn = (v) => {
    markCustom()
    setBlinkOn(v)
  }

  // ---- export: MP4 (WebCodecs, deterministic frame-stepped encode) ----
  // Returns true on success; on failure the caller falls back to WebM.
  const recordMp4 = async () => {
    const canvas = glCanvasRef.current
    const renderer = rendererRef.current
    if (!canvas || !renderer || !image || recording) return false
    if (downloadUrl) URL.revokeObjectURL(downloadUrl)
    setDownloadUrl(null)
    setRecording(true)
    setRecordProgress(0)
    const wasPlaying = playing
    setPlaying(false)
    exportingRef.current = true
    try {
      const live = liveRef.current
      const params = {
        ...live.params,
        blinkOn: live.blinkOn,
        eyeRadius: live.eyeRadius,
        eyes: live.eyes.map((e) => ({ x: e.x, y: 1 - e.y })),
      }
      const blob = await encodeMp4({
        canvas,
        width: image.width,
        height: image.height,
        durationSec: exportDuration,
        renderFrame: (t) => {
          clockRef.current = t
          renderer.render(params, t)
        },
        onProgress: setRecordProgress,
      })
      setDownloadUrl(URL.createObjectURL(blob))
      setDownloadExt('mp4')
      return true
    } catch (err) {
      console.error('MP4 export failed, falling back to WebM:', err)
      return false
    } finally {
      exportingRef.current = false
      setRecording(false)
      setRecordProgress(0)
      setPlaying(wasPlaying)
    }
  }

  // ---- export: WebM (real-time MediaRecorder capture of the live preview) ----
  const recordWebm = () => {
    const canvas = glCanvasRef.current
    if (!canvas || recording) return
    const mime = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ].find((m) => window.MediaRecorder?.isTypeSupported(m))
    if (!mime) {
      setError('MediaRecorder is not supported in this browser.')
      return
    }
    if (downloadUrl) URL.revokeObjectURL(downloadUrl)
    setDownloadUrl(null)
    setPlaying(true)
    const stream = canvas.captureStream(30)
    const rec = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: 8_000_000,
    })
    const chunks = []
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data)
    }
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' })
      setDownloadUrl(URL.createObjectURL(blob))
      setDownloadExt('webm')
      setRecording(false)
      setRecordProgress(0)
    }
    setRecording(true)
    setRecordProgress(0)
    const started = performance.now()
    const iv = setInterval(() => {
      setRecordProgress(
        Math.min(1, (performance.now() - started) / (exportDuration * 1000)),
      )
    }, 100)
    rec.start(200)
    setTimeout(() => {
      clearInterval(iv)
      if (rec.state !== 'inactive') rec.stop()
    }, exportDuration * 1000)
  }

  const handleRecord = async () => {
    if (exportFormat === 'mp4' && mp4Ok) {
      const ok = await recordMp4()
      if (!ok) {
        setError('MP4 encoding failed in this browser — exported as WebM instead.')
        recordWebm()
      }
    } else {
      recordWebm()
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      {/* Shell: header + studio/guide. On desktop it is exactly one
          viewport tall so the studio keeps its previous height behaviour
          (panel scrolls internally, stage is centred); on mobile it is
          natural height and the page itself scrolls. The footer lives
          outside the shell, in normal document flow after it. */}
      <div className="flex flex-col lg:h-dvh">
      <header className="flex items-center gap-3 border-b border-white/10 bg-[#10141d] px-3 py-2.5 sm:gap-4 sm:px-4">
        <div className="flex items-baseline gap-3">
          <h1 className="text-lg font-bold tracking-tight whitespace-nowrap">
            illust<span className="text-rose-500">-alive</span>
          </h1>
          <p className="hidden text-xs text-slate-400 sm:block">
            Turn a still illustration into a living 2.5D animation — entirely
            in your browser.
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {image && (
            <span className="hidden max-w-56 truncate text-xs text-slate-500 md:block">
              {image.name} · {image.width}×{image.height}
            </span>
          )}
          {route === 'guide' ? (
            <a
              href="#/"
              className="rounded-md bg-white/10 px-3 py-2 text-sm font-medium whitespace-nowrap text-slate-100 transition-colors hover:bg-white/20 lg:py-1.5"
            >
              Studio
            </a>
          ) : (
            <a
              href="#/guide"
              className="rounded-md bg-white/10 px-3 py-2 text-sm font-medium whitespace-nowrap text-slate-100 transition-colors hover:bg-white/20 lg:py-1.5"
            >
              Guide
            </a>
          )}
          <button
            className="rounded-md bg-rose-500 px-3 py-2 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-rose-400 lg:py-1.5"
            onClick={() => fileInputRef.current?.click()}
          >
            {image ? 'Open another image' : 'Open image'}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              loadFile(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </div>
      </header>

      {error && (
        <div className="bg-red-950 px-4 py-2 text-sm text-red-200">
          {error}
          <button className="ml-3 underline" onClick={() => setError(null)}>
            dismiss
          </button>
        </div>
      )}

      {notice && (
        <div className="bg-emerald-950 px-4 py-2 text-sm text-emerald-200">
          {notice}
          <button className="ml-3 underline" onClick={() => setNotice(null)}>
            dismiss
          </button>
        </div>
      )}

      <div
        className={`min-h-0 flex-1 flex-col lg:flex-row lg:overflow-hidden ${
          route === 'guide' ? 'hidden' : 'flex'
        }`}
      >
        <main
          className={`relative flex items-start justify-center p-3 transition-colors sm:p-4 lg:flex-1 lg:items-center lg:overflow-hidden ${
            dragOver ? 'bg-rose-500/10' : ''
          }`}
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragOver(false)
            loadFile(e.dataTransfer.files?.[0])
          }}
        >
          {image ? (
            <Stage
              image={image}
              glCanvasRef={glCanvasRef}
              maskCanvasRef={maskCanvasRef}
              maskVersion={maskVersion}
              mode={mode}
              brushSize={brushSize}
              showMask={showMask}
              eyes={eyes}
              eyeRadius={eyeRadius}
              onEyesChange={setEyes}
              onMaskStroke={() => uploadMask(false)}
              onMaskStrokeEnd={() => uploadMask(true)}
            />
          ) : (
            <div className="flex w-full max-w-xl flex-col items-center gap-4">
              <button
                className="flex min-h-72 w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-white/20 px-4 text-center text-slate-400 transition-colors hover:border-rose-400 hover:text-slate-200 lg:min-h-80"
                onClick={() => fileInputRef.current?.click()}
              >
                <span className="text-4xl">🖼️</span>
                <span className="text-base font-medium">
                  Drop an illustration here, or click to choose one
                </span>
                <span className="text-xs text-slate-500">
                  Your image never leaves this device — all processing is local.
                </span>
              </button>
              <div className="flex w-full items-center gap-3 text-xs text-slate-500">
                <span className="h-px flex-1 bg-white/10" />
                or
                <span className="h-px flex-1 bg-white/10" />
              </div>
              <button
                className="w-full rounded-xl bg-rose-500 px-4 py-3.5 text-base font-semibold text-white shadow-lg shadow-rose-500/20 transition-colors hover:bg-rose-400 disabled:cursor-wait disabled:opacity-60"
                onClick={loadSample}
                disabled={sampleLoading}
              >
                {sampleLoading
                  ? 'Loading sample…'
                  : '▶ Try Sample — Teto, ready to animate'}
              </button>
              <p className="-mt-2 text-center text-xs text-slate-500">
                Loads a ready-made example: hair mask painted, eye points
                placed, and the Override preset applied — already moving.
              </p>
            </div>
          )}
        </main>

        <Panel
          hasImage={!!image}
          mode={mode}
          setMode={setMode}
          brushSize={brushSize}
          setBrushSize={setBrushSize}
          showMask={showMask}
          setShowMask={setShowMask}
          onClearMask={clearMask}
          eyeRadius={eyeRadius}
          setEyeRadius={handleSetEyeRadius}
          blinkOn={blinkOn}
          setBlinkOn={handleSetBlinkOn}
          eyeCount={eyes.length}
          onClearEyes={() => setEyes([])}
          params={params}
          setParams={handleSetParams}
          playing={playing}
          setPlaying={setPlaying}
          exportDuration={exportDuration}
          setExportDuration={setExportDuration}
          exportFormat={exportFormat}
          setExportFormat={setExportFormat}
          mp4Ok={mp4Ok}
          recording={recording}
          recordProgress={recordProgress}
          onRecord={handleRecord}
          downloadUrl={downloadUrl}
          downloadExt={downloadExt}
          templateName={templateName}
          onApplyTemplate={applyTemplate}
          onTrySample={loadSample}
          sampleLoading={sampleLoading}
        />
      </div>

      {route === 'guide' && (
        <div ref={guideScrollRef} className="min-h-0 flex-1 lg:overflow-y-auto">
          <GuidePage />
        </div>
      )}
      </div>

      <Footer />
    </div>
  )
}
