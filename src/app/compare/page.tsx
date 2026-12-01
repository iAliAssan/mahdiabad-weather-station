import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { WeatherIcon } from "@/components/weather/weather-icons";
import { faNumber, faRelativeTime } from "@/lib/i18n/format";
import { getComparison } from "@/lib/services/comparison";
import { getSettings } from "@/lib/services/settings";
import { getWeatherCondition, resolveIconKey } from "@/lib/weather-codes";
import { OPEN_METEO_ATTRIBUTION } from "@/lib/constants";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "مقایسه آب‌وهوای مناطق اطراف",
  description: "مقایسه وضعیت آب‌وهوای مهدی‌آباد با رویدر، فین، بندرعباس و مناطق اطراف",
};

export default async function ComparePage() {
  const [settings, result] = await Promise.all([getSettings(), getComparison()]);
  const tz = settings.stationTimezone;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">
        <div className="mb-5">
          <h1 className="text-xl font-black">مقایسه آب‌وهوای مناطق اطراف</h1>
          <p className="mt-1 text-xs leading-6 text-muted-foreground">
            داده‌های مهدی‌آباد از اندازه‌گیری ایستگاه محلی و داده سایر مناطق از پیش‌بینی
            مدل هواشناسی Open-Meteo دریافت می‌شود؛ منبع هر داده مشخص است.
          </p>
        </div>

        {result.allStale && result.available ? (
          <p className="mb-4 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-xs leading-6 text-amber-700 dark:text-amber-400">
            سرویس پیش‌بینی موقتاً در دسترس نیست؛ آخرین داده معتبر کش‌شده نمایش داده می‌شود.
          </p>
        ) : null}

        {/* Mobile: cards */}
        <div className="grid gap-3 sm:hidden">
          {result.rows.map((row) => (
            <Card key={row.key} className="rounded-2xl border-border/70 p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold">{row.name}</span>
                  {row.isStation ? (
                    <Badge variant="secondary" className="text-[9px]">ایستگاه محلی</Badge>
                  ) : (
                    <Badge variant="outline" className="text-[9px] font-normal text-muted-foreground">
                      Open-Meteo
                    </Badge>
                  )}
                </div>
                {row.stale ? (
                  <Badge variant="outline" className="border-amber-400/50 text-[9px] text-amber-600">
                    کش‌شده
                  </Badge>
                ) : null}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <Cell label="دما" value={row.temperature === null ? "—" : `${faNumber(row.temperature, 1)}°`} />
                <Cell label="رطوبت" value={row.humidity === null ? "—" : `${faNumber(row.humidity, 0)}٪`} />
                <Cell
                  label="فشار"
                  value={row.pressure === null ? "—" : `${faNumber(row.pressure, 0)}`}
                />
                <Cell
                  label="آسمان"
                  value={row.isStation ? "—" : (row.skyCondition ?? "—")}
                />
                <Cell
                  label="باد"
                  value={
                    row.windSpeed === null ? "—" : `${faNumber(row.windSpeed, 0)} km/h`
                  }
                />
                <Cell
                  label="به‌روزرسانی"
                  value={row.updatedAt ? faRelativeTime(new Date(row.updatedAt)) : "—"}
                />
              </div>
              <p className="mt-3 text-[10px] text-muted-foreground">{row.sourceLabel}</p>
            </Card>
          ))}
        </div>

        {/* Desktop: table */}
        <Card className="hidden overflow-hidden rounded-2xl border-border/70 shadow-sm sm:block">
          <div className="overflow-x-auto scroll-thin">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-muted/40 text-[11px] text-muted-foreground">
                  <th className="px-4 py-3 text-right font-medium">منطقه</th>
                  <th className="px-4 py-3 text-right font-medium">دما</th>
                  <th className="px-4 py-3 text-right font-medium">رطوبت</th>
                  <th className="px-4 py-3 text-right font-medium">فشار (hPa)</th>
                  <th className="px-4 py-3 text-right font-medium">وضعیت آسمان</th>
                  <th className="px-4 py-3 text-right font-medium">باد</th>
                  <th className="px-4 py-3 text-right font-medium">منبع داده</th>
                </tr>
              </thead>
              <tbody>
                {result.rows.map((row) => {
                  const cond = getWeatherCondition(row.weatherCode);
                  return (
                    <tr
                      key={row.key}
                      className="border-b border-border/40 last:border-0 hover:bg-muted/30"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-bold">{row.name}</span>
                          {row.stale ? (
                            <Badge variant="outline" className="border-amber-400/50 text-[9px] text-amber-600">
                              کش‌شده
                            </Badge>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-lg font-black tabular-nums">
                        {row.temperature === null ? "—" : `${faNumber(row.temperature, 1)}°`}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {row.humidity === null ? "—" : `${faNumber(row.humidity, 0)}٪`}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {row.pressure === null ? "—" : faNumber(row.pressure, 0)}
                      </td>
                      <td className="px-4 py-3">
                        {row.isStation ? (
                          <span className="text-muted-foreground">—</span>
                        ) : (
                          <span className="flex items-center gap-2">
                            <span className="text-primary/80">
                              <WeatherIcon
                                iconKey={resolveIconKey(cond, true)}
                                className="h-6 w-6"
                              />
                            </span>
                            {row.skyCondition ?? "—"}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {row.windSpeed === null
                          ? "—"
                          : `${faNumber(row.windSpeed, 0)} km/h`}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={row.isStation ? "secondary" : "outline"}
                          className="text-[10px] font-normal"
                        >
                          {row.sourceLabel}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <p className="mt-4 text-[11px] leading-6 text-muted-foreground">
          منبع داده مناطق اطراف:{" "}
          <a
            href={OPEN_METEO_ATTRIBUTION.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            {OPEN_METEO_ATTRIBUTION.name}
          </a>{" "}
          — داده مهدی‌آباد فقط در صورتی نمایش داده می‌شود که ایستگاه محلی داده اندازه‌گیری‌شده
          داشته باشد.
          {result.fetchedAt
            ? ` آخرین به‌روزرسانی پیش‌بینی‌ها: ${faRelativeTime(new Date(result.fetchedAt))}.`
            : ""}
        </p>
      </main>
      <SiteFooter />
    </>
  );
}

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-muted/50 px-2 py-2">
      <div className="text-[10px] text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-xs font-bold tabular-nums">{value}</div>
    </div>
  );
}
