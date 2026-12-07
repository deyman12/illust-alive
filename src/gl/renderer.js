// WebGL2 render core for illust-alive.
//
// This is a direct port of the math in our Python 2.5D animator
// (numpy/OpenCV) to a fragment-shader displacement model:
//
//   Python (cv2.remap)                    WebGL2 (this file)
//   ------------------                    ------------------
//   dst(x, y) = src(mapX, mapY)     ==    fragColor = texture(img, uv + offset(uv, t))
//   hair mesh-warp sway             ==    mask-weighted offset, phase lag root -> tip
//   remap blink (vertical squash)   ==    analytic squeeze of uv.y around each eye
//   breathing (scale + bob)         ==    global uv transform around the centre
//
// Everything is a closed-form function of time, so any frame can be
// re-rendered on its own — the same property that made the Python
// pipeline crash-proof.

const VERT_SRC = `#version 300 es
layout(location = 0) in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`

const FRAG_SRC = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;

uniform float u_time;        // seconds
uniform float u_aspect;      // image width / height

uniform float u_swayAmount;  // max horizontal offset, in uv units
uniform float u_swaySpeed;   // time multiplier for the wind
uniform float u_gustAmount;  // 0..1, how much gusts modulate the wind energy
uniform float u_breathAmount;// 0..2, 1.0 = +/-0.4% scale at ~0.25 Hz
uniform float u_blinkClosed; // 0..1, computed on the CPU

uniform vec3 u_eyeL;         // xy = centre (uv, y up), z = radius (image-height fraction)
uniform vec3 u_eyeR;
uniform vec2 u_maskY;        // x = uv.y of the mask's top (roots), y = uv.y of its bottom (tips)
uniform float u_hasMask;

// Vertical squeeze around one eye: pulls uv.y toward the eye centre,
// with a smooth radial falloff, so the eyelid area appears to close.
vec2 applyBlink(vec2 uv, vec3 eye) {
  if (eye.z <= 0.0) return uv;
  vec2 d = uv - eye.xy;
  d.x *= u_aspect; // measure distance in image-height units so the falloff is round
  float dist = length(d);
  float fall = 1.0 - smoothstep(eye.z * 0.35, eye.z, dist);
  if (fall <= 0.0) return uv;
  float squeeze = mix(1.0, 0.08, u_blinkClosed * fall);
  uv.y = eye.y + (uv.y - eye.y) * squeeze;
  return uv;
}

void main() {
  vec2 uv = v_uv;

  // ---- Breathing: subtle global scale + tiny vertical bob (~0.25 Hz) ----
  float breath = sin(u_time * 6.2831853 * 0.25) * 0.004 * u_breathAmount;
  uv = (uv - 0.5) * (1.0 - breath) + 0.5;
  uv.y += breath * 0.35;

  // ---- Hair sway: mask-weighted displacement with root -> tip lag ----
  if (u_hasMask > 0.5) {
    // The mask canvas is transparent where unpainted; paint strength = alpha.
    float m = texture(u_mask, uv).a;
    if (m > 0.003) {
      float span = max(u_maskY.x - u_maskY.y, 1e-4);
      // depth: 0 at the roots (top of the mask), 1 at the tips (bottom)
      float depth = clamp((u_maskY.x - uv.y) / span, 0.0, 1.0);
      float t = u_time * u_swaySpeed;

      // Gust envelope: layered slow sines, clamped to [0, 1]
      float gust = 0.55 + 0.45 * sin(t * 0.9 + 1.3) * sin(t * 0.37 + 0.5);
      gust = clamp(gust, 0.0, 1.0);
      float energy = mix(1.0, 0.35 + 1.3 * gust, u_gustAmount);

      // Phase lag grows with depth: the tips trail the roots.
      float lag = depth * 4.5;
      float swayX = sin(t * 2.1 - lag) * 0.65
                  + sin(t * 3.9 - lag * 1.6 + 0.8) * 0.35;
      float swayY = sin(t * 1.6 - lag * 0.8 + 2.1) * 0.30;

      // Amplitude grows toward the tips (quadratic), scaled by the mask.
      float amp = u_swayAmount * (0.15 + 0.85 * depth * depth) * energy;
      vec2 disp = vec2(swayX, swayY) * amp * m;
      uv -= disp; // remap semantics: content moves by +disp, so sample at uv - disp
    }
  }

  // ---- Blink ----
  if (u_blinkClosed > 0.001) {
    uv = applyBlink(uv, u_eyeL);
    uv = applyBlink(uv, u_eyeR);
  }

  fragColor = vec4(texture(u_image, uv).rgb, 1.0);
}
`

// Blink envelope: one blink every ~3.4 s; the lid closes over ~120 ms
// and reopens over ~120 ms (a half-sine bump of 240 ms total).
const BLINK_PERIOD = 3.4
const BLINK_LENGTH = 0.24
export function blinkClosedness(timeSec) {
  const p = timeSec % BLINK_PERIOD
  if (p >= BLINK_LENGTH) return 0
  return Math.sin((p / BLINK_LENGTH) * Math.PI)
}

function compileShader(gl, type, src) {
  const sh = gl.createShader(type)
  gl.shaderSource(sh, src)
  gl.compileShader(sh)
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh)
    gl.deleteShader(sh)
    throw new Error(`Shader compile failed: ${log}`)
  }
  return sh
}

const MAX_SIDE = 2048 // cap the working resolution; display scales via CSS

export class AliveRenderer {
  constructor(canvas) {
    const gl = canvas.getContext('webgl2', {
      preserveDrawingBuffer: false,
      antialias: false,
    })
    if (!gl) throw new Error('WebGL2 is not available in this browser.')
    this.canvas = canvas
    this.gl = gl

    const prog = gl.createProgram()
    gl.attachShader(prog, compileShader(gl, gl.VERTEX_SHADER, VERT_SRC))
    gl.attachShader(prog, compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(`Program link failed: ${gl.getProgramInfoLog(prog)}`)
    }
    this.program = prog

    // Fullscreen quad as a triangle strip
    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    )
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    this.vao = vao

    this.u = {}
    for (const name of [
      'u_image', 'u_mask', 'u_time', 'u_aspect', 'u_swayAmount',
      'u_swaySpeed', 'u_gustAmount', 'u_breathAmount', 'u_blinkClosed',
      'u_eyeL', 'u_eyeR', 'u_maskY', 'u_hasMask',
    ]) {
      this.u[name] = gl.getUniformLocation(prog, name)
    }

    this.imageTex = this._makeTexture()
    this.maskTex = this._makeTexture()
    this.aspect = 1
    this.hasImage = false
    this.maskY = [1, 0]
    this.hasMask = false
  }

  _makeTexture() {
    const gl = this.gl
    const tex = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    return tex
  }

  _upload(tex, source) {
    const gl = this.gl
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
  }

  /** Load an HTMLImageElement; sizes the canvas to the (capped) image. */
  setImage(img) {
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight))
    this.canvas.width = Math.round(img.naturalWidth * scale)
    this.canvas.height = Math.round(img.naturalHeight * scale)
    this.aspect = img.naturalWidth / img.naturalHeight
    this._upload(this.imageTex, img)
    this.hasImage = true
  }

  /**
   * Upload the hair-mask canvas.
   * bbox: { top, bottom } in uv.y-up fractions of the mask, or null if empty.
   */
  setMask(maskCanvas, bbox) {
    if (!maskCanvas || !bbox) {
      this.hasMask = false
      return
    }
    this._upload(this.maskTex, maskCanvas)
    this.maskY = [bbox.top, bbox.bottom]
    this.hasMask = true
  }

  /**
   * Draw one frame.
   * params: { swayAmount, swaySpeed, gustAmount, breathAmount, blinkOn,
   *           eyes: [{x, y}] in uv coords (y up), eyeRadius }
   */
  render(params, timeSec) {
    if (!this.hasImage) return
    const gl = this.gl
    gl.viewport(0, 0, this.canvas.width, this.canvas.height)
    gl.useProgram(this.program)
    gl.bindVertexArray(this.vao)

    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, this.imageTex)
    gl.uniform1i(this.u.u_image, 0)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, this.maskTex)
    gl.uniform1i(this.u.u_mask, 1)

    gl.uniform1f(this.u.u_time, timeSec)
    gl.uniform1f(this.u.u_aspect, this.aspect)
    gl.uniform1f(this.u.u_swayAmount, params.swayAmount)
    gl.uniform1f(this.u.u_swaySpeed, params.swaySpeed)
    gl.uniform1f(this.u.u_gustAmount, params.gustAmount)
    gl.uniform1f(this.u.u_breathAmount, params.breathAmount)
    gl.uniform1f(
      this.u.u_blinkClosed,
      params.blinkOn && params.eyes.length > 0 ? blinkClosedness(timeSec) : 0,
    )

    const eyeVec = (eye) =>
      eye ? [eye.x, eye.y, params.eyeRadius] : [0, 0, 0]
    gl.uniform3f(this.u.u_eyeL, ...eyeVec(params.eyes[0]))
    gl.uniform3f(this.u.u_eyeR, ...eyeVec(params.eyes[1]))
    gl.uniform2f(this.u.u_maskY, this.maskY[0], this.maskY[1])
    gl.uniform1f(this.u.u_hasMask, this.hasMask ? 1 : 0)

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
}

/**
 * Scan a mask canvas and return the mask's vertical bounds in uv.y-up
 * fractions ({ top, bottom }), or null when the mask is empty.
 * Canvas row 0 is the image top, so uv top = 1 - firstRow / height.
 */
export function computeMaskBBox(maskCanvas) {
  const { width, height } = maskCanvas
  const ctx = maskCanvas.getContext('2d', { willReadFrequently: true })
  const data = ctx.getImageData(0, 0, width, height).data
  let firstRow = -1
  let lastRow = -1
  for (let y = 0; y < height; y++) {
    const rowStart = y * width * 4
    for (let x = 0; x < width; x++) {
      if (data[rowStart + x * 4 + 3] > 8) {
        if (firstRow < 0) firstRow = y
        lastRow = y
        break
      }
    }
  }
  if (firstRow < 0) return null
  return {
    top: 1 - firstRow / height,
    bottom: 1 - (lastRow + 1) / height,
  }
}
