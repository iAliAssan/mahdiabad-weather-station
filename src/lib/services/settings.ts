/**
 * Site settings service — typed access with defaults, in-process cache
 * and short TTL so pages stay fast without hammering the database.
 */
import { db } from "@/lib/db";
import {
  ALLOWED_ACCENTS,
  DEFAULT_FORECAST_CACHE_TTL_MINUTES,
  DEFAULT_ONLINE_THRESHOLD_MINUTES,
  type AccentTheme,
} from "@/lib/constants";

export interface SiteSettings {
  siteName: string;
  siteTitle: string;
  siteDescription: string;
  siteAbout: string;
  siteContact: string;
  footerText: string;
  stationDeviceId: string;
  stationLatitude: number;
  stationLongitude: number;
  stationTimezone: string;
  coordsConfirmed: boolean;
  onlineThresholdMinutes: number;
  forecastCacheTtlMinutes: number;
  forecastDays: number;
  showForecast: boolean;
  showComparison: boolean;
  showCharts: boolean;
  showAbout: boolean;
  accent: AccentTheme;
  homeHeroText: string;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  siteName: "ایستگاه هواشناسی مهدی‌آباد",
  siteTitle: "هواشناسی مهدی‌آباد",
  siteDescription:
    "مرجع اختصاصی آب‌وهوای روستای مهدی‌آباد — داده‌های اندازه‌گیری‌شده ایستگاه محلی و پیش‌بینی هوای Open-Meteo",
  siteAbout:
    "ایستگاه هواشناسی مهدی‌آباد با هدف ثبت و نمایش دقیق وضعیت آب‌وهوای روستای مهدی‌آباد راه‌اندازی شده است. داده‌های دما و رطوبت با سنسور AHT20 و فشار هوا با سنسور BMP280 اندازه‌گیری و از طریق ایستگاه محلی به سرور ارسال می‌شود.",
  siteContact: "",
  footerText: "ساخته‌شده برای اهالی مهدی‌آباد",
  stationDeviceId: "mahdiabad-station-01",
  // NOTE: approximate default near Bandar Abbas — MUST be confirmed
  // with the exact village coordinates via the admin panel.
  stationLatitude: 27.1832,
  stationLongitude: 56.2665,
  stationTimezone: "Asia/Tehran",
  coordsConfirmed: false,
  onlineThresholdMinutes: DEFAULT_ONLINE_THRESHOLD_MINUTES,
  forecastCacheTtlMinutes: DEFAULT_FORECAST_CACHE_TTL_MINUTES,
  forecastDays: 7,
  showForecast: true,
  showComparison: true,
  showCharts: true,
  showAbout: true,
  accent: "coral",
  homeHeroText: "وضعیت لحظه‌ای آب‌وهوای مهدی‌آباد",
};

const SETTING_TYPES: Record<
  keyof SiteSettings,
  "string" | "number" | "boolean"
> = {
  siteName: "string",
  siteTitle: "string",
  siteDescription: "string",
  siteAbout: "string",
  siteContact: "string",
  footerText: "string",
  stationDeviceId: "string",
  stationLatitude: "number",
  stationLongitude: "number",
  stationTimezone: "string",
  coordsConfirmed: "boolean",
  onlineThresholdMinutes: "number",
  forecastCacheTtlMinutes: "number",
  forecastDays: "number",
  showForecast: "boolean",
  showComparison: "boolean",
  showCharts: "boolean",
  showAbout: "boolean",
  accent: "string",
  homeHeroText: "string",
};

export const SETTING_CATEGORIES: Record<string, string[]> = {
  general: [
    "siteName",
    "siteTitle",
    "siteDescription",
    "siteAbout",
    "siteContact",
    "footerText",
  ],
  station: [
    "stationDeviceId",
    "stationLatitude",
    "stationLongitude",
    "stationTimezone",
    "coordsConfirmed",
    "onlineThresholdMinutes",
  ],
  forecast: ["forecastCacheTtlMinutes", "forecastDays"],
  display: [
    "showForecast",
    "showComparison",
    "showCharts",
    "showAbout",
    "accent",
    "homeHeroText",
  ],
};

// --- cache -------------------------------------------------------------
let cache: { value: SiteSettings; expiresAt: number } | null = null;
const CACHE_TTL_MS = 30_000;

function coerce(raw: Record<string, string>): SiteSettings {
  const out = { ...DEFAULT_SETTINGS } as SiteSettings;
  for (const key of Object.keys(SETTING_TYPES) as (keyof SiteSettings)[]) {
    const v = raw[key];
    if (v === undefined) continue;
    const t = SETTING_TYPES[key];
    if (t === "number") {
      const n = Number(v);
      if (!Number.isNaN(n)) (out[key] as number) = n;
    } else if (t === "boolean") {
      (out[key] as boolean) = v === "true";
    } else {
      (out[key] as string) = v;
    }
  }
  // constrain accent to the design system
  if (!ALLOWED_ACCENTS.includes(out.accent)) out.accent = "coral";
  return out;
}

export async function getSettings(force = false): Promise<SiteSettings> {
  if (!force && cache && cache.expiresAt > Date.now()) return cache.value;
  const rows = await db.siteSetting.findMany();
  const raw: Record<string, string> = {};
  for (const row of rows) raw[row.key] = row.value;
  const value = coerce(raw);
  cache = { value, expiresAt: Date.now() + CACHE_TTL_MS };
  return value;
}

export function invalidateSettingsCache(): void {
  cache = null;
}

export async function saveSettings(
  updates: Partial<SiteSettings>,
  updatedBy?: string
): Promise<void> {
  const keys = Object.keys(updates) as (keyof SiteSettings)[];
  for (const key of keys) {
    const t = SETTING_TYPES[key];
    const value =
      t === "boolean"
        ? String(updates[key])
        : t === "number"
          ? String(updates[key])
          : (updates[key] as string);
    await db.siteSetting.upsert({
      where: { key },
      create: {
        key,
        value,
        category: categoryOf(key),
        updatedBy: updatedBy ?? null,
      },
      update: { value, updatedBy: updatedBy ?? null },
    });
  }
  invalidateSettingsCache();
}

function categoryOf(key: string): string {
  for (const [cat, keys] of Object.entries(SETTING_CATEGORIES)) {
    if (keys.includes(key)) return cat;
  }
  return "general";
}

/** All keys -> category map (used by the admin settings UI). */
export function settingsKeyList(): { key: string; category: string }[] {
  return Object.keys(SETTING_TYPES).map((key) => ({
    key,
    category: categoryOf(key),
  }));
}
