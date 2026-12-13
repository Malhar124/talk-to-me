import type { Metadata, Viewport } from "next";
import { Baloo_2 } from "next/font/google";
import "./globals.css";

// Rounded display face for names and headings. Body text uses the system UI font so every
// Indian script renders with the phone's own font.
const baloo = Baloo_2({ variable: "--font-baloo", subsets: ["latin"], weight: ["600", "700"] });

export const metadata: Metadata = {
  title: "Talk to me",
  description: "Say what you can't say to the people in your life. Practise, vent, and be heard.",
};

// Source: node_modules/next/dist/docs/app/api-reference/functions/generate-viewport.md
export const viewport: Viewport = {
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: "#F3F6F4",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${baloo.variable} h-full`}>
      <body className="min-h-dvh bg-paper text-ink antialiased">{children}</body>
    </html>
  );
}
