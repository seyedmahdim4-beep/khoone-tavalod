
import "@fontsource-variable/vazirmatn";
import "./globals.css";
import SiteChrome from "./components/SiteChrome";

export const metadata = {
  title: "خونه تولد | فروش عمده لوازم قنادی",
  description: "فروش عمده لوازم و مواد اولیه قنادی",
};

export default function RootLayout({ children }) {
  return (
    <html lang="fa" dir="rtl">
      <body className="min-h-screen bg-[#FFFAFC] font-sans text-[#35242B] antialiased">
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}
