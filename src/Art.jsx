import React from "react";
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
export default function Art({ kind }) {
  return (
    <img
      loading="lazy"
      className="art"
      src={"/frame" + kind + ".webp"}
      alt=""
    />
  );
}
