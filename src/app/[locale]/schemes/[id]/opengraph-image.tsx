import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import { getStateById } from "@/data/india";
import { OG_SIZE, OgCard, ogFonts, shapePath } from "@/lib/og";
import { readScheme } from "@/lib/scheme-data";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "INDX government scheme";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const scheme = (await readScheme((await params).id))!;
  const t = await getTranslations({ locale: "en", namespace: "Schemes" });
  const tDetail = await getTranslations({ locale: "en", namespace: "SchemeDetail" });
  const state = scheme.stateId ? getStateById(scheme.stateId) : undefined;

  const stats = [
    { label: t("status"), value: t(`statuses.${scheme.status}`) },
    { label: tDetail("level"), value: state?.name ?? t("centralGovernment") },
    ...(scheme.launchYear ? [{ label: tDetail("launched"), value: String(scheme.launchYear) }] : []),
  ];

  return new ImageResponse(
    <OgCard
      title={scheme.name}
      subtitle={scheme.ministry || scheme.government}
      stats={stats}
      paths={await shapePath(state ? `geo/states/${state.id}.json` : "india-states.json", 500)}
    />,
    { ...size, fonts: await ogFonts() },
  );
}
