import { Compass, Plus, SearchX } from 'lucide-react';

export default function EmptyState({ filtered, onAdd, onClear }) {
  if (filtered) {
    return (
      <div className="flex flex-col items-center px-6 py-14 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-muted text-ink-soft">
          <SearchX className="h-7 w-7" />
        </div>
        <h3 className="font-display text-lg font-bold">No matching records</h3>
        <p className="mt-1 max-w-sm text-sm text-ink-soft">Try a different search term or filter.</p>
        <button onClick={onClear} className="btn-secondary mt-5">Clear search and filters</button>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-soft text-primary-fg">
        <Compass className="h-8 w-8" />
      </div>
      <h3 className="font-display text-xl font-bold">No travel records yet</h3>
      <p className="mt-1 max-w-sm text-sm text-ink-soft">
        Add your first trip to start tracking your travel. Everything is saved securely to your database.
      </p>
      <button onClick={onAdd} className="btn-primary mt-6">
        <Plus className="h-4 w-4" /> Add New Travel
      </button>
    </div>
  );
}
