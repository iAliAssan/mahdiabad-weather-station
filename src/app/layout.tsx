import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/toaster";
import { getSettings } from "@/lib/services/settings";
import "./globals.css";

/**
 * Dastkhat — Persian/Latin UI typeface by Dastyar
 * (https://github.com/dastyar-io/dastkhat-font, SIL OFL 1.1).
 * The variable font file is bundled locally so the site never
 * depends on any external font CDN. Served via next/font/local
 * (self-hosted, preloaded, optimized).
 */
const dastkhat = localFont({
  src: "../../public/fonts/Dastkhat-Variable.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  variable: "--font-dastkhat",
  preload: true,
  fallback: ["Tahoma", "sans-serif"],
});

export async function generateMetadata(): Promise<Metadata> {
  try {
    const settings = await getSettings();
    return {
      title: {
        default: `${settings.siteTitle} | ${settings.siteName}`,
        template: `%s | ${settings.siteName}`,
      },
      description: settings.siteDescription,
      applicationName: settings.siteName,
      icons: { icon: "/favicon.svg" },
      openGraph: {
        title: settings.siteTitle,
        description: settings.siteDescription,
        locale: "fa_IR",
        type: "website",
      },
    };
  } catch {
    return {
      title: "ایستگاه هواشناسی مهدی‌آباد",
      description: "مرجع اختصاصی آب‌وهوای روستای مهدی‌آباد",
      icons: { icon: "/favicon.svg" },
    };
  }
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF9F5" },
    { media: "(prefers-color-scheme: dark)", color: "#1C1B18" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let accent = "teal";
  try {
    accent = (await getSettings()).accent;
  } catch {
    // database not reachable during build — default accent
  }
  return (
    <html
      lang="fa"
      dir="rtl"
      data-accent={accent}
      suppressHydrationWarning
    >
      <body
        className={`${dastkhat.variable} min-h-screen flex flex-col antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
