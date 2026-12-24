import type { Metadata, Viewport } from "next";
import "@fontsource-variable/besley";
import "@fontsource-variable/atkinson-hyperlegible-next";
import "@fontsource/bricolage-grotesque/latin-800.css";
import "@fontsource/caveat/latin-700.css";
import "./globals.css";
import { Header } from "@/components/header";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
  title: { default: "Offhand: your paperwork, checked", template: "%s | Offhand" },
  description: "Pick your trade, open a job and watch the paperwork get checked, on sample papers or your own. See what was wrong, what it has cost you and what it's worth to stop doing it by hand.",
  openGraph: { type: "website", siteName: "Offhand" },
};
export const viewport: Viewport = { themeColor: "#0B1F4B" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">Skip to the content</a>
        <Header />
        <main id="main">{children}</main>
        <footer><div className="in"><p>The sample companies, people and papers are made up. We don&apos;t keep a copy of the papers you add.</p><p>Offhand, Noida, India</p></div></footer>
      </body>
    </html>
  );
}
