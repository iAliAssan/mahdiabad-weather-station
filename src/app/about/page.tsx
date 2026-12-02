import type { Metadata } from "next";
import { PublicShell } from "@/components/layout/public-shell";
import { Cpu, Droplets, Gauge, Thermometer } from "lucide-react";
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
    <PublicShell>
      <div className="min-w-0">
        <h1 className="text-xl font-black">درباره ایستگاه هواشناسی مهدی‌آباد</h1>

        <div className="card-glass mt-4 rounded-3xl border border-white/40 p-5 shadow-soft dark:border-white/10 sm:p-6">
          <p className="text-sm leading-8 text-foreground/90">{settings.siteAbout}</p>
          {settings.siteContact ? (
            <p className="mt-4 text-xs text-muted-foreground">{settings.siteContact}</p>
          ) : null}
        </div>

        <h2 className="mt-8 text-base font-bold">سنسورها و تجهیزات</h2>
        <div className="mt-3 grid min-w-0 gap-3 sm:grid-cols-2">
          <InfoCard
            icon={<Thermometer className="h-5 w-5" aria-hidden />}
            tone="text-temp bg-temp/10"
            title={`سنسور ${SENSOR_SOURCES.TEMPERATURE}`}
          >
            اندازه‌گیری دما و رطوبت محیط. دمای نمایش‌داده‌شده در سایت فقط از این سنسور
            دریافت می‌شود.
          </InfoCard>
          <InfoCard
            icon={<Gauge className="h-5 w-5" aria-hidden />}
            tone="text-press bg-press/10"
            title={`سنسور ${SENSOR_SOURCES.PRESSURE}`}
          >
            اندازه‌گیری فشار هوا (hPa). دمای داخلی این تراشه به‌عنوان دمای محیط استفاده
            نمی‌شود.
          </InfoCard>
          <InfoCard
            icon={<Droplets className="h-5 w-5" aria-hidden />}
            tone="text-hum bg-hum/10"
            title={`رطوبت‌سنج ${SENSOR_SOURCES.HUMIDITY}`}
          >
            رطوبت نسبی هوا به‌صورت درصد، همراه با دما از سنسور AHT20.
          </InfoCard>
          <InfoCard
            icon={<Cpu className="h-5 w-5" aria-hidden />}
            tone="text-primary bg-primary/10"
            title="ایستگاه محلی"
          >
            پردازنده RP2040 (Raspberry Pi Pico) با میکروپایتون؛ ارسال داده از طریق
            ماژول SIM800C با امضای HMAC.
          </InfoCard>
        </div>

        <h2 className="mt-8 text-base font-bold">منابع داده</h2>
        <div className="card-glass mt-3 rounded-3xl border border-white/40 p-5 shadow-soft dark:border-white/10">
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
                className="font-medium text-primary hover:underline"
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
                className="font-medium text-primary hover:underline"
              >
                {DASTKHAT_ATTRIBUTION.name}
              </a>{" "}
              (انتشار دستیار، مجوز OFL 1.1) — به‌صورت محلی روی سایت میزبانی می‌شود.
            </li>
          </ul>
        </div>

        <h2 className="mt-8 text-base font-bold">موقعیت ایستگاه</h2>
        <div className="card-glass mt-3 rounded-3xl border border-white/40 p-5 shadow-soft dark:border-white/10">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <span>
              عرض جغرافیایی:{" "}
              <span className="tabular-nums text-foreground">
                {faNumber(settings.stationLatitude, 4)}
              </span>
            </span>
            <span>
              طول جغرافیایی:{" "}
              <span className="tabular-nums text-foreground">
                {faNumber(settings.stationLongitude, 4)}
              </span>
            </span>
            <span>
              منطقه زمانی: <span className="text-foreground">{settings.stationTimezone}</span>
            </span>
          </div>
          {!settings.coordsConfirmed ? (
            <p className="mt-3 rounded-xl bg-amber-400/12 px-3 py-2 text-[11px] leading-5 text-amber-700 dark:text-amber-400">
              مختصات فعلی تقریبی است و هنوز توسط مدیر تأیید نشده است. مقدار دقیق از پنل مدیریت
              قابل ویرایش است.
            </p>
          ) : null}
        </div>
      </div>
    </PublicShell>
  );
}

function InfoCard({
  icon,
  tone,
  title,
  children,
}: {
  icon: React.ReactNode;
  tone: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="card-glass flex items-start gap-3.5 rounded-3xl border border-white/40 p-4 shadow-soft dark:border-white/10">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${tone}`}>
        {icon}
      </span>
      <div className="min-w-0">
        <div className="text-sm font-bold">{title}</div>
        <p className="mt-1 text-xs leading-6 text-muted-foreground">{children}</p>
      </div>
    </div>
  );
}
