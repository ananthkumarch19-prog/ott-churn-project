import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'OTT ChurnGuard — Real-Time Subscription Intelligence',
  description: 'ML-powered churn prediction for OTT platforms — Netflix, Spotify, Prime Video, Disney+, and more.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  )
}
