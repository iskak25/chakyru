export const INVITE_FAMILIES = ["luxury", "elegant", "modern", "romantic", "traditional", "ivory", "mauve", "kyrgyz", "mono", "blush", "frost", "meadow", "noir", "tuscany", "toiAnket", "stars", "tushooNavy", "corporate"] as const;

export type InviteFamily = (typeof INVITE_FAMILIES)[number];

const FAMILY_BY_TEMPLATE: Record<string, InviteFamily> = {
  "tushoo-ayat": "tushooNavy",
  "tushoo-burgundy": "tushooNavy",
  "corp-velvet": "corporate",
  "corp-emerald": "corporate",
  "corp-winter": "corporate",
  "corp-noir": "corporate",
  "corp-energy": "corporate",
  "corp-police": "corporate",
  "ak-shumkar": "luxury",
  elegant: "luxury",
  "tun-almaz": "luxury",
  komur: "luxury",
  "ak-kara": "luxury",
  "veil-kun": "luxury",
  atelier: "luxury",

  klassika: "elegant",
  "ak-kyoshok": "elegant",
  "tan-tuman": "elegant",
  "altyn-kun": "elegant",
  mramor: "elegant",
  "ak-bilet": "elegant",

  "modern-cream": "modern",
  "zhas-shamal": "modern",
  jeek: "modern",
  nishan: "modern",
  polaroid: "modern",

  "kyz-gulu": "romantic",
  jipek: "romantic",
  "gul-zar": "romantic",
  romashka: "romantic",
  "shai-gul": "romantic",
  mak: "romantic",
  baxmal: "romantic",

  salt: "traditional",
  "altin-jildiz": "traditional",
  "ramadan-nur": "traditional",
  "kok-too": "traditional",
  "toi-kyzyl": "traditional",
  "beshik-jyluu": "traditional",
  shyrdak: "traditional",
  "zhai-tokoi": "traditional",

  ivory: "ivory",
  mauve: "mauve",
  kyial: "kyrgyz",

  "ak-tunuk": "mono",
  "kyz-sham": "blush",
  "muzdak-nur": "frost",
  "boz-talaa": "meadow",
  "ak-dilda": "toiAnket",
  "kyzyl-gul-anke": "mauve",
  "kara-sham": "noir",
  "toskana-jel": "tuscany",
  "asman-jyldyz": "stars",
};

export function getInviteFamily(templateId: string): InviteFamily {
  return FAMILY_BY_TEMPLATE[templateId] ?? "elegant";
}

export function resolveInviteFamily(templateId: string, pageLayout?: string): InviteFamily {
  if (pageLayout && (INVITE_FAMILIES as readonly string[]).includes(pageLayout)) {
    return pageLayout as InviteFamily;
  }
  return getInviteFamily(templateId);
}
