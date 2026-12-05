varying vec3 vColor;

void main() {
  vec2 centeredCoord = gl_PointCoord * 2.0 - 1.0;
  float distSquared = dot(centeredCoord, centeredCoord);

  float alpha = 1.0 - smoothstep(0.3, 0.45, distSquared);

  gl_FragColor = vec4(vColor, alpha);
}