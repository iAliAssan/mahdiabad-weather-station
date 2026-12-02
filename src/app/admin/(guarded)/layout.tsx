import { redirect } from "next/navigation";
import { getSession, hasAnyAdmin } from "@/lib/auth/session";
import { AdminShell } from "@/components/admin/admin-shell";
import { ADMIN_PERMISSIONS } from "@/lib/constants";

/**
 * Guarded admin area: every page below this layout requires an
 * authenticated session. Login (/admin/login) and first-run setup
 * (/admin/setup) live outside this route group.
 */
export default async function GuardedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!(await hasAnyAdmin())) {
    redirect("/admin/setup");
  }
  const ctx = await getSession();
  if (!ctx) {
    redirect("/admin/login");
  }

  const can = (p: string) =>
    ctx.admin.isSuperAdmin || ctx.admin.permissionKeys.includes(p);

  return (
    <AdminShell
      admin={{
        username: ctx.admin.username,
        displayName: ctx.admin.displayName,
        roleName: ctx.admin.roleName,
        isSuperAdmin: ctx.admin.isSuperAdmin,
      }}
      nav={[
        { href: "/admin", label: "داشبورد", permission: null },
        { href: "/admin/readings", label: "داده‌های هواشناسی", permission: ADMIN_PERMISSIONS.WEATHER_VIEW },
        { href: "/admin/alerts", label: "هشدارها", permission: ADMIN_PERMISSIONS.ALERTS_MANAGE },
        { href: "/admin/reports", label: "گزارش‌های مردم", permission: ADMIN_PERMISSIONS.GALLERY_MODERATE },
        { href: "/admin/locations", label: "مناطق اطراف", permission: ADMIN_PERMISSIONS.LOCATIONS_MANAGE },
        { href: "/admin/settings", label: "تنظیمات سایت", permission: ADMIN_PERMISSIONS.SETTINGS_MANAGE },
        { href: "/admin/appearance", label: "ظاهر سایت", permission: ADMIN_PERMISSIONS.APPEARANCE_MANAGE },
        { href: "/admin/admins", label: "مدیران", permission: ADMIN_PERMISSIONS.ADMINS_MANAGE },
        { href: "/admin/api-keys", label: "کلیدهای API", permission: ADMIN_PERMISSIONS.APIKEYS_MANAGE },
        { href: "/admin/logs", label: "گزارش‌ها", permission: ADMIN_PERMISSIONS.LOGS_VIEW },
      ].filter((item) => item.permission === null || can(item.permission))}
    >
      {children}
    </AdminShell>
  );
}
