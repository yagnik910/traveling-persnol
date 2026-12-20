import { useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileText, ListChecks, Loader2, PlusCircle, UploadCloud } from 'lucide-react';
import Modal from './Modal';
import { MAX_RECORDS, normaliseKey, readRecordsFromFile } from '../lib/importParser';
import { formatDate } from '../utils/dates';
import { formatRoute } from '../utils/airports';

const ACCEPT =
  '.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

// Decide which parsed rows can be added: valid, not already saved, not repeated in the files.
function classify(found, existing) {
  const have = new Set(existing.map((r) => normaliseKey(r)));
  const seen = new Set();
  return found.map((r, i) => {
    const row = { ...r, id: i, status: 'ok' };
    if (r.errors.length) {
      row.status = 'invalid';
    } else {
      const key = normaliseKey(r);
      if (have.has(key)) row.status = 'exists';
      else if (seen.has(key)) row.status = 'repeat';
      seen.add(key);
    }
    return row;
  });
}

const BADGE = {
  exists: 'Already in your records',
  repeat: 'Repeated in file',
  invalid: 'Needs fixing',
};

export default function ImportModal({ existing, onClose, onImport }) {
  const inputRef = useRef(null);
  const [step, setStep] = useState('pick'); // pick | parsing | choose | select | saving
  const [rows, setRows] = useState([]);
  const [fileNotes, setFileNotes] = useState([]); // problems with individual files
  const [ticked, setTicked] = useState(() => new Set());
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);

  const addable = useMemo(() => rows.filter((r) => r.status === 'ok'), [rows]);
  const skipped = rows.length - addable.length;
  const tickedRows = useMemo(() => addable.filter((r) => ticked.has(r.id)), [addable, ticked]);
  const busy = step === 'parsing' || step === 'saving';

  async function handleFiles(fileList) {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    setError('');
    setStep('parsing');
    const found = [];
    const notes = [];
    for (const file of files) {
      try {
        const list = await readRecordsFromFile(file);
        if (list.length === 0) notes.push(`${file.name}: no travel records were found in this file.`);
        found.push(...list);
      } catch (err) {
        notes.push(err?.message || `${file.name}: could not be read.`);
      }
    }
    if (inputRef.current) inputRef.current.value = '';
    if (found.length === 0) {
      setFileNotes([]);
      setError(notes.join(' ') || 'No travel records were found.');
      setStep('pick');
      return;
    }
    if (found.length > MAX_RECORDS) {
      notes.push(`Only the first ${MAX_RECORDS} records were read.`);
      found.length = MAX_RECORDS;
    }
    const classified = classify(found, existing);
    setRows(classified);
    setFileNotes(notes);
    setTicked(new Set());
    setStep('choose');
  }

  async function save(list) {
    if (list.length === 0) return;
    setStep('saving');
    setError('');
    const payload = list.map((r) => ({
      name: r.name,
      going_date: r.going_date,
      staying_days: r.staying_days,
      coming_date: r.coming_date,
      flight_name: r.flight_name,
      mobile_number: r.mobile_number || '',
      from_airport: r.from_airport || '',
      to_airport: r.to_airport || '',
    }));
    const result = await onImport(payload);
    if (result.ok) {
      onClose(list.length);
    } else {
      setError(result.message);
      setStep(ticked.size > 0 || step === 'select' ? 'select' : 'choose');
    }
  }

  function toggle(id) {
    setTicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const allTicked = addable.length > 0 && addable.every((r) => ticked.has(r.id));
  const toggleAll = () => setTicked(allTicked ? new Set() : new Set(addable.map((r) => r.id)));

  function reset() {
    setRows([]);
    setFileNotes([]);
    setTicked(new Set());
    setError('');
    setStep('pick');
  }

  const errorBox = error && (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/15 px-3.5 py-3 text-sm text-red-800 dark:text-red-300"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <p className="min-w-0 break-words">{error}</p>
    </div>
  );

  return (
    <Modal title="Import from PDF or Word" size="xl" onClose={() => onClose(0)} locked={busy}>
      <div className="space-y-4">
        {(step === 'pick' || step === 'parsing') && (
          <>
            <p className="text-sm text-ink-soft">
              Upload a PDF or Word (.docx) file with travel records. Best results come from a table with the columns{' '}
              <span className="font-medium text-ink">Name, Mobile Number, Going Date, Staying Days, Coming Date, Flight Name, From Airport, To Airport</span>.
            </p>

            <label
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                if (!busy) handleFiles(e.dataTransfer.files);
              }}
              className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-10 text-center transition-colors ${
                dragging ? 'border-primary bg-primary-soft' : 'border-line hover:bg-muted'
              }`}
            >
              {step === 'parsing' ? (
                <>
                  <Loader2 className="h-8 w-8 animate-spin text-primary-fg" />
                  <p className="font-semibold">Reading your file…</p>
                </>
              ) : (
                <>
                  <UploadCloud className="h-8 w-8 text-primary-fg" />
                  <p className="font-semibold">Tap to choose files, or drop them here</p>
                  <p className="text-xs text-ink-soft">PDF or DOCX · you can pick more than one</p>
                </>
              )}
              <input
                ref={inputRef}
                type="file"
                accept={ACCEPT}
                multiple
                disabled={busy}
                className="sr-only"
                onChange={(e) => handleFiles(e.target.files)}
              />
            </label>

            {errorBox}

            <div className="flex justify-end">
              <button type="button" className="btn-secondary" onClick={() => onClose(0)} disabled={busy}>
                Cancel
              </button>
            </div>
          </>
        )}

        {(step === 'choose' || (step === 'saving' && ticked.size === 0)) && (
          <>
            <div className="flex items-start gap-3 rounded-xl border border-line bg-muted p-4">
              <FileText className="mt-0.5 h-5 w-5 shrink-0 text-primary-fg" />
              <div className="min-w-0 text-sm">
                <p className="font-semibold">
                  Found {rows.length} record{rows.length === 1 ? '' : 's'}
                  {addable.length !== rows.length ? ` · ${addable.length} can be added` : ''}
                </p>
                {skipped > 0 && (
                  <p className="mt-0.5 text-ink-soft">
                    {skipped} will be skipped because {skipped === 1 ? 'it is' : 'they are'} already saved, repeated, or missing details.
                  </p>
                )}
                {fileNotes.map((n) => (
                  <p key={n} className="mt-0.5 break-words text-ink-soft">
                    {n}
                  </p>
                ))}
              </div>
            </div>

            <p className="text-sm font-medium">Do you want to add all of them, or only a few?</p>

            {addable.length === 0 ? (
              <p className="text-sm text-ink-soft">There is nothing new to add from these files.</p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => save(addable)}
                  className="flex items-start gap-3 rounded-2xl border border-line bg-card p-4 text-left transition hover:border-primary hover:bg-primary-soft disabled:opacity-60"
                >
                  <PlusCircle className="mt-0.5 h-6 w-6 shrink-0 text-primary-fg" />
                  <span>
                    <span className="block font-display font-bold">Add all ({addable.length})</span>
                    <span className="block text-sm text-ink-soft">Save every record right away.</span>
                  </span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setStep('select')}
                  className="flex items-start gap-3 rounded-2xl border border-line bg-card p-4 text-left transition hover:border-primary hover:bg-primary-soft disabled:opacity-60"
                >
                  <ListChecks className="mt-0.5 h-6 w-6 shrink-0 text-primary-fg" />
                  <span>
                    <span className="block font-display font-bold">Select a few</span>
                    <span className="block text-sm text-ink-soft">See the list and tick the ones you want.</span>
                  </span>
                </button>
              </div>
            )}

            {step === 'saving' && (
              <p className="flex items-center gap-2 text-sm text-ink-soft" role="status">
                <Loader2 className="h-4 w-4 animate-spin" /> Adding records…
              </p>
            )}
            {errorBox}

            <div className="flex justify-end">
              <button type="button" className="btn-secondary" onClick={reset} disabled={busy}>
                Choose a different file
              </button>
            </div>
          </>
        )}

        {(step === 'select' || (step === 'saving' && ticked.size > 0)) && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={allTicked}
                  onChange={toggleAll}
                  disabled={busy || addable.length === 0}
                  className="h-5 w-5 rounded border-line accent-primary"
                />
                Select all
              </label>
              <p className="text-sm text-ink-soft" aria-live="polite">
                {tickedRows.length} of {addable.length} selected
              </p>
            </div>

            <ul className="max-h-[50vh] space-y-2 overflow-y-auto pr-1">
              {rows.map((r) => {
                const disabled = r.status !== 'ok' || busy;
                const on = ticked.has(r.id);
                return (
                  <li key={r.id}>
                    <label
                      className={`flex items-start gap-3 rounded-xl border p-3 sm:p-4 ${
                        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:bg-muted'
                      } ${on ? 'border-primary bg-blue-50/40 dark:bg-blue-500/15' : 'border-line bg-card'}`}
                    >
                      <input
                        type="checkbox"
                        checked={on}
                        disabled={disabled}
                        onChange={() => toggle(r.id)}
                        className="mt-1 h-5 w-5 shrink-0 rounded border-line accent-primary"
                        aria-label={`Select ${r.name || 'record'}`}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="break-words font-display font-bold">{r.name || '(no name)'}</span>
                          {r.status !== 'ok' && (
                            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30">
                              {BADGE[r.status]}
                            </span>
                          )}
                        </span>
                        <span className="mt-1 grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-3">
                          <Info label="Mobile" value={r.mobile_number || '—'} />
                          <Info label="Going" value={r.going_date ? formatDate(r.going_date) : '—'} />
                          <Info label="Staying days" value={r.staying_days ?? '—'} />
                          <Info label="Coming" value={r.coming_date ? formatDate(r.coming_date) : '—'} />
                          <Info label="Flight" value={r.flight_name || '—'} />
                          <Info label="From → To" value={formatRoute(r)} />
                        </span>
                        {r.errors.length > 0 && <span className="mt-1 block text-xs text-danger">{r.errors.join(' · ')}</span>}
                        {r.note && r.status === 'ok' && <span className="mt-1 block text-xs text-ink-soft">{r.note}</span>}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>

            {errorBox}

            <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-between">
              <button type="button" className="btn-secondary" onClick={() => setStep('choose')} disabled={busy}>
                Back
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => save(tickedRows)}
                disabled={busy || tickedRows.length === 0}
              >
                {step === 'saving' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Adding…
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" /> Add selected{tickedRows.length ? ` (${tickedRows.length})` : ''}
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

function Info({ label, value }) {
  return (
    <span className="min-w-0">
      <span className="block text-xs text-ink-soft">{label}</span>
      <span className="block break-words font-medium">{value}</span>
    </span>
  );
}
