/**
 * 움직이는 유리 구슬을 그리는 셰이더. 다섯 구슬이 같은 유리를 쓰고 속만 다르다.
 * 멈춘 그림(public/orbs)과 같은 색과 모양이고, 셰이더를 못 쓰면 그 그림이 대신 보인다.
 */
export const VERTEX = `
attribute vec2 at;
varying vec2 p;
void main() { p = at * 1.01; gl_Position = vec4(at, 0., 1.); }`;

export const FRAGMENT = `
precision highp float;
varying vec2 p;
uniform float time;    // 초
uniform float kick;    // 방금 바뀌었으면 1, 가라앉으면 0
uniform float since;   // 바뀐 뒤 지난 초
uniform float pixel;   // 한 픽셀의 크기
uniform float fade;
uniform int kind;      // 0 빈 유리, 1 좋음, 2 건조, 3 번들거림, 4 예민, 5 뾰루지
uniform vec3 tint;     // 유리 색
uniform vec3 edge;     // 테두리 색

const float WALL = .945; // 유리 안벽
const vec3 INTO = vec3(0., .9950, -.0995); // 바라보는 쪽
const vec3 UP = vec3(0., .0995, .9950);
const vec3 WHITE = vec3(1.);

vec4 sum = vec4(0.);
void over(vec3 color, float a) {
  a = clamp(a, 0., 1.);
  sum = vec4(color * a, a) + sum * (1. - a);
}
float line(float v, float w) { return exp(-(v / w) * (v / w)); }
float hash(vec2 v) { v = fract(v * vec2(123.34, 456.21)); v += dot(v, v + 45.32); return fract(v.x * v.y); }
float noise(vec2 v) {
  vec2 i = floor(v), f = fract(v);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float oval(vec2 c, vec2 size, float turn, float soft) {
  float s = sin(turn), k = cos(turn);
  vec2 d = p - c;
  d = vec2(d.x * k + d.y * s, d.y * k - d.x * s) / size;
  return 1. - smoothstep(1. - soft, 1. + soft, length(d));
}
/** 원을 따라 휘는 빛. 각도는 도, 양 끝은 soft만큼 흐려진다. */
float arc(float radius, float width, float from, float to, float soft) {
  float d = mod(degrees(atan(p.y, p.x)) - from, 360.), span = to - from;
  if (d > span) return 0.;
  return smoothstep(0., soft, d) * (1. - smoothstep(span - soft, span, d))
    * (1. - smoothstep(width * .55, width, abs(length(p) - radius)));
}

/* 좋음: 진주가 천천히 떠다니고 표면의 빛이 돈다 */
void pearl() {
  vec2 c = vec2(.018 * sin(time * .8), -.03 + .03 * sin(time * 1.15) + .1 * kick * cos(since * 5.));
  vec2 u = (p - c) / .7;
  float q = length(u);
  float shade = length(p - c - vec2(0., -.05)) / .7;
  over(edge, .3 * (1. - smoothstep(.86, 1.13, shade)));
  if (q > 1.02) return;
  float inside = 1. - smoothstep(1. - pixel * 1.5, 1. + pixel * 1.5, q);
  float d = -.42 * u.x + .55 * u.y + .72 * sqrt(max(0., 1. - q * q));
  vec3 color = mix(vec3(.957, .827, .804), vec3(.953, .812, .796), smoothstep(-.6, -.2, d));
  color = mix(color, vec3(.886, .647, .686), smoothstep(-.2, .12, d));
  color = mix(color, vec3(.918, .706, .749), smoothstep(.12, .42, d));
  color = mix(color, vec3(.965, .835, .855), smoothstep(.42, .72, d));
  color = mix(color, vec3(1., .953, .945), smoothstep(.72, .92, d));
  over(color, inside);
  float a = .45 * sin(time * .5) + 1.2 * kick * sin(since * 3.);
  mat2 turn = mat2(cos(a), sin(a), -sin(a), cos(a));
  vec2 v = turn * u;
  over(vec3(.851, .765, .949), inside * .55 * exp(-pow((v.x + .62) / .4, 2.) - pow((v.y - .05) / .5, 2.)));
  over(vec3(1., .941, .863), inside * .6 * exp(-pow((v.x - .35) / .4, 2.) - pow((v.y + .62) / .25, 2.)));
  over(vec3(.788, .514, .580), inside * .22 * smoothstep(.8, 1., q));
  over(WHITE, inside * .95 * exp(-pow((u.x + .3) / .17, 2.) - pow((u.y - .36) / .15, 2.)));
}

/* 번들거림: 오일이 찰랑인다 */
void oil() {
  float r = length(p), x = p.x, y = p.y;
  float glass = 1. - smoothstep(.949, .961, r);
  float tilt = .055 + .045 * sin(time * 1.1) + .32 * kick * sin(since * 5.2);
  float mid = .05 + tilt * x + (.022 + .03 * kick) * sin(3.1 * x + .6 + 1.4 * time);
  float open = .17 * sqrt(max(0., .912 - x * x));
  float front = mid - open * 1.25, back = mid + open * 1.15;
  float body = (1. - smoothstep(-pixel, pixel, y - front)) * glass;
  float top = smoothstep(-pixel, pixel, y - front) * (1. - smoothstep(-pixel, pixel, y - back)) * glass;
  float deep = clamp((front - y) / .8, 0., 1.);
  over(mix(vec3(.961, .812, .416), vec3(.886, .639, .212), deep), body * (.6 + .22 * deep));
  over(vec3(1., .941, .722), body * .6 * oval(vec2(.12 + .08 * sin(time * .9), -.62), vec2(.5, .2), .24, .7));
  float q = (y - front) / max(back - front, .001);
  float ring = min(length(vec2(x / .93, q * 2. - 1.)), 1.2);
  over(vec3(.965, .847, .522), top * .62);
  over(vec3(.859, .635, .235), top * .55 * smoothstep(.66, 1., ring));
  over(vec3(1., .965, .824), top * line(ring - .74, .07) * (.15 + .65 * x * x));
  // 수면에 번지는 물결
  float wave = length(vec2((x - .12) / .42, (q - .36) / .26));
  over(vec3(1., .976, .878), top * line(wave - 1. - .22 * sin(time * 1.3), .2) * .3);
  over(vec3(.788, .549, .157), line(y - front, .007) * glass * .75);
  over(vec3(1., .984, .902), line(y - front - .014, .007) * glass * .85);
  over(vec3(.847, .643, .271), line(y - back, .006) * glass * .5);
  for (int i = 0; i < 3; i++) {
    float n = float(i), size = .045 - .023 * min(n, 1.) - .006 * max(n - 1., 0.);
    float rise = fract(time * (.05 + .012 * n) + .37 * n + .25);
    vec2 c = vec2(.42 + .11 * (n == 1. ? 1. : 0.) - .08 * (n == 2. ? 1. : 0.) + .015 * sin(time * 1.7 + n * 2.), mix(-.72, -.17, rise));
    float seen = smoothstep(0., .15, rise) * (1. - smoothstep(.85, 1., rise)) * body;
    float b = length(p - c) / size;
    over(vec3(1., .969, .839), seen * .25 * (1. - smoothstep(.9, 1., b)));
    over(vec3(.725, .494, .133), seen * .6 * line(b - 1., .13));
    over(WHITE, seen * .95 * exp(-pow(length(p - c + vec2(size * .35, -size * .35)) / (size * .28), 2.)));
  }
}

/* 예민: 볼터치가 숨 쉬듯 번진다 */
void blush() {
  float inside = 1. - smoothstep(.985, .995, length(p));
  float breath = sin(time * 1.35);
  vec2 d = p - vec2(.03 * sin(time * .7), -.06 + .02 * sin(time * .9));
  d = vec2(d.x * .978 + d.y * .208, d.y * .978 - d.x * .208) / vec2(.86, .64);
  float q = length(d) / (1. + .09 * breath + .22 * kick * sin(since * 4.));
  // 가장자리가 물감처럼 천천히 일렁인다
  q *= 1. + .05 * sin(atan(d.y, d.x) * 3. + time * .8);
  over(vec3(.969, .663, .643), exp(-pow(q / .92, 2.6)) * .6 * inside);
  over(vec3(.941, .463, .486), exp(-pow(q / .66, 2.2)) * (.55 + .1 * breath) * inside);
}

float crest; // 모래 물결의 등성이, 뾰루지의 붉은 정도
float swell(vec2 v, vec2 c, float size, float height, float n) {
  // 젤리처럼 살짝 눌렸다 펴진다
  float squash = .035 * sin(time * 1.6 + n * 1.9) + .2 * kick * sin(since * 9.);
  c.x += .012 * sin(time * 1.1 + n) + .03 * kick * sin(since * 7.);
  size *= 1. - .4 * squash;
  float q = length(v - c) / size;
  crest = max(crest, exp(-pow(q * .82, 4.)));
  float cap = q < .93 ? sqrt(1. - q * q) : .367 * pow(max(0., 1. - (q - .93) / .32), 2.);
  return height * (1. + squash) * (.86 * cap + .14 * exp(-pow(q * .8, 4.)));
}
float ground(vec2 v) {
  if (kind == 2) {
    float w = noise(v * 1.6 + 7.) * 2. - 1.;
    float phase = v.x * .55 + v.y * 1.5 + .3 * sin(v.x * 2.6 + .5) + .35 * w;
    crest = pow(1. - abs(sin(phase * 5.2 - time * .42 - 1.6 * (1. - exp(-since * 1.4)))), 1.3);
    float lean = .035 * sin(time * .55) + .2 * kick * sin(since * 3.4);
    return -.02 + .36 * v.y + lean * v.x + .1 * sin(v.x * 1.9 + .5) + .05 * w
      + .05 * crest * sqrt(max(0., 1. - dot(v, v) / .9));
  }
  crest = 0.;
  float lean = .012 * sin(time * .8) + .08 * kick * sin(since * 4.);
  float z = -.13 + .4 * v.y + lean * v.x + .04 * sin(v.x * 2.2 + .6);
  return z + swell(v, vec2(-.08, -.2), .33, .3, 0.) + swell(v, vec2(.44, -.02), .17, .15, 1.)
    + swell(v, vec2(.3, -.5), .115, .1, 2.);
}
/* 건조와 뾰루지: 유리 안에 담긴 땅을 비스듬히 내려다본다 */
void land() {
  float r = length(p);
  if (r > WALL) return;
  float reach = sqrt(WALL * WALL - r * r);
  vec3 start = vec3(p.x, 0., 0.) + p.y * UP - reach * INTO;
  float rim = 1. - smoothstep(WALL - pixel * 2., WALL, r);
  if (start.z < ground(start.xy)) {
    float deep = clamp((start.z + WALL) / 1.1, 0., 1.);
    vec3 color = kind == 2
      ? mix(vec3(.675, .529, .396), vec3(.765, .635, .502), deep) * (.96 + .08 * noise(start.xz * 150.))
      : mix(vec3(.612, .494, .737), vec3(.765, .651, .863), deep);
    if (kind == 2) color += vec3(.06, .01, -.01) * smoothstep(.2, .95, p.x);
    over(color, rim);
    return;
  }
  float near = 0., far = 0., stride = 2. * reach / 56.;
  bool hit = false;
  for (int i = 1; i <= 56; i++) {
    far = stride * float(i);
    vec3 at = start + far * INTO;
    if (at.z < ground(at.xy)) { hit = true; break; }
    near = far;
  }
  if (!hit) return;
  for (int i = 0; i < 6; i++) {
    float half_ = (near + far) * .5;
    vec3 at = start + half_ * INTO;
    if (at.z < ground(at.xy)) far = half_; else near = half_;
  }
  vec2 v = (start + far * INTO).xy;
  float e = .006, z = ground(v), red = crest;
  vec3 n = normalize(vec3(z - ground(v + vec2(e, 0.)), z - ground(v + vec2(0., e)), e));
  vec3 key = normalize(vec3(-2.6, -2.4, 4.6));
  float lit = max(0., dot(n, key));
  vec3 color;
  if (kind == 2) {
    color = mix(vec3(.800, .682, .522), vec3(.992, .851, .647), red) * (.80 + .22 * lit);
    color *= .95 + .10 * noise(v * 150. + time * .4);
  } else {
    vec3 base = mix(vec3(.886, .788, .918), vec3(.937, .741, .831), smoothstep(0., .35, red));
    base = mix(base, vec3(.945, .573, .639), smoothstep(.35, .8, red));
    color = base * (.86 + .15 * lit);
    vec3 shine = normalize(key - INTO);
    color += .17 * pow(max(0., dot(n, shine)), 45.);
    color = mix(color, vec3(.91, .47, .55), .45 * red * pow(1. - max(0., dot(n, -INTO)), 2.));
  }
  over(color, rim);
}

void glassFront() {
  float r = length(p);
  float inside = 1. - smoothstep(1. - pixel, 1. + pixel, r);
  over(edge, line(r - .99, .0075) * (.6 - .14 * p.y + .1 * p.x) * inside);
  over(WHITE, line(r - .971, .0075) * clamp(.5 - .25 * p.x - .3 * p.y, .15, .95) * inside);
  over(edge, line(r - .952, .007) * .16 * inside);
  over(WHITE, arc(.83, .05, 122., 163., 9.) * .95);
  over(WHITE, oval(vec2(-.27, .52), vec2(.2, .125), .244, .13) * .82);
  over(WHITE, arc(.72, .04, -14., 30., 18.) * .8);
  over(WHITE, arc(.86, .07, -62., -28., 17.) * .7);
  over(WHITE, oval(vec2(-.56, -.47), vec2(.17, .08), -.908, .2) * .32);
  over(WHITE, arc(.955, .02, -128., -60., 22.) * .9);
}

void main() {
  float r = length(p);
  float inside = 1. - smoothstep(1. - pixel, 1. + pixel, r);
  over(tint, inside * (.25 - .08 * p.y));
  over(tint, inside * smoothstep(.6, 1., r) * .42);
  if (kind == 1) pearl();
  if (kind == 2 || kind == 5) land();
  if (kind == 3) oil();
  if (kind == 4) blush();
  glassFront();
  gl_FragColor = sum * fade;
}`;
