import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { addDaysISO, diffDaysISO, parseISODate } from '../utils/dates';

import { MOBILE_MAX, validateMobile } from '../utils/phone';

const EMPTY = { name: '', mobile_number: '', going_date: '', staying_days: '', coming_date: '', flight_name: '', from_airport: '', to_airport: '' };

function validate(v) {
  const e = {};
  const name = v.name.trim();
  const flight = v.flight_name.trim();

  if (!name) e.name = 'Name is required.';
  else if (name.length > 120) e.name = 'Name must be 120 characters or fewer.';

  if (!v.going_date) e.going_date = 'Going Date is required.';
  else if (!parseISODate(v.going_date)) e.going_date = 'Enter a valid date.';

  const days = Number(v.staying_days);
  if (v.staying_days === '') e.staying_days = 'Staying Days is required.';
  else if (!Number.isInteger(days) || days < 1) e.staying_days = 'Enter a whole number of 1 or more.';
  else if (days > 3650) e.staying_days = 'Staying Days cannot exceed 3650.';

  if (!v.coming_date) e.coming_date = 'Coming Date is required.';
  else if (!parseISODate(v.coming_date)) e.coming_date = 'Enter a valid date.';
  else if (!e.going_date && v.coming_date <= v.going_date) e.coming_date = 'Coming Date must be after Going Date.';

  if (!flight) e.flight_name = 'Flight Name is required.';
  else if (flight.length > 120) e.flight_name = 'Flight Name must be 120 characters or fewer.';

  const mobileErr = validateMobile(v.mobile_number);
  if (mobileErr) e.mobile_number = mobileErr;
  if (v.from_airport.trim().length > 120) e.from_airport = 'From Airport must be 120 characters or fewer.';
  if (v.to_airport.trim().length > 120) e.to_airport = 'To Airport must be 120 characters or fewer.';

  return e;
}

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-sm text-danger">
      {message}
    </p>
  );
}

export default function TravelForm({ initial, onSubmit, onCancel, submitting, serverError }) {
  const [values, setValues] = useState(() =>
    initial ? { ...initial, staying_days: String(initial.staying_days), mobile_number: initial.mobile_number ?? '', from_airport: initial.from_airport ?? '', to_airport: initial.to_airport ?? '' } : EMPTY
  );
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  function applyChange(field, raw) {
    const next = { ...values, [field]: raw };

    if (field === 'going_date' || field === 'staying_days') {
      const days = Number(next.staying_days);
      if (next.going_date && next.staying_days !== '' && Number.isInteger(days) && days > 0) {
        next.coming_date = addDaysISO(next.going_date, days);
      }
    }
    if (field === 'coming_date' && next.going_date && next.coming_date) {
      const diff = diffDaysISO(next.going_date, next.coming_date);
      if (diff !== null && diff > 0) next.staying_days = String(diff);
    }

    setValues(next);
    if (Object.keys(touched).length) setErrors(validate(next));
  }

  function handleDays(e) {
    applyChange('staying_days', e.target.value.replace(/\D/g, '').slice(0, 4));
  }

  function handleBlur(field) {
    setTouched((t) => ({ ...t, [field]: true }));
    setErrors(validate(values));
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    const found = validate(values);
    setErrors(found);
    setTouched({ name: true, mobile_number: true, going_date: true, staying_days: true, coming_date: true, flight_name: true, from_airport: true, to_airport: true });
    if (Object.keys(found).length) return;
    onSubmit({
      name: values.name.trim(),
      going_date: values.going_date,
      staying_days: Number(values.staying_days),
      coming_date: values.coming_date,
      flight_name: values.flight_name.trim(),
      mobile_number: values.mobile_number.trim(),
      from_airport: values.from_airport.trim(),
      to_airport: values.to_airport.trim(),
    });
  }

  const show = (f) => (touched[f] ? errors[f] : undefined);
  const cls = (f) => `field ${show(f) ? 'field-error' : ''}`;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div>
        <label htmlFor="f-name" className="label">Name</label>
        <input
          id="f-name"
          type="text"
          value={values.name}
          onChange={(e) => applyChange('name', e.target.value)}
          onBlur={() => handleBlur('name')}
          className={cls('name')}
          placeholder="Traveller name"
          autoComplete="off"
          maxLength={120}
          aria-invalid={Boolean(show('name'))}
          aria-describedby="e-name"
        />
        <FieldError id="e-name" message={show('name')} />
      </div>

      <div>
        <label htmlFor="f-mobile" className="label">
          Mobile Number <span className="font-normal text-ink-soft">(optional)</span>
        </label>
        <input
          id="f-mobile"
          type="tel"
          inputMode="tel"
          value={values.mobile_number}
          onChange={(e) => applyChange('mobile_number', e.target.value.replace(/[^0-9+\-()\s]/g, ''))}
          onBlur={() => handleBlur('mobile_number')}
          className={cls('mobile_number')}
          placeholder="e.g. +91 98765 43210"
          autoComplete="off"
          maxLength={MOBILE_MAX}
          aria-invalid={Boolean(show('mobile_number'))}
          aria-describedby="e-mobile"
        />
        <FieldError id="e-mobile" message={show('mobile_number')} />
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="f-going" className="label">Going Date</label>
          <input
            id="f-going"
            type="date"
            value={values.going_date}
            onChange={(e) => applyChange('going_date', e.target.value)}
            onBlur={() => handleBlur('going_date')}
            className={cls('going_date')}
            aria-invalid={Boolean(show('going_date'))}
            aria-describedby="e-going"
          />
          <FieldError id="e-going" message={show('going_date')} />
        </div>
        <div>
          <label htmlFor="f-days" className="label">Staying Days</label>
          <input
            id="f-days"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={values.staying_days}
            onChange={handleDays}
            onBlur={() => handleBlur('staying_days')}
            className={cls('staying_days')}
            placeholder="e.g. 7"
            autoComplete="off"
            aria-invalid={Boolean(show('staying_days'))}
            aria-describedby="e-days"
          />
          <FieldError id="e-days" message={show('staying_days')} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="f-coming" className="label">Coming Date</label>
          <input
            id="f-coming"
            type="date"
            value={values.coming_date}
            min={values.going_date || undefined}
            onChange={(e) => applyChange('coming_date', e.target.value)}
            onBlur={() => handleBlur('coming_date')}
            className={cls('coming_date')}
            aria-invalid={Boolean(show('coming_date'))}
            aria-describedby="e-coming"
          />
          <p className="mt-1.5 text-xs text-ink-soft">Calculated automatically; you can adjust it.</p>
          <FieldError id="e-coming" message={show('coming_date')} />
        </div>
        <div>
          <label htmlFor="f-flight" className="label">Flight Name</label>
          <input
            id="f-flight"
            type="text"
            value={values.flight_name}
            onChange={(e) => applyChange('flight_name', e.target.value)}
            onBlur={() => handleBlur('flight_name')}
            className={cls('flight_name')}
            placeholder="e.g. Air India AI-101"
            autoComplete="off"
            maxLength={120}
            aria-invalid={Boolean(show('flight_name'))}
            aria-describedby="e-flight"
          />
          <FieldError id="e-flight" message={show('flight_name')} />
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-[1fr_auto_1fr] sm:gap-4">
        <div>
          <label htmlFor="f-from" className="label">
            From Airport <span className="font-normal text-ink-soft">(optional)</span>
          </label>
          <input
            id="f-from"
            type="text"
            value={values.from_airport}
            onChange={(e) => applyChange('from_airport', e.target.value)}
            onBlur={() => handleBlur('from_airport')}
            className={cls('from_airport')}
            placeholder="e.g. DXB"
            autoComplete="off"
            maxLength={120}
            aria-invalid={Boolean(show('from_airport'))}
            aria-describedby="e-from"
          />
          <FieldError id="e-from" message={show('from_airport')} />
        </div>
        <div className="hidden pt-9 text-lg font-bold text-ink-soft sm:block" aria-hidden="true">→</div>
        <div>
          <label htmlFor="f-to" className="label">
            To Airport <span className="font-normal text-ink-soft">(optional)</span>
          </label>
          <input
            id="f-to"
            type="text"
            value={values.to_airport}
            onChange={(e) => applyChange('to_airport', e.target.value)}
            onBlur={() => handleBlur('to_airport')}
            className={cls('to_airport')}
            placeholder="e.g. DEL"
            autoComplete="off"
            maxLength={120}
            aria-invalid={Boolean(show('to_airport'))}
            aria-describedby="e-to"
          />
          <FieldError id="e-to" message={show('to_airport')} />
        </div>
      </div>

      {serverError && (
        <div role="alert" className="rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/15 px-3.5 py-3 text-sm text-red-800 dark:text-red-300">
          {serverError}
        </div>
      )}

      <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} disabled={submitting} className="btn-secondary">
          Cancel
        </button>
        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Saving…
            </>
          ) : (
            'Save'
          )}
        </button>
      </div>
    </form>
  );
}
