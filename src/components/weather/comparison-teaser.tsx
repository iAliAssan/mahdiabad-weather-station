import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { WeatherIcon } from "@/components/weather/weather-icons";
import { faNumber } from "@/lib/i18n/format";
import { getWeatherCondition, resolveIconKey } from "@/lib/weather-codes";
import type { ComparisonResult } from "@/lib/services/comparison";

/** Compact comparison preview on the home page. */
export function ComparisonTeaser({ result }: { result: ComparisonResult }) {
  return (
    <section aria-labelledby="compare-teaser-title">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="compare-teaser-title" className="text-base font-bold">
          آب‌وهوای مناطق اطراف
        </h2>
        <Link
          href="/compare"
          className="flex items-center gap-1 text-xs text-primary hover:underline"
        >
          مقایسه کامل
          <ArrowLeft className="h-3.5 w-3.5" />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {result.rows.slice(0, 5).map((row) => {
          const cond = getWeatherCondition(row.weatherCode);
          return (
            <Link
              key={row.key}
              href="/compare"
              className="block"
              aria-label={`وضعیت ${row.name}`}
            >
              <Card className="rounded-2xl border-border/70 p-4 text-center shadow-sm transition-colors hover:border-primary/40">
                <div className="flex items-center justify-center gap-1.5">
                  <span className="truncate text-xs font-bold">{row.name}</span>
                  {row.isStation ? (
                    <Badge variant="secondary" className="h-4 px-1.5 text-[8px] font-normal">
                      ایستگاه محلی
                    </Badge>
                  ) : null}
                </div>
                {row.isStation ? (
                  <div className="mt-2 text-2xl font-black tabular-nums">
                    {row.temperature !== null ? `${faNumber(row.temperature, 1)}°` : "—"}
                  </div>
                ) : (
                  <div className="mt-2 flex items-center justify-center gap-2">
                    <span className="text-primary/80">
                      <WeatherIcon
                        iconKey={resolveIconKey(cond, true)}
                        className="h-8 w-8"
                      />
                    </span>
                    <span className="text-xl font-black tabular-nums">
                      {row.temperature !== null ? `${faNumber(row.temperature, 1)}°` : "—"}
                    </span>
                  </div>
                )}
                <div className="mt-1 text-[10px] leading-4 text-muted-foreground">
                  {row.isStation
                    ? "اندازه‌گیری AHT20"
                    : row.skyCondition ?? "مدل Open-Meteo"}
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
