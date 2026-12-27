const configuredSiteUrl = process.env.SITE_URL?.trim();

export const SITE_URL = (() => {
  try {
    return new URL(configuredSiteUrl || "https://www.amaderponno.com").origin;
  } catch {
    return "https://www.amaderponno.com";
  }
})();
export const SITE_NAME = "আমাদের পণ্য";
