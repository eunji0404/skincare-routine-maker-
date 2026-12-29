/**
 * 움직이는 유리 구슬을 그리는 셰이더. 다섯 구슬이 같은 유리를 쓰고 속만 다르다.
 * 두 상태를 함께 고르면 한 유리 구슬 안에서 두 속이 자연스럽게 합쳐진다.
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
uniform int kind2;     // 둘째 상태. 하나만 골랐으면 0
uniform vec3 tint;     // 유리 색
uniform vec3 edge;     // 테두리 색

const float WALL = .945; // 유리 안벽
const vec3 INTO = vec3(0., .9950, -.0995); // 바라보는 쪽
const vec3 UP = vec3(0., .0995, .9950);
const vec3 WHITE = vec3(1.);

bool hasKind(int k) { return kind == k || kind2 == k; }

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

/* 뾰루지: 영롱한 라벤더·자수정 진주알 3개가 유리 안에 둥둥 떠다닌다 */
void miniPearl(vec2 c, float rad, float phase, vec3 tintShift) {
  vec2 drift = vec2(
    .022 * sin(time * (.85 + .15 * phase) + phase * 2.1),
    .028 * sin(time * (1.1 + .18 * phase) + phase * 1.4) + .09 * kick * cos(since * 5.2 + phase * 1.3)
  );
  vec2 pos = c + drift;
  vec2 u = (p - pos) / rad;
  float q = length(u);
  float glassMask = 1. - smoothstep(WALL - pixel * 2., WALL, length(p));
  // 진주알 뒤쪽의 부드러운 자수정 빛 그림자
  float halo = length(p - pos - vec2(0., -.035 * rad / .28)) / rad;
  over(vec3(.55, .44, .76), .22 * (1. - smoothstep(.85, 1.22, halo)) * glassMask);
  if (q > 1.04) return;
  float aa = pixel / rad;
  float inside = (1. - smoothstep(1. - aa * 1.5, 1. + aa * 1.5, q)) * glassMask;
  float d = -.42 * u.x + .55 * u.y + .72 * sqrt(max(0., 1. - q * q));
  // 진주(pearl)와 같은 입체 5단 셰이딩을 라벤더-자수정 오팔 팔레트로
  vec3 color = mix(vec3(.827, .753, .945), vec3(.749, .627, .914), smoothstep(-.6, -.15, d));
  color = mix(color, vec3(.675, .529, .855), smoothstep(-.15, .14, d));
  color = mix(color, vec3(.808, .706, .953), smoothstep(.14, .46, d));
  color = mix(color, vec3(.937, .894, .992), smoothstep(.46, .76, d));
  color = mix(color, vec3(.996, .984, 1.), smoothstep(.76, .94, d));
  color = mix(color, tintShift, .22);
  over(color, inside);
  // 오팔빛 회전 광택 (로즈-블러쉬 & 맑은 페리윙클)
  float a = .55 * sin(time * .55 + phase) + 1.1 * kick * sin(since * 3.4 + phase);
  mat2 turn = mat2(cos(a), sin(a), -sin(a), cos(a));
  vec2 v = turn * u;
  over(vec3(.965, .765, .894), inside * .52 * exp(-pow((v.x + .54) / .42, 2.) - pow((v.y - .08) / .48, 2.)));
  over(vec3(.804, .902, 1.), inside * .48 * exp(-pow((v.x - .38) / .42, 2.) - pow((v.y + .56) / .32, 2.)));
  // 테두리 깊이감 + 반사 하이라이트 (여리한 파스텔 라벤더 톤)
  over(vec3(.635, .525, .820), inside * .20 * smoothstep(.78, 1., q));
  over(WHITE, inside * .92 * exp(-pow((u.x + .31) / .18, 2.) - pow((u.y - .35) / .16, 2.)));
  over(vec3(.98, .94, 1.), inside * .42 * exp(-pow((u.x - .34) / .22, 2.) - pow((u.y + .42) / .16, 2.)));
}

void spotPearls(bool elevated) {
  float inside = 1. - smoothstep(WALL - pixel * 2., WALL, length(p));
  if (!elevated) {
    // 단독(또는 예민과 함께)일 때 구슬 안쪽에 은은한 라벤더 오라 안개를 깔아 풍성함을 준다
    vec2 m = p - vec2(0., -.1);
    float q = length(m / vec2(.88, .72));
    over(vec3(.788, .698, .945), exp(-pow(q / .95, 2.2)) * .34 * inside);
    over(vec3(.918, .784, .937), exp(-pow(length((p - vec2(.18, -.16)) / .55), 2.)) * .22 * inside);
    // 유리 왼쪽 위 반사광((-.27, .52))을 피해 맑은 공간에 여유롭게 배치
    miniPearl(vec2(.32, .26), .145, 2.0, vec3(.86, .84, .99));
    miniPearl(vec2(-.38, .02), .195, 1.0, vec3(.95, .81, .94));
    miniPearl(vec2(.04, -.16), .275, 0.0, vec3(.83, .75, .97));
  } else {
    // 건조(모래결)나 번들(오일)과 합칠 때: 왼쪽 위 반사광을 완전히 피해 3알을 여유롭게 띄운다
    miniPearl(vec2(.34, .28), .135, 2.0, vec3(.86, .84, .99));
    miniPearl(vec2(-.40, .06), .125, 1.0, vec3(.95, .81, .94));
    miniPearl(vec2(-.02, .14), .205, 0.0, vec3(.83, .75, .97));
  }
}

/* 번들거림: 오일이 찰랑인다. 모래결(건조)과 합치면 반투명하게 위를 덮어 속이 비친다. */
void oil(bool overLand) {
  float r = length(p), x = p.x, y = p.y;
  float glass = 1. - smoothstep(.949, .961, r);
  float tilt = .055 + .045 * sin(time * 1.1) + .32 * kick * sin(since * 5.2);
  float baseY = overLand ? .15 : .05;
  float mid = baseY + tilt * x + (.022 + .03 * kick) * sin(3.1 * x + .6 + 1.4 * time);
  float open = (overLand ? .14 : .17) * sqrt(max(0., .912 - x * x));
  float front = mid - open * 1.25, back = mid + open * 1.15;
  float body = (1. - smoothstep(-pixel, pixel, y - front)) * glass;
  float top = smoothstep(-pixel, pixel, y - front) * (1. - smoothstep(-pixel, pixel, y - back)) * glass;
  float deep = clamp((front - y) / .8, 0., 1.);
  float bodyA = overLand ? (.34 + .16 * deep) : (.6 + .22 * deep);
  over(mix(vec3(.961, .812, .416), vec3(.886, .639, .212), deep), body * bodyA);
  over(vec3(1., .941, .722), body * (overLand ? .38 : .6) * oval(vec2(.12 + .08 * sin(time * .9), -.62), vec2(.5, .2), .24, .7));
  float q = (y - front) / max(back - front, .001);
  float ring = min(length(vec2(x / .93, q * 2. - 1.)), 1.2);
  over(vec3(.965, .847, .522), top * (overLand ? .48 : .62));
  over(vec3(.859, .635, .235), top * (overLand ? .42 : .55) * smoothstep(.66, 1., ring));
  over(vec3(1., .965, .824), top * line(ring - .74, .07) * (.15 + .65 * x * x));
  // 수면에 번지는 물결
  float wave = length(vec2((x - .12) / .42, (q - .36) / .26));
  over(vec3(1., .976, .878), top * line(wave - 1. - .22 * sin(time * 1.3), .2) * .32);
  over(vec3(.788, .549, .157), line(y - front, .007) * glass * .78);
  over(vec3(1., .984, .902), line(y - front - .014, .007) * glass * .88);
  over(vec3(.847, .643, .271), line(y - back, .006) * glass * .5);
  for (int i = 0; i < 3; i++) {
    float n = float(i), size = .045 - .023 * min(n, 1.) - .006 * max(n - 1., 0.);
    float rise = fract(time * (.05 + .012 * n) + .37 * n + .25);
    vec2 c = vec2(.42 + .11 * (n == 1. ? 1. : 0.) - .08 * (n == 2. ? 1. : 0.) + .015 * sin(time * 1.7 + n * 2.), mix(-.68, overLand ? -.06 : -.17, rise));
    float seen = smoothstep(0., .15, rise) * (1. - smoothstep(.85, 1., rise)) * body;
    float b = length(p - c) / size;
    over(vec3(1., .969, .839), seen * .25 * (1. - smoothstep(.9, 1., b)));
    over(vec3(.725, .494, .133), seen * .6 * line(b - 1., .13));
    over(WHITE, seen * .95 * exp(-pow(length(p - c + vec2(size * .35, -size * .35)) / (size * .28), 2.)));
  }
}

/* 예민: 볼터치가 숨 쉬듯 번진다. 다른 상태와 합치면 위쪽 유리 공간에 열기가 퍼진다. */
void blush(float lift, float strength) {
  float inside = 1. - smoothstep(.985, .995, length(p));
  float breath = sin(time * 1.35);
  vec2 d = p - vec2(.03 * sin(time * .7), -.06 + lift + .02 * sin(time * .9));
  d = vec2(d.x * .978 + d.y * .208, d.y * .978 - d.x * .208) / vec2(.86, .64);
  float q = length(d) / (1. + .09 * breath + .22 * kick * sin(since * 4.));
  // 가장자리가 물감처럼 천천히 일렁인다
  q *= 1. + .05 * sin(atan(d.y, d.x) * 3. + time * .8);
  over(vec3(.969, .663, .643), exp(-pow(q / .92, 2.6)) * .6 * strength * inside);
  over(vec3(.941, .463, .486), exp(-pow(q / .66, 2.2)) * (.55 + .1 * breath) * strength * inside);
}

float dune; // 모래 물결의 등성이
float sandGround(vec2 v, float drop) {
  float w = noise(v * 1.6 + 7.) * 2. - 1.;
  float phase = v.x * .55 + v.y * 1.5 + .3 * sin(v.x * 2.6 + .5) + .35 * w;
  dune = pow(1. - abs(sin(phase * 5.2 - time * .42 - 1.6 * (1. - exp(-since * 1.4)))), 1.3);
  float lean = .035 * sin(time * .55) + .2 * kick * sin(since * 3.4);
  return -.02 - drop + .36 * v.y + lean * v.x + .1 * sin(v.x * 1.9 + .5) + .05 * w
    + .05 * dune * sqrt(max(0., 1. - dot(v, v) / .9));
}
/* 건조: 유리 안에 담긴 모래결을 비스듬히 내려다본다 */
void dryLand(float drop) {
  float r = length(p);
  if (r > WALL) return;
  float reach = sqrt(WALL * WALL - r * r);
  vec3 start = vec3(p.x, 0., 0.) + p.y * UP - reach * INTO;
  float rim = 1. - smoothstep(WALL - pixel * 2., WALL, r);
  if (start.z < sandGround(start.xy, drop)) {
    float deep = clamp((start.z + WALL) / 1.1, 0., 1.);
    // 여리한 밀크 베이지 · 샴페인 모래 단면
    vec3 color = mix(vec3(.824, .749, .682), vec3(.910, .855, .800), deep) * (.97 + .06 * noise(start.xz * 150.));
    color += vec3(.04, .015, .005) * smoothstep(.2, .95, p.x);
    over(color, rim);
    return;
  }
  float near = 0., far = 0., stride = 2. * reach / 56.;
  bool hit = false;
  for (int i = 1; i <= 56; i++) {
    far = stride * float(i);
    vec3 at = start + far * INTO;
    if (at.z < sandGround(at.xy, drop)) { hit = true; break; }
    near = far;
  }
  if (!hit) return;
  for (int i = 0; i < 6; i++) {
    float half_ = (near + far) * .5;
    vec3 at = start + half_ * INTO;
    if (at.z < sandGround(at.xy, drop)) far = half_; else near = half_;
  }
  vec2 v = (start + far * INTO).xy;
  float e = .006, z = sandGround(v, drop), sandCrest = dune;
  vec3 n = normalize(vec3(z - sandGround(v + vec2(e, 0.), drop), z - sandGround(v + vec2(0., e), drop), e));
  vec3 key = normalize(vec3(-2.6, -2.4, 4.6));
  float lit = max(0., dot(n, key));
  vec3 color = mix(vec3(.890, .824, .757), vec3(.996, .961, .922), sandCrest) * (.85 + .17 * lit);
  color *= .96 + .08 * noise(v * 150. + time * .4);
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
  bool isDry = hasKind(2);
  bool isOil = hasKind(3);
  bool isBlush = hasKind(4);
  bool isSpot = hasKind(5);
  bool hasLower = isDry || isOil;
  bool comboBlush = isBlush && (hasLower || isSpot);

  over(tint, inside * (.25 - .08 * p.y));
  over(tint, inside * smoothstep(.6, 1., r) * .42);

  if (hasKind(1)) pearl();
  // 예민과 다른 상태를 합치면 위쪽 유리 안에 붉은 열기가 은은하게 차오른다
  if (comboBlush) blush(hasLower ? .24 : .04, 1.);
  // 건조와 뾰루지를 합치면 모래결을 조금 더 낮춰 위쪽 공중에 라벤더 진주알이 여유롭게 뜬다
  if (isDry) dryLand(isSpot ? .20 : 0.);
  if (isOil) oil(isDry);
  if (isSpot) spotPearls(hasLower);
  if (isBlush && !comboBlush) blush(0., 1.);
  if (comboBlush && hasLower) blush(.18, .28);

  glassFront();
  gl_FragColor = sum * fade;
}`;
