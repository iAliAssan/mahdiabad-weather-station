"use client";

import { useState } from "react";
import { Droplets } from "lucide-react";
import { WeatherGlyph } from "@/components/weather/weather-icons";
import { Segmented } from "@/components/ui/segmented";
import { faNumber, toPersianDigits } from "@/lib/i18n/format";
import { formatJalaliDayMonth, weekdayName } from "@/lib/i18n/jalali";
import { getWeatherCondition, resolveIconKey } from "@/lib/weather-codes";
import type { ForecastResult } from "@/lib/services/open-meteo";
import { OPEN_METEO_ATTRIBUTION } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface Props {
  forecast: ForecastResult;
  timeZone: string;
}

type View = "today" | "week";

const VIEWS: { key: View; label: string }[] = [
  { key: "today", label: "امروز" },
  { key: "week", label: "هفته" },
];

/**
 * Forecast — reference layout:
 *  • the reference's segmented tab bar ("Today / Week") switching
 *    between the hourly strip and the daily list;
 *  • hourly strip as one opaque white card with the "اکنون" cell
 *    highlighted as an elevated white pill (scrolls horizontally,
 *    never widens the page);
 *  • daily forecast as slim list rows (day / glyph + condition /
 *    H-L) with hairline dividers.
 * All values are model data (Open-Meteo) and labelled as such.
 */
export function ForecastSection({ forecast, timeZone }: Props) {
  const [view, setView] = useState<View>("today");

  if (!forecast.available || !forecast.payload || forecast.payload.daily.length === 0) {
    return (
      <section aria-labelledby="forecast-title" className="rise-in">
        <h2 id="forecast-title" className="text-base font-bold text-ink">
          پیش‌بینی هوا
        </h2>
        <div className="card-flat mt-3 rounded-[1.25rem] p-8 text-center shadow-soft sm:rounded-[1.4rem]">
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
      {/* Section header with the reference's segmented tabs inline */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2 id="forecast-title" className="text-base font-bold text-ink">
          پیش‌بینی هوا
        </h2>
        <Segmented
          ariaLabel="انتخاب بازه پیش‌بینی"
          value={view}
          onChange={(v) => setView(v as View)}
          options={VIEWS}
        />
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
        {forecast.stale ? (
          <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-400">
            داده کش‌شده
          </span>
        ) : null}
        <span>مدل {OPEN_METEO_ATTRIBUTION.name}</span>
        {forecast.fetchedAt ? (
          <span className="tabular-nums">
            · به‌روزرسانی{" "}
            {new Date(forecast.fetchedAt).toLocaleTimeString("fa-IR", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        ) : null}
      </div>

      {view === "today" ? (
        /* Hourly strip — one white card, "اکنون" elevated */
        <div className="card-flat relative mt-3 min-w-0 rounded-[1.25rem] p-2.5 shadow-soft sm:rounded-[1.4rem] sm:p-3">
          {hourly.length > 0 ? (
            <>
            <div
              className="no-scrollbar -mx-1 flex w-full min-w-0 gap-1 overflow-x-auto px-1 py-1"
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
                      "flex w-[64px] shrink-0 flex-col items-center gap-1.5 rounded-2xl px-1 py-2.5 sm:w-auto sm:min-w-[64px] sm:flex-1",
                      isNow
                        ? "bg-white shadow-[0_6px_18px_rgba(27,37,89,0.14)] ring-1 ring-black/[0.03]"
                        : "bg-[#F3F7FC] dark:bg-white/[0.06]"
                    )}
                  >
                    <span
                      className={cn(
                        "text-[10px] font-bold tabular-nums",
                        isNow ? "text-primary" : "text-muted-foreground"
                      )}
                    >
                      {isNow
                        ? "اکنون"
                        : `${toPersianDigits(String(hour).padStart(2, "0"))}:۰۰`}
                    </span>
                    <WeatherGlyph
                      iconKey={resolveIconKey(cond, hour > 6 && hour < 19)}
                      className="h-7 w-7"
                    />
                    <span className="text-[13px] font-extrabold tabular-nums text-ink">
                      {faNumber(h.temperature, 0)}°
                    </span>
                    {h.precipitationProb !== null && h.precipitationProb > 10 ? (
                      <span className="flex items-center gap-0.5 text-[9px] font-medium tabular-nums text-hum">
                        <Droplets className="h-2.5 w-2.5" aria-hidden />
                        {faNumber(h.precipitationProb, 0)}٪
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
            {/* scroll affordance: soft fade at the trailing (left in RTL) edge */}
            <div
              aria-hidden
              className="pointer-events-none absolute bottom-2.5 left-2.5 top-2.5 w-8 rounded-s-[1.25rem] bg-gradient-to-l from-transparent to-white dark:to-[#16213a]"
            />
            </>
          ) : (
            <p className="px-2 py-4 text-center text-xs text-muted-foreground">
              داده ساعتی موجود نیست.
            </p>
          )}
        </div>
      ) : (
        /* Daily list rows */
        <div className="card-flat mt-3 min-w-0 overflow-hidden rounded-[1.25rem] shadow-soft sm:rounded-[1.4rem]">
          <ul>
            {payload.daily.map((day, i) => {
              const cond = getWeatherCondition(day.weatherCode);
              const d = new Date(`${day.date}T12:00:00`);
              return (
                <li
                  key={day.date}
                  className={cn(
                    "flex min-w-0 items-center gap-3 px-4 py-3 sm:px-5",
                    i !== payload.daily.length - 1 && "border-b hairline"
                  )}
                >
                  {/* Day */}
                  <div className="w-[76px] shrink-0 sm:w-24">
                    <div className="text-[13px] font-bold text-ink">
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
                        <div className="mt-0.5 flex items-center gap-1 text-[10px] tabular-nums text-hum">
                          <Droplets className="h-2.5 w-2.5" aria-hidden />
                          {faNumber(day.precipitationProb, 0)}٪ احتمال بارش
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {/* H / L */}
                  <div className="flex shrink-0 items-center gap-2 text-sm tabular-nums">
                    <span className="font-extrabold text-ink">
                      {faNumber(day.tempMax, 0)}°
                    </span>
                    <span className="font-medium text-muted-foreground">
                      {faNumber(day.tempMin, 0)}°
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

