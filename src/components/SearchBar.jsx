import { Search, X } from 'lucide-react';

export const SORT_OPTIONS = [
  { value: 'going_desc', label: 'Date: newest' },
  { value: 'going_asc', label: 'Date: oldest' },
  { value: 'name_asc', label: 'Name A–Z' },
];

export const FILTER_OPTIONS = [
  { value: 'all', label: 'All trips' },
  { value: 'Upcoming', label: 'Upcoming' },
  { value: 'Ongoing', label: 'Ongoing' },
  { value: 'Completed', label: 'Completed' },
];

export default function SearchBar({ query, onQuery, sort, onSort, filter, onFilter }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-[1fr_auto_auto]">
      <div className="relative col-span-2 lg:col-span-1">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="Search name, mobile, flight or airport…"
          aria-label="Search by name, flight name or from/to airport"
          className="field pl-10 pr-10"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQuery('')}
            className="icon-btn absolute right-1 top-1/2 -translate-y-1/2"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      <select value={sort} onChange={(e) => onSort(e.target.value)} className="field lg:w-56" aria-label="Sort records">
        {SORT_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <select value={filter} onChange={(e) => onFilter(e.target.value)} className="field lg:w-40" aria-label="Filter by status">
        {FILTER_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
