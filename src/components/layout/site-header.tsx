import Link from "next/link";
import { CalendarDays, History, Home, LayoutGrid, Menu, Info } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { LiveClock } from "@/components/layout/live-clock";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { getCurrentReading } from "@/lib/services/weather";
import { getSettings } from "@/lib/services/settings";
import { faRelativeTime } from "@/lib/i18n/format";
import { formatJalaliLong } from "@/lib/i18n/jalali";

const NAV = [
  { href: "/", label: "خانه", icon: Home },
  { href: "/history", label: "تاریخچه", icon: History },
  { href: "/compare", label: "مقایسه مناطق", icon: LayoutGrid },
  { href: "/about", label: "درباره", icon: Info },
];

export async function SiteHeader() {
  const [settings, { status }] = await Promise.all([
    getSettings(),
    getCurrentReading(),
  ]);

  const lastReading = status.lastReadingAt;
  const lastReadingText = lastReading
    ? `آخرین داده ${faRelativeTime(lastReading)}`
    : "داده‌ای ثبت نشده است";

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5" aria-label={settings.siteName}>
          <svg viewBox="0 0 64 64" className="h-8 w-8 shrink-0" aria-hidden>
            <rect width="64" height="64" rx="14" className="fill-primary" />
            <circle cx="24" cy="24" r="9" className="fill-amber-400" />
            <path
              d="M28 50a8 8 0 0 1 15.5-2.7A6.5 6.5 0 0 1 46 60H32a6 6 0 0 1-4-10z"
              className="fill-background"
            />
          </svg>
          <div className="leading-tight">
            <div className="text-sm font-bold">{settings.siteTitle}</div>
            <div className="hidden text-[11px] text-muted-foreground sm:block">
              {settings.siteName}
            </div>
          </div>
        </Link>

        <div className="mx-1 hidden flex-1 items-center justify-center md:flex">
          <LiveClock timeZone={settings.stationTimezone} />
        </div>
        <div className="flex-1 md:hidden" />

        {/* Station status */}
        <div
          className="hidden items-center gap-1.5 rounded-full border border-border/70 bg-card px-3 py-1 text-[11px] sm:flex"
          title={lastReadingText}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              status.online
                ? "bg-emerald-500 animate-pulse"
                : "bg-stone-400"
            }`}
            aria-hidden
          />
          <span className="text-muted-foreground">
            {status.online ? "ایستگاه متصل" : "ایستگاه آفلاین"}
          </span>
        </div>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="ناوبری اصلی">
          {NAV.map((item) => (
            <Button
              key={item.href}
              variant="ghost"
              size="sm"
              className="text-[13px] text-muted-foreground hover:text-foreground"
              asChild
            >
              <Link href={item.href}>{item.label}</Link>
            </Button>
          ))}
        </nav>

        <ThemeToggle />

        {/* Mobile nav */}
        <Sheet>
          <SheetTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="h-9 w-9 md:hidden"
              aria-label="باز کردن منو"
            >
              <Menu className="h-4.5 w-4.5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-72">
            <SheetTitle className="text-right text-base font-bold">
              {settings.siteTitle}
            </SheetTitle>
            <div className="mt-2 border-b border-border/70 pb-3">
              <LiveClock timeZone={settings.stationTimezone} />
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                {lastReadingText}
              </p>
            </div>
            <nav className="mt-3 flex flex-col gap-1" aria-label="ناوبری موبایل">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground/90 hover:bg-accent hover:text-accent-foreground"
                >
                  <item.icon className="h-4 w-4 text-muted-foreground" />
                  {item.label}
                </Link>
              ))}
              <Link
                href="/admin"
                className="mt-2 flex items-center gap-3 rounded-lg border border-dashed border-border px-3 py-2.5 text-xs text-muted-foreground hover:bg-accent"
              >
                <CalendarDays className="h-4 w-4" />
                ورود مدیران
              </Link>
            </nav>
          </SheetContent>
        </Sheet>
      </div>
      {/* Mobile status strip */}
      <div className="flex items-center justify-center gap-2 border-t border-border/50 py-1 text-[11px] text-muted-foreground sm:hidden">
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            status.online ? "bg-emerald-500" : "bg-stone-400"
          }`}
          aria-hidden
        />
        {status.online ? "ایستگاه متصل" : "ایستگاه آفلاین"} · {lastReadingText}
      </div>
    </header>
  );
}
