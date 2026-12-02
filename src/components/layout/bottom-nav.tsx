"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { History, Home, LayoutGrid, Info } from "lucide-react";

const ITEMS = [
  { href: "/", label: "خانه", icon: Home },
  { href: "/history", label: "تاریخچه", icon: History },
  { href: "/compare", label: "مقایسه", icon: LayoutGrid },
  { href: "/about", label: "درباره", icon: Info },
];

/**
 * Floating glass bottom tab bar (mobile only) — the reference
 * app's bottom navigation, adapted for the website. Active item
 * is a solid accent pill. Respects the iOS safe area.
 */
export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 px-4 pb-[max(env(safe-area-inset-bottom),0.6rem)] md:hidden"
      aria-label="ناوبری موبایل"
    >
      <div className="mx-auto flex max-w-md items-center justify-between gap-1 rounded-[1.35rem] border border-white/50 bg-white/75 p-1.5 shadow-soft backdrop-blur-xl dark:border-white/10 dark:bg-[#101c30]/80">
        {ITEMS.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[1rem] px-2 py-1.5 transition-colors ${
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground active:bg-white/50 dark:active:bg-white/10"
              }`}
              style={{ touchAction: "manipulation" }}
            >
              <Icon className="h-[1.15rem] w-[1.15rem]" aria-hidden />
              <span className="text-[10px] font-bold leading-none">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
