import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable';
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return 'accepted';
    }
    return 'dismissed';
  };

  return {
    canPromptNative: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    install,
  };
}

export interface OnlineStatusState {
  isOnline: boolean;
  isChecking: boolean;
  retryNow: () => Promise<boolean>;
}

async function confirmSameOriginReachable(timeoutMs = 10000): Promise<boolean> {
  if (typeof window === 'undefined') return true;
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`/manifest.json?t=${Date.now()}`, {
      method: 'HEAD',
      cache: 'no-store',
      signal: controller.signal,
    });
    window.clearTimeout(timeoutId);
    return res.ok || res.type === 'opaque' || res.status < 500;
  } catch {
    window.clearTimeout(timeoutId);
    return false;
  }
}

export function useOnlineStatus(): OnlineStatusState {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isChecking, setIsChecking] = useState(false);

  const retryNow = async (): Promise<boolean> => {
    setIsChecking(true);
    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        const reachable = await confirmSameOriginReachable(10000);
        setIsOnline(reachable);
        return reachable;
      }
      setIsOnline(true);
      return true;
    } finally {
      setIsChecking(false);
    }
  };

  useEffect(() => {
    let active = true;
    let offlineDebounceTimer: number | null = null;

    const clearDebounce = () => {
      if (offlineDebounceTimer !== null) {
        window.clearTimeout(offlineDebounceTimer);
        offlineDebounceTimer = null;
      }
    };

    const handleOnline = () => {
      clearDebounce();
      if (active) setIsOnline(true);
    };

    const scheduleOfflineCheck = () => {
      clearDebounce();
      // Wait 3 full seconds of continuous navigator.onLine === false before confirming
      offlineDebounceTimer = window.setTimeout(async () => {
        if (!active) return;
        if (typeof navigator !== 'undefined' && navigator.onLine) {
          setIsOnline(true);
          return;
        }
        const reachable = await confirmSameOriginReachable(10000);
        if (!active) return;
        if (reachable || (typeof navigator !== 'undefined' && navigator.onLine)) {
          setIsOnline(true);
        } else {
          setIsOnline(false);
        }
      }, 3000);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', scheduleOfflineCheck);

    // If page initially loads while genuinely offline, apply the same 3s grace period
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      scheduleOfflineCheck();
    }

    return () => {
      active = false;
      clearDebounce();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', scheduleOfflineCheck);
    };
  }, []);

  return { isOnline, isChecking, retryNow };
}
