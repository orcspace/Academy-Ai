import React, { useEffect, useRef } from "react";
const paths = [
  "M4 6 12 2l8 4-8 4zM4 12l8 4 8-4M4 18l8 4 8-4",
  "M3 18 9 11l4 4 3-3 5 5M14 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M3 5q0-2 2-2h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2z",
  "M3 6h18v14H3zM3 6l16-4M10 10l5 3-5 3z",
  "M12 2q1 9 9 10-8 1-9 10-1-9-9-10 8-1 9-10M19 2v4m-2-2h4",
  "M4 4h10v10H4zM9 19h10V9M13 9 19 3m-4 0h4v4",
  "M2 5h13v10H9l-5 4v-4H2zM18 9h4v10h-2v3l-4-3h-4",
];
export function Icon({ n = 0 }) {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d={paths[n]} />
    </svg>
  );
}
const tau = Math.PI * 2;
// Project a continuously changing bundle of optical fibres. Draw back faces first.
export default function Art({ kind = 0, large = false, paused = false }) {
  const ref = useRef();
  useEffect(() => {
    const canvas = ref.current,
      ctx = canvas.getContext("2d");
    const size = large ? 1100 : 400;
    canvas.width = canvas.height = size;
    ctx.setTransform(size / 2, 0, 0, size / 2, size / 2, size / 2);
    const time = 0;
    function draw() {
      ctx.clearRect(-1, -1, 2, 2);
      const sin = Math.sin,
        cos = Math.cos;
      const N = large ? 400 : 120,
        M = large ? 104 : 44;
      const points = [];
      const phase = sin(time) * 0.36;
      for (let i = 0; i <= N; i++) {
        const u = (tau * i) / N;
        let radius = 0.59 + 0.17 * cos(3 * u + phase),
          x = radius * cos(2 * u),
          y = radius * sin(2 * u),
          z = 0.36 * sin(3 * u + phase);
        if (!large || kind !== 0) {
          const q = kind + 1;
          radius = 0.56 + 0.12 * cos(q * u + phase);
          x = radius * cos(u);
          y = radius * sin(u);
          z = 0.32 * sin(q * u + phase);
        }
        const tilt = large ? 0.46 + phase * 0.35 : 0.65 + phase;
        points.push([
          x,
          y * cos(tilt) - z * sin(tilt),
          y * sin(tilt) + z * cos(tilt),
        ]);
      }
      const strips = [];
      for (let i = 0; i < N; i++) {
        const p = points[i],
          a = points[(i + 1) % N],
          b = points[(i + N - 1) % N];
        const angle = Math.atan2(a[1] - b[1], a[0] - b[0]);
        const u = (tau * i) / N;
        const rad = large
          ? 0.195 + 0.052 * sin(5 * u + time)
          : 0.21 + 0.06 * sin(3 * u + time);
        const line = [];
        for (let k = 0; k <= M; k++) {
          const v = (k / M - 0.5) * 2,
            h = Math.sqrt(1 - v * v);
          const d = rad * v;
          line.push([
            p[0] - Math.sin(angle) * d,
            p[1] + Math.cos(angle) * d,
            h,
          ]);
        }
        strips.push({ line, z: p[2], u });
      }
      const order = strips
        .map((s, i) => i)
        .sort((a, b) => strips[a].z - strips[b].z);
      const base = [243, 168, 310, 17][kind];
      ctx.lineCap = "round";
      for (const i of order) {
        const { line, z, u } = strips[i],
          next = strips[(i + 1) % N].line;
        const glow = 0.5 + 0.5 * sin(4 * u + time);
        const hue =
          base + (large ? 38 * sin(3 * u + phase) + 14 : 18 * sin(3 * u));
        for (let k = 0; k <= M; k++) {
          const [x, y, h] = line[k],
            b = next[k],
            v = k / M;
          const spec = Math.pow(
            Math.abs(cos(v * 5.3 + u * 3 + time * 0.7)),
            12,
          );
          const light =
            12 +
            19 * h +
            17 * glow +
            16 * z +
            spec * 38 +
            10 * sin(k * 2.4) +
            14 * Math.pow(1 - h, 2);
          ctx.strokeStyle = "hsl(" + (hue + v * 22) + " 95% " + light + "%)";
          ctx.lineWidth = (large ? 0.006 : 0.014) * (1.35 - 0.5 * h);
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(b[0], b[1]);
          ctx.stroke();
        }
      }
    }
    draw();
  }, [kind, large]);
  return (
    <canvas className={paused ? "paused" : ""} ref={ref} aria-hidden="true" />
  );
}
