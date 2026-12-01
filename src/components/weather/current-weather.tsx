import { CloudOff, FlaskConical, RefreshCw, Signal } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { WeatherIcon, SunriseIcon, SunsetIcon, WindIcon } from "@/components/weather/weather-icons";
import { faNumber, faRelativeTime, windDirectionFa } from "@/lib/i18n/format";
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

export function CurrentWeather({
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

  const delta = (cur: number | null, before: number | null) =>
    cur !== null && before !== null ? cur - before : null;

  return (
    <section aria-labelledby="current-weather-title" className="rise-in">
      <Card className="relative overflow-hidden rounded-2xl border-border/70 p-5 shadow-sm sm:p-7">
        {/* subtle decorative gradient */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-accent/50 to-transparent"
        />
        <div className="relative">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="current-weather-title" className="text-sm font-semibold text-muted-foreground">
              {heroText}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {status.isTestDevice ? (
                <Badge variant="outline" className="gap-1.5 border-amber-400/60 bg-amber-400/10 text-amber-700 dark:text-amber-400">
                  <FlaskConical className="h-3 w-3" />
                  نمایش داده آزمایشی
                </Badge>
              ) : null}
              <Badge
                variant="outline"
                className={
                  status.online
                    ? "gap-1.5 border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                    : "gap-1.5 border-stone-400/40 bg-stone-400/10 text-stone-600 dark:text-stone-400"
                }
              >
                <Signal className="h-3 w-3" />
                {status.online ? "ایستگاه متصل" : "ایستگاه آفلاین"}
              </Badge>
            </div>
          </div>

          <div className="mt-4 grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
            {/* Temperature + condition */}
            <div className="flex items-center gap-4">
              <div className="text-primary">
                <WeatherIcon iconKey={iconKey} className="h-20 w-20 sm:h-24 sm:w-24" />
              </div>
              <div>
                {reading?.temperature !== null && reading?.temperature !== undefined ? (
                  <div className="flex items-start">
                    <span className="text-6xl font-black leading-none tracking-tight tabular-nums sm:text-7xl">
                      {faNumber(reading.temperature, 1)}
                    </span>
                    <span className="mt-1 text-2xl font-bold text-muted-foreground">°</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-lg font-bold text-muted-foreground">
                    <CloudOff className="h-5 w-5" />
                    داده در دسترس نیست
                  </div>
                )}
                <div className="mt-2 text-sm text-muted-foreground">
                  {omCurrent ? (
                    <>
                      <span>{condition.label}</span>
                      <span className="mx-1.5 text-border" aria-hidden>|</span>
                      <span className="text-[11px]">
                        دمای محیط از سنسور {SENSOR_SOURCES.TEMPERATURE}
                      </span>
                    </>
                  ) : (
                    <span>وضعیت آسمان: بدون داده پیش‌بینی</span>
                  )}
                </div>
                {reading ? (
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    آخرین به‌روزرسانی: {faRelativeTime(reading.measuredAt)} ·{" "}
                    {formatTimeOnly(reading.measuredAt, timeZone)}
                  </p>
                ) : status.lastReadingAt ? (
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    آخرین داده مربوط به {faRelativeTime(status.lastReadingAt)} است.
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    هنوز داده‌ای از ایستگاه دریافت نشده است.
                  </p>
                )}
              </div>
            </div>

            {/* Side facts */}
            <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
              {omCurrent?.windSpeed !== null && omCurrent?.windSpeed !== undefined ? (
                <Fact
                  label="باد"
                  value={`${faNumber(omCurrent.windSpeed, 0)} km/h`}
                  hint={`جهت ${windDirectionFa(omCurrent.windDirection)} · مدل Open-Meteo`}
                  icon={<WindIcon className="h-6 w-6" />}
                />
              ) : (
                <Fact
                  label="باد"
                  value="—"
                  hint="پیش‌بینی در دسترس نیست"
                  icon={<WindIcon className="h-6 w-6" />}
                />
              )}
              <Fact
                label="طلوع خورشید"
                value={today?.sunrise ? formatTimeOnly(new Date(today.sunrise), timeZone) : "—"}
                hint={today?.sunrise ? "امروز" : "پیش‌بینی در دسترس نیست"}
                icon={<SunriseIcon className="h-6 w-6" />}
              />
              <Fact
                label="غروب خورشید"
                value={today?.sunset ? formatTimeOnly(new Date(today.sunset), timeZone) : "—"}
                hint={today?.sunset ? "امروز" : "پیش‌بینی در دسترس نیست"}
                icon={<SunsetIcon className="h-6 w-6" />}
              />
              <Fact
                label="تغییر دما"
                value={
                  delta(reading?.temperature ?? null, prev?.temperature ?? null) === null
                    ? "—"
                    : `${delta(reading!.temperature, prev!.temperature)! > 0 ? "+" : "−"}${faNumber(
                        Math.abs(delta(reading!.temperature, prev!.temperature)!),
                        1
                      )}°`
                }
                hint="نسبت به خوانش قبلی"
                icon={<RefreshCw className="h-5 w-5" />}
              />
            </div>
          </div>

          {/* forecast fallback notice */}
          {forecast.available && forecast.stale ? (
            <p className="mt-4 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-[11px] leading-5 text-amber-700 dark:text-amber-400">
              سرویس پیش‌بینی هوا موقتاً در دسترس نیست؛ آخرین داده معتبر دریافت‌شده نمایش داده
              می‌شود.
            </p>
          ) : null}
          {!forecast.available ? (
            <p className="mt-4 rounded-lg border border-border bg-muted/60 px-3 py-2 text-[11px] leading-5 text-muted-foreground">
              سرویس پیش‌بینی هوا در حال حاضر در دسترس نیست و داده کش‌شده‌ای موجود نیست. داده‌های
              اندازه‌گیری‌شده ایستگاه محلی مستقل از این سرویس هستند و به‌روز می‌شوند.
            </p>
          ) : null}
        </div>
      </Card>
    </section>
  );
}

function Fact({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: string;
  hint: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border/60 bg-card/70 p-3">
      <div className="flex items-center gap-2 text-muted-foreground">
        <span className="text-primary/80">{icon}</span>
        <span className="text-[11px]">{label}</span>
      </div>
      <div className="mt-1.5 text-lg font-bold tabular-nums">{value}</div>
      <div className="mt-0.5 text-[10px] leading-4 text-muted-foreground">{hint}</div>
    </div>
  );
}
