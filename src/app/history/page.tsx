import type { Metadata } from "next";
import { PublicShell } from "@/components/layout/public-shell";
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
    <PublicShell>
      <div className="min-w-0">
        <h1 className="text-xl font-black">تاریخچه هواشناسی</h1>
        <p className="mt-1.5 text-xs leading-6 text-muted-foreground">
          داده‌های اندازه‌گیری‌شده ایستگاه محلی مهدی‌آباد — سنسور AHT20 (دما و رطوبت) و
          BMP280 (فشار). تاریخ‌ها بر اساس تقویم شمسی نمایش داده می‌شوند.
        </p>
        <div className="mt-5">
          <HistoryExplorer timeZone={settings.stationTimezone} />
        </div>
      </div>
    </PublicShell>
  );
}
