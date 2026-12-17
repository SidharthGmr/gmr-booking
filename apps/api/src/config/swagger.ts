export const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'CMS API',
      version: '1.0.0',
      description: 'Content Management System - REST API',
    },
    // Relative so Swagger UI targets whatever origin served the page; an absolute
    // URL would bake localhost into the deployed spec.
    servers: [{ url: '/' }],
    tags: [
      { name: 'Account', description: 'Authentication endpoints' },
      { name: 'User', description: 'User endpoints' },
      { name: 'HealthCheck', description: 'Health check endpoints' },
      { name: 'CmsPage', description: 'Page endpoints' },
      { name: 'Post', description: 'Blog post endpoints' },
      { name: 'Category', description: 'Category endpoints' },
      { name: 'ContactMessage', description: 'Contact message endpoints' },
      { name: 'Subscriber', description: 'Newsletter subscriber endpoints' },
      { name: 'Notification', description: 'Notification endpoints' },
      { name: 'Menu', description: 'Header and footer navigation menus' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string', example: 'John Doe' },
            email: { type: 'string', example: 'john@example.com' },
            role: {
              type: 'string',
              enum: ['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'USER'],
              example: 'ADMIN',
            },
          },
        },
        LoginRequest: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string' },
            password: { type: 'string' },
          },
        },

      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  // Absolute, and derived from this file's own location: process.cwd() is not the
  // app root under serverless, so the old cwd-relative globs matched nothing on
  // Vercel and the spec shipped with zero paths. Under ts-node __dirname is
  // src/config (routes are .ts); in the compiled bundle it is dist/src/config
  // (routes are .js, and tsc keeps the JSDoc blocks). Forward slashes because the
  // glob matcher does not accept Windows backslashes.
  apis: [`${__dirname.replace(/\\/g, '/')}/../routes/*.ts`, `${__dirname.replace(/\\/g, '/')}/../routes/*.js`],
};

/**
 * Local-mode relaxation of the generated spec.
 *
 * The route docs mark `clientId` as a required header, so Swagger UI refuses to fire a
 * request until something is typed into it - even though `clientid.middleware` waives the
 * header entirely when `SITE_MODE=local`. Rather than editing ~50 route doc blocks, the
 * requirement is dropped here (and pre-filled from CLIENT_ID) for local runs only.
 *
 * Authentication is NOT relaxed: `authenticateToken` still demands a real bearer token in
 * local mode, so protected endpoints need a token from `/auth/login` either way.
 */
export function relaxSpecForLocalMode(spec: Record<string, any>): Record<string, any> {
  if (process.env.SITE_MODE !== 'local') return spec;

  const banner = 'SITE_MODE=local: the clientId header is not required. Protected endpoints still need a bearer token from /auth/login.';
  spec['info'] = { ...(spec['info'] ?? {}), description: [spec['info']?.description, banner].filter(Boolean).join(' — ') };

  for (const operations of Object.values(spec['paths'] ?? {}) as Record<string, any>[]) {
    for (const operation of Object.values(operations)) {
      if (!Array.isArray(operation?.parameters)) continue;

      for (const parameter of operation.parameters) {
        if (parameter?.in !== 'header' || String(parameter?.name).toLowerCase() !== 'clientid') continue;
        parameter.required = false;
        if (process.env.CLIENT_ID) parameter.schema = { ...(parameter.schema ?? {}), default: process.env.CLIENT_ID };
      }
    }
  }

  return spec;
}
