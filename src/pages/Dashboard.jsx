import { useMemo, useState } from 'react';
import { AlertCircle, FileDown, Plus, RefreshCw, Upload, WifiOff } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { useTravelRecords } from '../hooks/useTravelRecords';
import { getTripStatus } from '../utils/dates';
import Header from '../components/Header';
import DashboardStats from '../components/DashboardStats';
import SearchBar from '../components/SearchBar';
import TravelTable from '../components/TravelTable';
import TravelCards from '../components/TravelCard';
import EditTravelModal from '../components/EditTravelModal';
import ImportModal from '../components/ImportModal';
import DeleteConfirmation from '../components/DeleteConfirmation';
import EmptyState from '../components/EmptyState';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { routeSearchText } from '../utils/airports';

function ListSkeleton() {
  return (
    <div className="space-y-3 p-4" aria-busy="true" aria-label="Loading travel records">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="skeleton h-14 w-full" />
      ))}
    </div>
  );
}

export default function Dashboard() {
  const { signOut } = useAuth();
  const toast = useToast();
  const online = useOnlineStatus();
  const { records, loading, loadError, live, refresh, createRecord, createMany, updateRecord, deleteRecord } = useTravelRecords();

  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('going_desc');
  const [filter, setFilter] = useState('all');
  const [modal, setModal] = useState(null); // { type: 'add' } | { type: 'edit', record }
  const [toDelete, setToDelete] = useState(null);
  const [importing, setImporting] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = records.filter((r) => {
      if (filter !== 'all' && getTripStatus(r) !== filter) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        (r.mobile_number || '').replace(/[\s()-]/g, '').includes(q.replace(/[\s()-]/g, '')) ||
        r.flight_name.toLowerCase().includes(q) ||
        routeSearchText(r).includes(q)
      );
    });
    list = [...list].sort((a, b) => {
      if (sort === 'name_asc') return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
      const cmp = a.going_date.localeCompare(b.going_date);
      return sort === 'going_asc' ? cmp : -cmp;
    });
    return list;
  }, [records, query, sort, filter]);

  function clearFilters() {
    setQuery('');
    setFilter('all');
  }

  async function runExport(fn) {
    try {
      // The PDF library is loaded on demand to keep the first page load fast.
      const pdf = await import('../lib/pdfGenerator');
      const name = fn(pdf);
      toast.success(`PDF generated: ${name}`);
    } catch (err) {
      toast.error(err?.message ? `Could not generate the PDF. ${err.message}` : 'Could not generate the PDF.');
    }
  }

  const exportAll = () =>
    runExport(({ generateTravelPdf }) =>
      generateTravelPdf([...records].sort((a, b) => b.going_date.localeCompare(a.going_date)), {
        subtitle: 'All Travel Records',
      })
    );
  const exportOne = (record) => runExport(({ exportSingleRecord }) => exportSingleRecord(record));

  async function handleLogout() {
    setLoggingOut(true);
    await signOut();
  }

  function handleModalClose(saved) {
    const type = modal?.type;
    setModal(null);
    if (saved) toast.success(type === 'edit' ? 'Travel record updated successfully.' : 'Travel record created successfully.');
  }

  function handleImportClose(count) {
    setImporting(false);
    if (count > 0) toast.success(`${count} travel record${count === 1 ? '' : 's'} added successfully.`);
  }

  async function handleDelete(record) {
    const result = await deleteRecord(record.id);
    if (result.ok) {
      setToDelete(null);
      toast.success('Travel record deleted.');
    } else {
      toast.error(result.message);
    }
    return result;
  }

  const filtersActive = Boolean(query.trim()) || filter !== 'all';

  return (
    <div className="min-h-screen">
      <Header onLogout={handleLogout} loggingOut={loggingOut} />

      {!online && (
        <div role="alert" className="flex items-center justify-center gap-2 bg-amber-50 dark:bg-amber-500/15 px-4 py-2 text-sm font-medium text-amber-800 dark:text-amber-300">
          <WifiOff className="h-4 w-4" /> You are offline. Changes cannot be saved until you reconnect.
        </div>
      )}

      <main className="mx-auto max-w-6xl space-y-5 px-4 pb-28 pt-5 sm:space-y-6 sm:px-6 sm:py-8 md:pb-8 2xl:max-w-7xl">
        <DashboardStats records={records} loading={loading} />

        <section className="card overflow-hidden" aria-labelledby="records-heading">
          <div className="space-y-4 border-b border-line p-4 sm:p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h2 id="records-heading" className="font-display text-xl font-bold">My Travel Records</h2>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${
                      live ? 'bg-green-50 dark:bg-green-500/15 text-green-700 dark:text-green-300' : 'bg-muted text-ink-soft'
                    }`}
                    title={live ? 'Changes from other devices appear automatically' : 'Checking for changes every few seconds'}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${live ? 'bg-success' : 'bg-slate-400'}`} />
                    {live ? 'Live' : 'Auto-sync'}
                  </span>
                </div>
                <p className="text-sm text-ink-soft" aria-live="polite">
                  {loading
                    ? 'Loading…'
                    : filtersActive
                    ? `Showing ${visible.length} of ${records.length} records`
                    : `${records.length} record${records.length === 1 ? '' : 's'}`}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                <button
                  className="btn-secondary"
                  onClick={exportAll}
                  disabled={loading || records.length === 0}
                >
                  <FileDown className="h-4 w-4 shrink-0" /> Export All
                </button>
                <button className="btn-secondary order-first sm:order-none" onClick={() => setImporting(true)} disabled={!online}>
                  <Upload className="h-4 w-4 shrink-0" /> Import
                </button>
                <button className="btn-primary hidden sm:inline-flex" onClick={() => setModal({ type: 'add' })} disabled={!online}>
                  <Plus className="h-4 w-4" /> Add New Travel
                </button>
              </div>
            </div>
            <SearchBar query={query} onQuery={setQuery} sort={sort} onSort={setSort} filter={filter} onFilter={setFilter} />
          </div>

          {loading ? (
            <ListSkeleton />
          ) : loadError ? (
            <div className="flex flex-col items-center px-6 py-14 text-center" role="alert">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 dark:bg-red-500/15 text-danger">
                <AlertCircle className="h-7 w-7" />
              </div>
              <h3 className="font-display text-lg font-bold">Could not load your records</h3>
              <p className="mt-1 max-w-sm text-sm text-ink-soft">{loadError}</p>
              <button onClick={() => refresh()} className="btn-primary mt-5">
                <RefreshCw className="h-4 w-4" /> Try again
              </button>
            </div>
          ) : visible.length === 0 ? (
            <EmptyState filtered={records.length > 0} onAdd={() => setModal({ type: 'add' })} onClear={clearFilters} />
          ) : (
            <>
              <TravelTable
                records={visible}
                onEdit={(r) => setModal({ type: 'edit', record: r })}
                onDelete={setToDelete}
                onExport={exportOne}
              />
              <TravelCards
                records={visible}
                onEdit={(r) => setModal({ type: 'edit', record: r })}
                onDelete={setToDelete}
                onExport={exportOne}
              />
            </>
          )}
        </section>

      </main>

      {/* Phones: floating Add button */}
      {!modal && !importing && !toDelete && (
        <button
          type="button"
          onClick={() => setModal({ type: 'add' })}
          disabled={!online}
          aria-label="Add New Travel"
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-lg transition active:scale-95 disabled:opacity-60 md:hidden"
        >
          <Plus className="h-7 w-7" />
        </button>
      )}

      {modal && (
        <EditTravelModal
          record={modal.type === 'edit' ? modal.record : null}
          onClose={handleModalClose}
          onCreate={createRecord}
          onUpdate={updateRecord}
        />
      )}
      {importing && <ImportModal existing={records} onClose={handleImportClose} onImport={createMany} />}
      {toDelete && (
        <DeleteConfirmation record={toDelete} onCancel={() => setToDelete(null)} onConfirm={handleDelete} />
      )}
    </div>
  );
}
