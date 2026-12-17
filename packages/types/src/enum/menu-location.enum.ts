export type MenuLocation = 'HEADER' | 'FOOTER';

export enum MenuLocationEnum {
  Header = 'HEADER',
  Footer = 'FOOTER',
}

/** Labels for the admin's location picker, in the order they are offered. */
export const MENU_LOCATION_LABELS: Record<MenuLocation, string> = {
  HEADER: 'Header navigation',
  FOOTER: 'Footer links',
};

export type MenuItemTarget = '_self' | '_blank';
