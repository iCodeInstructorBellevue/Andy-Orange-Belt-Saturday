varying vec2 vUv;

void main() {
    vUv = position.xy; // PlaneGeometry(2, 2) provides -1 to 1 coordinates directly
    gl_Position = vec4(position.xy, 0.0, 1.0);
}
