import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "متجر النيل — تجربة Web-to-Device",
  description:
    "مشروع جامعي تعليمي: إيه اللي موقع ويب يقدر يعرفه عن جهازك من غير أي صلاحية، وفين بيتوقف.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
