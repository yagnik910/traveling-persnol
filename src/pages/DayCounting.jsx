import { AlertCircle, RefreshCw } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useTravelRecords } from '../hooks/useTravelRecords';
import Header from '../components/Header';
import ReturnTracker from '../components/ReturnTracker';
import { useState } from 'react';

export default function DayCounting() {
  const { signOut } = useAuth();
  const { records, loading, loadError, refresh } = useTravelRecords();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    await signOut();
  }

  return (
    <div className="min-h-screen">
      <Header onLogout={handleLogout} loggingOut={loggingOut} />
      <main className="mx-auto max-w-6xl space-y-5 px-4 pb-28 pt-5 sm:space-y-6 sm:px-6 sm:py-8 md:pb-8 2xl:max-w-7xl">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Day Counting</h1>
          <p className="text-sm text-ink-soft">Days since each person returned.</p>
        </div>

        {loading ? (
          <div className="card space-y-3 p-4" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-24 w-full" />
            ))}
          </div>
        ) : loadError ? (
          <div className="card flex flex-col items-center px-6 py-14 text-center" role="alert">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 dark:bg-red-500/15 text-danger">
              <AlertCircle className="h-7 w-7" />
            </div>
            <h3 className="font-display text-lg font-bold">Could not load your records</h3>
            <p className="mt-1 max-w-sm text-sm text-ink-soft">{loadError}</p>
            <button onClick={() => refresh()} className="btn-primary mt-5">
              <RefreshCw className="h-4 w-4" /> Try again
            </button>
          </div>
        ) : records.length === 0 ? (
          <div className="card p-8 text-center text-sm text-ink-soft">No travel records yet.</div>
        ) : (
          <ReturnTracker records={records} />
        )}
      </main>
    </div>
  );
}
