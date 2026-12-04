import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { OG_SIZE, OgCard, ogFonts, shapePath } from "@/lib/og";
import { readSchemeIndex } from "@/lib/scheme-data";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "INDX government schemes";
export const dynamic = "force-static";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function Image() {
  const t = await getTranslations({ locale: "en", namespace: "Schemes" });
  const schemes = await readSchemeIndex();
  const count = (scope: string) => String(schemes.filter((s) => s.scope === scope).length);
  const stats = [
    { label: t("scope.central"), value: count("central") },
    { label: t("scope.state"), value: count("state") },
    { label: t("scope.ut"), value: count("Union Territories") },
  ];

  return new ImageResponse(
    <OgCard title={t("title")} subtitle="ind-x.vercel.app/schemes" stats={stats} paths={await shapePath("india-states.json", 500)} />,
    { ...size, fonts: await ogFonts() },
  );
}
