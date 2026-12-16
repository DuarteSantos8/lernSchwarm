import type { Metadata, Viewport } from "next";
import { IconSprite } from "@/components/icons";
import "./globals.css";

export const metadata: Metadata = {
  title: "LernSchwarm",
  description: "Notiz fotografieren, mit dem Skript abgleichen, selbst ergänzen.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#E8E7E0",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de-CH">
      <body>
        <IconSprite />
        {children}
      </body>
    </html>
  );
}
