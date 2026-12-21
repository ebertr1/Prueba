export type SiteSettings = {
  siteTitle: string;
  recipientName: string;
  authorName: string;
  headingFirst: string;
  headingSecond: string;
  description: string;
  footerText: string;
  anniversary: string;
};

export const defaultSiteSettings: SiteSettings = {
  siteTitle: "Cerquita de ti",
  recipientName: "mi amor",
  authorName: "Eber",
  headingFirst: "Lejos un ratito.",
  headingSecond: "Cerquita siempre.",
  description: "Una cartita cada día, para que nunca te falten mis besitos ni mis ganas de estar contigo.",
  footerText: "mi lugar bonito eres tú.",
  anniversary: "2026-11-13",
};
