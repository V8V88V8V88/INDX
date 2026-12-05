import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { pageMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { readScheme, readSchemeIndex } from "@/lib/scheme-data";
import { SchemePage } from "./SchemePage";

type Props = PageProps<"/[locale]/schemes/[id]">;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, locale } = await params;
  const scheme = await readScheme(id, locale);
  if (!scheme) return {};
  const t = await getTranslations({ locale: locale as Locale, namespace: "Metadata" });
  return pageMetadata({
    locale: locale as Locale,
    href: `/schemes/${scheme.id}`,
    title: t("pageTitle", { page: scheme.name }),
    description: t("schemeDescription", { name: scheme.name }),
  });
}

export default async function Page({ params }: Props) {
  const { id, locale } = await params;
  const scheme = await readScheme(id, locale);
  if (!scheme) notFound();
  const index = await readSchemeIndex(locale);
  const successors = [scheme.renamedTo, ...(scheme.supersededBy ?? [])]
    .flatMap((target) => index.filter((s) => s.id === target))
    .map((s) => ({ id: s.id, name: s.name }));
  return <SchemePage scheme={scheme} successors={successors} />;
}
