import Image from "next/image";

const LOGO_WIDTH = 120;
const LOGO_HEIGHT = 60;

/** User-provided wordmark; source: `/public/brand-logo.png` */
export function BrandLogo({
  className,
  width = LOGO_WIDTH,
  height = LOGO_HEIGHT,
  priority,
}: {
  className?: string;
  width?: number;
  height?: number;
  priority?: boolean;
}) {
  return (
    <Image
      src="/brand-logo.png"
      alt="aic"
      width={width}
      height={height}
      className={className}
      priority={priority}
    />
  );
}
