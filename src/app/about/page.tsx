import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Card } from "@/components/ui/card";
import { StationIcon, ThermometerIcon, DropletIcon, GaugeIcon } from "@/components/weather/weather-icons";
import { getSettings } from "@/lib/services/settings";
import { DASTKHAT_ATTRIBUTION, OPEN_METEO_ATTRIBUTION, SENSOR_SOURCES } from "@/lib/constants";
import { faNumber } from "@/lib/i18n/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "درباره ایستگاه",
  description: "معرفی ایستگاه هواشناسی مهدی‌آباد، سنسورها و منابع داده",
};

export default async function AboutPage() {
  const settings = await getSettings();

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:py-10">
        <h1 className="text-xl font-black">درباره ایستگاه هواشناسی مهدی‌آباد</h1>
        <Card className="mt-4 rounded-2xl border-border/70 p-5 shadow-sm sm:p-6">
          <p className="text-sm leading-8 text-foreground/90">{settings.siteAbout}</p>
          {settings.siteContact ? (
            <p className="mt-4 text-xs text-muted-foreground">{settings.siteContact}</p>
          ) : null}
        </Card>

        <h2 className="mt-8 text-base font-bold">سنسورها و تجهیزات</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Card className="rounded-2xl border-border/70 p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="text-temp"><ThermometerIcon className="h-8 w-8" /></span>
              <div>
                <div className="text-sm font-bold">سنسور {SENSOR_SOURCES.TEMPERATURE}</div>
                <p className="mt-1 text-xs leading-6 text-muted-foreground">
                  اندازه‌گیری دما و رطوبت محیط. دمای نمایش‌داده‌شده در سایت فقط از این سنسور
                  دریافت می‌شود.
                </p>
              </div>
            </div>
          </Card>
          <Card className="rounded-2xl border-border/70 p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="text-press"><GaugeIcon className="h-8 w-8" /></span>
              <div>
                <div className="text-sm font-bold">سنسور {SENSOR_SOURCES.PRESSURE}</div>
                <p className="mt-1 text-xs leading-6 text-muted-foreground">
                  اندازه‌گیری فشار هوا (hPa). دمای داخلی این تراشه به‌عنوان دمای محیط استفاده
                  نمی‌شود.
                </p>
              </div>
            </div>
          </Card>
          <Card className="rounded-2xl border-border/70 p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="text-hum"><DropletIcon className="h-8 w-8" /></span>
              <div>
                <div className="text-sm font-bold">رطوبت‌سنج {SENSOR_SOURCES.HUMIDITY}</div>
                <p className="mt-1 text-xs leading-6 text-muted-foreground">
                  رطوبت نسبی هوا به‌صورت درصد، همراه با دما از سنسور AHT20.
                </p>
              </div>
            </div>
          </Card>
          <Card className="rounded-2xl border-border/70 p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="text-primary"><StationIcon className="h-8 w-8" /></span>
              <div>
                <div className="text-sm font-bold">ایستگاه محلی</div>
                <p className="mt-1 text-xs leading-6 text-muted-foreground">
                  پردازنده RP2040 (Raspberry Pi Pico) با میکروپایتون؛ ارسال داده از طریق
                  ماژول SIM800C با امضای HMAC.
                </p>
              </div>
            </div>
          </Card>
        </div>

        <h2 className="mt-8 text-base font-bold">منابع داده</h2>
        <Card className="mt-3 rounded-2xl border-border/70 p-5 shadow-sm">
          <ul className="space-y-3 text-xs leading-6 text-muted-foreground">
            <li>
              <strong className="text-foreground">داده‌های اندازه‌گیری:</strong> ایستگاه محلی
              مهدی‌آباد (سنسورهای AHT20 و BMP280) — ارسال مستقیم به سرور با احراز هویت HMAC.
            </li>
            <li>
              <strong className="text-foreground">پیش‌بینی هوا:</strong>{" "}
              <a
                href={OPEN_METEO_ATTRIBUTION.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                {OPEN_METEO_ATTRIBUTION.name}
              </a>{" "}
              — مدل هواشناسی؛ پیش‌بینی هرگز به‌عنوان اندازه‌گیری واقعی نمایش داده نمی‌شود.
            </li>
            <li>
              <strong className="text-foreground">فونت سایت:</strong>{" "}
              <a
                href={DASTKHAT_ATTRIBUTION.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                {DASTKHAT_ATTRIBUTION.name}
              </a>{" "}
              (انتشار دستیار، مجوز OFL 1.1) — به‌صورت محلی روی سایت میزبانی می‌شود.
            </li>
          </ul>
        </Card>

        <h2 className="mt-8 text-base font-bold">موقعیت ایستگاه</h2>
        <Card className="mt-3 rounded-2xl border-border/70 p-5 shadow-sm">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <span>
              عرض جغرافیایی: <span className="tabular-nums text-foreground">{faNumber(settings.stationLatitude, 4)}</span>
            </span>
            <span>
              طول جغرافیایی: <span className="tabular-nums text-foreground">{faNumber(settings.stationLongitude, 4)}</span>
            </span>
            <span>
              منطقه زمانی: <span className="text-foreground">{settings.stationTimezone}</span>
            </span>
          </div>
          {!settings.coordsConfirmed ? (
            <p className="mt-3 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-[11px] leading-5 text-amber-700 dark:text-amber-400">
              مختصات فعلی تقریبی است و هنوز توسط مدیر تأیید نشده است. مقدار دقیق از پنل مدیریت
              قابل ویرایش است.
            </p>
          ) : null}
        </Card>
      </main>
      <SiteFooter />
    </>
  );
}
