import { faNumber } from "@/lib/i18n/format";
import type { CurrentReading } from "@/lib/services/weather";
import { SENSOR_SOURCES } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface MetricProps {
  reading: CurrentReading | null;
  /** Model wind speed (km/h) from Open-Meteo, if available. */
  windSpeed?: number | null;
  /** Model UV index from Open-Meteo, if available. */
  uvIndex?: number | null;
}

/**
 * Reference metrics card: ONE opaque white card divided into four
 * equal cells by hairline dividers — small line icon, bold value,
 * gray label (Wind / Humidity / UV / Visibility in the reference).
 *
 * Adapted to this station: humidity + pressure are MEASURED locally
 * (AHT20 / BMP280), wind + UV index are MODEL data (Open-Meteo) —
 * each cell states its source. Temperature lives in the hero.
 */
export function MetricCards({ reading, windSpeed, uvIndex }: MetricProps) {
  const tiles = [
    {
      key: "humidity",
      label: "رطوبت",
      unit: "٪",
      value: reading?.humidity ?? null,
      source: `سنسور ${SENSOR_SOURCES.HUMIDITY}`,
      icon: (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={3} className="h-[1.15rem] w-[1.15rem]" aria-hidden>
          <path d="M24 6s12 13.5 12 22a12 12 0 0 1-24 0c0-8.5 12-22 12-22z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
      tone: "text-hum",
      decimals: 0,
    },
    {
      key: "pressure",
      label: "فشار هوا",
      unit: "hPa",
      value: reading?.pressure ?? null,
      source: `سنسور ${SENSOR_SOURCES.PRESSURE}`,
      icon: (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={3} className="h-[1.15rem] w-[1.15rem]" aria-hidden>
          <path d="M8 34a16 16 0 1 1 32 0" strokeLinecap="round" />
          <path d="M24 34l7-8" strokeLinecap="round" />
          <circle cx="24" cy="34" r="2.4" />
        </svg>
      ),
      tone: "text-press",
      decimals: 0,
    },
    {
      key: "wind",
      label: "سرعت باد",
      unit: "km/h",
      value: windSpeed ?? null,
      source: "مدل Open-Meteo",
      icon: (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={3} className="h-[1.15rem] w-[1.15rem]" aria-hidden>
          <path d="M6 18h22a5 5 0 1 0-5-5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M6 28h30a5 5 0 1 1-5 5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M6 23h14" strokeLinecap="round" />
        </svg>
      ),
      tone: "text-temp",
      decimals: 0,
    },
    {
      key: "uv",
      label: "شاخص UV",
      unit: "",
      value: uvIndex ?? null,
      source: "مدل Open-Meteo",
      icon: (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={3} className="h-[1.15rem] w-[1.15rem]" aria-hidden>
          <circle cx="24" cy="24" r="7" />
          <path d="M24 6v5M24 37v5M6 24h5M37 24h5M11.3 11.3l3.5 3.5M33.2 33.2l3.5 3.5M36.7 11.3l-3.5 3.5M14.8 33.2l-3.5 3.5" strokeLinecap="round" />
        </svg>
      ),
      tone: "text-amber-500",
      decimals: 0,
    },
  ];

  return (
    <section
      aria-label="سنجه‌های آب‌وهوا"
      className="card-flat rise-in grid min-w-0 grid-cols-4 rounded-[1.25rem] p-2 shadow-soft sm:rounded-[1.4rem] sm:p-3"
    >
      {tiles.map((t, i) => (
        <div
          key={t.key}
          className={cn(
            "flex min-w-0 flex-col items-center gap-1 px-1 py-2 text-center sm:gap-1.5 sm:py-3",
            i > 0 && "border-s hairline"
          )}
        >
          <span className={cn("shrink-0", t.tone)}>{t.icon}</span>
          {t.value !== null && t.value !== undefined ? (
            <div className="flex min-w-0 items-baseline justify-center gap-0.5">
              <span className="text-[15px] font-extrabold tabular-nums tracking-tight text-ink sm:text-[17px]">
                {faNumber(t.value, t.decimals)}
              </span>
              {t.unit ? (
                <span className="text-[10px] font-bold text-muted-foreground">
                  {t.unit}
                </span>
              ) : null}
            </div>
          ) : (
            <div className="flex min-w-0 flex-col items-center">
              <span className="text-[15px] font-extrabold text-muted-foreground/60 sm:text-[17px]">
                —
              </span>
            </div>
          )}
          <div className="min-w-0 text-[10px] font-medium leading-4 text-muted-foreground sm:text-[11px]">
            <span className="block truncate">{t.label}</span>
            <span className="block truncate text-[9px] leading-3.5 text-muted-foreground/70">
              {t.source}
            </span>
          </div>
        </div>
      ))}
    </section>
  );
}
