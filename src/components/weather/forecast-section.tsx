import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { WeatherIcon, DropletIcon } from "@/components/weather/weather-icons";
import { faNumber } from "@/lib/i18n/format";
import { formatJalaliLong } from "@/lib/i18n/jalali";
import { getWeatherCondition, resolveIconKey } from "@/lib/weather-codes";
import type { ForecastResult } from "@/lib/services/open-meteo";
import { OPEN_METEO_ATTRIBUTION } from "@/lib/constants";

interface Props {
  forecast: ForecastResult;
  timeZone: string;
}

/** 7-day forecast cards + hourly strip — clearly labelled as model data. */
export function ForecastSection({ forecast, timeZone }: Props) {
  if (!forecast.available || !forecast.payload || forecast.payload.daily.length === 0) {
    return (
      <section aria-labelledby="forecast-title">
        <SectionHeader stale={false} fetchedAt={null} />
        <Card className="rounded-2xl border-border/70 p-8 text-center shadow-sm">
          <p className="text-sm font-bold text-muted-foreground">
            پیش‌بینی هوا در دسترس نیست
          </p>
          <p className="mt-2 text-xs leading-6 text-muted-foreground">
            سرویس Open-Meteo در حال حاضر پاسخ نمی‌دهد و داده کش‌شده معتبری وجود ندارد.
            اندازه‌گیری‌های ایستگاه محلی به‌طور مستقل در بخش‌های دیگر صفحه نمایش داده می‌شود.
          </p>
        </Card>
      </section>
    );
  }

  const { payload } = forecast;
  const now = new Date();
  const hourly = payload.hourly
    .filter((h) => new Date(h.time).getTime() >= now.getTime() - 3600_000)
    .slice(0, 12);

  return (
    <section aria-labelledby="forecast-title">
      <SectionHeader stale={forecast.stale} fetchedAt={forecast.fetchedAt} />
      <div className="mt-3 grid gap-4 lg:grid-cols-[1fr_320px]">
        {/* Daily forecast */}
        <Card className="rounded-2xl border-border/70 p-4 shadow-sm sm:p-5">
          <h3 className="mb-3 text-xs font-semibold text-muted-foreground">
            پیش‌بینی روزهای آینده
          </h3>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
            {payload.daily.map((day, i) => {
              const cond = getWeatherCondition(day.weatherCode);
              return (
                <div
                  key={day.date}
                  className="flex flex-col items-center gap-1.5 rounded-xl border border-border/60 bg-card/60 p-3 text-center transition-colors hover:border-primary/40"
                >
                  <span className="text-[11px] font-semibold text-muted-foreground">
                    {i === 0
                      ? "امروز"
                      : formatJalaliLong(new Date(`${day.date}T12:00:00`), timeZone)}
                  </span>
                  <span className="text-primary">
                    <WeatherIcon
                      iconKey={resolveIconKey(cond, true)}
                      className="h-9 w-9"
                    />
                  </span>
                  <span className="text-[10px] leading-4 text-muted-foreground">
                    {cond.label}
                  </span>
                  <div className="flex items-center gap-1 text-[11px] tabular-nums">
                    <span className="font-bold">{faNumber(day.tempMax, 0)}°</span>
                    <span className="text-muted-foreground">{faNumber(day.tempMin, 0)}°</span>
                  </div>
                  {day.precipitationProb !== null && day.precipitationProb > 0 ? (
                    <Badge
                      variant="outline"
                      className="h-4 gap-1 px-1.5 text-[9px] text-hum"
                    >
                      <DropletIcon className="h-2.5 w-2.5" viewBox="0 0 48 48" />
                      <span className="tabular-nums">{faNumber(day.precipitationProb, 0)}٪</span>
                    </Badge>
                  ) : (
                    <span className="text-[9px] text-muted-foreground/60">بدون بارش</span>
                  )}
                </div>
              );
            })}
          </div>
        </Card>

        {/* Hourly strip */}
        <Card className="rounded-2xl border-border/70 p-4 shadow-sm sm:p-5">
          <h3 className="mb-3 text-xs font-semibold text-muted-foreground">
            ساعات آینده
          </h3>
          {hourly.length > 0 ? (
            <div className="flex gap-2 overflow-x-auto pb-1 scroll-thin lg:grid lg:grid-cols-4 lg:overflow-visible">
              {hourly.map((h) => {
                const cond = getWeatherCondition(h.weatherCode);
                const t = new Date(h.time);
                return (
                  <div
                    key={h.time}
                    className="flex min-w-[64px] flex-col items-center gap-1 rounded-lg bg-muted/50 px-2 py-2.5"
                  >
                    <span className="text-[10px] tabular-nums text-muted-foreground">
                      {String(t.getHours()).padStart(2, "0")}:۰۰
                    </span>
                    <span className="text-primary/90">
                      <WeatherIcon iconKey={resolveIconKey(cond, t.getHours() > 6 && t.getHours() < 19)} className="h-7 w-7" />
                    </span>
                    <span className="text-[11px] font-bold tabular-nums">
                      {faNumber(h.temperature, 0)}°
                    </span>
                    {h.precipitationProb !== null && h.precipitationProb > 10 ? (
                      <span className="text-[9px] tabular-nums text-hum">
                        {faNumber(h.precipitationProb, 0)}٪ بارش
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">داده ساعتی موجود نیست.</p>
          )}
        </Card>
      </div>
    </section>
  );
}

function SectionHeader({ stale, fetchedAt }: { stale: boolean; fetchedAt: string | null }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 id="forecast-title" className="text-base font-bold">
        پیش‌بینی هوا
      </h2>
      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
        <Badge variant="secondary" className="text-[10px] font-normal">
          پیش‌بینی مدل هواشناسی — {OPEN_METEO_ATTRIBUTION.name}
        </Badge>
        {stale ? (
          <Badge variant="outline" className="border-amber-400/60 bg-amber-400/10 text-[10px] text-amber-700 dark:text-amber-400">
            داده کش‌شده
          </Badge>
        ) : null}
        {fetchedAt ? (
          <span>
            به‌روزرسانی:{" "}
            {new Date(fetchedAt).toLocaleTimeString("fa-IR", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        ) : null}
      </div>
    </div>
  );
}
