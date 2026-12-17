'use client';

import config from '@/config';
import Image, { ImageProps } from 'next/image';

type LogoProps = Omit<ImageProps, 'src' | 'alt'> & {
  logoType?: 'logo' | 'icon';
  /**
   * `light` picks the pale cut of the mark (navy -> white), for placing on a dark field like
   * the sidebar. `orange` picks the orange cut (navy -> brand orange, orange -> white), for a
   * dark field where the mark should carry the accent colour, like the auth aside.
   */
  tone?: 'default' | 'light' | 'orange';
};

/**
 * The brand lockup (`logo`) or the mark alone (`icon`).
 *
 * Both are PNGs with a transparent background, built from `public/brand/logo-source.png`
 * by `scripts/generate-logo-assets.mjs`, and served from /public (or the CDN mirror when
 * one is configured). `unoptimized` keeps them out of /_next/image: they are first-party,
 * already sized for their slot, and the optimiser would only add a round trip.
 */
export default function Logo({ logoType = 'logo', tone = 'default', width, height = 0, className = 'm-0 h-auto', ...props }: LogoProps) {
  const isIcon = logoType === 'icon';
  // The navy cut disappears on a dark background, so each mark ships a pale and an orange twin beside it.
  const src = `${config.cdnUrl}/images/${isIcon ? 'logo' : 'logo-full'}${tone === 'default' ? '' : `-${tone}`}.png`;

  return (
    <Image
      {...props}
      src={src}
      alt={config.appName}
      width={width ?? (isIcon ? 512 : 975)}
      height={height}
      className={className}
      priority
      unoptimized
    />
  );
}
