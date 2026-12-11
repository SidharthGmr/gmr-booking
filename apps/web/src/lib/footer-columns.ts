import { FOOTER_COLUMNS } from '@/data/theme.config';
import { getPublicMenus } from '@/lib/public-menus';
import { MenuLocationEnum, PublicMenuItemDto } from '@cms/types';

export interface FooterColumn {
  title: string;
  links: { label: string; href: string; target: string }[];
}

const toLink = (item: PublicMenuItemDto) => ({ label: item.label, href: item.href, target: item.target });

/**
 * Footer columns, read from the FOOTER menus managed in /admin/menus.
 *
 * Lives here rather than inside `Footer` because an async component cannot be used as JSX
 * under React 18's types; the layouts that render the footer are already async, so they
 * fetch and pass the result down.
 *
 * Until an admin creates a footer menu, the hardcoded `FOOTER_COLUMNS` are returned so a
 * fresh install still renders a sensible footer.
 */
export async function getFooterColumns(): Promise<FooterColumn[]> {
  const menus = await getPublicMenus(MenuLocationEnum.Footer);
  const columns: FooterColumn[] = [];

  for (const menu of menus) {
    for (const item of menu.items) {
      // A top-level item with children is a column heading; one without is a standalone link,
      // grouped under the menu's own name so it still has a heading to sit under.
      if (item.children.length > 0) {
        columns.push({ title: item.label, links: item.children.map(toLink) });
      } else {
        const existing = columns.find((column) => column.title === menu.name);
        if (existing) existing.links.push(toLink(item));
        else columns.push({ title: menu.name, links: [toLink(item)] });
      }
    }
  }

  if (columns.length > 0) return columns;

  // Placeholders, so they point at '#top' rather than pretending to be real destinations.
  return FOOTER_COLUMNS.map((column) => ({
    title: column.title,
    links: column.links.map((label) => ({ label, href: '#top', target: '_self' })),
  }));
}
