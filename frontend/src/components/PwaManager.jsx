import { useEffect, useState } from 'react';
import { Download, RefreshCw, Share, WifiOff, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';

function checkStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function checkIosSafari() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIos = /iPhone|iPad|iPod/i.test(ua);
  const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua);
  return isIos && isSafari;
}

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(checkStandalone);
  const [showIosGuide, setShowIosGuide] = useState(false);

  const isIos = checkIosSafari();

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowIosGuide(false);
    };

    const media = window.matchMedia('(display-mode: standalone)');
    const onDisplayChange = (e) => {
      if (e.matches) setIsInstalled(true);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    media.addEventListener?.('change', onDisplayChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
      media.removeEventListener?.('change', onDisplayChange);
    };
  }, []);

  const canInstall = !isInstalled && (Boolean(deferredPrompt) || isIos);

  async function triggerInstall() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
      return;
    }
    if (isIos) {
      setShowIosGuide(true);
    }
  }

  return {
    canInstall,
    triggerInstall,
    showIosGuide,
    closeIosGuide: () => setShowIosGuide(false),
  };
}

export function InstallAppButton({ className = '', onAfterClick }) {
  const { canInstall, triggerInstall, showIosGuide, closeIosGuide } = usePwaInstall();

  if (!canInstall) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          triggerInstall();
          onAfterClick?.();
        }}
        className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[#FF5C16]/50 bg-[#18181B] px-3.5 text-xs font-semibold text-white transition-colors hover:border-[#FF5C16] hover:bg-[#FF5C16] ${className}`}
        aria-label="Install RDS COMPUTER app"
      >
        <Download size={14} className="shrink-0" />
        <span>Install App</span>
      </button>

      {showIosGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0A0A0B]/80 p-4 backdrop-blur-sm sm:items-center"
          onClick={closeIosGuide}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm border border-white/15 bg-[#18181B] p-6 text-left shadow-studio"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#FF5C16]">
                  Install App
                </div>
                <h2 className="mt-1 font-display text-lg font-bold text-white">
                  Add RDS COMPUTER to Home Screen
                </h2>
              </div>
              <button
                type="button"
                onClick={closeIosGuide}
                className="p-1 text-[#B8BCC5] hover:text-white"
                aria-label="Close install instructions"
              >
                <X size={16} />
              </button>
            </div>
            <ol className="mt-4 space-y-2.5 text-sm text-[#B8BCC5]">
              <li className="flex items-center gap-2">
                <span className="font-mono text-xs text-[#FF5C16]">01</span>
                <span>
                  Tap the <Share size={14} className="mx-1 inline text-white" /> Share button in Safari.
                </span>
              </li>
              <li className="flex items-center gap-2">
                <span className="font-mono text-xs text-[#FF5C16]">02</span>
                <span>Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.</span>
              </li>
            </ol>
          </div>
        </div>
      )}
    </>
  );
}

export default function PwaStatusPrompts() {
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (registration) {
        setInterval(() => {
          registration.update().catch(() => {});
        }, 60 * 60 * 1000);
      }
    },
  });

  useEffect(() => {
    const goOffline = () => setIsOffline(true);
    const goOnline = () => setIsOffline(false);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  return (
    <>
      {isOffline && (
        <div
          role="status"
          className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-lg flex-wrap items-center justify-between gap-3 border border-[#FF5C16]/40 bg-[#18181B] px-4 py-3 shadow-studio sm:inset-x-auto sm:left-6"
        >
          <div className="flex items-center gap-3 text-xs text-white sm:text-sm">
            <WifiOff size={16} className="shrink-0 text-[#FF5C16]" />
            <span>You&apos;re offline. Please check your internet connection and try again.</span>
          </div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-full bg-[#FF5C16] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#ff6d2e]"
          >
            Retry
          </button>
        </div>
      )}

      {needRefresh && (
        <div
          role="dialog"
          aria-label="App update available"
          className="fixed right-4 bottom-4 z-50 flex max-w-sm items-center justify-between gap-3 border border-white/15 bg-[#18181B] px-4 py-3 shadow-studio"
        >
          <div className="text-xs text-[#B8BCC5]">
            <div className="font-semibold text-white">New version available</div>
            <div>Update to load the latest version.</div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => updateServiceWorker(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FF5C16] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#ff6d2e]"
            >
              <RefreshCw size={12} />
              <span>Update</span>
            </button>
            <button
              type="button"
              onClick={() => setNeedRefresh(false)}
              className="p-1 text-[#B8BCC5] hover:text-white"
              aria-label="Dismiss update notification"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
