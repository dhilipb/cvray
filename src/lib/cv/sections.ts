import type { CVData } from "@/lib/types";

/** Built-in section IDs in their default order; custom sections use their own `id`. */
export const DEFAULT_SECTIONS_ORDER = [
  "summary",
  "skills",
  "experience",
  "education",
  "certifications",
  "other",
];

/** All sections in display order with their visibility, for layout editors. */
export function getLayoutSections(data: CVData): { id: string; hidden: boolean }[] {
  const customIds: string[] = [];
  const customList = data.customSections || [];
  for (let i = 0; i < customList.length; i += 1) {
    customIds.push(customList[i].id);
  }
  const validIds = new Set([...DEFAULT_SECTIONS_ORDER, ...customIds]);
  const order = data.sectionsOrder || DEFAULT_SECTIONS_ORDER;
  const seen = new Set<string>();
  const all: string[] = [];

  const candidates = [...order, ...DEFAULT_SECTIONS_ORDER, ...customIds];
  for (let i = 0; i < candidates.length; i += 1) {
    const id = candidates[i];
    if (validIds.has(id) && !seen.has(id)) {
      seen.add(id);
      all.push(id);
    }
  }

  const hidden = new Set(data.hiddenSections || []);
  const result: { id: string; hidden: boolean }[] = [];
  // A built-in section missing from an explicit order has always been hidden; keep that.
  for (let i = 0; i < all.length; i += 1) {
    const id = all[i];
    result.push({
      id,
      hidden:
        hidden.has(id) ||
        (DEFAULT_SECTIONS_ORDER.includes(id) && !!data.sectionsOrder && !order.includes(id)),
    });
  }
  return result;
}

/** Section IDs templates should render, in order. */
export function getOrderedSectionIds(data: CVData): string[] {
  const layout = getLayoutSections(data);
  const visible: string[] = [];
  for (let i = 0; i < layout.length; i += 1) {
    if (!layout[i].hidden) visible.push(layout[i].id);
  }
  return visible;
}
