import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { HistoryExplorer } from "@/components/history/history-explorer";
import { getSettings } from "@/lib/services/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تاریخچه هواشناسی",
  description: "تاریخچه دما، رطوبت و فشار هوای ثبت‌شده توسط ایستگاه محلی مهدی‌آباد",
};

export default async function HistoryPage() {
  const settings = await getSettings();
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">
        <div className="mb-5">
          <h1 className="text-xl font-black">تاریخچه هواشناسی</h1>
          <p className="mt-1 text-xs leading-6 text-muted-foreground">
            داده‌های اندازه‌گیری‌شده ایستگاه محلی مهدی‌آباد — سنسور AHT20 (دما و رطوبت) و
            BMP280 (فشار). تاریخ‌ها بر اساس تقویم شمسی نمایش داده می‌شوند.
          </p>
        </div>
        <HistoryExplorer timeZone={settings.stationTimezone} />
      </main>
      <SiteFooter />
    </>
  );
}
