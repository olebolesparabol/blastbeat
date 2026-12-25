/**
 * The sky: clouds that turn around the moon, in eight shades of grey. It runs on the graphics card, once for
 * every pixel in every frame. Between two shades it mixes them in a fixed pattern, as old consoles did (dithering).
 */
export const SKY = `
#pragma phaserTemplate(shaderName)
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform float uTurn;
uniform float uFlash;
varying vec2 outTexCoord;

const vec2 MOON = vec2(330.0, 70.0);

float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }

vec3 shade(float level) {
  if (level < 1.0) return vec3(13.0, 14.0, 20.0) / 255.0;
  if (level < 2.0) return vec3(21.0, 23.0, 32.0) / 255.0;
  if (level < 3.0) return vec3(31.0, 34.0, 46.0) / 255.0;
  if (level < 4.0) return vec3(45.0, 49.0, 64.0) / 255.0;
  if (level < 5.0) return vec3(64.0, 69.0, 86.0) / 255.0;
  if (level < 6.0) return vec3(92.0, 98.0, 116.0) / 255.0;
  if (level < 7.0) return vec3(140.0, 146.0, 160.0) / 255.0;
  return vec3(208.0, 211.0, 216.0) / 255.0;
}

void main() {
  vec2 pixel = floor(vec2(outTexCoord.x, 1.0 - outTexCoord.y) * vec2(480.0, 270.0));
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
  level = clamp(level + (bayer4(pixel) - 0.5) * 0.8, 0.0, 7.0);
  gl_FragColor = vec4(shade(level), 1.0);
}
`;
