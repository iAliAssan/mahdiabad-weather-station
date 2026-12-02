import { Droplets } from "lucide-react";
import { WeatherGlyph } from "@/components/weather/weather-icons";
import { faNumber } from "@/lib/i18n/format";
import { formatJalaliDayMonth, weekdayName } from "@/lib/i18n/jalali";
import { getWeatherCondition, resolveIconKey } from "@/lib/weather-codes";
import type { ForecastResult } from "@/lib/services/open-meteo";
import { OPEN_METEO_ATTRIBUTION } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface Props {
  forecast: ForecastResult;
  timeZone: string;
}

/**
 * Forecast — reference layout:
 *  • horizontal hourly strip with the "اکنون" cell highlighted as
 *    an elevated white card (scrolls horizontally, never widens
 *    the page: min-w-0 + overflow-x-auto on the strip itself);
 *  • daily forecast as list rows (day / glyph + condition / H-L)
 *    with hairline dividers.
 * All values are model data (Open-Meteo) and labelled as such.
 */
export function ForecastSection({ forecast, timeZone }: Props) {
  if (!forecast.available || !forecast.payload || forecast.payload.daily.length === 0) {
    return (
      <section aria-labelledby="forecast-title" className="rise-in">
        <SectionHeader stale={false} fetchedAt={null} />
        <div className="card-glass rounded-3xl border border-white/40 p-8 text-center shadow-soft dark:border-white/10">
          <p className="text-sm font-bold text-muted-foreground">
            پیش‌بینی هوا در دسترس نیست
          </p>
          <p className="mt-2 text-xs leading-6 text-muted-foreground">
            سرویس Open-Meteo در حال حاضر پاسخ نمی‌دهد و داده کش‌شده معتبری وجود ندارد.
            اندازه‌گیری‌های ایستگاه محلی به‌طور مستقل در بخش‌های دیگر صفحه نمایش داده
            می‌شود.
          </p>
        </div>
      </section>
    );
  }

  const { payload } = forecast;
  const now = Date.now();
  const hourly = payload.hourly
    .filter((h) => new Date(h.time).getTime() >= now - 3600_000)
    .slice(0, 12);

  return (
    <section aria-labelledby="forecast-title" className="rise-in">
      <SectionHeader stale={forecast.stale} fetchedAt={forecast.fetchedAt} />

      {/* Hourly strip */}
      <div className="card-glass mt-3 min-w-0 rounded-3xl border border-white/40 p-3 shadow-soft dark:border-white/10 sm:p-4">
        {hourly.length > 0 ? (
          <div
            className="no-scrollbar -mx-1 flex w-full min-w-0 gap-2 overflow-x-auto px-1 pb-0.5"
            style={{ touchAction: "pan-x pan-y" }}
          >
            {hourly.map((h, i) => {
              const cond = getWeatherCondition(h.weatherCode);
              const t = new Date(h.time);
              const isNow = i === 0;
              const hour = t.getHours();
              return (
                <div
                  key={h.time}
                  className={cn(
                    "flex w-[62px] shrink-0 flex-col items-center gap-1 rounded-2xl px-1.5 py-2.5 sm:w-auto sm:min-w-[62px] sm:flex-1",
                    isNow
                      ? "bg-white shadow-soft dark:bg-white/20"
                      : "bg-white/30 dark:bg-white/[0.05]"
                  )}
                >
                  <span
                    className={cn(
                      "text-[10px] font-medium tabular-nums",
                      isNow ? "text-primary" : "text-muted-foreground"
                    )}
                  >
                    {isNow ? "اکنون" : `${String(hour).padStart(2, "0")}:۰۰`}
                  </span>
                  <WeatherGlyph
                    iconKey={resolveIconKey(cond, hour > 6 && hour < 19)}
                    className="h-7 w-7"
                  />
                  <span className="text-xs font-bold tabular-nums">
                    {faNumber(h.temperature, 0)}°
                  </span>
                  {h.precipitationProb !== null && h.precipitationProb > 10 ? (
                    <span className="flex items-center gap-0.5 text-[9px] font-medium tabular-nums text-sky-600 dark:text-sky-400">
                      <Droplets className="h-2.5 w-2.5" aria-hidden />
                      {faNumber(h.precipitationProb, 0)}٪
                    </span>
                  ) : (
                    <span className="text-[9px] text-muted-foreground/50">—</span>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="px-2 py-4 text-center text-xs text-muted-foreground">
            داده ساعتی موجود نیست.
          </p>
        )}
      </div>

      {/* Daily list rows */}
      <div className="card-glass mt-3 min-w-0 overflow-hidden rounded-3xl border border-white/40 shadow-soft dark:border-white/10">
        <div className="flex items-center justify-between border-b border-foreground/10 px-4 py-3 dark:border-white/10 sm:px-5">
          <h3 className="text-[13px] font-bold">پیش‌بینی روزهای آینده</h3>
          <span className="text-[10px] text-muted-foreground">
            مدل {OPEN_METEO_ATTRIBUTION.name}
          </span>
        </div>
        <ul>
          {payload.daily.map((day, i) => {
            const cond = getWeatherCondition(day.weatherCode);
            const d = new Date(`${day.date}T12:00:00`);
            return (
              <li
                key={day.date}
                className={cn(
                  "flex min-w-0 items-center gap-3 px-4 py-3 sm:px-5",
                  i !== payload.daily.length - 1 &&
                    "border-b border-foreground/[0.07] dark:border-white/[0.07]"
                )}
              >
                {/* Day */}
                <div className="w-[72px] shrink-0 sm:w-24">
                  <div className="text-[13px] font-bold">
                    {i === 0 ? "امروز" : weekdayName(d, timeZone)}
                  </div>
                  <div className="mt-0.5 text-[10px] text-muted-foreground tabular-nums">
                    {i === 0 ? "" : formatJalaliDayMonth(d, timeZone)}
                  </div>
                </div>

                {/* Condition */}
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <WeatherGlyph
                    iconKey={resolveIconKey(cond, true)}
                    className="h-8 w-8 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium">{cond.label}</div>
                    {day.precipitationProb !== null && day.precipitationProb > 0 ? (
                      <div className="mt-0.5 flex items-center gap-1 text-[10px] tabular-nums text-sky-600 dark:text-sky-400">
                        <Droplets className="h-2.5 w-2.5" aria-hidden />
                        {faNumber(day.precipitationProb, 0)}٪ احتمال بارش
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* H / L */}
                <div className="flex shrink-0 items-center gap-2 text-sm tabular-nums">
                  <span className="font-black">{faNumber(day.tempMax, 0)}°</span>
                  <span className="font-medium text-muted-foreground">
                    {faNumber(day.tempMin, 0)}°
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function SectionHeader({ stale, fetchedAt }: { stale: boolean; fetchedAt: string | null }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 id="forecast-title" className="text-base font-bold">
        پیش‌بینی هوا
      </h2>
      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
        {stale ? (
          <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-400">
            داده کش‌شده
          </span>
        ) : null}
        {fetchedAt ? (
          <span className="tabular-nums">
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
