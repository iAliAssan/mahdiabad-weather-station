import { ArrowDown, ArrowUp, Sunrise, Sunset, TrendingDown, TrendingUp, Wind } from "lucide-react";
import { WeatherScene } from "@/components/weather/weather-icons";
import { StationPill } from "@/components/layout/station-pill";
import { faNumber, faRelativeTime, windDirectionFa } from "@/lib/i18n/format";
import { formatTimeOnly } from "@/lib/i18n/jalali";
import { getWeatherCondition, resolveIconKey } from "@/lib/weather-codes";
import type { ForecastResult } from "@/lib/services/open-meteo";
import type { CurrentReading, StationStatus } from "@/lib/services/weather";
import { SENSOR_SOURCES } from "@/lib/constants";
import { cn } from "@/lib/utils";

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
 * the sky gradient: location row, huge temperature, condition,
 * high/low and the animated weather illustration.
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
      {/* Location row */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2 className="flex min-w-0 items-center gap-1.5 text-[15px] font-bold sm:text-base">
          <svg
            viewBox="0 0 24 24"
            className="h-[1.15rem] w-[1.15rem] shrink-0 text-primary"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z" />
            <circle cx="12" cy="10" r="3" />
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

      {/* Temperature + illustration */}
      <div className="mt-1 flex min-w-0 items-center justify-between gap-2 sm:mt-2 sm:gap-6">
        <div className="min-w-0">
          {displayTemp !== null ? (
            <div className="flex items-start leading-none">
              <span className="text-[clamp(4rem,17vw,7rem)] font-black tracking-tight tabular-nums">
                {faNumber(displayTemp, 1)}
              </span>
              <span className="-ms-1.5 mt-[0.7rem] text-[clamp(1.6rem,6vw,2.6rem)] font-bold text-muted-foreground sm:-ms-2 sm:mt-5">
                °
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 py-4 text-lg font-bold text-muted-foreground">
              <span className="text-[clamp(3rem,12vw,5rem)] font-black leading-none">—</span>
            </div>
          )}
          <div className="mt-1.5 text-base font-bold sm:text-lg">
            {omCurrent ? condition.label : "وضعیت آسمان نامشخص"}
          </div>
          {today ? (
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-medium text-muted-foreground">
              <span className="flex items-center gap-1">
                <ArrowUp className="h-3.5 w-3.5 text-primary" aria-hidden />
                بیشینه {faNumber(today.tempMax, 0)}°
              </span>
              <span className="flex items-center gap-1">
                <ArrowDown className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" aria-hidden />
                کمینه {faNumber(today.tempMin, 0)}°
              </span>
              <span className="text-[10px]">پیش‌بینی Open-Meteo</span>
            </div>
          ) : null}
          {tempFromModel ? (
            <p className="mt-2 rounded-full bg-amber-400/12 px-3 py-1 text-[11px] font-medium leading-5 text-amber-700 dark:text-amber-400">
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
          className="h-auto w-[clamp(128px,36vw,195px)] shrink-0 drop-shadow-[0_10px_18px_rgb(30_60_100/0.18)] sm:w-[clamp(200px,23vw,275px)]"
        />
      </div>

      {/* Fact chips */}
      <div className="mt-4 grid min-w-0 grid-cols-2 gap-2 min-[420px]:grid-cols-4 sm:mt-5">
        <Fact
          icon={<Sunrise className="h-4 w-4" aria-hidden />}
          label="طلوع خورشید"
          value={today?.sunrise ? formatTimeOnly(new Date(today.sunrise), timeZone) : "—"}
        />
        <Fact
          icon={<Sunset className="h-4 w-4" aria-hidden />}
          label="غروب خورشید"
          value={today?.sunset ? formatTimeOnly(new Date(today.sunset), timeZone) : "—"}
        />
        <Fact
          icon={<Wind className="h-4 w-4" aria-hidden />}
          label="باد"
          value={
            omCurrent?.windSpeed != null
              ? `${faNumber(omCurrent.windSpeed, 0)} km/h`
              : "—"
          }
          hint={
            omCurrent?.windDirection != null
              ? `جهت ${windDirectionFa(omCurrent.windDirection)}`
              : "پیش‌بینی در دسترس نیست"
          }
        />
        <Fact
          icon={
            delta === null ? null : delta >= 0 ? (
              <TrendingUp className="h-4 w-4" aria-hidden />
            ) : (
              <TrendingDown className="h-4 w-4" aria-hidden />
            )
          }
          label="تغییر دما"
          value={
            delta === null
              ? "—"
              : `${delta > 0 ? "+" : delta < 0 ? "−" : ""}${faNumber(Math.abs(delta), 1)}°`
          }
          hint="نسبت به خوانش قبلی"
        />
      </div>

      {/* Forecast fallback notices */}
      {forecast.available && forecast.stale ? (
        <p className="mt-3 rounded-xl bg-amber-400/12 px-3 py-2 text-[11px] leading-5 text-amber-700 dark:text-amber-400">
          سرویس پیش‌بینی هوا موقتاً در دسترس نیست؛ آخرین داده معتبر دریافت‌شده نمایش داده
          می‌شود.
        </p>
      ) : null}
      {!forecast.available ? (
        <p className="mt-3 rounded-xl bg-white/45 px-3 py-2 text-[11px] leading-5 text-muted-foreground backdrop-blur dark:bg-white/5">
          سرویس پیش‌بینی هوا در حال حاضر در دسترس نیست و داده کش‌شده‌ای موجود نیست.
          داده‌های اندازه‌گیری‌شده ایستگاه محلی مستقل از این سرویس هستند و به‌روز
          می‌شوند.
        </p>
      ) : null}
    </section>
  );
}

function Fact({
  icon,
  label,
  value,
  hint,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div
      className={cn(
        "min-w-0 rounded-2xl bg-white/50 px-3 py-2.5 backdrop-blur-md",
        "border border-white/40 dark:border-white/10 dark:bg-white/[0.07]"
      )}
    >
      <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
        <span className="text-primary">{icon}</span>
        <span className="truncate">{label}</span>
      </div>
      <div className="mt-1 truncate text-sm font-bold tabular-nums">{value}</div>
      {hint ? (
        <div className="mt-0.5 truncate text-[10px] leading-4 text-muted-foreground">
          {hint}
        </div>
      ) : null}
    </div>
  );
}
