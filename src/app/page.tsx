import { PublicShell } from "@/components/layout/public-shell";
import { HeroWeather } from "@/components/weather/hero-weather";
import { MetricCards } from "@/components/weather/metric-cards";
import { ForecastSection } from "@/components/weather/forecast-section";
import { WeatherCharts } from "@/components/weather/weather-charts";
import { ComparisonTeaser } from "@/components/weather/comparison-teaser";
import { getSettings } from "@/lib/services/settings";
import {
  getCurrentReading,
  getPreviousReading,
  getChartSeries,
} from "@/lib/services/weather";
import { getForecast } from "@/lib/services/open-meteo";
import { getComparison } from "@/lib/services/comparison";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const settings = await getSettings();
  const { reading, status } = await getCurrentReading();
  const prev = reading ? await getPreviousReading(reading.measuredAt) : null;
  const forecast = await getForecast(
    "station",
    settings.stationLatitude,
    settings.stationLongitude
  );
  const series24h = await getChartSeries("24h");
  const chartSeries = series24h.map((p) => ({
    time: p.time.toISOString(),
    temperature: p.temperature,
    humidity: p.humidity,
    pressure: p.pressure,
  }));
  const comparison = settings.showComparison ? await getComparison() : null;
  const omCurrent = forecast.payload?.current ?? null;
  const omWind = omCurrent?.windSpeed ?? null;
  const omUv = omCurrent?.uvIndex ?? null;

  return (
    <PublicShell>
      <div className="flex min-w-0 flex-col gap-6 sm:gap-8">
        <HeroWeather
          reading={reading}
          prev={prev}
          status={status}
          forecast={forecast}
          heroText={settings.homeHeroText}
          timeZone={settings.stationTimezone}
        />

        <MetricCards reading={reading} windSpeed={omWind} uvIndex={omUv} />

        {settings.showForecast ? (
          <ForecastSection forecast={forecast} timeZone={settings.stationTimezone} />
        ) : null}

        {settings.showCharts ? (
          <WeatherCharts initial={{ range: "24h", series: chartSeries }} />
        ) : null}

        {comparison ? <ComparisonTeaser result={comparison} /> : null}
      </div>
    </PublicShell>
  );
}
