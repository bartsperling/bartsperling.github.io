// Frietchinees Legacy — engine/postfx.js
// WebGL post-processing-pass over de wereld-canvas. Eén fragment shader met uniforms voor
// alle schermeffecten: bijziend/verziend-blur, grijswaarden, sepia+filmkorrel+krassen,
// 180° rotatie (vertigo), lichtcirkel (donkere zone), bevriezing (Koud Frituurvet),
// pijn-vignet en witte flits. Valt terug op Canvas2D als WebGL ontbreekt.
(function (FL) {
  'use strict';

  const VS = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

  const FS = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uRes;
uniform vec2 uPlayer;
uniform float uTime;
uniform float uNear;
uniform float uFar;
uniform float uNearR;
uniform float uFarR;
uniform float uGray;
uniform float uSepia;
uniform float uFlip;
uniform float uDark;
uniform float uLightR;
uniform vec3 uLights[8];
uniform float uLightN;
uniform float uFreeze;
uniform float uHurt;
uniform float uFlash;
uniform float uVignette;

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

vec3 blur(vec2 uv, float r) {
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 20; i++) {
    float fi = float(i);
    float a = fi * 2.39996;
    float rr = sqrt((fi + 0.5) / 20.0) * r;
    vec2 off = vec2(cos(a), sin(a)) * rr / uRes;
    acc += texture2D(uTex, uv + off).rgb;
  }
  return acc / 20.0;
}

void main() {
  vec2 uv = vUv;
  if (uFlip > 0.5) uv = vec2(1.0) - uv;
  vec2 px = vec2(uv.x * uRes.x, (1.0 - uv.y) * uRes.y);
  float d = distance(px, uPlayer);
  vec3 col = texture2D(uTex, uv).rgb;

  float b = 0.0;
  // TraitPostProcessing: NEARSIGHTED blurt buiten uNearR, FARSIGHTED binnen uFarR (pixels)
  b = max(b, uNear * smoothstep(uNearR - 14.0, uNearR + 14.0, d));
  b = max(b, uFar * (1.0 - smoothstep(uFarR - 14.0, uFarR + 14.0, d)));
  if (b > 0.001) col = mix(col, blur(uv, 4.5), b);

  if (uGray > 0.0) {
    float l = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col, vec3(l), uGray);
  }

  if (uSepia > 0.0) {
    vec3 s = vec3(dot(col, vec3(0.393, 0.769, 0.189)),
                  dot(col, vec3(0.349, 0.686, 0.168)),
                  dot(col, vec3(0.272, 0.534, 0.131)));
    col = mix(col, s, uSepia);
    float grain = hash(px * 0.5 + vec2(uTime * 61.0, uTime * 17.0)) - 0.5;
    col += grain * 0.13 * uSepia;
    float sx = hash(vec2(floor(uTime * 9.0), 3.0)) * uRes.x;
    float scratch = 1.0 - smoothstep(0.0, 1.4, abs(px.x - sx));
    col = mix(col, vec3(0.92, 0.86, 0.7), scratch * 0.45 * uSepia * step(0.35, hash(vec2(floor(uTime * 9.0), 9.0))));
    float sx2 = hash(vec2(floor(uTime * 5.0), 7.0)) * uRes.x;
    col -= (1.0 - smoothstep(0.0, 1.0, abs(px.x - sx2))) * 0.22 * uSepia;
    col *= 1.0 - 0.06 * uSepia * hash(vec2(floor(uTime * 20.0), 1.0));
  }

  if (uDark > 0.0) {
    float flick = 0.97 + 0.03 * sin(uTime * 13.0);
    float l = 1.0 - smoothstep(uLightR * 0.55, uLightR, d);
    // lampen, fakkels en kooilantaarns in de donkere zone maken hun eigen (zwakkere) lichtcirkel
    for (int i = 0; i < 8; i++) {
      if (float(i) >= uLightN) break;
      float dl = distance(px, uLights[i].xy);
      l = max(l, 0.78 * (1.0 - smoothstep(uLights[i].z * 0.3, uLights[i].z, dl)));
    }
    col *= mix(1.0 - uDark * 0.94, 1.0, l * flick);
  }

  if (uFreeze > 0.0) {
    float l = dot(col, vec3(0.3, 0.59, 0.11));
    col = mix(col, vec3(l * 0.72, l * 0.95, l * 1.3), uFreeze * 0.72);
  }

  vec2 c = vUv - 0.5;
  col *= 1.0 - dot(c, c) * uVignette;

  if (uHurt > 0.0) {
    float e = smoothstep(0.25, 0.8, length(c) * 1.45);
    col = mix(col, vec3(0.85, 0.06, 0.05), e * uHurt * 0.55);
  }

  col = mix(col, vec3(1.0), clamp(uFlash, 0.0, 1.0));
  gl_FragColor = vec4(col, 1.0);
}`;

  const P = { gl: null, ctx2d: null, mode: 'none', uniforms: {}, lightBuf: new Float32Array(24), dark2d: null };

  function compile(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(s);
      gl.deleteShader(s);
      throw new Error('Shader-compilatie mislukt: ' + log);
    }
    return s;
  }

  P.init = function (canvas) {
    P.canvas = canvas;
    let gl = null;
    try {
      gl = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
    } catch (e) {
      gl = null;
    }
    if (gl) {
      try {
        const prog = gl.createProgram();
        gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VS));
        gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FS));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
        gl.useProgram(prog);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, 'aPos');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        for (const n of ['uTex', 'uRes', 'uPlayer', 'uTime', 'uNear', 'uFar', 'uNearR', 'uFarR', 'uGray', 'uSepia', 'uFlip',
          'uDark', 'uLightR', 'uLights', 'uLightN', 'uFreeze', 'uHurt', 'uFlash', 'uVignette']) {
          P.uniforms[n] = gl.getUniformLocation(prog, n);
        }
        gl.uniform1i(P.uniforms.uTex, 0);
        P.gl = gl;
        P.mode = 'webgl';
        return;
      } catch (e) {
        console.warn('[PostFX] WebGL niet bruikbaar, val terug op Canvas2D:', e);
      }
    }
    P.ctx2d = canvas.getContext('2d');
    P.mode = '2d';
  };

  // fx: { player:[x,y], near, nearR, far, farR, gray, sepia, flip, dark, lightR, lights:[[x,y,r]...], freeze, hurt, flash, vignette }
  P.render = function (src, fx, time) {
    fx = fx || {};
    const pl = fx.player || [src.width / 2, src.height / 2];
    if (P.mode === 'webgl') {
      const gl = P.gl, u = P.uniforms;
      gl.viewport(0, 0, P.canvas.width, P.canvas.height);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      gl.uniform2f(u.uRes, src.width, src.height);
      gl.uniform2f(u.uPlayer, pl[0], pl[1]);
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uNear, fx.near || 0);
      gl.uniform1f(u.uFar, fx.far || 0);
      gl.uniform1f(u.uNearR, fx.nearR || 110);
      gl.uniform1f(u.uFarR, fx.farR || 120);
      gl.uniform1f(u.uGray, fx.gray || 0);
      gl.uniform1f(u.uSepia, fx.sepia || 0);
      gl.uniform1f(u.uFlip, fx.flip ? 1 : 0);
      gl.uniform1f(u.uDark, fx.dark || 0);
      gl.uniform1f(u.uLightR, fx.lightR || 130);
      const lights = fx.lights || [];
      const n = Math.min(8, lights.length);
      for (let i = 0; i < 8; i++) {
        const L = lights[i];
        P.lightBuf[i * 3] = L ? L[0] : 0;
        P.lightBuf[i * 3 + 1] = L ? L[1] : 0;
        P.lightBuf[i * 3 + 2] = L ? L[2] : 0;
      }
      gl.uniform3fv(u.uLights, P.lightBuf);
      gl.uniform1f(u.uLightN, n);
      gl.uniform1f(u.uFreeze, fx.freeze || 0);
      gl.uniform1f(u.uHurt, fx.hurt || 0);
      gl.uniform1f(u.uFlash, fx.flash || 0);
      gl.uniform1f(u.uVignette, fx.vignette == null ? 0.9 : fx.vignette);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return;
    }
    // Canvas2D-fallback (zonder blur-maskers, wel de rest).
    const g = P.ctx2d;
    g.save();
    const filters = [];
    if (fx.gray) filters.push(`grayscale(${fx.gray})`);
    if (fx.sepia) filters.push(`sepia(${fx.sepia})`);
    if (fx.near || fx.far) filters.push('blur(1px)');
    g.filter = filters.length ? filters.join(' ') : 'none';
    if (fx.flip) {
      g.translate(src.width, src.height);
      g.rotate(Math.PI);
    }
    g.drawImage(src, 0, 0);
    g.restore();
    if (fx.dark) {
      const px = fx.flip ? src.width - pl[0] : pl[0];
      const py = fx.flip ? src.height - pl[1] : pl[1];
      const r = fx.lightR || 130;
      if (!P.dark2d || P.dark2d.width !== src.width || P.dark2d.height !== src.height) {
        P.dark2d = document.createElement('canvas');
        P.dark2d.width = src.width;
        P.dark2d.height = src.height;
      }
      const dg = P.dark2d.getContext('2d');
      dg.globalCompositeOperation = 'source-over';
      dg.clearRect(0, 0, src.width, src.height);
      dg.fillStyle = `rgba(0,0,0,${0.94 * fx.dark})`;
      dg.fillRect(0, 0, src.width, src.height);
      dg.globalCompositeOperation = 'destination-out';
      const hole = (x, y, r0, r1, a) => {
        const grd = dg.createRadialGradient(x, y, r0, x, y, r1);
        grd.addColorStop(0, `rgba(0,0,0,${a})`);
        grd.addColorStop(1, 'rgba(0,0,0,0)');
        dg.fillStyle = grd;
        dg.fillRect(x - r1, y - r1, r1 * 2, r1 * 2);
      };
      hole(px, py, r * 0.55, r, 1);
      for (const L of (fx.lights || []).slice(0, 8)) {
        hole(fx.flip ? src.width - L[0] : L[0], fx.flip ? src.height - L[1] : L[1], L[2] * 0.3, L[2], 0.8);
      }
      g.drawImage(P.dark2d, 0, 0);
    }
    if (fx.freeze) {
      g.fillStyle = `rgba(120,190,255,${0.25 * fx.freeze})`;
      g.fillRect(0, 0, src.width, src.height);
    }
    if (fx.hurt) {
      g.fillStyle = `rgba(200,10,10,${0.25 * fx.hurt})`;
      g.fillRect(0, 0, src.width, src.height);
    }
    if (fx.flash) {
      g.fillStyle = `rgba(255,255,255,${Math.min(1, fx.flash)})`;
      g.fillRect(0, 0, src.width, src.height);
    }
  };

  FL.PostFX = P;
})(window.FL = window.FL || {});
