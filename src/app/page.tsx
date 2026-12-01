import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { CurrentWeather } from "@/components/weather/current-weather";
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

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">
        <div className="flex flex-col gap-6 sm:gap-8">
          <CurrentWeather
            reading={reading}
            prev={prev}
            status={status}
            forecast={forecast}
            heroText={settings.homeHeroText}
            timeZone={settings.stationTimezone}
          />

          <MetricCards reading={reading} prev={prev} />

          {settings.showForecast ? (
            <ForecastSection forecast={forecast} timeZone={settings.stationTimezone} />
          ) : null}

          {settings.showCharts ? (
            <WeatherCharts initial={{ range: "24h", series: chartSeries }} />
          ) : null}

          {comparison ? <ComparisonTeaser result={comparison} /> : null}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
