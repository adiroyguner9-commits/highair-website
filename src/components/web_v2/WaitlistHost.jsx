/* Listens for openWaitlist() (website/waitlist.js) anywhere on the site and shows the
   waitlist form. The form itself is a separate chunk, loaded on the first tap only. */
import { useState, useEffect, lazy, Suspense } from 'react';
import { WAITLIST_EVENT } from '../../website/waitlist.js';
import { SkDialog } from './Skeleton.jsx';

const WaitlistDialog = lazy(() => import('./WaitlistDialog.jsx'));

export default function WaitlistHost() {
  const [trip, setTrip] = useState(null);
  useEffect(() => {
    const onOpen = e => { if (e.detail) setTrip(e.detail); };
    window.addEventListener(WAITLIST_EVENT, onOpen);
    return () => window.removeEventListener(WAITLIST_EVENT, onOpen);
  }, []);
  if (!trip) return null;
  return (
    <Suspense fallback={<SkDialog />}>
      <WaitlistDialog key={trip.slug} trip={trip} onClose={() => setTrip(null)} />
    </Suspense>
  );
}
