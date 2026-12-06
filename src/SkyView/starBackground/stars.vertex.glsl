attribute float visualMagnitude;
attribute vec3 color;

uniform float starBrightness;

varying vec3 vColor;

void main() {
  vColor = color * starBrightness;

  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);

  // Each step of 5 magnitudes corresponds to a factor of 100 in brightness;
  // approximate the perceived size falloff with an exponential curve.
  gl_PointSize = max(2.0, 16.0 * pow(2.512, -visualMagnitude / 2.0));

  gl_Position = projectionMatrix * mvPosition;
}