import Link from "next/link";
import { getSettings } from "@/lib/services/settings";
import { DASTKHAT_ATTRIBUTION, OPEN_METEO_ATTRIBUTION } from "@/lib/constants";
import { formatJalaliDate } from "@/lib/i18n/jalali";

/** Minimal footer floating on the sky gradient. */
export async function SiteFooter() {
  const settings = await getSettings();
  const year = formatJalaliDate(new Date(), settings.stationTimezone).slice(0, 4);

  return (
    <footer className="border-t hairline bg-white/40 backdrop-blur-md dark:border-white/10 dark:bg-[#0b1424]/40">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex min-w-0 flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 max-w-sm">
            <div className="text-sm font-bold text-ink">{settings.siteName}</div>
            <p className="mt-2 text-xs leading-6 text-muted-foreground">
              {settings.footerText} — {settings.siteDescription}
            </p>
            {settings.siteContact ? (
              <p className="mt-2 text-xs text-muted-foreground">{settings.siteContact}</p>
            ) : null}
          </div>
          <div className="flex min-w-0 flex-col gap-2.5 text-xs text-muted-foreground sm:items-end">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-foreground/80">منابع داده:</span>
              <a
                href={OPEN_METEO_ATTRIBUTION.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                پیش‌بینی هوا: Open-Meteo
              </a>
              <span aria-hidden>·</span>
              <span>اندازه‌گیری محلی: AHT20 / BMP280</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <a
                href={DASTKHAT_ATTRIBUTION.url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline-offset-4 hover:text-primary hover:underline"
              >
                فونت {DASTKHAT_ATTRIBUTION.name}
              </a>
              <span aria-hidden>·</span>
              <Link
                href="/admin"
                className="underline-offset-4 hover:text-primary hover:underline"
              >
                ورود مدیران
              </Link>
            </div>
            <p className="text-[11px] text-muted-foreground/70">
              © {year} — تمام حقوق برای اهالی مهدی‌آباد محفوظ است.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
