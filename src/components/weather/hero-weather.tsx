import { Sunrise, Sunset, TrendingDown, TrendingUp } from "lucide-react";
import { WeatherScene } from "@/components/weather/weather-icons";
import { StationPill } from "@/components/layout/station-pill";
import { faNumber, faRelativeTime } from "@/lib/i18n/format";
import { formatTimeOnly } from "@/lib/i18n/jalali";
import { getWeatherCondition, resolveIconKey } from "@/lib/weather-codes";
import type { ForecastResult } from "@/lib/services/open-meteo";
import type { CurrentReading, StationStatus } from "@/lib/services/weather";
import { SENSOR_SOURCES } from "@/lib/constants";

interface Props {
  reading: CurrentReading | null;
  prev: CurrentReading | null;
  status: StationStatus;
  forecast: ForecastResult;
  heroText: string;
  timeZone: string;
}

/**
 * Hero — the reference design's opening block, sitting directly on
 * the pale sky gradient:
 *   • location row (coral pin + place name),
 *   • huge dark-navy temperature with a hollow degree ring,
 *   • condition line + gray H:/L: row,
 *   • the animated coral-sun weather illustration on the opposite side,
 *   • a slim sun/moon fact strip (sunrise / sunset / change).
 * Measured (AHT20/BMP280) vs model (Open-Meteo) data stays clearly
 * labelled — no value is ever faked.
 */
export function HeroWeather({
  reading,
  prev,
  status,
  forecast,
  heroText,
  timeZone,
}: Props) {
  const omCurrent = forecast.payload?.current ?? null;
  const condition = getWeatherCondition(omCurrent?.weatherCode ?? null);
  const isDay = omCurrent?.isDay ?? true;
  const iconKey = resolveIconKey(condition, isDay);
  const today = forecast.payload?.daily?.[0] ?? null;

  const hasMeasured =
    reading?.temperature !== null && reading?.temperature !== undefined;
  const displayTemp = hasMeasured
    ? reading!.temperature
    : omCurrent?.temperature ?? null;
  const tempFromModel = !hasMeasured && omCurrent !== null;

  const delta =
    reading?.temperature != null && prev?.temperature != null
      ? reading.temperature - prev.temperature
      : null;

  return (
    <section aria-label="وضعیت فعلی آب‌وهوا" className="rise-in">
      {/* Location row — reference: coral pin + place name */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2 className="flex min-w-0 items-center gap-1.5 text-base font-bold text-ink sm:text-lg">
          <svg
            viewBox="0 0 24 24"
            className="h-[1.2rem] w-[1.2rem] shrink-0 text-primary"
            fill="currentColor"
            aria-hidden
          >
            <path d="M12 2a8 8 0 0 0-8 8c0 5.1 6.6 11.1 7.3 11.7a1 1 0 0 0 1.4 0C13.4 21.1 20 15.1 20 10a8 8 0 0 0-8-8Zm0 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6Z" />
          </svg>
          <span className="truncate">{heroText}</span>
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          {status.isTestDevice ? (
            <span className="rounded-full bg-amber-400/15 px-2.5 py-1 text-[10px] font-bold text-amber-700 dark:text-amber-400">
              نمایش داده آزمایشی
            </span>
          ) : null}
          <StationPill online={status.online} lastReadingAt={status.lastReadingAt} />
        </div>
      </div>

      {/* Temperature + illustration — reference hero composition */}
      <div className="mt-1 flex min-w-0 items-center justify-between gap-2 sm:mt-2 sm:gap-8">
        <div className="min-w-0">
          {displayTemp !== null ? (
            <div className="flex items-start leading-none text-ink">
              <span className="text-[clamp(4.5rem,21vw,8rem)] font-extrabold tracking-tight tabular-nums">
                {faNumber(displayTemp, 0)}
              </span>
              {/* Hollow degree ring — reference style */}
              <span
                aria-hidden
                className="-ms-2 mt-[0.55em] inline-block h-[0.34em] w-[0.34em] rounded-full border-[0.055em] border-current sm:-ms-3"
              />
            </div>
          ) : (
            <div className="flex items-start leading-none text-ink">
              <span className="text-[clamp(4.25rem,20vw,7.5rem)] font-extrabold tracking-tight">
                —
              </span>
            </div>
          )}
          <div className="mt-2 text-base font-bold text-ink sm:text-lg">
            {omCurrent ? condition.label : "وضعیت آسمان نامشخص"}
          </div>
          {today ? (
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] font-medium text-muted-foreground">
              <span className="tabular-nums">
                بیشینه {faNumber(today.tempMax, 0)}°
              </span>
              <span aria-hidden className="text-muted-foreground/50">·</span>
              <span className="tabular-nums">
                کمینه {faNumber(today.tempMin, 0)}°
              </span>
              <span className="text-[10px] text-muted-foreground/80">
                پیش‌بینی Open-Meteo
              </span>
            </div>
          ) : null}
          {tempFromModel ? (
            <p className="mt-2 max-w-sm rounded-xl bg-white/70 px-3 py-1.5 text-[11px] font-medium leading-5 text-amber-700 shadow-soft dark:bg-white/10 dark:text-amber-400">
              داده ایستگاه محلی در دسترس نیست — دمای نمایش‌داده‌شده پیش‌بینی مدل
              Open-Meteo است.
            </p>
          ) : displayTemp !== null ? (
            <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
              دمای محیط از سنسور {SENSOR_SOURCES.TEMPERATURE} · آخرین به‌روزرسانی{" "}
              {faRelativeTime(reading!.measuredAt)} ·{" "}
              {formatTimeOnly(reading!.measuredAt, timeZone)}
            </p>
          ) : status.lastReadingAt ? (
            <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
              آخرین داده ایستگاه مربوط به {faRelativeTime(status.lastReadingAt)} است.
            </p>
          ) : (
            <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
              هنوز داده‌ای از ایستگاه دریافت نشده است.
            </p>
          )}
        </div>

        {/* Weather illustration — animated, contained in its box */}
        <WeatherScene
          iconKey={iconKey}
          label={condition.label}
          className="h-auto w-[clamp(116px,34vw,180px)] shrink-0 drop-shadow-[0_10px_16px_rgb(27_37_89/0.10)] sm:w-[clamp(190px,22vw,270px)]"
        />
      </div>

      {/* Slim fact strip — sunrise / sunset / change (kept subtle) */}
      <div className="mt-4 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] font-medium text-muted-foreground sm:mt-5">
        {today?.sunrise ? (
          <span className="flex items-center gap-1.5 tabular-nums">
            <Sunrise className="h-4 w-4 text-primary" aria-hidden />
            طلوع {formatTimeOnly(new Date(today.sunrise), timeZone)}
          </span>
        ) : null}
        {today?.sunset ? (
          <span className="flex items-center gap-1.5 tabular-nums">
            <Sunset className="h-4 w-4 text-muted-foreground/70" aria-hidden />
            غروب {formatTimeOnly(new Date(today.sunset), timeZone)}
          </span>
        ) : null}
        {delta !== null ? (
          <span className="flex items-center gap-1.5 tabular-nums">
            {delta >= 0 ? (
              <TrendingUp className="h-4 w-4 text-primary" aria-hidden />
            ) : (
              <TrendingDown className="h-4 w-4 text-muted-foreground/70" aria-hidden />
            )}
            {delta > 0 ? "+" : delta < 0 ? "−" : ""}
            {faNumber(Math.abs(delta), 1)}° نسبت به خوانش قبلی
          </span>
        ) : null}
      </div>

      {/* Forecast fallback notices */}
      {forecast.available && forecast.stale ? (
        <p className="mt-3 rounded-2xl bg-white/70 px-3.5 py-2.5 text-[11px] leading-5 text-amber-700 shadow-soft dark:bg-white/10 dark:text-amber-400">
          سرویس پیش‌بینی هوا موقتاً در دسترس نیست؛ آخرین داده معتبر دریافت‌شده نمایش داده
          می‌شود.
        </p>
      ) : null}
      {!forecast.available ? (
        <p className="mt-3 rounded-2xl bg-white/70 px-3.5 py-2.5 text-[11px] leading-5 text-muted-foreground shadow-soft dark:bg-white/10">
          سرویس پیش‌بینی هوا در حال حاضر در دسترس نیست و داده کش‌شده‌ای موجود نیست.
          داده‌های اندازه‌گیری‌شده ایستگاه محلی مستقل از این سرویس هستند و به‌روز
          می‌شوند.
        </p>
      ) : null}
    </section>
  );
}
