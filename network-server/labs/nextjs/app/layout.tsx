export const metadata = { title: 'Orders BFF lab' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body style={{ fontFamily: 'system-ui', padding: 32 }}>{children}</body>
    </html>
  );
}
