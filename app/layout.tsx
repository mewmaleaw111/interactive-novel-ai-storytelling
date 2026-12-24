import React from 'react';
import type { Metadata } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import {
  Inter,
  Sarabun,
  Noto_Serif_Thai,
} from 'next/font/google';

import '@/styles/globals.css';
import '@/styles/navbar.css';
import '@/styles/library.css';
import '@/styles/landing.css';
import '@/styles/discover.css';
import '@/styles/mystories.css';
import '@/styles/profile.css';
import '@/styles/reader.css';
import '@/styles/story-create.css';
import '@/styles/story-modal.css';
import '@/styles/admin.css';
import '@/styles/admin-dashboard.css';
import '@/styles/admin-stories.css';
import '@/styles/admin-users.css';
import '@/styles/admin-stories-loading.css';
import '@/styles/admin-user-detail.css';
import '@/styles/theme.css';
import '@/styles/site-intro.css';
import '@/styles/music-player.css';

import ConditionalNavbar from '@/components/ConditionalNavbar';
import ThemeProvider from '@/components/ThemeProvider';
import ThemeToggle from '@/components/ThemeToggle';
import ReaderSettingsProvider from '@/components/reader/ReaderSettingsContext';
import MusicProvider from '@/components/MusicProvider';
import MusicPlayer from '@/components/MusicPlayer';
import IntroBookAnimation from '@/components/IntroBookAnimation';


/* =========================================================
   METADATA
========================================================= */

export const metadata: Metadata = {
  title: 'GonnaTales',
  description: 'Interactive AI Storytelling',

  icons: {
    icon: '/images/icon.png',
  },

  openGraph: {
    title: 'GonnaTales',
    description: 'Interactive AI Storytelling',
    images: [
      {
        url: '/images/icon.png',
        alt: 'GonnaTales',
      },
    ],
  },
};


/* =========================================================
   FONTS
========================================================= */

const sarabun = Sarabun({
  subsets: ['thai', 'latin'],
  variable: '--font-sarabun',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const notoSerifThai = Noto_Serif_Thai({
  subsets: ['thai', 'latin'],
  variable: '--font-reader-serif',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});


/* =========================================================
   THEME INIT SCRIPT
   Runs before first paint to avoid a light-theme flash.
========================================================= */

const THEME_INIT_SCRIPT = `
(function () {
  try {
    var stored = localStorage.getItem('gonnatales-theme');
    var mode = stored === 'light' || stored === 'dark' || stored === 'system'
      ? stored
      : 'system';

    var resolved = mode;

    if (mode === 'system') {
      resolved = window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
    }

    document.documentElement.setAttribute('data-theme', resolved);
    document.documentElement.style.colorScheme = resolved;
  } catch (error) {
    document.documentElement.setAttribute('data-theme', 'light');
  }
})();
`;


const INTRO_INIT_SCRIPT = `
(function () {
  try {
    var seen = false;

    try {
      seen = sessionStorage.getItem('gonnatales-intro-seen-v1') === '1';
    } catch (error) {
      seen = false;
    }

    var path = window.location.pathname;

    if (seen || (path !== '/' && path !== '')) {
      return;
    }

    document.documentElement.classList.add('intro-pending');

    /* warm the cache so the cover logo is ready when the book rises */
    new Image().src = '/images/logo-mark.png';

    window.setTimeout(function () {
      document.documentElement.classList.remove('intro-pending');
    }, 3000);
  } catch (error) {
    document.documentElement.classList.remove('intro-pending');
  }
})();
`;


/* =========================================================
   ROOT LAYOUT
========================================================= */

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider>
      <html
        lang="th"
        data-theme="light"
        /* font variables live on <html> so :root tokens
           (--font-global, --font-number) can resolve them */
        className={`${sarabun.variable} ${inter.variable} ${notoSerifThai.variable}`}
        suppressHydrationWarning
      >
        <head>
          <script
            dangerouslySetInnerHTML={{
              __html: THEME_INIT_SCRIPT,
            }}
          />

          <script
            dangerouslySetInnerHTML={{
              __html: INTRO_INIT_SCRIPT,
            }}
          />
        </head>

        <body>
          <ThemeProvider>
            <ReaderSettingsProvider>
              <MusicProvider>
                <IntroBookAnimation />

                <ConditionalNavbar />

                <main>{children}</main>

                <MusicPlayer />

                <ThemeToggle />
              </MusicProvider>
            </ReaderSettingsProvider>
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
