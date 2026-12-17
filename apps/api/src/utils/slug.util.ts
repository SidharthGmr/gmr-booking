/**
 * URL slug helper shared by categories, posts and CMS pages.
 *
 * Slugs are part of the public URL, so they are normalised in one place rather than per
 * module: lowercase, accents folded away, every run of non-alphanumerics collapsed to a
 * single hyphen, and no leading/trailing hyphen. An input that reduces to nothing (for
 * example a title written entirely in a non-Latin script) returns an empty string, and the
 * caller is expected to reject it rather than write a blank slug.
 */
export const slugify = (value: string): string =>
  value
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 200);

/**
 * Appends `-2`, `-3`, ... until `isTaken` says the slug is free. Used when a title is
 * reused: the second "About Us" becomes `about-us-2` instead of failing the unique index.
 */
export const uniqueSlug = async (base: string, isTaken: (candidate: string) => Promise<boolean>): Promise<string> => {
  const root = slugify(base);
  if (!root) return root;

  let candidate = root;
  let suffix = 1;
  while (await isTaken(candidate)) {
    suffix += 1;
    candidate = `${root}-${suffix}`;
  }
  return candidate;
};
