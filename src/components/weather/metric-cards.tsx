import { TrendingDown, TrendingUp } from "lucide-react";
import { faNumber } from "@/lib/i18n/format";
import type { CurrentReading } from "@/lib/services/weather";
import { SENSOR_SOURCES } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface MetricProps {
  reading: CurrentReading | null;
  prev: CurrentReading | null;
  /** Model wind speed (km/h) from Open-Meteo, if available. */
  windSpeed?: number | null;
}

/**
 * Reference-style stat card: a single glass card divided into four
 * equal tiles (icon / bold value / tiny label). Three tiles are
 * measured by the local station (AHT20 / BMP280) and one is model
 * data (Open-Meteo) — each tile states its source.
 */
export function MetricCards({ reading, prev, windSpeed }: MetricProps) {
  const tiles = [
    {
      key: "temperature",
      label: "دمای محیط",
      value: reading?.temperature,
      prev: prev?.temperature,
      unit: "°C",
      source: `سنسور ${SENSOR_SOURCES.TEMPERATURE}`,
      icon: (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={2.6} className="h-5 w-5" aria-hidden>
          <path d="M20 28V10a4 4 0 0 1 8 0v18a8 8 0 1 1-8 0z" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M24 14v12" strokeLinecap="round" />
        </svg>
      ),
      tone: "text-temp bg-temp/10",
      decimals: 1,
    },
    {
      key: "humidity",
      label: "رطوبت نسبی",
      value: reading?.humidity,
      prev: prev?.humidity,
      unit: "٪",
      source: `سنسور ${SENSOR_SOURCES.HUMIDITY}`,
      icon: (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={2.6} className="h-5 w-5" aria-hidden>
          <path d="M24 6s12 13.5 12 22a12 12 0 0 1-24 0c0-8.5 12-22 12-22z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
      tone: "text-hum bg-hum/10",
      decimals: 1,
    },
    {
      key: "pressure",
      label: "فشار هوا",
      value: reading?.pressure,
      prev: prev?.pressure,
      unit: "hPa",
      source: `سنسور ${SENSOR_SOURCES.PRESSURE}`,
      icon: (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={2.6} className="h-5 w-5" aria-hidden>
          <path d="M8 34a16 16 0 1 1 32 0" strokeLinecap="round" />
          <path d="M24 34l7-8" strokeLinecap="round" />
          <circle cx="24" cy="34" r="2.4" />
        </svg>
      ),
      tone: "text-press bg-press/10",
      decimals: 1,
    },
    {
      key: "wind",
      label: "سرعت باد",
      value: windSpeed ?? null,
      prev: null as number | null | undefined,
      unit: "km/h",
      source: "مدل Open-Meteo",
      icon: (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={2.6} className="h-5 w-5" aria-hidden>
          <path d="M6 18h22a5 5 0 1 0-5-5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M6 28h30a5 5 0 1 1-5 5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M6 23h14" strokeLinecap="round" />
        </svg>
      ),
      tone: "text-sky-600 bg-sky-500/10 dark:text-sky-400",
      decimals: 0,
    },
  ];

  return (
    <section
      aria-label="سنجه‌های آب‌وهوا"
      className="card-glass rise-in grid min-w-0 grid-cols-2 gap-2 rounded-3xl border border-white/40 p-3 shadow-soft dark:border-white/10 min-[420px]:grid-cols-4 sm:gap-3 sm:p-4"
    >
      {tiles.map((t) => {
        const delta =
          t.value != null && t.prev != null ? (t.value as number) - (t.prev as number) : null;
        return (
          <div
            key={t.key}
            className="flex min-w-0 flex-col items-center gap-1.5 rounded-2xl bg-white/35 px-2 py-4 text-center dark:bg-white/[0.05]"
          >
            <span
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-full",
                t.tone
              )}
            >
              {t.icon}
            </span>
            {t.value !== null && t.value !== undefined ? (
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-black tabular-nums tracking-tight sm:text-[1.7rem]">
                  {faNumber(t.value, t.decimals)}
                </span>
                <span className="text-[11px] font-bold text-muted-foreground">
                  {t.unit}
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-0.5">
                <span className="text-2xl font-black text-muted-foreground/70">—</span>
                <span className="text-[9px] leading-3 text-muted-foreground/70">
                  در انتظار داده
                </span>
              </div>
            )}
            <div className="text-[11px] font-medium leading-4 text-muted-foreground">
              {t.label}
              <span className="block text-[9px] leading-4 text-muted-foreground/70">
                {t.source}
              </span>
            </div>
            {delta !== null ? (
              <span
                className={cn(
                  "flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-bold tabular-nums",
                  Math.abs(delta) < 0.05
                    ? "bg-stone-500/10 text-stone-500"
                    : delta > 0
                      ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400"
                      : "bg-orange-500/12 text-orange-700 dark:text-orange-400"
                )}
              >
                {Math.abs(delta) < 0.05 ? null : delta > 0 ? (
                  <TrendingUp className="h-2.5 w-2.5" aria-hidden />
                ) : (
                  <TrendingDown className="h-2.5 w-2.5" aria-hidden />
                )}
                {Math.abs(delta) < 0.05
                  ? "بدون تغییر"
                  : `${delta > 0 ? "+" : "−"}${faNumber(Math.abs(delta), 1)}`}
              </span>
            ) : null}
          </div>
        );
      })}
    </section>
  );
}
