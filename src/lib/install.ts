// Platform checks used by reminders. Installing Starstuff is left entirely to the browser's own
// Install app / Add to Home Screen (manifest, icons and service worker provide installability);
// the app does not intercept `beforeinstallprompt`, so the browser's native prompt stays available.

export function isStandalone(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function isIos(): boolean {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}
