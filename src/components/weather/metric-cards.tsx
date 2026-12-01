import { TrendingDown, TrendingUp, Minus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ThermometerIcon,
  DropletIcon,
  GaugeIcon,
} from "@/components/weather/weather-icons";
import { faNumber } from "@/lib/i18n/format";
import type { CurrentReading } from "@/lib/services/weather";
import { SENSOR_SOURCES } from "@/lib/constants";

interface MetricProps {
  reading: CurrentReading | null;
  prev: CurrentReading | null;
}

/** Temperature / humidity / pressure cards — measured values only. */
export function MetricCards({ reading, prev }: MetricProps) {
  const cards = [
    {
      key: "temperature",
      label: "دمای محیط",
      value: reading?.temperature,
      prev: prev?.temperature,
      unit: "°C",
      sensor: SENSOR_SOURCES.TEMPERATURE,
      icon: <ThermometerIcon className="h-7 w-7" />,
      tone: "text-temp",
      decimals: 1,
    },
    {
      key: "humidity",
      label: "رطوبت نسبی",
      value: reading?.humidity,
      prev: prev?.humidity,
      unit: "٪",
      sensor: SENSOR_SOURCES.HUMIDITY,
      icon: <DropletIcon className="h-7 w-7" />,
      tone: "text-hum",
      decimals: 1,
    },
    {
      key: "pressure",
      label: "فشار هوا",
      value: reading?.pressure,
      prev: prev?.pressure,
      unit: "hPa",
      sensor: SENSOR_SOURCES.PRESSURE,
      icon: <GaugeIcon className="h-7 w-7" />,
      tone: "text-press",
      decimals: 1,
    },
  ];

  return (
    <section aria-label="سنجه‌های اندازه‌گیری‌شده" className="grid gap-4 sm:grid-cols-3">
      {cards.map((c) => {
        const delta =
          c.value !== null && c.value !== undefined && c.prev !== null && c.prev !== undefined
            ? c.value - c.prev
            : null;
        return (
          <Card key={c.key} className="rise-in rounded-2xl border-border/70 p-5 shadow-sm">
            <div className="flex items-start justify-between">
              <div className={`text-primary ${c.tone}`}>
                {c.icon}
              </div>
              <Badge variant="secondary" className="text-[10px] font-normal">
                سنسور {c.sensor}
              </Badge>
            </div>
            <div className="mt-4 flex items-baseline gap-1.5">
              {c.value !== null && c.value !== undefined ? (
                <>
                  <span className="text-4xl font-black tabular-nums tracking-tight">
                    {faNumber(c.value, c.decimals)}
                  </span>
                  <span className="text-sm font-bold text-muted-foreground">{c.unit}</span>
                </>
              ) : (
                <span className="text-xl font-bold text-muted-foreground">داده در دسترس نیست</span>
              )}
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{c.label}</span>
              {delta !== null && Math.abs(delta) < 0.05 ? (
                <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Minus className="h-3 w-3" />
                  بدون تغییر
                </span>
              ) : delta !== null ? (
                <span
                  className={`flex items-center gap-1 text-[11px] tabular-nums ${
                    delta > 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-orange-600 dark:text-orange-400"
                  }`}
                >
                  {delta > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                  {delta > 0 ? "+" : "−"}
                  {faNumber(Math.abs(delta), 1)}
                </span>
              ) : null}
            </div>
          </Card>
        );
      })}
    </section>
  );
}
