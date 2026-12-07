import { useEffect, useRef } from 'react'

/**
 * The editor stage: a stack of three layers fitted to the image's aspect.
 *   bottom  — WebGL canvas (the animated result, owned by App's renderer)
 *   middle  — 2D overlay canvas (mask tint + eye radius guides; also the
 *             pointer surface for painting and eye placement)
 *   top     — draggable eye marker handles (DOM divs)
 *
 * All coordinates stored outside are normalised (0..1, y down) so they
 * survive display resizing; painting works in image pixels.
 */
export default function Stage({
  image, // { width, height } in image pixels, or null
  glCanvasRef,
  maskCanvasRef,
  maskVersion,
  mode, // 'brush' | 'erase' | 'eyes'
  brushSize, // fraction of image width
  showMask,
  eyes, // [{ x, y }] normalised, y down
  eyeRadius, // fraction of image height
  onEyesChange,
  onMaskStroke,
  onMaskStrokeEnd,
}) {
  const overlayRef = useRef(null)
  const drawingRef = useRef(false)
  const lastPointRef = useRef(null)
  const lastUploadRef = useRef(0)
  const eyeSlotRef = useRef(0)
  const dragEyeRef = useRef(-1)

  const W = image?.width ?? 0
  const H = image?.height ?? 0

  // ---- overlay redraw: mask tint + eye guides ----
  useEffect(() => {
    const overlay = overlayRef.current
    const mask = maskCanvasRef.current
    if (!overlay || !image) return
    if (overlay.width !== W) overlay.width = W
    if (overlay.height !== H) overlay.height = H
    const ctx = overlay.getContext('2d')
    ctx.clearRect(0, 0, W, H)

    if (showMask && mask) {
      ctx.drawImage(mask, 0, 0)
      ctx.globalCompositeOperation = 'source-in'
      ctx.fillStyle = 'rgba(244, 63, 94, 0.55)'
      ctx.fillRect(0, 0, W, H)
      ctx.globalCompositeOperation = 'source-over'
    }

    // Eye radius guides
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)'
    ctx.fillStyle = 'rgba(56, 189, 248, 0.9)'
    ctx.lineWidth = Math.max(2, W / 600)
    for (const eye of eyes) {
      const cx = eye.x * W
      const cy = eye.y * H
      ctx.beginPath()
      ctx.arc(cx, cy, eyeRadius * H, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(cx, cy, Math.max(3, W / 400), 0, Math.PI * 2)
      ctx.fill()
    }
  }, [image, W, H, maskVersion, showMask, eyes, eyeRadius, maskCanvasRef])

  if (!image) return null

  const posFromEvent = (e) => {
    const rect = overlayRef.current.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
      nx: (e.clientX - rect.left) / rect.width,
      ny: (e.clientY - rect.top) / rect.height,
    }
  }

  const stamp = (x, y) => {
    const mask = maskCanvasRef.current
    if (!mask) return
    const ctx = mask.getContext('2d')
    const r = Math.max(2, brushSize * W)
    // The mask is alpha-based: transparent = unpainted, white paint adds
    // alpha, and the eraser removes it with destination-out.
    const erase = mode === 'erase'
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.7, 'rgba(255,255,255,0.55)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.globalCompositeOperation = erase ? 'destination-out' : 'source-over'
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalCompositeOperation = 'source-over'
  }

  const notifyStroke = (final) => {
    if (final) {
      onMaskStrokeEnd()
      return
    }
    const now = performance.now()
    if (now - lastUploadRef.current > 150) {
      lastUploadRef.current = now
      onMaskStroke()
    }
  }

  const handlePointerDown = (e) => {
    if (e.button !== 0) return
    const p = posFromEvent(e)
    if (mode === 'eyes') {
      const slot = eyeSlotRef.current % 2
      eyeSlotRef.current += 1
      const next = [...eyes]
      next[slot] = { x: p.nx, y: p.ny }
      onEyesChange(next.slice(0, 2))
      return
    }
    drawingRef.current = true
    lastPointRef.current = p
    overlayRef.current.setPointerCapture(e.pointerId)
    stamp(p.x, p.y)
    notifyStroke(false)
  }

  const handlePointerMove = (e) => {
    // Eye marker dragging is handled on the marker itself.
    if (!drawingRef.current) return
    const p = posFromEvent(e)
    const last = lastPointRef.current
    const r = Math.max(2, brushSize * W)
    const dist = Math.hypot(p.x - last.x, p.y - last.y)
    const steps = Math.max(1, Math.floor(dist / (r * 0.35)))
    for (let i = 1; i <= steps; i++) {
      stamp(last.x + ((p.x - last.x) * i) / steps, last.y + ((p.y - last.y) * i) / steps)
    }
    lastPointRef.current = p
    notifyStroke(false)
  }

  const handlePointerUp = (e) => {
    if (!drawingRef.current) return
    drawingRef.current = false
    try {
      overlayRef.current.releasePointerCapture(e.pointerId)
    } catch {
      /* already released */
    }
    notifyStroke(true)
  }

  const startEyeDrag = (e, idx) => {
    e.stopPropagation()
    e.preventDefault()
    dragEyeRef.current = idx
    const move = (ev) => {
      const rect = overlayRef.current.getBoundingClientRect()
      const nx = Math.min(1, Math.max(0, (ev.clientX - rect.left) / rect.width))
      const ny = Math.min(1, Math.max(0, (ev.clientY - rect.top) / rect.height))
      const next = [...eyes]
      next[idx] = { x: nx, y: ny }
      onEyesChange(next)
    }
    const up = () => {
      dragEyeRef.current = -1
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  const ar = W / H

  return (
    <div
      className="relative select-none"
      style={{
        aspectRatio: `${W} / ${H}`,
        width: `min(100%, calc(var(--stage-budget) * ${ar}))`,
      }}
    >
      <canvas
        ref={glCanvasRef}
        className="absolute inset-0 block h-full w-full rounded-md bg-[#11151d] ring-1 ring-white/10"
      />
      <canvas
        ref={overlayRef}
        className="absolute inset-0 block h-full w-full touch-none rounded-md"
        style={{ cursor: mode === 'eyes' ? 'copy' : 'crosshair' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      />
      {eyes.map((eye, i) => (
        <div
          key={i}
          role="button"
          aria-label={`Eye marker ${i + 1} — drag to move`}
          className="absolute z-10 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none items-center justify-center rounded-full border-2 border-sky-400 bg-sky-400/25 text-xs font-bold text-sky-100 shadow lg:h-6 lg:w-6 lg:text-[10px]"
          style={{ left: `${eye.x * 100}%`, top: `${eye.y * 100}%` }}
          onPointerDown={(e) => startEyeDrag(e, i)}
        >
          {i + 1}
        </div>
      ))}
    </div>
  )
}
