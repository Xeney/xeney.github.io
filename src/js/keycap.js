/**
 * BerylCap — interactive glass keycap (WebGL2, vanilla port).
 * Renders a transparent glass key over the Silk background.
 */
(() => {
    const VERT = `#version 300 es
void main() {
    vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

    const FRAG = `#version 300 es
precision highp float;
out vec4 outColor;

uniform vec2 uCentre;
uniform float uPx;
uniform vec2 uRoll;
uniform mat3 uInv;
uniform vec3 uOff;
uniform vec3 uTarget;
uniform float uElev;
uniform vec4 uShape;
uniform vec3 uDish;
uniform vec2 uWall;
uniform vec2 uIor;
uniform float uEnvRot;
uniform vec3 uC0;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;
uniform vec4 uAz;
uniform vec3 uKeyCol;
uniform vec2 uKeyDir;
uniform vec3 uPtr;
uniform float uPtrGain;
uniform vec4 uPL;
uniform float uLight;
uniform float uRim;
uniform float uRimPow;
uniform float uGlow;
uniform sampler2D uLegend;
uniform vec3 uLegendCol;
uniform float uLegendSize;
uniform float uLegLod;
uniform float uTint;
uniform vec3 uBg;
uniform float uGrain;
uniform float uSeed;
uniform float uVig;
uniform vec2 uRes;

const float PI = 3.14159265;
const float TAU = 6.28318531;
const int NS = 6;
const float EYE = 13.0;
const float BOTTOM_ROUND = 0.03;
const int EV = 7;

float smax(float a, float b, float k) {
    float h = max(k - abs(a - b), 0.0) / k;
    return max(a, b) + h * h * k * 0.25;
}

float sdFrustum(vec3 p, float bw, float s, float h, float r, float eTop, float eBot, bool open) {
    float y = clamp(p.y, 0.0, h);
    float w = bw - s * y;
    float corner = min(r * (1.0 - 0.3 * y / h), w * 0.95);
    vec2 q = abs(p.xz) - vec2(w - corner);
    float dSide = (length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - corner) / sqrt(1.0 + s * s);
    float dY = open ? p.y - h : abs(p.y - h * 0.5) - h * 0.5;
    float e = p.y > h * 0.5 ? eTop : eBot;
    vec2 m = vec2(dSide + e, dY + e);
    return length(max(m, 0.0)) + min(max(m.x, m.y), 0.0) - e;
}

float sdCap(vec3 p) {
    float bw = uShape.x;
    float h = uShape.z;
    float s = (bw - uShape.y) / h;
    float d = sdFrustum(p, bw, s, h, uShape.w, uDish.z, BOTTOM_ROUND, false);
    d = smax(d, -(length(p - vec3(0.0, h + 3.0 - uDish.y, 0.0)) - 3.0), 0.05);
    if (uWall.x > 0.0) d = max(d, -sdFrustum(p, bw - uWall.x, s, uWall.y, max(uShape.w - uWall.x, 0.02), 0.05, 0.0, true));
    return d;
}

float exitT(vec3 p, vec3 d) {
    float bw = uShape.x;
    float h = uShape.z;
    float s = (bw - uShape.y) / h;
    float t = 1e4;
    float dn = d.x + s * d.y;
    if (dn > 0.0) t = min(t, (bw - p.x - s * p.y) / dn);
    dn = -d.x + s * d.y;
    if (dn > 0.0) t = min(t, (bw + p.x - s * p.y) / dn);
    dn = d.z + s * d.y;
    if (dn > 0.0) t = min(t, (bw - p.z - s * p.y) / dn);
    dn = -d.z + s * d.y;
    if (dn > 0.0) t = min(t, (bw + p.z - s * p.y) / dn);
    if (d.y < 0.0) t = min(t, -p.y / d.y);
    if (d.y > 0.0) t = min(t, (h - p.y) / d.y);
    vec3 oc = p - vec3(0.0, h + 3.0 - uDish.y, 0.0);
    float b = dot(oc, d);
    float disc = b * b - (dot(oc, oc) - 9.0);
    if (disc > 0.0) {
        float t0 = -b - sqrt(disc);
        if (t0 > 0.0) t = min(t, t0);
    }
    return max(t, 0.0);
}

void halfSpace(vec3 nrm, float o, vec3 p, vec3 d, bool isFloor, inout vec2 tt, inout bvec2 fl) {
    float nd = dot(nrm, d);
    float np = dot(nrm, p);
    if (abs(nd) < 1e-6) {
        if (np > o) tt.x = 1e5;
        return;
    }
    float t = (o - np) / nd;
    if (nd > 0.0) {
        if (t < tt.y) {
            tt.y = t;
            fl.y = isFloor;
        }
    } else if (t > tt.x) {
        tt.x = t;
        fl.x = isFloor;
    }
}

vec2 cavity(vec3 p, vec3 d, out bvec2 fl) {
    float s = (uShape.x - uShape.y) / uShape.z;
    float bi = uShape.x - uWall.x;
    vec2 tt = vec2(-1e4, 1e4);
    fl = bvec2(false);
    halfSpace(vec3(1.0, s, 0.0), bi, p, d, false, tt, fl);
    halfSpace(vec3(-1.0, s, 0.0), bi, p, d, false, tt, fl);
    halfSpace(vec3(0.0, s, 1.0), bi, p, d, false, tt, fl);
    halfSpace(vec3(0.0, s, -1.0), bi, p, d, false, tt, fl);
    halfSpace(vec3(0.0, 1.0, 0.0), uWall.y, p, d, false, tt, fl);
    halfSpace(vec3(0.0, -1.0, 0.0), 0.0, p, d, true, tt, fl);
    return tt;
}

vec3 calcN(vec3 p, float e) {
    const vec2 k = vec2(1.0, -1.0);
    return normalize(
        k.xyy * sdCap(p + k.xyy * e) +
        k.yyx * sdCap(p + k.yyx * e) +
        k.yxy * sdCap(p + k.yxy * e) +
        k.xxx * sdCap(p + k.xxx * e));
}

vec3 strip(float az, float el, vec3 c, float a0, float e0, float ang, float len, float wid) {
    vec2 q = vec2((mod(az - a0 + PI, TAU) - PI) * cos(e0), el - e0);
    float ca = cos(ang);
    float sa = sin(ang);
    vec2 r = vec2(ca * q.x + sa * q.y, ca * q.y - sa * q.x);
    float along = 1.0 - smoothstep(len * 0.55, len, abs(r.x));
    float x = abs(r.y) / wid;
    float body = 1.0 - smoothstep(0.45, 1.0, x);
    float core = exp(-x * x * 6.0);
    float ramp = 0.65 + 0.35 * r.x / len;
    return c * along * ramp * (body * 0.3 + core * 2.4);
}

vec3 env(vec3 d) {
    float el = asin(clamp(d.y, -1.0, 1.0));
    float az0 = atan(d.x, d.z);
    float az = az0 - uEnvRot;
    vec3 c = vec3(0.003, 0.003, 0.005) + vec3(0.012, 0.011, 0.02) * smoothstep(-0.2, 0.9, d.y);
    float r = 0.01745;
    vec3 s = strip(az, el, uC0, uAz.x, -36.0 * r, 0.2, 0.3, 0.09);
    s += strip(az, el, uC0, uAz.x + 33.0 * r, -42.0 * r, 1.45, 0.3, 0.04);
    s += strip(az, el, uC0, uAz.x, -70.0 * r, 0.0, 0.6, 0.035) * 0.35;
    s += strip(az, el, uC1, uAz.y, -42.0 * r, 1.5707, 0.35, 0.03);
    s += strip(az, el, uC1, uAz.y + 20.0 * r, -49.0 * r, 1.5707, 0.1, 0.03);
    s += strip(az, el, uC1, uAz.y + 130.0 * r, 20.0 * r, 1.3, 0.7, 0.08);
    s += strip(az, el, uC2, uAz.z, -45.0 * r, 1.5707, 0.3, 0.018) * 0.6;
    s += strip(az, el, uC2, uAz.z, 38.0 * r, 0.05, 1.0, 0.1);
    s += strip(az, el, uC3, uAz.w, -30.0 * r, 1.5707, 0.45, 0.1) * 0.04;
    s += strip(az, el, uC3, uAz.w - 123.0 * r, 20.0 * r, 1.5, 0.75, 0.05);
    s += strip(az, el, vec3(1.0), uAz.x + 28.0 * r, -55.0 * r, 0.05, 0.3, 0.025) * 1.2;
    s += strip(az, el, vec3(1.0), uAz.x + 43.0 * r, -40.0 * r, 1.5707, 0.3, 0.012);
    s += strip(az, el, vec3(1.0), uAz.z, 47.0 * r, 0.0, 0.6, 0.02) * 0.8;
    s += strip(az, el, vec3(1.0), uAz.x - 8.0 * r, -25.0 * r, 1.45, 0.3, 0.02);
    c += s * uLight;
    if (uPL.z > 0.0) {
        c += strip(az0, el, uKeyCol, PI - uPL.x, -40.0 * r + uPL.y, 1.5707, 0.35, 0.05) * uPL.z * 1.4;
        c += strip(az0, el, uKeyCol, uPL.x, 35.0 * r + uPL.y, 0.0, 0.3, 0.08) * uPL.z * 0.9;
    }
    c += strip(az0, el, uKeyCol, uKeyDir.x, uKeyDir.y, 0.0, 0.3, 0.12) * 1.2;
    return c;
}

uint hashU(uvec3 v) {
    uint x = v.x * 1597334677u ^ v.y * 3812015801u ^ v.z * 2798796415u;
    x ^= x >> 16;
    x *= 2246822519u;
    x ^= x >> 13;
    return x;
}

vec3 sampleAt(vec2 frag, out float sig, out float alpha) {
    sig = 0.0;
    alpha = 0.0;
    vec2 uv = (frag - uCentre) / uPx;
    uv = mat2(uRoll.x, uRoll.y, -uRoll.y, uRoll.x) * uv;
    float se = sin(uElev);
    float ce = cos(uElev);
    vec3 fwd = -vec3(0.0, se, ce);
    vec3 up = vec3(0.0, ce, -se);
    vec3 rdW = normalize(vec3(uv.x, 0.0, 0.0) + up * uv.y + fwd * EYE);
    vec3 roW = uTarget - fwd * EYE;
    mat3 toW = transpose(uInv);
    vec3 ro = uInv * (roW - uOff);
    vec3 rd = uInv * rdW;

    float bw = uShape.x;
    float h = uShape.z;
    float pxW = 1.0 / uPx;
    vec3 col = vec3(0.0);
    float glass = 0.0;
    float legA = 0.0;
    vec3 legC = vec3(0.0);

    float mg = 0.2;
    vec3 inv = 1.0 / rd;
    vec3 t0 = (vec3(-bw - mg, -mg, -bw - mg) - ro) * inv;
    vec3 t1 = (vec3(bw + mg, h + mg, bw + mg) - ro) * inv;
    vec3 tmn = min(t0, t1);
    vec3 tmx = max(t0, t1);
    float tN = max(max(tmn.x, tmn.y), max(tmn.z, 0.0));
    float tF = min(min(tmx.x, tmx.y), tmx.z);

    if (tN < tF) {
        float t = 0.0;
        float minD = 1e9;
        bool hit = false;
        float eps = max(0.0004, pxW * 0.3);
        float s = (bw - uShape.y) / h;
        vec2 hc = vec2(-1e4, 1e4);
        bvec2 fl = bvec2(false);
        halfSpace(vec3(1.0, s, 0.0), bw, ro, rd, false, hc, fl);
        halfSpace(vec3(-1.0, s, 0.0), bw, ro, rd, false, hc, fl);
        halfSpace(vec3(0.0, s, 1.0), bw, ro, rd, false, hc, fl);
        halfSpace(vec3(0.0, s, -1.0), bw, ro, rd, false, hc, fl);
        halfSpace(vec3(0.0, 1.0, 0.0), h, ro, rd, false, hc, fl);
        halfSpace(vec3(0.0, -1.0, 0.0), 0.0, ro, rd, false, hc, fl);
        if (hc.x < hc.y && hc.y > 0.0) {
            t = max(hc.x, 0.0);
            for (int i = 0; i < 40; i++) {
                float d = sdCap(ro + rd * t);
                minD = min(minD, d);
                if (d < eps) { hit = true; break; }
                t += d;
                if (t > hc.y) break;
            }
        }
        if (!hit && uGlow > 0.0 && minD > pxW * 3.0) {
            float tg = tN;
            for (int i = 0; i < 28; i++) {
                float d = sdCap(ro + rd * tg);
                minD = min(minD, d);
                tg += max(d * 0.8, pxW * 0.5);
                if (tg > tF) break;
            }
        }
        if (hit) {
            vec3 p = ro + rd * t;
            float ne = max(0.0015, pxW * 0.8);
            vec3 n = calcN(p, ne);
            float cosi = clamp(dot(n, -rd), 0.0, 1.0);
            float ior = uIor.x;

            vec3 d = refract(rd, n, 1.0 / ior);
            vec3 q = p - n * 0.002;
            bool inGlass = true;
            vec3 evN[EV];
            int evK[EV];
            int nev = 0;
            int fate = 0;
            float path = 0.0;
            for (int i = 0; i < EV; i++) {
                bvec2 fl2;
                if (inGlass) {
                    float tO = exitT(q, d);
                    float tC = 1e4;
                    if (uWall.x > 0.0) {
                        vec2 c = cavity(q, d, fl2);
                        if (c.x <= c.y && c.x > 0.0 && !fl2.x) tC = c.x;
                    }
                    float tt = min(tO, tC);
                    q += d * tt;
                    path += tt;
                    vec3 nn = calcN(q, ne);
                    evN[i] = nn;
                    nev = i + 1;
                    vec3 ex = refract(d, -nn, ior);
                    if (dot(ex, ex) < 1e-4) {
                        evK[i] = 0;
                        d = reflect(d, nn);
                        q -= nn * 0.002;
                        continue;
                    }
                    evK[i] = 1;
                    d = ex;
                    if (tC < tO) {
                        inGlass = false;
                        q += nn * 0.002;
                    } else {
                        fate = 1;
                        break;
                    }
                } else {
                    vec2 c = cavity(q, d, fl2);
                    if (fl2.y) {
                        fate = 2;
                        break;
                    }
                    q += d * c.y;
                    vec3 nn = calcN(q, ne);
                    evN[i] = nn;
                    evK[i] = 2;
                    nev = i + 1;
                    d = refract(d, nn, 1.0 / ior);
                    q -= nn * 0.002;
                    inGlass = true;
                }
            }

            sig = 1.0 + float(nev) + 10.0 * float(fate);

            vec3 tr = vec3(0.0);
            vec3 wsum = vec3(0.0);
            for (int k = 0; k < NS; k++) {
                float f = float(k) / float(NS - 1);
                vec3 w = clamp(abs(fract(f * 0.72 + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
                float ik = ior + uIor.y * (f * 2.0 - 1.0);
                vec3 dk = refract(rd, n, 1.0 / ik);
                for (int i = 0; i < EV; i++) {
                    if (i >= nev) break;
                    vec3 nn = evN[i];
                    if (evK[i] == 0) {
                        dk = reflect(dk, nn);
                    } else if (evK[i] == 1) {
                        vec3 ex = refract(dk, -nn, ik);
                        dk = dot(ex, ex) < 1e-4 ? reflect(dk, nn) : ex;
                    } else {
                        dk = refract(dk, nn, 1.0 / ik);
                    }
                }
                tr += w * env(toW * dk) * (fate == 0 ? 0.3 : 1.0);
                wsum += w;
            }
            tr /= wsum;
            tr *= mix(1.0, 0.75, clamp(path / 2.0, 0.0, 1.0));

            vec3 refl = env(toW * reflect(rd, n));
            float F = 0.04 + 0.96 * pow(1.0 - cosi, 5.0);
            col = tr * (1.0 - F) + refl * F;

            float g = 1.0 - cosi;
            col += vec3(pow(g, uRimPow * 1.08), pow(g, uRimPow), pow(g, uRimPow * 0.92)) * uRim;

            vec2 nh = abs(n.xz);
            float vert = smoothstep(0.45, 0.8, min(nh.x, nh.y) / max(max(nh.x, nh.y), 1e-3)) * (1.0 - smoothstep(0.45, 0.7, n.y));
            float lip = smoothstep(0.32, 0.5, n.y) * (1.0 - smoothstep(0.86, 0.95, n.y)) * step(h * 0.75, p.y);
            float base = smoothstep(0.1, 0.4, -n.y) * step(p.y, 0.1);
            float edge = max(max(vert, lip), base * 0.5);
            col += edge * (vec3(0.85, 0.88, 1.0) * 0.9 + tr) * uRim;

            vec2 dp = (frag - uPtr.xy) / uPtr.z;
            float pool = exp(-dot(dp, dp));
            col += uKeyCol * uPtrGain * pool * (0.2 + edge * 1.4 + F * 2.5 + exp(-dot(dp, dp) * 12.0) * 0.35);

            if (n.y > 0.6 && p.y > h * 0.85) {
                vec2 tuv = p.xz / uLegendSize + 0.5;
                if (tuv.x > 0.0 && tuv.x < 1.0 && tuv.y > 0.0 && tuv.y < 1.0) {
                    float fade = smoothstep(0.6, 0.8, n.y);
                    vec4 pr = textureLod(uLegend, tuv, uLegLod);
                    legA = pr.a * fade;
                    legC = mix(pr.rgb, uLegendCol, uTint);
                    float halo = textureLod(uLegend, tuv, uLegLod + 3.0).a * fade;
                    col += legC * halo * 0.18;
                }
            }
            glass = 1.0;
            alpha = 1.0;
        } else {
            col = vec3(0.85, 0.85, 0.95) * uGlow * exp(-max(minD, 0.0) / (0.035 + pxW));
            glass = 1.0;
            alpha = clamp(uGlow * exp(-max(minD, 0.0) / (0.035 + pxW)) * 3.5, 0.0, 0.55);
        }
    }

    col = 1.0 - exp(-col * 1.35);
    col = mix(col, legC, legA);
    return uBg + col * glass * (1.0 - uBg);
}

const vec2 RG[5] = vec2[5](vec2(0.0), vec2(0.125, 0.375), vec2(-0.375, 0.125), vec2(0.375, -0.125), vec2(-0.125, -0.375));

void main() {
    vec2 frag = gl_FragCoord.xy;
    vec3 outC = vec3(0.0);
    float outA = 0.0;
    float n = 0.0;
    bool edge = false;
    for (int i = 0; i < 5; i++) {
        float sg;
        float aa;
        vec3 c = sampleAt(frag + RG[i], sg, aa);
        if (i == 0) {
            vec3 fc = fwidth(c);
            edge = fwidth(sg) > 0.5 || max(fc.r, max(fc.g, fc.b)) > 0.12;
        }
        outC += c;
        outA += aa;
        n += 1.0;
        if (!edge) break;
    }
    outC /= n;
    outA /= n;

    vec2 nd = (frag - 0.5 * uRes) / (0.5 * uRes);
    outC *= 1.0 - uVig * smoothstep(0.2, 1.4, length(nd));
    uvec2 cell = uvec2(frag);
    float r = float(hashU(uvec3(cell, uint(uSeed))) >> 8) / 16777216.0;
    float lum = dot(outC, vec3(0.299, 0.587, 0.114));
    outC += (r - 0.5) * uGrain * (0.25 + 0.75 * smoothstep(0.0, 0.35, lum) * (1.0 - 0.6 * lum));
    outColor = vec4(clamp(outC, 0.0, 1.0), clamp(outA, 0.0, 1.0));
}`;

    const D2R = Math.PI / 180;
    const PRINT_TEX = 1024;
    const TOP_ROUND = 0.07;
    const EYE = 13;
    const LEGEND = 'DV';

    const DEFAULTS = {
        turn: 41,
        elevation: 47,
        capHeight: 61,
        topRatio: 67,
        cornerRadius: 8,
        dishDepth: 4,
        wall: 10,
        tiltRange: 12,
        nodRange: 5,
        bobAmount: 5,
        driftPeriod: 8000,
        lightPeriod: 12000,
        pressInterval: 6,
        pressDepth: 10,
        pressTilt: 2,
        pressDamping: 52,
        ior: 155,
        lightIntensity: 100,
        rimStrength: 100,
        rimPower: 30,
        glow: 18,
        light1Color: '#5227ff',
        light1Angle: 172,
        light2Color: '#8a6fff',
        light2Angle: 152,
        light3Color: '#ffffff',
        light3Angle: 186,
        light4Color: '#b3a3ff',
        light4Angle: 183,
        keyColor: '#ffffff',
        keyAngle: 0,
        keyHeight: 65,
        grain: 28,
        vignette: 0
    };

    const clampN = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const num = (v, fb) => (typeof v === 'number' && isFinite(v) ? v : fb);

    const colorCache = new Map();
    const toRgb = (value, fallback) => {
        if (colorCache.has(value)) return colorCache.get(value);
        let out = null;
        const hex = String(value || '').match(/#([0-9a-f]{3,8})/i);
        if (hex) {
            let h = hex[1];
            if (h.length === 3 || h.length === 4) h = h.split('').map((x) => x + x).join('');
            out = [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
        }
        const res = out && out.every((x) => isFinite(x)) ? out : fallback;
        if (colorCache.size > 100) colorCache.clear();
        colorCache.set(value, res);
        return res;
    };

    const bezier = (x1, y1, x2, y2, x) => {
        let lo = 0;
        let hi = 1;
        let t = x;
        for (let i = 0; i < 20; i++) {
            const bx = 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t;
            if (bx < x) lo = t;
            else hi = t;
            t = (lo + hi) / 2;
        }
        return 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t;
    };

    const drawLegend = (ctx, text, font) => {
        const N = PRINT_TEX;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, N, N);
        ctx.translate(N / 2, N / 2);
        const family = font.fontFamily;
        const weight = font.fontWeight;
        const style = font.fontStyle || 'normal';
        let px = 440;
        const set = () => {
            ctx.font = `${style} ${weight} ${px}px ${family}`;
        };
        set();
        try {
            ctx.letterSpacing = font.letterSpacing || '0px';
        } catch (e) {
            // ignore
        }
        const w = ctx.measureText(text).width;
        if (w > N * 0.9) {
            px = Math.max(10, (px * N * 0.9) / w);
            set();
        }
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, 0, px * 0.04);
    };

    const compile = (gl, type, source) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.error('keycap shader:', gl.getShaderInfoLog(shader));
            gl.deleteShader(shader);
            return null;
        }
        return shader;
    };

    const link = (gl) => {
        const vs = compile(gl, gl.VERTEX_SHADER, VERT);
        const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
        if (!vs || !fs) return null;
        const program = gl.createProgram();
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            console.error('keycap link:', gl.getProgramInfoLog(program));
            gl.deleteProgram(program);
            return null;
        }
        return program;
    };

    const NAMES = [
        'uCentre', 'uPx', 'uRoll', 'uInv', 'uOff', 'uTarget', 'uElev', 'uShape', 'uDish', 'uIor',
        'uWall', 'uEnvRot', 'uC0', 'uC1', 'uC2', 'uC3', 'uAz', 'uKeyCol', 'uKeyDir', 'uPtr', 'uPtrGain', 'uPL',
        'uLight', 'uRim', 'uRimPow', 'uGlow', 'uLegend', 'uLegendCol', 'uLegendSize', 'uLegLod', 'uTint', 'uBg', 'uGrain',
        'uSeed', 'uVig', 'uRes'
    ];

    const init = () => {
        const root = document.getElementById('keycapStage');
        const canvas = document.getElementById('keycapCanvas');
        if (!root || !canvas) return;
        if (!window.matchMedia('(min-width: 1025px)').matches) return;

        const gl = canvas.getContext('webgl2', {
            alpha: true,
            premultipliedAlpha: false,
            antialias: false,
            depth: false,
            stencil: false,
            powerPreference: 'high-performance'
        });
        if (!gl) return;
        const program = link(gl);
        if (!program) return;
        gl.useProgram(program);

        const slot = {};
        for (const name of NAMES) slot[name] = gl.getUniformLocation(program, name);
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        const tex = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
        gl.uniform1i(slot.uLegend, 0);

        const legendCanvas = document.createElement('canvas');
        legendCanvas.width = PRINT_TEX;
        legendCanvas.height = PRINT_TEX;
        const legendCtx = legendCanvas.getContext('2d');
        const font = { fontFamily: '"Unbounded", "Segoe UI", sans-serif', fontWeight: 700, fontStyle: 'normal', letterSpacing: '0em' };
        let legendDirty = true;

        const uploadLegend = () => {
            drawLegend(legendCtx, LEGEND, font);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, tex);
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
            gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, legendCanvas);
            gl.generateMipmap(gl.TEXTURE_2D);
            legendDirty = false;
        };
        uploadLegend();
        if (document.fonts && document.fonts.load) {
            document.fonts.load('700 64px Unbounded', LEGEND).then(() => {
                legendDirty = true;
                wake();
            }).catch(() => {});
        }

        let cssW = Math.max(1, root.clientWidth);
        let cssH = Math.max(1, root.clientHeight);
        let scale = 1;

        const applySize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 1.35);
            scale = dpr;
            canvas.width = Math.max(1, Math.round(cssW * scale));
            canvas.height = Math.max(1, Math.round(cssH * scale));
        };
        applySize();

        const ro = new ResizeObserver((entries) => {
            const r = entries[0].contentRect;
            cssW = Math.max(1, r.width);
            cssH = Math.max(1, r.height);
            applySize();
            wake();
        });
        ro.observe(root);

        const ptr = { cx: 0, cy: 0, x: 0, y: 0, over: false, down: false, moved: false };
        const onMove = (e) => {
            ptr.cx = e.clientX;
            ptr.cy = e.clientY;
            ptr.over = true;
            ptr.moved = true;
            wake();
        };
        const onLeave = () => {
            ptr.over = false;
            ptr.down = false;
            wake();
        };
        const onDown = (e) => {
            ptr.down = true;
            onMove(e);
        };
        const onUp = () => {
            ptr.down = false;
            wake();
        };
        root.addEventListener('pointerenter', onMove);
        root.addEventListener('pointermove', onMove);
        root.addEventListener('pointerleave', onLeave);
        root.addEventListener('pointerdown', onDown);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onLeave);

        const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
        const state = {
            t: 0,
            press: 0,
            pv: 0,
            over: 0,
            rest: 0,
            lx: 0,
            ly: 0,
            lvx: 0,
            lvy: 0,
            gx: 0,
            gy: 0
        };
        let raf = 0;
        let last = 0;
        let visible = true;

        const wake = () => {
            if (!raf && visible && !document.hidden) raf = requestAnimationFrame(loop);
        };

        const io = new IntersectionObserver((entries) => {
            visible = entries.some((entry) => entry.isIntersecting);
            if (visible) {
                last = 0;
                wake();
            }
        }, { threshold: 0.01 });
        io.observe(root);
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
                last = 0;
                wake();
            }
        });

        const inv = new Float32Array(9);
        const A = DEFAULTS;

        const loop = (now) => {
            raf = 0;
            if (!visible || document.hidden) return;
            const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
            last = now;
            if (!reducedMotion) state.t += dt * 1;
            if (reducedMotion) state.t = 0;

            if (ptr.moved) {
                ptr.moved = false;
                const r = root.getBoundingClientRect();
                ptr.x = clampN(((ptr.cx - r.left) / Math.max(1, r.width)) * 2 - 1, -1, 1);
                ptr.y = clampN(1 - ((ptr.cy - r.top) / Math.max(1, r.height)) * 2, -1, 1);
            }

            const e = clampN(A.elevation, 5, 85) * D2R;
            const ce = Math.cos(e);
            const se = Math.sin(e);
            const bw = 1;
            const tw = clampN(A.topRatio, 30, 100) / 100;
            const hh = (2 * clampN(A.capHeight, 10, 150)) / 100;
            const hU = hh * ce + (tw + bw) * Math.SQRT2 * se;
            const wU = 2 * bw * Math.SQRT2;
            const ty0 = (hh * ce + (tw - bw) * Math.SQRT2 * se) / (2 * ce);
            const sizePx = Math.max(20, Math.min(440, cssH * 0.9, (cssW * 0.9 * hU) / wU));
            const pxU = (sizePx * scale) / hU;

            const on = ptr.over;
            const hv = 1;
            const keyR = Math.max(10, sizePx * 0.5);
            const kx = ((ptr.x * 0.5 + 0.5) * cssW - cssW * 0.5) / keyR;
            const ky = ((ptr.y * 0.5 + 0.5) * cssH - cssH * 0.5) / keyR;
            const dist = Math.hypot(kx, ky);
            const near = on ? Math.exp(-Math.pow(Math.max(0, dist - 1) / 1.6, 2)) : 0;
            const restOn = on && dist < 1.05 ? 1 : 0;
            const tx = on ? clampN(kx / 1.3, -1, 1) * near : 0;
            const ty = on ? clampN(ky / 1.3, -1, 1) * near : 0;
            const ks = 1 - Math.exp(-dt * 6);
            state.over += (near - state.over) * ks;
            state.rest += (restOn - state.rest) * (1 - Math.exp(-dt * 9));
            const w0 = 7;
            state.lvx += (w0 * w0 * (tx - state.lx) - 2 * w0 * state.lvx) * dt;
            state.lvy += (w0 * w0 * (ty - state.ly) - 2 * w0 * state.lvy) * dt;
            state.lx += state.lvx * dt;
            state.ly += state.lvy * dt;
            const kf = 1 - Math.exp(-dt * 14);
            state.gx += ((on ? ptr.x : 0) - state.gx) * kf;
            state.gy += ((on ? ptr.y : 0) - state.gy) * kf;

            const interval = Math.max(2, A.pressInterval);
            const ph = state.t % interval;
            let drive = -1;
            if (!reducedMotion && ph < 0.2) drive = ph < 0.12 ? bezier(0.55, 0, 1, 0.45, ph / 0.12) : 1;
            const target = reducedMotion ? 0 : ptr.down ? 1 : state.rest * 0.32;
            if (reducedMotion) {
                state.press = 0;
                state.pv = 0;
            } else if (drive >= 0 && drive >= state.press) {
                state.press = drive;
                state.pv = 0;
            } else {
                const k0 = 14;
                const z = clampN(A.pressDamping, 5, 200) / 100;
                const n = 4;
                const hs = dt / n;
                for (let i = 0; i < n; i++) {
                    const a = -k0 * k0 * (state.press - target) - 2 * z * k0 * state.pv;
                    state.pv += a * hs;
                    state.press += state.pv * hs;
                }
            }

            const Pd = Math.max(0.5, A.driftPeriod / 1000);
            const T = state.t;
            const lean = state.over;
            const calm = 1 - 0.65 * clampN(state.over, 0, 1);
            const yaw = A.turn + A.tiltRange * calm * Math.sin((2 * Math.PI * T) / Pd) + lean * 30 * state.lx;
            const nod = A.nodRange * calm * Math.sin((2 * Math.PI * T) / (Pd * 0.75)) - lean * 18 * state.ly + A.pressTilt * state.press;
            const bob = hU * (A.bobAmount / 100) * Math.sin((2 * Math.PI * T) / (Pd * 0.5)) * calm;
            const lift = hU * 0.05 * Math.max(0, state.over - state.rest);
            const pull = 0.1 * bw * state.lx * lean;
            const drop = hU * (A.pressDepth / 100) * state.press;

            const cy = Math.cos(yaw * D2R);
            const sy = Math.sin(yaw * D2R);
            const cx = Math.cos(nod * D2R);
            const sx = Math.sin(nod * D2R);
            inv[0] = cy;
            inv[1] = 0;
            inv[2] = sy;
            inv[3] = sx * sy;
            inv[4] = cx;
            inv[5] = -sx * cy;
            inv[6] = -cx * sy;
            inv[7] = sx;
            inv[8] = cx * cy;

            const face = 2 * tw;
            const textPx = 440;
            if (legendDirty && legendCtx) uploadLegend();

            const ior = clampN(A.ior, 100, 250) / 100;
            const sp = (60 / 50) * 0.09 * (1 + 0.4 * clampN(state.press, 0, 1)) * (1 + 0.7 * state.over);

            const W = canvas.width;
            const H = canvas.height;
            const rc = 1;
            const rs = 0;

            gl.viewport(0, 0, W, H);
            gl.useProgram(program);
            gl.bindVertexArray(vao);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, tex);

            gl.uniform2f(slot.uRes, W, H);
            gl.uniform2f(slot.uCentre, W * 0.5, H * 0.5);
            gl.uniform1f(slot.uPx, pxU);
            gl.uniform2f(slot.uRoll, rc, rs);
            gl.uniformMatrix3fv(slot.uInv, false, inv);
            gl.uniform3f(slot.uOff, pull, bob + lift - drop, 0);
            gl.uniform3f(slot.uTarget, 0, ty0, 0);
            gl.uniform1f(slot.uElev, e);
            gl.uniform4f(slot.uShape, bw, tw, hh, (A.cornerRadius / 100) * 2);
            const dish = (A.dishDepth / 100) * 2;
            gl.uniform3f(slot.uDish, 3.0, dish, TOP_ROUND);
            const wall = (A.wall / 100) * bw;
            gl.uniform2f(slot.uWall, wall, wall > 0 ? hh - dish - wall : 0);
            gl.uniform2f(slot.uIor, ior, sp);
            gl.uniform1f(slot.uEnvRot, 22 * D2R * Math.sin((2 * Math.PI * T) / (A.lightPeriod / 1000)) + lean * 0.4 * state.lx);
            const c0 = toRgb(A.light1Color, [1, .35, .16]);
            const c1 = toRgb(A.light2Color, [1, .25, .66]);
            const c2 = toRgb(A.light3Color, [.23, .36, 1]);
            const c3 = toRgb(A.light4Color, [.85, .84, .9]);
            gl.uniform3fv(slot.uC0, c0);
            gl.uniform3fv(slot.uC1, c1);
            gl.uniform3fv(slot.uC2, c2);
            gl.uniform3fv(slot.uC3, c3);
            gl.uniform4f(slot.uAz, A.light1Angle * D2R, A.light2Angle * D2R, A.light3Angle * D2R, A.light4Angle * D2R);
            const keyc = toRgb(A.keyColor, [1, 1, 1]);
            gl.uniform3fv(slot.uKeyCol, keyc);
            gl.uniform2f(slot.uKeyDir, A.keyAngle * D2R, A.keyHeight * D2R);
            const ptrPx = Math.max(8, sizePx * scale * 0.32);
            gl.uniform3f(slot.uPtr, (state.gx * .5 + .5) * W, (state.gy * .5 + .5) * H, ptrPx);
            gl.uniform1f(slot.uPtrGain, reducedMotion ? 0 : state.over);
            gl.uniform4f(slot.uPL, state.lx * .7, state.ly * .35, reducedMotion ? 0 : state.over, 0);
            gl.uniform1f(slot.uLight, (A.lightIntensity / 100) * 2.7 * (1 + 0.3 * state.over));
            gl.uniform1f(slot.uRim, (A.rimStrength / 100) * .8 * (1 + .3 * clampN(state.press, 0, 1)) * (1 + .35 * state.over));
            gl.uniform1f(slot.uRimPow, Math.max(.5, A.rimPower / 10));
            gl.uniform1f(slot.uGlow, (A.glow / 100) * .6 * (1 + .5 * state.over));
            gl.uniform3f(slot.uLegendCol, 1, 1, 1);
            gl.uniform1f(slot.uLegendSize, face);
            gl.uniform1f(slot.uLegLod, Math.max(0, Math.log2(((PRINT_TEX / face) * .75) / Math.max(1e-3, pxU))));
            gl.uniform1f(slot.uTint, 1);
            gl.uniform3f(slot.uBg, 0, 0, 0);
            gl.uniform1f(slot.uGrain, (A.grain / 100) * .25);
            gl.uniform1f(slot.uSeed, (now * .06) % 4096);
            gl.uniform1f(slot.uVig, 0);
            gl.drawArrays(gl.TRIANGLES, 0, 3);

            if (!reducedMotion) raf = requestAnimationFrame(loop);
        };

        applySize();
        wake();
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
