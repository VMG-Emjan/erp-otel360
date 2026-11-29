import { notFound } from "next/navigation";
import { HotelApp } from "@/components/hotel-app";
import { getDashboardData } from "@/lib/dashboard";

export const dynamic = "force-dynamic";

const sections = ["genel-bakis", "adisyon-stok", "resepsiyon", "mobil", "otopark"] as const;
export type Section = (typeof sections)[number];

export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!sections.includes(section as Section)) notFound();
  return <HotelApp initialData={await getDashboardData()} section={section as Section} />;
}
