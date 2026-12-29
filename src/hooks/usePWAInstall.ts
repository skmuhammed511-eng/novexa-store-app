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

interface NetworkInformationLike extends EventTarget {
  downlink?: number;
  effectiveType?: string;
  rtt?: number;
}

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    let active = true;
    let consecutiveFailures = 0;

    const verifyReachability = async (immediateCheck = false) => {
      if (!active) return;

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        consecutiveFailures = 2;
        setIsOnline(false);
        return;
      }

      const conn = (navigator as unknown as { connection?: NetworkInformationLike }).connection;
      if (conn && conn.downlink === 0 && conn.rtt === 0 && !immediateCheck) {
        consecutiveFailures += 1;
        if (consecutiveFailures >= 2) {
          setIsOnline(false);
          return;
        }
      }

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 4500);
      try {
        const res = await fetch(`${window.location.origin}/pwa-192x192.png?net=${Date.now()}`, {
          method: 'HEAD',
          cache: 'no-store',
          signal: controller.signal,
        });
        window.clearTimeout(timeoutId);
        if (!active) return;
        if (res.ok || res.type === 'opaque') {
          consecutiveFailures = 0;
          setIsOnline(true);
        }
      } catch {
        window.clearTimeout(timeoutId);
        if (!active) return;
        consecutiveFailures += 1;
        if (!navigator.onLine || immediateCheck || consecutiveFailures >= 2) {
          setIsOnline(false);
        }
      }
    };

    const handleOnline = () => {
      void verifyReachability(true);
    };

    const handleOffline = () => {
      consecutiveFailures = 2;
      setIsOnline(false);
    };

    const handleConnectionChange = () => {
      const conn = (navigator as unknown as { connection?: NetworkInformationLike }).connection;
      if (!navigator.onLine) {
        handleOffline();
        return;
      }
      if (conn && conn.downlink === 0) {
        void verifyReachability(true);
        return;
      }
      void verifyReachability(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    const conn = (navigator as unknown as { connection?: NetworkInformationLike }).connection;
    conn?.addEventListener?.('change', handleConnectionChange);

    // Poll faster while offline so app recovers automatically without any retry button
    const interval = window.setInterval(() => {
      if (!navigator.onLine) {
        handleOffline();
        return;
      }
      void verifyReachability(false);
    }, isOnline ? 15000 : 3000);

    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      conn?.removeEventListener?.('change', handleConnectionChange);
    };
  }, [isOnline]);

  return isOnline;
}
