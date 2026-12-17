 
const config = {
  appName: process.env.NEXT_PUBLIC_APP_NAME || 'Gaddiwala',
  appDescription: process.env.NEXT_PUBLIC_APP_DESCRIPTION || 'Fleet and cab booking management',
  appUrl: process.env.NEXT_PUBLIC_MAIN_DOMAIN_URL || '', 
  cdnUrl: (process.env.NEXT_PUBLIC_CDN_BASE_URL || process.env.NEXT_PUBLIC_CDN_MAIN_DOMAIN_URL || '').replace(/\/$/, ''),
  apiBaseUrl: (process.env.NEXT_PUBLIC_API_BASE_URL || '').replace(/\/$/, ''),

  socketUrl: (process.env.NEXT_PUBLIC_SOCKET_URL || '').replace(/\/$/, ''),
  clientId: process.env.NEXT_PUBLIC_API_CLIENT_ID || '',
  recordPerPage: Number(process.env.NEXT_PUBLIC_DEFAULT_RECORD_PER_PAGE) || 25,
  environment: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  recaptchaSitekey: process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || '',
  gtmId: process.env.NEXT_PUBLIC_GTM_ID || '',
  cloudinaryCloudName: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || '',
 
  mapTileUrl: process.env.NEXT_PUBLIC_MAP_TILE_URL || 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  /** Attribution is a licence condition of OSM tiles, not decoration. Keep it shown. */
  mapTileAttribution:
    process.env.NEXT_PUBLIC_MAP_TILE_ATTRIBUTION ||
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
};

export default config;
