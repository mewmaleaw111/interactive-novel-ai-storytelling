import { auth } from '@clerk/nextjs/server';

import HomeLibraryPage from '@/components/HomeLibraryPage';
import LandingPage from '@/components/LandingPage';

/* =========================================================
   HOME
   Guests see the marketing landing page.
   Signed-in readers keep their personal library home.
========================================================= */

export default async function HomePage() {
  const { userId } = await auth();

  if (userId) {
    return <HomeLibraryPage />;
  }

  return <LandingPage />;
}
