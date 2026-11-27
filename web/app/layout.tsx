import type { Metadata } from "next";
import { Fira_Sans, Fira_Sans_Condensed } from "next/font/google";
import { Rail } from "@/components/Rail";
import { SensorProvider } from "@/components/sensor";
import "./globals.css";

const ui = Fira_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-ui", display: "swap" });
const figures = Fira_Sans_Condensed({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-fig", display: "swap" });

export const metadata: Metadata = {
  title: "Smart Crop Advisor",
  description: "Live soil readings, an honest yield forecast and BARC-based fertilizer guidance for a field in Bangladesh.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${ui.variable} ${figures.variable}`}>
      <body>
        <SensorProvider>
          <div className="shell">
            <Rail />
            <main className="main">{children}</main>
          </div>
        </SensorProvider>
      </body>
    </html>
  );
}
