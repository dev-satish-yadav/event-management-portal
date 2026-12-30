import { useCallback, useEffect, useState } from 'react';

/**
 * Displays a transient toast message that automatically clears after `duration` ms.
 */
export function useToast(duration = 3200) {
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), duration);
    return () => window.clearTimeout(timer);
  }, [toast, duration]);

  const showToast = useCallback((message) => {
    setToast(message);
  }, []);

  return { toast, showToast };
}
