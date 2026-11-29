/**
 * Silk — animated WebGL2 hero background.
 * Desktop-only. Port of the Silk shader effect to plain JavaScript.
 */
(() => {
    const VERTEX = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

    const SILK = `
uniform vec2 uView;
uniform float uScale;
uniform float uRotation;
uniform float uTime;
uniform float uWave;
uniform float uRipple;
uniform float uFold;
uniform vec2 uShift;
uniform vec4 uPointer;
uniform vec2 uDrag;
uniform vec4 uWaves[4];

const float e = 2.71828182845904523536;

float noise(vec2 texCoord) {
  float G = e;
  vec2 r = (G * sin(G * texCoord));
  return fract(r.x * r.y * (1.0 + texCoord.x));
}

vec2 rotateUvs(vec2 uv, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  mat2 rot = mat2(c, -s, s, c);
  return rot * uv;
}

vec2 bend(vec2 uv) {
  vec2 aspect = vec2(uView.x / uView.y, 1.0);
  vec2 offset = (uv - uPointer.xy) * aspect;
  float touch = uPointer.z * exp(-dot(offset, offset) / (uPointer.w * uPointer.w));
  uv -= uDrag * touch;
  for (int i = 0; i < 4; i++) {
    vec4 wave = uWaves[i];
    if (wave.w <= 0.0) continue;
    vec2 q = (uv - wave.xy) * aspect;
    float dist = length(q);
    float front = dist - wave.z;
    float ring = exp(-front * front * 60.0) * wave.w;
    uv += q / max(dist, 0.0001) / aspect * ring * 0.034 * sin(front * 34.0);
  }
  return uv;
}

float silk(vec2 vUv) {
  vec2 uv = rotateUvs(vUv * uScale, uRotation);
  vec2 tex = uv * uScale + uShift;
  float tOffset = uTime;
  tex.y += 0.03 * uWave * sin(8.0 * tex.x - tOffset);
  return 0.6 + 0.4 * uFold * sin(5.0 * (tex.x + tex.y + cos(3.0 * tex.x + 5.0 * tex.y) + 0.02 * tOffset) + uRipple * sin(20.0 * (tex.x + tex.y - 0.1 * tOffset)));
}
`;

    const FIELD = `#version 300 es
precision highp float;
${SILK}
out vec4 outColor;

void main() {
  vec2 vUv = gl_FragCoord.xy / uView;
  float pattern = silk(bend(vUv));
  float n = clamp((pattern - 0.2) / 0.8, 0.0, 1.0);
  outColor = vec4(pow(n, 6.0), 0.0, 0.0, 1.0);
}`;

    const COMPOSITE = `#version 300 es
precision highp float;
${SILK}
uniform sampler2D uBloom;
uniform vec3 uColor;
uniform vec3 uSheenColor;
uniform float uNoiseIntensity;
uniform float uDepth;
uniform float uSheen;
uniform float uGlow;
uniform float uLightMode;
uniform vec3 uLight;
uniform vec2 uStep;
uniform float uPresence;
uniform float uFade;
out vec4 outColor;

float smootherstep01(float t) {
  t = clamp(t, 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

vec3 softClip(vec3 c) {
  vec3 over = max(c - 0.75, 0.0);
  return min(c, 0.75) + 0.25 * (1.0 - exp(-over * 4.0));
}

void main() {
  vec2 vUv = gl_FragCoord.xy / uView;
  vec2 coord = bend(vUv);
  float pattern = silk(coord);
  float rnd = noise(gl_FragCoord.xy);
  float n = clamp((pattern - 0.2) / 0.8, 0.0, 1.0);

  float gx = silk(coord + vec2(uStep.x, 0.0)) - pattern;
  float gy = silk(coord + vec2(0.0, uStep.y)) - pattern;
  vec3 normal = normalize(vec3(-gx * 26.0, -gy * 26.0, 1.0));
  vec3 toLight = normalize(vec3(uLight.xy, 0.85));
  float relief = 1.0 + (dot(normal, toLight) - toLight.z) * 1.8 * uDepth;
  vec3 halfway = normalize(toLight + vec3(0.0, 0.0, 1.0));
  float gloss = pow(max(dot(normal, halfway), 0.0), 48.0) * smoothstep(0.25, 0.85, n);
  float crest = pow(n, 5.0);
  float shine = (gloss * 0.85 + crest * 0.4) * uSheen * (1.0 + uLight.z * 0.6);

  float bloom = 0.0;
  if (uGlow > 0.0) {
    bloom += textureLod(uBloom, vUv, 1.0).r * 0.35;
    bloom += textureLod(uBloom, vUv, 2.0).r * 0.3;
    bloom += textureLod(uBloom, vUv, 3.0).r * 0.2;
    bloom += textureLod(uBloom, vUv, 4.0).r * 0.15;
  }

  vec3 result;
  if (uLightMode > 0.5) {
    float fold = smoothstep(0.28, 0.9, pattern);
    float specular = smoothstep(0.72, 0.98, pattern);
    vec3 shadowColor = uColor * (0.72 - 0.12 * uDepth);
    vec3 bodyColor = min(uColor * 1.18, vec3(1.0));
    vec3 lightBase = mix(shadowColor, bodyColor, fold) * mix(1.0, relief, 0.6);
    lightBase = mix(lightBase, vec3(1.0), clamp(specular * 0.92 + shine * 0.22 + bloom * uGlow * 0.2, 0.0, 1.0));
    float fineNoise = noise(gl_FragCoord.xy * 0.63 + vec2(17.0, 41.0));
    float grainSignal = (rnd + fineNoise - 1.0);
    float grainStrength = clamp(uNoiseIntensity * 0.038, 0.0, 0.16);
    result = clamp(lightBase + grainSignal * grainStrength, 0.0, 1.0);
  } else {
    float grain = rnd / 15.0 * uNoiseIntensity;
    float floorValue = mix(0.2, 0.03, uDepth);
    float curve = uDepth > 0.0 ? pow(n, 1.0 + 1.4 * uDepth) : n;
    float shade = uDepth > 0.0 ? floorValue + (1.0 - floorValue) * curve : pattern;
    vec3 tone = mix(uColor, pow(uColor, vec3(1.45)), (1.0 - n) * uDepth);
    vec3 lit = tone * shade * relief - vec3(grain);
    vec3 tint = mix(uColor, uSheenColor, 0.8);
    vec3 extra = tint * (shine + bloom * uGlow * 0.55);
    float blend = clamp((uSheen + uGlow) * 4.0, 0.0, 1.0);
    result = mix(clamp(lit, 0.0, 1.0), clamp(softClip(lit + extra), 0.0, 1.0), blend);
  }

  float edge = uFade * 0.5;
  float mask = 1.0;
  if (edge > 0.0) {
    mask = smootherstep01(vUv.x / edge) * smootherstep01((1.0 - vUv.x) / edge);
    mask *= smootherstep01(vUv.y / edge) * smootherstep01((1.0 - vUv.y) / edge);
  }
  float alpha = uPresence * mask;
  outColor = vec4(result * alpha, alpha);
}`;

    const INTRO_SECONDS = 2.2;
    const INTRO_RUSH = 1.6;

    const SETTINGS = {
        speed: 5,
        scale: 1,
        color: '#5227ff',
        sheenColor: '#ffffff',
        noiseIntensity: 1.5,
        rotation: 0,
        sheen: 0.5,
        depth: 0.5,
        glow: 0.3,
        ripple: 1,
        wave: 1,
        fade: 0,
        intro: true
    };

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);

    const compile = (gl, type, source) => {
        const shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
        gl.deleteShader(shader);
        return null;
    };

    const link = (gl, fragmentSource) => {
        const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
        const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
        const program = gl.createProgram();
        if (!vertex || !fragment || !program) return null;
        gl.attachShader(program, vertex);
        gl.attachShader(program, fragment);
        gl.bindAttribLocation(program, 0, 'aPosition');
        gl.linkProgram(program);
        gl.deleteShader(vertex);
        gl.deleteShader(fragment);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            gl.deleteProgram(program);
            return null;
        }
        const uniforms = {};
        const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
        for (let i = 0; i < count; i++) {
            const info = gl.getActiveUniform(program, i);
            if (info) uniforms[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(program, info.name);
        }
        return { program, uniforms };
    };

    const toRgb = (() => {
        const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        const cache = new Map();
        return (value) => {
            if (cache.has(value)) return cache.get(value);
            let rgb = [1, 1, 1];
            if (probe) {
                probe.clearRect(0, 0, 1, 1);
                probe.fillStyle = '#ffffff';
                probe.fillStyle = value;
                probe.fillRect(0, 0, 1, 1);
                const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
                rgb = [r / 255, g / 255, b / 255];
            }
            cache.set(value, rgb);
            return rgb;
        };
    })();

    const isLightTheme = () => document.documentElement.getAttribute('data-theme') === 'light';

    const init = (container) => {
        if (!container) return;

        const canvas = document.createElement('canvas');
        canvas.className = 'silk-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        container.appendChild(canvas);

        const gl = canvas.getContext('webgl2', {
            alpha: true,
            premultipliedAlpha: true,
            antialias: false,
            depth: false,
            stencil: false,
            powerPreference: 'high-performance'
        });
        if (!gl) {
            canvas.remove();
            container.classList.add('silk-static');
            return;
        }

        const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
        const rendererInfo = gl.getExtension('WEBGL_debug_renderer_info');
        const rendererName = rendererInfo ? String(gl.getParameter(rendererInfo.UNMASKED_RENDERER_WEBGL)) : '';
        const softwareRenderer = /swiftshader|llvmpipe|software|basic render/i.test(rendererName);

        // Software rendering cannot animate this shader without blocking the main thread.
        // Use a captured frame instead; visitors with a GPU still get the live background.
        if (prefersReducedMotion || softwareRenderer) {
            canvas.remove();
            container.classList.add('silk-static');
            gl.getExtension('WEBGL_lose_context')?.loseContext();
            return;
        }

        const fieldProgram = link(gl, FIELD);
        const compositeProgram = link(gl, COMPOSITE);
        if (!fieldProgram || !compositeProgram) return;

        const buffer = gl.createBuffer();
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

        const texture = gl.createTexture();
        const framebuffer = gl.createFramebuffer();
        const target = { width: 0, height: 0 };

        const sizeTarget = (width, height) => {
            if (target.width === width && target.height === height) return;
            target.width = width;
            target.height = height;
            gl.bindTexture(gl.TEXTURE_2D, texture);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        };

        const reduceMotion = prefersReducedMotion;
        const isMobile = window.matchMedia('(max-width: 1024px)').matches;
        const view = { width: 1, height: 1, ratio: 1, small: false };
        // Mobile starts from the settled frame: no background unfold on load.
        const state = { flow: 0, intro: SETTINGS.intro && !reduceMotion && !isMobile ? 0 : 1 };
        const waveData = new Float32Array(16);
        let raf = 0;
        let last = 0;
        let visible = true;
        let frameNo = 0;

        const setShared = (uniforms, width, height, unfold) => {
            gl.uniform2f(uniforms.uView, width, height);
            gl.uniform1f(uniforms.uScale, SETTINGS.scale);
            gl.uniform1f(uniforms.uRotation, SETTINGS.rotation);
            gl.uniform1f(uniforms.uTime, state.flow - INTRO_RUSH * (1 - unfold));
            gl.uniform1f(uniforms.uWave, SETTINGS.wave);
            gl.uniform1f(uniforms.uRipple, SETTINGS.ripple);
            gl.uniform1f(uniforms.uFold, 0.25 + 0.75 * unfold);
            gl.uniform2f(uniforms.uShift, 0, 0);
            gl.uniform4f(uniforms.uPointer, 0.5, 0.5, 0, 0.32);
            gl.uniform2f(uniforms.uDrag, 0, 0);
            gl.uniform4fv(uniforms.uWaves, waveData);
        };

        const render = () => {
            const unfold = ease(state.intro);
            const presence = 1 - Math.pow(1 - state.intro, 3);
            frameNo += 1;
            gl.bindVertexArray(vao);

            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);

            if (SETTINGS.glow > 0 && (frameNo % 2 === 1 || target.width === 0)) {
                const denom = view.small ? 6 : 5;
                sizeTarget(Math.max(1, Math.round(canvas.width / denom)), Math.max(1, Math.round(canvas.height / denom)));
                gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
                gl.viewport(0, 0, target.width, target.height);
                gl.useProgram(fieldProgram.program);
                setShared(fieldProgram.uniforms, target.width, target.height, unfold);
                gl.drawArrays(gl.TRIANGLES, 0, 3);
                gl.bindTexture(gl.TEXTURE_2D, texture);
                gl.generateMipmap(gl.TEXTURE_2D);
            }

            const u = compositeProgram.uniforms;
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.useProgram(compositeProgram.program);
            setShared(u, canvas.width, canvas.height, unfold);
            gl.uniform3fv(u.uColor, toRgb(SETTINGS.color));
            gl.uniform3fv(u.uSheenColor, toRgb(SETTINGS.sheenColor));
            gl.uniform1f(u.uNoiseIntensity, SETTINGS.noiseIntensity);
            gl.uniform1f(u.uDepth, SETTINGS.depth);
            gl.uniform1f(u.uSheen, SETTINGS.sheen);
            gl.uniform1f(u.uGlow, SETTINGS.glow);
            gl.uniform1f(u.uLightMode, isLightTheme() ? 1 : 0);
            gl.uniform3f(u.uLight, -0.55, 0.7, 0);
            gl.uniform2f(u.uStep, view.ratio / canvas.width, view.ratio / canvas.height);
            gl.uniform1f(u.uPresence, presence);
            gl.uniform1f(u.uFade, SETTINGS.fade);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, texture);
            gl.uniform1i(u.uBloom, 0);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        };

        const frame = (now) => {
            raf = 0;
            if (!visible || document.hidden) return;
            if (last && now - last < 1000 / 30 - 2) {
                raf = requestAnimationFrame(frame);
                return;
            }
            const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
            last = now;
            if (!reduceMotion && state.intro < 1) {
                state.intro = Math.min(1, state.intro + dt / INTRO_SECONDS);
            }
            if (!reduceMotion) state.flow += dt * 0.1 * SETTINGS.speed;
            render();
            if (!reduceMotion) raf = requestAnimationFrame(frame);
        };

        const wake = () => {
            if (reduceMotion || !visible || document.hidden) return;
            if (!raf) raf = requestAnimationFrame(frame);
        };

        const resize = () => {
            const width = Math.max(1, container.clientWidth);
            const height = Math.max(1, container.clientHeight);
            const small = window.matchMedia('(max-width: 1024px)').matches;
            const ratio = Math.min(window.devicePixelRatio || 1, small ? 1 : 1.25);
            view.width = width;
            view.height = height;
            view.ratio = ratio;
            view.small = small;
            canvas.width = Math.max(1, Math.round(width * ratio));
            canvas.height = Math.max(1, Math.round(height * ratio));
            frameNo = 0;
            if (reduceMotion) {
                state.intro = 1;
                render();
            } else {
                wake();
            }
        };

        const resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(container);

        const intersection = new IntersectionObserver((entries) => {
            visible = entries.some((entry) => entry.isIntersecting);
            if (visible) {
                last = 0;
                wake();
            }
        }, { threshold: 0.01 });
        intersection.observe(container);

        const themeObserver = new MutationObserver(() => {
            if (reduceMotion) render();
            else wake();
        });
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
                last = 0;
                wake();
            }
        });

        resize();
        if (reduceMotion) {
            state.intro = 1;
            render();
        } else {
            wake();
        }
    };

    // The poster is painted immediately; the live shader starts automatically once
    // the page has loaded, without waiting for a pointer or scroll.
    const start = () => {
        const hero = document.getElementById('heroSilk');
        if (!hero) return;

        // Mobile keeps the captured Silk frame: no WebGL loop, no extra GPU work.
        if (window.matchMedia('(max-width: 1024px)').matches) {
            hero.classList.add('silk-static');
            return;
        }

        const run = () => init(hero);
        if ('requestIdleCallback' in window) {
            requestIdleCallback(run, { timeout: 400 });
        } else {
            setTimeout(run, 60);
        }
    };

    if (document.readyState === 'complete') {
        requestAnimationFrame(start);
    } else {
        window.addEventListener('load', () => requestAnimationFrame(start), { once: true });
    }
})();
