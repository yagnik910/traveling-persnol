import { useEffect, useState } from 'react';
import { todayISO } from '../utils/dates';

// Returns today's date (YYYY-MM-DD) and updates by itself when midnight passes,
// so the day counters tick over even if the page is left open.
export function useToday() {
  const [today, setToday] = useState(todayISO);
  useEffect(() => {
    const id = setInterval(() => {
      const now = todayISO();
      setToday((prev) => (prev === now ? prev : now));
    }, 30000);
    return () => clearInterval(id);
  }, []);
  return today;
}
