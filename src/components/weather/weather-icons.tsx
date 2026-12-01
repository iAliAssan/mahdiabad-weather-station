/**
 * Custom weather icon set — minimal, consistent, stroke-based SVGs
 * (1.6px stroke, rounded caps) with very subtle CSS animations.
 * Animations respect prefers-reduced-motion (see globals.css).
 */
import type { SVGProps } from "react";
import type { WeatherIconKey } from "@/lib/weather-codes";

type IconProps = SVGProps<SVGSVGElement> & { className?: string };

const base = (className?: string) => ({
  viewBox: "0 0 48 48",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  className,
  "aria-hidden": true,
});

export function SunIcon({ className, ...p }: IconProps) {
  return (
    <svg {...base(className)} {...p}>
      <circle className="wi-sun-core" cx="24" cy="24" r="9" />
      <g className="wi-sun-rays">
        <path d="M24 6v4M24 38v4M6 24h4M38 24h4M11.3 11.3l2.8 2.8M33.9 33.9l2.8 2.8M36.7 11.3l-2.8 2.8M14.1 33.9l-2.8 2.8" />
      </g>
    </svg>
  );
}

export function MoonIcon({ className, ...p }: IconProps) {
  return (
    <svg {...base(className)} {...p}>
      <path d="M28 8a16 16 0 1 0 12 24A16.5 16.5 0 0 1 28 8z" />
      <path d="M33 15h.01M38 22h.01M31 27h.01" strokeWidth={2.4} />
    </svg>
  );
}

export function CloudIcon({ className, ...p }: IconProps) {
  return (
    <svg {...base(className)} {...p}>
      <path
        className="wi-cloud"
        d="M14 36a8 8 0 0 1 .7-16A11 11 0 0 1 35.5 22 7.5 7.5 0 0 1 34.6 36H14z"
      />
    </svg>
  );
}

export function PartlyDayIcon({ className, ...p }: IconProps) {
  return (
    <svg {...base(className)} {...p}>
      <circle className="wi-sun-core" cx="32" cy="14" r="6.5" />
      <g className="wi-sun-rays">
        <path d="M32 3v2.5M43 14h-2.5M39.8 6.2l-1.8 1.8M43.6 21.8l-1.8-1.8" />
      </g>
      <path
        className="wi-cloud"
        d="M12 40a7 7 0 0 1 .6-14A9.5 9.5 0 0 1 30.7 28 6.5 6.5 0 0 1 30 40H12z"
      />
    </svg>
  );
}

export function PartlyNightIcon({ className, ...p }: IconProps) {
  return (
    <svg {...base(className)} {...p}>
      <path d="M34 6a10 10 0 1 0 7.5 15A10.3 10.3 0 0 1 34 6z" />
      <path
        className="wi-cloud"
        d="M12 40a7 7 0 0 1 .6-14A9.5 9.5 0 0 1 30.7 28 6.5 6.5 0 0 1 30 40H12z"
      />
    </svg>
  );
}

export function FogIcon({ className, ...p }: IconProps) {
  return (
    <svg {...base(className)} {...p}>
      <path
        className="wi-cloud"
        d="M14 26a7 7 0 0 1 .6-12A9 9 0 0 1 31 15a6 6 0 0 1-.7 11H14z"
      />
      <path className="wi-fog-line" d="M10 33h24M14 39h18" />
    </svg>
  );
}

export function DrizzleIcon({ className, ...p }: IconProps) {
  return (
    <svg {...base(className)} {...p}>
      <path
        className="wi-cloud"
        d="M14 28a7 7 0 0 1 .6-12A9 9 0 0 1 31 17a6 6 0 0 1-.7 11H14z"
      />
      <path className="wi-drop" d="M17 33.5v3" strokeWidth={2.2} />
      <path className="wi-drop" d="M24 33.5v3" strokeWidth={2.2} />
      <path className="wi-drop" d="M31 33.5v3" strokeWidth={2.2} />
    </svg>
  );
}

export function RainIcon({ className, ...p }: IconProps) {
  return (
    <svg {...base(className)} {...p}>
      <path
        className="wi-cloud"
        d="M14 26a7 7 0 0 1 .6-12A9 9 0 0 1 31 15a6 6 0 0 1-.7 11H14z"
      />
      <path className="wi-drop" d="M17 31.5l-2 6" strokeWidth={2.2} />
      <path className="wi-drop" d="M24 31.5l-2 6" strokeWidth={2.2} />
      <path className="wi-drop" d="M31 31.5l-2 6" strokeWidth={2.2} />
    </svg>
  );
}

export function ShowersIcon({ className, ...p }: IconProps) {
  return (
    <svg {...base(className)} {...p}>
      <path
        className="wi-cloud"
        d="M14 24a7 7 0 0 1 .6-12A9 9 0 0 1 31 13a6 6 0 0 1-.7 11H14z"
      />
      <path className="wi-drop" d="M16 29l-2.5 8M24 29l-2.5 8M32 29l-2.5 8" strokeWidth={2.2} />
    </svg>
  );
}

export function SnowIcon({ className, ...p }: IconProps) {
  return (
    <svg {...base(className)} {...p}>
      <path
        className="wi-cloud"
        d="M14 24a7 7 0 0 1 .6-12A9 9 0 0 1 31 13a6 6 0 0 1-.7 11H14z"
      />
      <g className="wi-snow" strokeWidth={2}>
        <path d="M17 30.5v5M14.8 33h4.4" />
      </g>
      <g className="wi-snow" strokeWidth={2}>
        <path d="M25 30.5v5M22.8 33h4.4" />
      </g>
      <g className="wi-snow" strokeWidth={2}>
        <path d="M33 30.5v5M30.8 33h4.4" />
      </g>
    </svg>
  );
}

export function ThunderIcon({ className, ...p }: IconProps) {
  return (
    <svg {...base(className)} {...p}>
      <path
        className="wi-cloud"
        d="M14 24a7 7 0 0 1 .6-12A9 9 0 0 1 31 13a6 6 0 0 1-.7 11H14z"
      />
      <path className="wi-bolt" d="M25 26l-5 8h5l-3 8 9-11h-5l3-5h-4z" strokeWidth={1.4} />
    </svg>
  );
}

export function SunriseIcon({ className, ...p }: IconProps) {
  return (
    <svg {...base(className)} {...p}>
      <path d="M24 30v-14" />
      <path d="M17.5 19.5L24 13l6.5 6.5" />
      <path d="M8 34h6M34 34h6M12.7 22.7l3.5 3.5M34.5 26.2l3.5-3.5" />
      <path d="M6 40h36" />
    </svg>
  );
}

export function SunsetIcon({ className, ...p }: IconProps) {
  return (
    <svg {...base(className)} {...p}>
      <path d="M24 16v14" />
      <path d="M17.5 23.5L24 30l6.5-6.5" />
      <path d="M8 34h6M34 34h6M12.7 22.7l3.5 3.5M34.5 26.2l3.5-3.5" />
      <path d="M6 40h36" />
    </svg>
  );
}

/** Small metric icons */
export function ThermometerIcon({ className, ...p }: IconProps) {
  return (
    <svg {...base(className)} {...p}>
      <path d="M20 28V10a4 4 0 0 1 8 0v18a8 8 0 1 1-8 0z" />
      <path d="M24 14v12" strokeWidth={2.2} />
    </svg>
  );
}

export function DropletIcon({ className, ...p }: IconProps) {
  return (
    <svg {...base(className)} {...p}>
      <path d="M24 6s12 13.5 12 22a12 12 0 0 1-24 0c0-8.5 12-22 12-22z" />
    </svg>
  );
}

export function GaugeIcon({ className, ...p }: IconProps) {
  return (
    <svg {...base(className)} {...p}>
      <path d="M8 34a16 16 0 1 1 32 0" />
      <path d="M24 34l8-9" strokeWidth={2.2} />
      <circle cx="24" cy="34" r="2.4" />
    </svg>
  );
}

export function WindIcon({ className, ...p }: IconProps) {
  return (
    <svg {...base(className)} {...p}>
      <path d="M6 18h22a5 5 0 1 0-5-5" />
      <path d="M6 28h30a5 5 0 1 1-5 5" />
      <path d="M6 23h14" />
    </svg>
  );
}

export function StationIcon({ className, ...p }: IconProps) {
  return (
    <svg {...base(className)} {...p}>
      <path d="M24 42V22" />
      <circle cx="24" cy="18" r="4" />
      <path d="M16 26l-4-4M32 26l4-4" />
      <path d="M10 42h28" />
    </svg>
  );
}

const ICONS: Record<WeatherIconKey, (p: IconProps) => React.JSX.Element> = {
  "clear-day": SunIcon,
  "clear-night": MoonIcon,
  "partly-day": PartlyDayIcon,
  "partly-night": PartlyNightIcon,
  cloudy: CloudIcon,
  fog: FogIcon,
  drizzle: DrizzleIcon,
  rain: RainIcon,
  showers: ShowersIcon,
  snow: SnowIcon,
  thunder: ThunderIcon,
};

/** Render the icon for a WeatherIconKey. */
export function WeatherIcon({
  iconKey,
  className,
}: {
  iconKey: WeatherIconKey;
  className?: string;
}) {
  const Cmp = ICONS[iconKey] ?? CloudIcon;
  return <Cmp className={className} />;
}
