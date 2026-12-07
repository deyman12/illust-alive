// MP4 (H.264) export via WebCodecs + mp4-muxer.
//
// Unlike the WebM path (real-time MediaRecorder capture of the live
// preview), this path is deterministic: every frame is rendered explicitly
// at its exact timestamp and handed to VideoEncoder, so the clip is exactly
// `durationSec` long even if the tab is busy or throttled. The caller owns
// the render step through `renderFrame(tSeconds)` and pauses the live
// preview loop while this runs, so nothing else draws to the canvas
// mid-encode.
//
// The render is synchronous with the copy: `renderFrame` draws into the
// WebGL canvas (preserveDrawingBuffer: false), and the frame is copied to
// an offscreen 2D canvas in the same task, before any await — so the copy
// can never catch a blank or half-drawn buffer.

import { Muxer, ArrayBufferTarget } from 'mp4-muxer'

const FPS = 30
// H.264 codec strings, highest profile/level first. The level caps the
// coded area: level 3.1 (…1f) only allows 921,600 px (720p), so a portrait
// illustration at 1298×1555 is rejected outright. Level 5.0 High (…32)
// allows ~9.4M px, which covers anything up to our 2048px working cap.
// We probe per-resolution and take the first the browser accepts.
const CODECS = ['avc1.640032', 'avc1.4d0028', 'avc1.420028', 'avc1.42001f']
const BITRATE = 8_000_000

async function pickCodec(width, height) {
  if (typeof VideoEncoder === 'undefined') return null
  for (const codec of CODECS) {
    try {
      const { supported } = await VideoEncoder.isConfigSupported({
        codec,
        width,
        height,
        bitrate: BITRATE,
        framerate: FPS,
      })
      if (supported) return codec
    } catch {
      // try the next one
    }
  }
  return null
}

export async function mp4Supported() {
  return (await pickCodec(640, 480)) !== null
}

export async function encodeMp4({
  canvas,
  width,
  height,
  durationSec,
  renderFrame,
  onProgress,
}) {
  // H.264 encoders are happiest with even dimensions; crop 1px if needed.
  const w = width - (width % 2)
  const h = height - (height % 2)
  const totalFrames = Math.round(durationSec * FPS)

  const offscreen = document.createElement('canvas')
  offscreen.width = w
  offscreen.height = h
  const octx = offscreen.getContext('2d')

  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: 'avc', width: w, height: h },
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset',
  })

  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => {
      throw err
    },
  })
  const codec = await pickCodec(w, h)
  if (!codec) {
    throw new Error('No H.264 profile in this browser supports this resolution.')
  }
  encoder.configure({
    codec,
    width: w,
    height: h,
    bitrate: BITRATE,
    framerate: FPS,
    latencyMode: 'quality',
  })

  try {
    for (let i = 0; i < totalFrames; i++) {
      const t = i / FPS
      renderFrame(t)
      // Same task as the render, so the WebGL buffer is still intact.
      octx.drawImage(canvas, 0, 0, w, h)
      const frame = new VideoFrame(offscreen, {
        timestamp: Math.round(t * 1_000_000),
        // Explicit per-frame duration: without it the encoder emits
        // chunks with a null duration, which mp4-muxer rejects.
        duration: Math.round(1_000_000 / FPS),
      })
      encoder.encode(frame, { keyFrame: i % FPS === 0 })
      frame.close()
      onProgress?.((i + 1) / totalFrames)

      // Backpressure: don't let the encode queue grow unbounded on
      // slower devices; wait until it drains before queuing more.
      if (encoder.encodeQueueSize > 8) {
        await new Promise((resolve) => {
          const check = () => {
            if (encoder.encodeQueueSize <= 4) resolve()
            else setTimeout(check, 5)
          }
          check()
        })
      }
    }
    await encoder.flush()
    muxer.finalize()
    return new Blob([muxer.target.buffer], { type: 'video/mp4' })
  } finally {
    if (encoder.state !== 'closed') encoder.close()
  }
}
