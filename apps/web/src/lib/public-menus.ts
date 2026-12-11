import config from '@/config';
import { MenuLocation, PublicMenuDto } from '@cms/types';

/**
 * Server-side reader for public navigation.
 *
 * The header and footer are rendered on every page, so this is deliberately forgiving: any
 * failure (API down, bad JSON, non-200) returns an empty list rather than throwing, and the
 * caller falls back to the built-in links in `theme.config.ts`. A navigation bar is not worth
 * taking the whole site down for.
 *
 * `HttpService` is browser-only, so this uses `fetch` directly - the same pattern the public
 * page and blog routes use.
 */
export async function getPublicMenus(location: MenuLocation): Promise<PublicMenuDto[]> {
  try {
    const response = await fetch(`${config.apiBaseUrl}/menus/public/${location.toLowerCase()}`, {
      headers: { clientId: config.clientId },
      // Navigation changes rarely, and this runs on every page render.
      next: { revalidate: 300 },
    });
    if (!response.ok) return [];

    const body = (await response.json()) as { success: boolean; data?: PublicMenuDto[] };
    return body.success ? (body.data ?? []) : [];
  } catch {
    return [];
  }
}
