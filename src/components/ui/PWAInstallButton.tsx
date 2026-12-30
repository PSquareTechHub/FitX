import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'card' | 'inline';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'inline',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const label = isIOS ? 'Add to Home Screen' : 'Install App';

  if (!isInstallable && !isIOS && variant !== 'card') {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'card' ? (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#D81B73] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#B91562] whitespace-nowrap"
        >
          <Download className="h-4 w-4 shrink-0" />
          <span>{label}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
            variant === 'sidebar'
              ? 'w-full bg-[#FCE4EE] text-[#2E232D] hover:bg-[#F8BBD0]'
              : 'bg-[#FCE4EE] text-[#2E232D] hover:bg-[#F8BBD0]'
          }`}
        >
          <Download className="h-3.5 w-3.5 shrink-0 text-[#D81B73]" />
          <span>{label}</span>
        </button>
      )}

      <AnimatePresence>
        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowIOSGuide(false)}
              className="absolute inset-0 bg-[#2E232D]/35 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="relative z-10 w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4">
                <h3 className="font-display text-xl font-medium text-[#2E232D]">
                  Install HERFIT
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install guide"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#6E5B6B] hover:bg-[#FCE4EE]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {isIOS ? (
                <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#6E5B6B]">
                  <p>
                    1. Tap the{' '}
                    <span className="inline-flex items-center gap-1 font-semibold text-[#2E232D]">
                      <Share className="h-3.5 w-3.5" /> Share
                    </span>{' '}
                    button in Safari.
                  </p>
                  <p>
                    2. Scroll down and select{' '}
                    <strong className="text-[#2E232D]">Add to Home Screen</strong>.
                  </p>
                  <p>
                    3. Tap <strong className="text-[#2E232D]">Add</strong> to launch
                    HERFIT full-screen like an app.
                  </p>
                </div>
              ) : (
                <p className="mt-4 text-sm leading-relaxed text-[#6E5B6B]">
                  Open your browser menu (Chrome, Edge, or Safari) and choose{' '}
                  <strong className="text-[#2E232D]">Install app</strong> or{' '}
                  <strong className="text-[#2E232D]">Add to Home Screen</strong> to use
                  HERFIT offline in its own window.
                </p>
              )}
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full min-h-[44px] rounded-full bg-[#D81B73] py-2.5 text-sm font-medium text-white hover:bg-[#B91562] transition-colors"
              >
                Got it
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
