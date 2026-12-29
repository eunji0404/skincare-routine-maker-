"use client";

import { useEffect, useRef } from "react";
import { FRAGMENT, VERTEX } from "./orb-shader";

type Color = [number, number, number];
type Pair = readonly [number, number];

/** 순서는 셰이더의 kind와 같다. 유리 색과 테두리 색 */
const GLASS: { tint: Color; edge: Color }[] = [
  { tint: [0.918, 0.875, 0.839], edge: [0.659, 0.592, 0.541] },
  { tint: [0.953, 0.737, 0.776], edge: [0.725, 0.467, 0.541] },
  { tint: [0.957, 0.902, 0.847], edge: [0.765, 0.671, 0.588] },
  { tint: [0.953, 0.867, 0.612], edge: [0.706, 0.545, 0.235] },
  { tint: [0.973, 0.824, 0.784], edge: [0.741, 0.455, 0.463] },
  { tint: [0.788, 0.706, 0.933], edge: [0.541, 0.447, 0.722] },
];

const FADE_SECONDS = 0.35;
/** 배터리를 아끼려고 1초에 30번만 그린다 */
const FRAME_MS = 1000 / 30;

function samePair(a: Pair, b: Pair): boolean {
  return a[0] === b[0] && a[1] === b[1];
}

function glassOf([first, second]: Pair): { tint: Color; edge: Color } {
  const a = GLASS[first];
  if (second === 0) return a;
  const b = GLASS[second];
  return {
    tint: [(a.tint[0] + b.tint[0]) / 2, (a.tint[1] + b.tint[1]) / 2, (a.tint[2] + b.tint[2]) / 2],
    edge: [(a.edge[0] + b.edge[0]) / 2, (a.edge[1] + b.edge[1]) / 2, (a.edge[2] + b.edge[2]) / 2],
  };
}

/**
 * 움직이는 구슬. 상태를 바꾸면 크게 출렁였다가 잔잔해진다.
 * 두 상태를 고르면 한 구슬 안에서 두 속을 합쳐 그린다.
 * 움직임을 줄이도록 설정한 기기나 그래픽 칩을 쓸 수 없는 기기에서는 아무것도 그리지 않아서
 * 뒤에 있는 멈춘 그림이 보인다.
 */
export function OrbMotion({
  kind,
  second = 0,
  onDrawing,
}: {
  kind: number;
  /** 함께 고른 둘째 상태. 하나만 골랐으면 0 */
  second?: number;
  /** 그리기 시작하거나 멈출 때. 멈춘 그림을 감추고 다시 보이는 데 쓴다. */
  onDrawing: (drawing: boolean) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pickRef = useRef<(next: Pair) => void>(undefined);
  const pairRef = useRef<Pair>([kind, second]);

  useEffect(() => {
    const next: Pair = [kind, second];
    pairRef.current = next;
    pickRef.current?.(next);
  }, [kind, second]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    if (!canvas) return;
    let stop: (() => void) | undefined;

    const restart = () => {
      stop?.();
      pickRef.current = undefined;
      const scene = calm.matches ? null : start(canvas, pairRef.current, () => onDrawing(true));
      stop = scene?.stop;
      pickRef.current = scene?.pick;
      if (!scene) onDrawing(false);
    };
    const lost = (event: Event) => {
      event.preventDefault();
      stop?.();
      stop = undefined;
      onDrawing(false);
    };

    restart();
    calm.addEventListener("change", restart);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restart);
    return () => {
      stop?.();
      calm.removeEventListener("change", restart);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restart);
    };
  }, [onDrawing]);

  return <canvas ref={canvasRef} className="absolute inset-0 size-full" />;
}

function start(canvas: HTMLCanvasElement, first: Pair, onFirstFrame: () => void) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    // 그래픽 칩 없이 그리면 느리고 배터리를 많이 쓰므로 멈춘 그림을 보여 준다
    failIfMajorPerformanceCaveat: true,
  });
  const program = gl && build(gl);
  if (!gl || !program) return null;

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, "at");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  const names = [
    "time",
    "kick",
    "since",
    "pixel",
    "fade",
    "kind",
    "kind2",
    "tint",
    "edge",
  ] as const;
  const uniform = Object.fromEntries(
    names.map((name) => [name, gl.getUniformLocation(program, name)]),
  ) as Record<(typeof names)[number], WebGLUniformLocation | null>;

  let current = first;
  let before = first;
  let time = 0;
  // 처음 열 때는 이미 가라앉은 모습이다
  let since = 10;
  let last = 0;
  let frame = 0;
  let visible = true;
  let drawn = false;

  const paint = (which: Pair, fade: number) => {
    const glass = glassOf(which);
    gl.uniform1i(uniform.kind, which[0]);
    gl.uniform1i(uniform.kind2, which[1]);
    gl.uniform1f(uniform.fade, fade);
    gl.uniform3fv(uniform.tint, glass.tint);
    gl.uniform3fv(uniform.edge, glass.edge);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    if (now - last < FRAME_MS - 4) return;
    // 다른 탭에 갔다 와도 한꺼번에 건너뛰지 않는다
    const step = last === 0 ? 0 : Math.min((now - last) / 1000, 0.1);
    last = now;
    time += step;
    since += step;

    // 조금 크게 그려 줄이면 가장자리가 매끈하다
    const size = Math.min(Math.round(canvas.clientWidth * devicePixelRatio * 1.5), 560);
    if (size === 0) return;
    if (canvas.width !== size) {
      canvas.width = canvas.height = size;
      gl.viewport(0, 0, size, size);
    }
    gl.uniform1f(uniform.time, time);
    gl.uniform1f(uniform.since, since);
    gl.uniform1f(uniform.kick, Math.exp(-since * 1.5));
    gl.uniform1f(uniform.pixel, 2.02 / size);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const fade = Math.min(since / FADE_SECONDS, 1);
    if (fade < 1 && !samePair(before, current)) paint(before, 1 - fade);
    paint(current, samePair(before, current) ? 1 : fade);

    if (!drawn) {
      drawn = true;
      onFirstFrame();
    }
  };

  const update = () => {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden) frame = requestAnimationFrame(draw);
  };
  // 화면 밖으로 나가면 멈춘다
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  });
  observer.observe(canvas);
  document.addEventListener("visibilitychange", update);
  update();

  return {
    pick(next: Pair) {
      if (samePair(next, current)) return;
      before = current;
      current = next;
      since = 0;
    },
    stop() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    },
  };
}

function build(gl: WebGLRenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  if (!gl.isContextLost()) console.error("구슬 셰이더 오류:", gl.getProgramInfoLog(program));
  return null;
}
