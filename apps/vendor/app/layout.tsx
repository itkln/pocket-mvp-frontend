import type { Metadata } from "next";
import { Providers } from "../../../shared/providers";
import "../../../shared/styles/tokens.css";
import "../../../shared/styles/base.css";
import "../../../shared/styles/vendor.css";
import "../../../shared/styles/vendor-shape.css";
import "../../../shared/styles/vendor-team.css";
import "../../../shared/styles/vendor-system.css";
import "../../../shared/styles/vendor-screens.css";
import "../../../shared/styles/vendor-floor.css";
import "../../../shared/styles/vendor-qr.css";
import "../../../shared/styles/vendor-bookings.css";
import "../../../shared/styles/vendor-motion.css";
import "../../../shared/styles/dish-auth.css";

export const metadata: Metadata = {
  title: "Pocket Vendor",
  description: "Управление заведениями, командой, меню и заказами.",
  referrer: "no-referrer",
  icons: { icon: "/logo.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
