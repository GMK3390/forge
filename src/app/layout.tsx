import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { ForgeProvider } from '@/store/forge-store'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Forge — Life as a Game',
  description: 'Plan your week. Track your metrics. Level up.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="h-full">
      <body className={`${inter.className} h-full bg-[#080b14] text-slate-200 antialiased`}>
        <ForgeProvider>{children}</ForgeProvider>
      </body>
    </html>
  )
}
