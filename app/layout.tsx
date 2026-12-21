import type { Metadata } from "next";
import "./globals.css";
import { sitePath } from "../lib/site-path";
export const metadata: Metadata = {
  title: "Cerquita de ti · Para mi amor",
  description: "Quince días, quince pedacitos de mí. Un abrazo incluso a la distancia.",
  robots: {index: false, follow: false},
  icons: { icon: sitePath("/favicon.svg") },
};
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="es"><body>{children}</body></html>;
}
