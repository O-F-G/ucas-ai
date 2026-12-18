import type { Sprite } from "./sprites";

export default function PixelIcon({ sprite, size = 24, className }: { sprite: Sprite; size?: number; className?: string }) {
  const w = Math.max(...sprite.rows.map((r) => r.length));
  const h = sprite.rows.length;
  return (
    <svg
      width={size}
      height={(size * h) / w}
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      className={className}
      aria-hidden
    >
      {sprite.rows.flatMap((row, y) =>
        [...row].map((ch, x) =>
          ch === "." || !sprite.palette[ch] ? null : (
            <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={sprite.palette[ch]} />
          ),
        ),
      )}
    </svg>
  );
}
