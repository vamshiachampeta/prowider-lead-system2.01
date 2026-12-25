
import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Prowider | Lead Management",
  description: "Lead generation and automatic distribution system",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <header className="navbar">
          <Link href="/" className="brand">Prowider<span>.</span></Link>

          <nav>
            <Link href="/">Home</Link>
            <Link href="/request-service">Request Service</Link>
            <Link href="/dashboard">Dashboard</Link>
            <Link href="/test-tools">Test Tools</Link>
          </nav>
        </header>

        <main className="main-container">{children}</main>

        <footer className="footer">
          Prowider Lead Management System © 2026
        </footer>
      </body>
    </html>
  );
}