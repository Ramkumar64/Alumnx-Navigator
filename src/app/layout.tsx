import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title:"Alumnx Navigator | Evidence-backed Career Intelligence",
  description:"Navigate your career with evidence-backed AI insights, resume intelligence and explainable job recommendations."
};
export default function RootLayout({children}:{readonly children:React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}