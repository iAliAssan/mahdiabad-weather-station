"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { faNumber } from "@/lib/i18n/format";
import { formatTimeOnly, formatJalaliDate } from "@/lib/i18n/jalali";

type Range = "24h" | "7d" | "30d";
type Metric = "temperature" | "humidity" | "pressure";

interface Point {
  time: string;
  temperature: number | null;
  humidity: number | null;
  pressure: number | null;
}

const RANGES: { key: Range; label: string }[] = [
  { key: "24h", label: "۲۴ ساعت" },
  { key: "7d", label: "۷ روز" },
  { key: "30d", label: "۱ ماه" },
];

const METRICS: { key: Metric; label: string; unit: string; color: string; icon: React.ReactNode }[] = [
  {
    key: "temperature",
    label: "دما",
    unit: "°C",
    color: "var(--temp)",
    icon: (
      <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={2.4} className="h-3.5 w-3.5" aria-hidden>
        <path d="M20 28V10a4 4 0 0 1 8 0v18a8 8 0 1 1-8 0z" />
      </svg>
    ),
  },
  {
    key: "humidity",
    label: "رطوبت",
    unit: "٪",
    color: "var(--hum)",
    icon: (
      <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={2.4} className="h-3.5 w-3.5" aria-hidden>
        <path d="M24 6s12 13.5 12 22a12 12 0 0 1-24 0c0-8.5 12-22 12-22z" />
      </svg>
    ),
  },
  {
    key: "pressure",
    label: "فشار",
    unit: "hPa",
    color: "var(--press)",
    icon: (
      <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={2.4} className="h-3.5 w-3.5" aria-hidden>
        <path d="M8 34a16 16 0 1 1 32 0" />
        <path d="M24 34l8-9" />
      </svg>
    ),
  },
];

export function WeatherCharts({ initial }: { initial: { range: Range; series: Point[] } }) {
  const [range, setRange] = useState<Range>(initial.range);
  const [metric, setMetric] = useState<Metric>("temperature");
  const [series, setSeries] = useState<Point[]>(initial.series);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (r: Range) => {
      if (r === initial.range) {
        setSeries(initial.series);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/site/charts?range=${r}`, { cache: "no-store" });
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json?.error?.message ?? "خطا در دریافت داده");
        }
        setSeries(json.data.series as Point[]);
      } catch {
        setError("دریافت داده نمودار ناموفق بود. لطفاً دوباره تلاش کنید.");
      } finally {
        setLoading(false);
      }
    },
    [initial]
  );

  useEffect(() => {
    if (range !== initial.range) void load(range);
  }, [range, initial.range, load]);

  const meta = METRICS.find((m) => m.key === metric)!;
  const data = useMemo(
    () =>
      series.map((p) => ({
        ...p,
        label:
          range === "24h"
            ? formatTimeOnly(new Date(p.time))
            : formatJalaliDate(new Date(p.time)),
        [metric]: p[metric],
      })),
    [series, metric, range]
  );

  const hasData = data.some((d) => d[metric] !== null);

  return (
    <section aria-labelledby="charts-title">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="charts-title" className="text-base font-bold">
          نمودارهای اندازه‌گیری
        </h2>
        <span className="text-[11px] text-muted-foreground">
          منبع: ایستگاه محلی (AHT20 / BMP280)
        </span>
      </div>

      <Card className="rounded-2xl border-border/70 p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs value={metric} onValueChange={(v) => setMetric(v as Metric)}>
            <TabsList className="h-9">
              {METRICS.map((m) => (
                <TabsTrigger key={m.key} value={m.key} className="gap-1.5 px-3 text-xs">
                  {m.icon}
                  {m.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <Tabs value={range} onValueChange={(v) => setRange(v as Range)}>
            <TabsList className="h-9">
              {RANGES.map((r) => (
                <TabsTrigger key={r.key} value={r.key} className="px-3 text-xs">
                  {r.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        <div className="mt-4 h-64 sm:h-72" dir="ltr">
          {loading ? (
            <div className="flex h-full items-end gap-1 px-2 pb-8" aria-hidden>
              {Array.from({ length: 24 }).map((_, i) => (
                <Skeleton
                  key={i}
                  className="w-full"
                  style={{ height: `${20 + Math.abs(Math.sin(i / 3)) * 60}%` }}
                />
              ))}
            </div>
          ) : !hasData ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
              <p className="text-sm font-bold text-muted-foreground">
                داده کافی برای نمایش نمودار وجود ندارد
              </p>
              <p className="max-w-xs text-xs leading-6 text-muted-foreground">
                به‌محض دریافت داده از ایستگاه، نمودار به‌صورت خودکار نمایش داده می‌شود.
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id={`fill-${metric}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={meta.color} stopOpacity={0.28} />
                    <stop offset="100%" stopColor={meta.color} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={28}
                  reversed
                />
                <YAxis
                  domain={["auto", "auto"]}
                  tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                  width={44}
                  orientation="right"
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--card)",
                    border: "1px solid var(--border)",
                    borderRadius: 12,
                    fontSize: 12,
                    color: "var(--card-foreground)",
                    boxShadow: "0 4px 16px rgb(0 0 0 / 0.08)",
                  }}
                  labelStyle={{ color: "var(--muted-foreground)", fontSize: 11 }}
                  formatter={(value) => [
                    typeof value === "number" ? `${faNumber(value, 1)} ${meta.unit}` : "—",
                    meta.label,
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey={metric}
                  stroke={meta.color}
                  strokeWidth={2}
                  fill={`url(#fill-${metric})`}
                  connectNulls
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
        {error ? (
          <p className="mt-3 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        ) : null}
      </Card>
    </section>
  );
}
