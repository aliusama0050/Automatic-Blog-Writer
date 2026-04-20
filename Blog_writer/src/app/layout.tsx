import "./globals.css";
import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title: "Opal Runner Dashboard",
  description:
    "Real-time monitoring and control for your Opal automation system",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <div className="min-h-screen bg-gradient-to-br from-primary-500 via-primary-600 to-secondary-500">
          {children}
        </div>
      </body>
    </html>
  );
}
