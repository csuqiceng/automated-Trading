'use client';

import { useEffect, useState, ReactNode } from 'react';
import { useAuthStore } from '../store';

interface ClientOnlyProps {
  children: ReactNode;
  fallback?: ReactNode;
}

/**
 * ClientOnly component to prevent hydration errors
 * Author: System
 */
export default function ClientOnly({ children, fallback }: ClientOnlyProps) {
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
    // Rehydrate Zustand stores on client mount
    useAuthStore.persist.rehydrate();
  }, []);

  if (!hasMounted) {
    return fallback || null;
  }

  return <>{children}</>;
}