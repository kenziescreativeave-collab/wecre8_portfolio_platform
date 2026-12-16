import { useId } from 'react';

interface LogoProps {
  color?: string;
  height?: number;
}

// Wordmark "WECR" + script "8". The 8 has a knockout stroke: letters behind the 8
// outline are masked out so the background shows through (transparent outer stroke).
export function Logo({ color = '#FFFFFF', height = 56 }: LogoProps) {
  const id = useId().replace(/:/g, '');
  return (
    <svg
      role="img"
      aria-label="WECR8"
      viewBox="0 0 330 100"
      height={height}
      style={{ display: 'block', overflow: 'visible' }}
    >
      <defs>
        <mask id={`ko-${id}`} maskUnits="userSpaceOnUse" x="-20" y="-20" width="380" height="140">
          <rect x="-20" y="-20" width="380" height="140" fill="white" />
          <text
            x="212"
            y="92"
            fontFamily="'Playfair Display', 'Brush Script MT', 'Snell Roundhand', cursive"
            fontStyle="italic"
            fontSize="128"
            fill="black"
            stroke="black"
            strokeWidth="14"
            strokeLinejoin="round"
          >
            8
          </text>
        </mask>
      </defs>
      <text
        x="0"
        y="88"
        fontFamily="'Bebas Neue', 'Oswald', Impact, 'Arial Narrow', sans-serif"
        fontWeight="700"
        fontSize="112"
        letterSpacing="2"
        fill={color}
        mask={`url(#ko-${id})`}
        textLength="200"
        lengthAdjust="spacingAndGlyphs"
      >
        WECR
      </text>
      <text
        x="212"
        y="92"
        fontFamily="'Playfair Display', 'Brush Script MT', 'Snell Roundhand', cursive"
        fontStyle="italic"
        fontSize="128"
        fill="none"
        stroke={color}
        strokeWidth="3"
      >
        8
      </text>
    </svg>
  );
}

// Compact badge used on portfolio sidebars and the "WE8" cover mark.
export function We8Badge({ size = 56 }: { size?: number }) {
  return (
    <div
      className="we8-badge"
      style={{ width: size, height: size }}
      aria-label="WE8"
      title="WECR8"
    >
      WE<span>8</span>
    </div>
  );
}
