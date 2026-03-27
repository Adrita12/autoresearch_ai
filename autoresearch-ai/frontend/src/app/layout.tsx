import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AutoResearch AI — Multi-Agent Research Platform",
  description:
    "End-to-end research analyst powered by LangGraph agents. Enter any topic and get structured reports with insights, charts, and verified sources.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
