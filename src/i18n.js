import strings from "./strings.txt?raw";
const dictionary = Object.fromEntries(
  strings
    .trim()
    .split("\n")
    .map((line) => {
      const [en, gu, hi] = line.split("|");
      return [en, { gu, hi }];
    }),
);
export let language = "gu";
export function setDisplayLanguage(value) {
  language = ["gu", "hi", "en"].includes(value) ? value : "gu";
  document.documentElement.lang = language;
}
export const t = (value) =>
  typeof value === "string" && language !== "en"
    ? dictionary[value]?.[language] || value
    : value;
export const local = (record, value) =>
  language === "en"
    ? value
    : record?.translations?.[language]?.find((x) => x.source === value)?.text ||
      t(value);
export function displayCatalogue(data) {
  const s = data.settings,
    l = (v) => local(s, v);
  const settings = { ...s };
  for (const k of [
    "name",
    "tagline",
    "announcement",
    "location",
    "catalogueLabel",
    "studioLabel",
    "branchesLabel",
    "heroKicker",
    "heroTitle",
    "heroAccent",
    "heroBody",
    "heroButton",
    "collectionTitle",
    "collectionIntro",
    "aboutTitle",
    "about",
    "footer",
  ])
    settings[k] = l(s[k]);
  settings.trustBadges = (s.trustBadges || []).map(l);
  settings.heroSlides = (s.heroSlides || []).map((x) => ({
    ...x,
    label: x.label ? l(x.label) : undefined,
  }));
  settings.sections = s.sections
    .map((r, i) => ({
      ...r,
      key: r.key || "section-" + i,
      title: l(r.title),
      body: l(r.body),
      cards: (r.cards || [])
        .filter((c) => c.enabled !== false)
        .map((c) => ({
          ...c,
          title: l(c.title),
          body: l(c.body),
          items: (c.items || []).map(l),
        })),
    }))
    .filter((s) => s.enabled !== false);
  settings.links = s.links
    .filter((r) => r.enabled !== false)
    .map((r) => ({ ...r, label: l(r.label) }));
  return {
    ...data,
    settings,
    categories: data.categories.map((c) => ({
      ...c,
      originalName: c.name,
      name: local(c, c.name),
    })),
    branches: data.branches.map((b) => ({
      ...b,
      name: local(b, b.name),
      address: local(b, b.address),
      hours: local(b, b.hours),
      designation: local(b, b.designation),
    })),
    products: data.products.map((p) => ({
      ...p,
      originalName: p.name,
      marketplaceLinks: (p.marketplaceLinks || []).map((l) => ({
        ...l,
        label: local(p, l.label),
      })),
      originalFabric: p.fabric,
      name: local(p, p.name),
      fabric: local(p, p.fabric),
      description: local(p, p.description),
      specifications: (p.specifications || []).map((f) => ({
        ...f,
        label: local(p, f.label),
        value: local(p, f.value),
      })),
    })),
  };
}
