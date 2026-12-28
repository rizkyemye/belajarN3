// Kubah langit: gradasi, matahari atau bulan, bintang, dan awan yang bergerak, semuanya dihitung di shader. Selalu di belakang segalanya.
import * as T from './three.min.mjs';

/* [cakrawala, atas, warna awan, bayangan awan, banyak awan 0..1, matahari 0..1, malam 0..1] */
const SUASANA = {
  cerah: ['#d3effb', '#4fb0ee', '#ffffff', '#c3ddf0', 0.46, 1, 0], hujan: ['#a9bccb', '#74899c', '#c2ced8', '#7e92a4', 0.92, 0, 0],
  dingin: ['#d5e3ee', '#a3c3dc', '#ffffff', '#c4d3df', 0.7, 0.45, 0], malam: ['#46507f', '#141a3c', '#5b6698', '#2c3563', 0.36, 0, 1],
};
const VERTEKS = 'varying vec3 vArah; void main() { vArah = position; gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.)).xyww; }';
const FRAGMEN = `varying vec3 vArah; uniform vec3 tepi, atas, awan, teduh, surya; uniform float banyak, matahari, malam, waktu;
float acak(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float derau(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(acak(i), acak(i + vec2(1., 0.)), f.x), mix(acak(i + vec2(0., 1.)), acak(i + vec2(1., 1.)), f.x), f.y); }
float gumpal(vec2 p) { float n = 0., k = .5; for (int i = 0; i < 5; i++) { n += derau(p) * k; p = p * 2.03 + 11.7; k *= .5; } return n; }
void main() {
  vec3 a = normalize(vArah); float t = max(a.y, 0.); vec3 w = mix(tepi, atas, pow(smoothstep(0., .75, t), .75)); float s = max(dot(a, surya), 0.);
  w += vec3(1., .82, .5) * matahari * (pow(s, 9.) * .16 + pow(s, 90.) * .3); w = mix(w, vec3(1., .97, .86), matahari * smoothstep(.9975, .9986, s));
  if (malam > 0.) { vec2 q = vec2(atan(a.x, a.z) * 46., a.y * 72.), i = floor(q), f = fract(q) - .5; float b = acak(i); w += malam * step(.93, b) * smoothstep(.16, .02, length(f - (vec2(acak(i + 3.), acak(i + 7.)) - .5) * .6)) * (.55 + .45 * sin(waktu * 2. + b * 90.)) * smoothstep(.04, .25, t); float bl = max(dot(a, normalize(vec3(-.45, .5, -.74))), 0.); w += malam * vec3(.6, .65, .9) * pow(bl, 60.) * .25; w = mix(w, vec3(1., .97, .86), malam * smoothstep(.9972, .9979, bl) * (1. - .85 * smoothstep(.9972, .9979, dot(a, normalize(vec3(-.425, .515, -.745)))))); }
  if (a.y > .015) { vec2 p = a.xz / (a.y + .16) * 1.15 + vec2(waktu * .012, waktu * .004); float n = gumpal(p), m = smoothstep(1. - banyak, 1. - banyak + .2, n + .24), l = gumpal(p + surya.xz * .16); vec3 c = mix(awan, teduh, smoothstep(-.02, .16, l - n + .06) * .75); w = mix(w, c, m * smoothstep(.015, .17, a.y) * .95); }
  gl_FragColor = vec4(w, 1.);
  #include <colorspace_fragment>
}`;
/** Kubah langit untuk sebuah adegan. setel(suasana) mengganti cuaca atau malam; maju(dt) menggerakkan awan. */
export function kubahLangit(suasana = 'cerah') {
  const u = { tepi: { value: new T.Color() }, atas: { value: new T.Color() }, awan: { value: new T.Color() }, teduh: { value: new T.Color() }, surya: { value: new T.Vector3(0.42, 0.42, -0.8).normalize() }, banyak: { value: 0 }, matahari: { value: 0 }, malam: { value: 0 }, waktu: { value: Math.random() * 400 } };
  const o = new T.Mesh(new T.SphereGeometry(1, 32, 20), new T.ShaderMaterial({ uniforms: u, vertexShader: VERTEKS, fragmentShader: FRAGMEN, side: T.BackSide, depthWrite: false, fog: false })); o.frustumCulled = false; o.renderOrder = -10; o.raycast = () => {};
  o.setel = (n) => { const [a, b, c, d, e, f, g] = SUASANA[n] || SUASANA.cerah; u.tepi.value.set(a); u.atas.value.set(b); u.awan.value.set(c); u.teduh.value.set(d); u.banyak.value = e; u.matahari.value = f; u.malam.value = g; }; o.maju = (dt) => { u.waktu.value += dt; }; o.setel(suasana); return o;
}
export const cakrawala = (n) => (SUASANA[n] || SUASANA.cerah)[0];
