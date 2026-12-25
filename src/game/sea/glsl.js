// glsl.js: THE LIGHT UNDER THE SEA, for every surface that stands in it: the ground (earth/land.js), and what lives there (under.js).
// The day comes down through the water and loses its red first; the waves gather it into moving nets in the shallows; a lamp goes
// with the eye. How far one sees, and the colour things go to, are the water's own.
import { FADE } from './bed.mjs';
export const SEA = `uniform float uUnder, uSeaT, uClear; uniform vec3 uSeaDay, uSeaSun, uWater; uniform vec4 uLamp;
float net(vec2 p) { float t = uSeaT * 0.55; vec2 q = p; float c = 0.0; for (int i = 0; i < 3; i++) { float k = float(i) * 1.7 + 1.0; q += vec2(sin(p.y * 1.13 + t * k * 0.7 + k), cos(p.x * 1.21 - t * k * 0.6 + k * 2.0)) * 0.55; c += abs(sin(q.x * 1.3 + k) + cos(q.y * 1.4 - k)); p = mat2(0.8, 0.6, -0.6, 0.8) * p * 1.25; } c = c / 3.0; return pow(clamp(1.15 - c * 0.72, 0.0, 1.0), 3.0) * 4.2; }
vec3 seaLit(vec3 w, vec3 n, vec3 alb) { float d = max(-w.y, 0.0), up = 0.5 + 0.5 * n.y; vec3 day = exp(-d * vec3(${FADE.join(', ')})) * uSeaDay;
  float sun = max(dot(n, uSeaSun), 0.0), nets = mix(1.0, net((w.xz + uSeaSun.xz * d) * 0.62), 0.8 * exp(-d / 16.0));
  vec3 L = day * (0.10 + 0.34 * up + 0.85 * sun * nets), to = uLamp.xyz - w; float r = length(to); L += vec3(1.0, 0.94, 0.82) * exp(-r * vec3(0.062, 0.030, 0.026)) * uLamp.w * (0.25 + 0.75 * max(dot(n, to / max(r, 0.01)), 0.0)) / (1.0 + r * r * 0.004);
  return alb * L; }
vec3 waterAt(vec3 dir) { return uWater * mix(0.35, 1.0, smoothstep(-0.9, 0.35, dir.y)) * (1.0 + 1.3 * smoothstep(0.2, 1.0, dir.y)); }
vec3 seaFar(vec3 c, vec3 w, vec3 eye) { vec3 v = w - eye; float r = length(v); return mix(waterAt(v / max(r, 0.001)), c, exp(-pow(r / uClear, 1.4) * 1.6)); }
`;
