'use client';

import config from '@/config';
import Image, { ImageProps } from 'next/image';

type LogoProps = Omit<ImageProps, 'src' | 'alt'> & {
  logoType?: 'logo' | 'icon';
};

/**
 * The brand lockup (`logo`) or the mark alone (`icon`).
 *
 * Both are SVG and served from /public (or the CDN mirror when one is configured), with
 * `unoptimized` set: routing an SVG through /_next/image would need `dangerouslyAllowSVG`
 * enabled for the whole app, and these files are a few hundred bytes to begin with.
 */
export default function Logo({ logoType = 'logo', width, height = 0, className = 'm-0 h-auto', ...props }: LogoProps) {
  const isIcon = logoType === 'icon';
  const src = `${config.cdnUrl}/images/${isIcon ? 'logo' : 'logo-full'}.svg`;

  return (
    <Image
      {...props}
      src={src}
      alt={config.appName}
      width={width ?? (isIcon ? 64 : 286)}
      height={height}
      className={className}
      priority
      unoptimized
    />
  );
}
