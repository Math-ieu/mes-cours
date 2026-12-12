import type { Metadata } from "next";
import { Hanken_Grotesk, IBM_Plex_Mono, Newsreader } from "next/font/google";
import "katex/dist/katex.min.css";
import "highlight.js/styles/atom-one-dark.min.css";
import "../styles/tokens.css";
import "./globals.css";
import { ProgressProvider } from "@/lib/progress-store";

const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-hanken",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Mes Cours : Plateforme d'apprentissage",
  description:
    "Plateforme unifiée regroupant quatorze cours complets avec quiz interactifs, schémas techniques, formules mathématiques et simulateurs.",
};

const THEME_INIT_SCRIPT = `(function(){try{var m=localStorage.getItem('mes_cours:mode');document.documentElement.dataset.mode=(m==='dark'||m==='light')?m:'light';}catch(e){document.documentElement.dataset.mode='light';}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      suppressHydrationWarning
      className={`${hanken.variable} ${newsreader.variable} ${plexMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <ProgressProvider>{children}</ProgressProvider>
      </body>
    </html>
  );
}
