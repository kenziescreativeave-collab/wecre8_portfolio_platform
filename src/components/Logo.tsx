interface LogoProps {
  color?: string;
  height?: number;
}

// Uses the untouched /public/logo/wecre8.svg as a CSS mask so the logo takes any
// color (white on the landing hero, teal elsewhere). The SVG file itself is not modified.
// The mask is cropped to the wordmark bounds inside the 500x500 artboard.
const LOGO_SRC = '/logo/wecre8.svg';
const ASPECT = 442 / 169; // wordmark width / height in artboard units

export function Logo({ color = '#FFFFFF', height = 56 }: LogoProps) {
  const url = `url(${LOGO_SRC})`;
  return (
    <span
      role="img"
      aria-label="WECR8"
      style={{
        display: 'block',
        height,
        width: height * ASPECT,
        backgroundColor: color,
        WebkitMaskImage: url,
        maskImage: url,
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
        WebkitMaskSize: `${(500 / 442) * 100}% auto`,
        maskSize: `${(500 / 442) * 100}% auto`,
        WebkitMaskPosition: '50% 54.1%',
        maskPosition: '50% 54.1%',
      }}
    />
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
