import "./globals.css";

export const metadata = {
  title: "Bolt ID Scanner",
  description: "Upload a bolt photo and get a likely bolt identification.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
