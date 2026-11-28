import { useCallback, useEffect, useRef } from 'react';
import { useBlocker, type Blocker, type BlockerFunction } from 'react-router-dom';

export interface UnsavedChangesGuard {
  blocker: Blocker;
  /** Allows programmatic post-save redirect without triggering the unsaved prompt */
  bypassNavigation: () => void;
}

export function useUnsavedChanges(isDirty: boolean): UnsavedChangesGuard {
  const bypassRef = useRef(false);

  const bypassNavigation = useCallback(() => {
    bypassRef.current = true;
  }, []);

  useEffect(() => {
    if (!isDirty) {
      bypassRef.current = false;
    }
  }, [isDirty]);

  useEffect(() => {
    if (!isDirty) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (bypassRef.current) return;
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const shouldBlock = useCallback<BlockerFunction>(
    ({ currentLocation, nextLocation }) =>
      !bypassRef.current && isDirty && currentLocation.pathname !== nextLocation.pathname,
    [isDirty],
  );

  const blocker = useBlocker(shouldBlock);

  return { blocker, bypassNavigation };
}
