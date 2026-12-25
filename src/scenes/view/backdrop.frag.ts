/**
 * Everything behind the game, drawn on the graphics card once for every pixel in every frame: the place where the level
 * is, the blizzard, and the ragged line between them. Between two shades it mixes them in a fixed pattern, as old
 * consoles did (dithering).
 *
 * The strips of forest, fairground, crowd and club lie below each other in one picture. See backdrop() in tools/art/scenery.py.
 */
export const BACKDROP = `
#pragma phaserTemplate(shaderName)
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uStrips;
uniform float uTurn;
uniform float uFlash;
uniform float uScroll;
uniform float uTime;
uniform float uPulse;
uniform float uFront;
uniform float uPlace; // 0 is the festival, and 1 is the jazz club.
varying vec2 outTexCoord;

const vec2 SIZE = vec2(480.0, 270.0);
const float SHEET = 986.0;
const vec2 MOON = vec2(330.0, 70.0);

float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }

// One strip, standing on the bottom edge and moving at its own speed. That is what makes a flat picture look deep.
vec4 strip(vec2 pixel, float top, float height, float speed) {
  float y = pixel.y - (SIZE.y - height);
  if (y < 0.0) return vec4(0.0);
  float x = mod(pixel.x + floor(uScroll * speed), SIZE.x);
  return texture2D(uStrips, vec2((x + 0.5) / SIZE.x, 1.0 - (top + y + 0.5) / SHEET));
}

vec3 stormShade(float level) {
  if (level < 1.0) return vec3(13.0, 14.0, 20.0) / 255.0;
  if (level < 2.0) return vec3(21.0, 23.0, 32.0) / 255.0;
  if (level < 3.0) return vec3(31.0, 34.0, 46.0) / 255.0;
  if (level < 4.0) return vec3(45.0, 49.0, 64.0) / 255.0;
  if (level < 5.0) return vec3(64.0, 69.0, 86.0) / 255.0;
  if (level < 6.0) return vec3(92.0, 98.0, 116.0) / 255.0;
  if (level < 7.0) return vec3(140.0, 146.0, 160.0) / 255.0;
  return vec3(208.0, 211.0, 216.0) / 255.0;
}

vec3 storm(vec2 pixel, float dither) {
  vec4 s = strip(pixel, 202.0, 112.0, 110.0);
  if (s.a > 0.5) return s.rgb;
  s = strip(pixel, 110.0, 92.0, 45.0);
  if (s.a > 0.5) return s.rgb;
  s = strip(pixel, 0.0, 110.0, 8.0);
  if (s.a > 0.5) return s.rgb;

  vec2 d = pixel - MOON;
  float disc = length(d);
  float r = length(d * vec2(1.0, 1.25));
  float a = atan(d.y * 1.25, d.x) + uTurn;
  float cloud = sin(3.0 * a + r * 0.042) * 0.75
    + sin(6.0 * a + r * 0.1 + sin(r * 0.05) * 1.5) * 0.4
    + sin(9.0 * a - r * 0.03) * 0.15;
  float level = 2.0 + max(0.0, 2.2 - r / 80.0)
    + cloud * 1.05 * clamp((r - 26.0) / 30.0, 0.0, 1.0)
    + max(0.0, (pixel.y - 190.0) / 90.0)
    + uFlash * (1.0 + cloud);
  if (disc < 27.0) {
    bool crater = length(d + vec2(9.0, -4.0)) < 6.0 || length(d + vec2(-10.0, 8.0)) < 5.0 || length(d + vec2(-6.0, -12.0)) < 4.0;
    level = crater ? 5.8 : 6.7;
  }
  return stormShade(clamp(level + dither * 0.8, 0.0, 7.0));
}

vec3 nightShade(float level) {
  if (level < 1.0) return vec3(15.0, 10.0, 32.0) / 255.0;
  if (level < 2.0) return vec3(24.0, 15.0, 48.0) / 255.0;
  if (level < 3.0) return vec3(37.0, 21.0, 68.0) / 255.0;
  if (level < 4.0) return vec3(54.0, 28.0, 90.0) / 255.0;
  if (level < 5.0) return vec3(78.0, 36.0, 112.0) / 255.0;
  if (level < 6.0) return vec3(108.0, 46.0, 128.0) / 255.0;
  return vec3(142.0, 60.0, 140.0) / 255.0;
}

vec3 festival(vec2 pixel, float dither) {
  // The crowd jumps on the beat, the ones in front higher than the others.
  vec4 s = strip(pixel + vec2(0.0, floor(uPulse * 3.0)), 496.0, 76.0, 60.0);
  if (s.a > 0.5) return s.rgb * 0.85;
  s = strip(pixel + vec2(0.0, floor(uPulse * 1.9)), 444.0, 52.0, 32.0);
  if (s.a > 0.5) return s.rgb * 0.85;
  s = strip(pixel - vec2(0.0, 6.0), 314.0, 130.0, 12.0);
  if (s.a > 0.5) return s.rgb * (0.5 + uPulse * 0.16); // Dimmed, so nobody takes the lights for a shot.

  float level = 0.4 + pixel.y / 270.0 * 4.6 + uPulse * 0.5;
  vec3 beams = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    float n = float(i);
    vec2 from = pixel - vec2(60.0 + n * 122.0 - mod(uScroll * 12.0, 122.0), 268.0);
    float angle = sin(uTime * 0.55 + n * 1.9) * 0.55;
    float across = abs(from.x * cos(angle) + from.y * sin(angle));
    float along = from.x * sin(angle) - from.y * cos(angle);
    if (along < 0.0) continue;
    float light = 1.0 - across / (3.0 + along * 0.09);
    if (light + dither * 0.7 < 0.25) continue;
    vec3 color = mod(n, 3.0) < 0.5 ? vec3(1.0, 0.35, 0.8) : mod(n, 3.0) < 1.5 ? vec3(0.3, 0.85, 1.0) : vec3(0.7, 0.5, 1.0);
    beams += color * (0.1 + uPulse * 0.05) * (1.0 - along / 330.0);
  }
  vec3 color = nightShade(clamp(level + dither * 0.9, 0.0, 6.0)) + beams;
  vec2 cell = floor(pixel / 13.0);
  float chance = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
  bool star = chance > 0.86 && pixel.y < 130.0 && all(equal(mod(pixel, 13.0), floor(vec2(chance * 97.0, chance * 57.0) - 13.0 * floor(vec2(chance * 97.0, chance * 57.0) / 13.0))));
  return star ? color + 0.3 : color;
}

// Two layers of smoke that drift past each other.
float smoke(vec2 pixel) {
  vec2 p = pixel * vec2(0.013, 0.028) + vec2(uTime * 0.05 + uScroll * 0.1, 0.0);
  float a = sin(p.x * 2.1 + sin(p.y * 2.7 + uTime * 0.21) * 1.7) + sin(p.y * 3.3 - p.x * 1.3 + uTime * 0.17);
  float b = sin(p.x * 4.7 - uTime * 0.13 + sin(p.y * 5.1) * 1.2) * 0.6;
  return (a + b) / 2.6;
}

vec3 club(vec2 pixel, float dither) {
  // They sit through anything, but their ears follow the beat.
  vec4 s = strip(pixel + vec2(0.0, floor(uPulse * 1.6)), 902.0, 84.0, 60.0);
  if (s.a > 0.5) return s.rgb;
  s = strip(pixel, 842.0, 60.0, 32.0);
  if (s.a > 0.5) return s.rgb * 0.9;
  vec3 color = strip(pixel, 572.0, 270.0, 12.0).rgb * 0.74;
  // Light falls from the lamps, and the smoke is what makes it visible.
  float x = mod(pixel.x + floor(uScroll * 12.0), SIZE.x);
  float haze = smoke(pixel);
  for (int i = 0; i < 4; i++) {
    float lamp = i == 0 ? 222.0 : i == 1 ? 300.0 : i == 2 ? 392.0 : 462.0;
    float across = abs(x - lamp);
    across = min(across, SIZE.x - across);
    float down = pixel.y - 41.0;
    if (down < 0.0) continue;
    float light = (1.0 - across / (9.0 + down * 0.42)) * (1.0 - down / 240.0);
    if (light + haze * 0.18 + dither * 0.3 > 0.3) color += vec3(0.1, 0.066, 0.05) * (0.8 + uPulse * 0.25);
  }
  float level = haze + dither * 1.1;
  if (level > 0.75) color = mix(color, vec3(0.42, 0.52, 0.62), 0.13);
  else if (level > 0.25) color = mix(color, vec3(0.42, 0.52, 0.62), 0.06);
  return color;
}

void main() {
  vec2 pixel = floor(vec2(outTexCoord.x, 1.0 - outTexCoord.y) * SIZE);
  float dither = bayer4(pixel) - 0.5;
  // The edge of the blizzard is never still.
  float edge = uFront
    + sin(pixel.y * 0.045 + uTime * 1.3) * 13.0
    + sin(pixel.y * 0.12 - uTime * 2.1) * 6.0
    + sin(pixel.y * 0.31 + uTime * 3.7) * 2.5;
  float ahead = pixel.x - edge;
  vec3 color;
  if (ahead + dither * 34.0 < 0.0) {
    color = storm(pixel, dither);
    float powder = 1.0 - abs(ahead) / 30.0; // Snow whirled up along the edge.
    if (powder > 0.0 && powder * 0.75 + dither > 0.62) color = vec3(0.62, 0.65, 0.71);
  } else {
    color = uPlace > 0.5 ? club(pixel, dither) : festival(pixel, dither);
  }
  gl_FragColor = vec4(color, 1.0);
}
`;
