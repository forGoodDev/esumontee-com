import type { Metadata } from "next";
import { Cormorant_Garamond } from "next/font/google";
import "@fontsource-variable/onest";
import "./globals.css";
import { STORE } from "@/lib/store";

const cormorant = Cormorant_Garamond({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${STORE.name} — ${STORE.motto}`,
  description: STORE.tagline,
  openGraph: {
    title: STORE.name,
    description: STORE.tagline,
    images: [STORE.heroPalace],
  },
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem("esumontee-theme");
    var theme = saved === "day" || saved === "night"
      ? saved
      : (new Date().getHours() >= 6 && new Date().getHours() < 19 ? "day" : "night");
    document.documentElement.setAttribute("data-theme", theme);
  } catch (e) {
    document.documentElement.setAttribute("data-theme", "day");
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="mn" className={cormorant.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
