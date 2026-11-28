import React from 'react'
import { Smartphone, CheckCircle2, X } from 'lucide-react'

export default function PwaInstallModal({ isOpen, onClose, onInstall, hasPrompt }) {
  if (!isOpen) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/70"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-paper border-2 border-rule-2 p-5 space-y-4 text-ink"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between pb-3 sport-hair-bottom">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-card bg-ink text-paper flex items-center justify-center shrink-0">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <h3 id="pwa-modal-title" className="font-display font-extrabold text-lg text-ink uppercase">
                Install LoLScout
              </h3>
              <p className="text-xs text-muted">Progressive Web App (PWA)</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1 rounded-card text-muted hover:text-ink cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {hasPrompt ? (
          <div className="space-y-3">
            <p className="text-xs text-ink-2 leading-relaxed">
              Install LoLScout directly on your home screen or desktop for offline access.
            </p>
            <button
              type="button"
              onClick={() => {
                onInstall()
                onClose()
              }}
              className="sport-btn-volt w-full py-2.5 px-4 text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Smartphone className="w-4 h-4" /> Install Now
            </button>
          </div>
        ) : (
          <div className="space-y-3 text-xs text-ink-2">
            <p className="leading-relaxed">
              Your browser requires manual installation from the browser menu:
            </p>

            <div className="p-3 rounded-card bg-paper-2 border border-rule space-y-2.5 text-xs">
              <div className="flex flex-col gap-0.5">
                <span className="font-semibold text-ink">Android / Chrome:</span>
                <span className="text-muted">Tap the menu (⋮) in the top right, then choose “Install app” or “Add to Home screen”.</span>
              </div>
              <div className="flex flex-col gap-0.5 pt-2 sport-hair-top">
                <span className="font-semibold text-ink">iOS / Safari:</span>
                <span className="text-muted">Tap the Share icon, then choose “Add to Home Screen”.</span>
              </div>
              <div className="flex flex-col gap-0.5 pt-2 sport-hair-top">
                <span className="font-semibold text-ink">Desktop (Chrome/Edge):</span>
                <span className="text-muted">Click the install icon on the right side of the address bar.</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="sport-btn-outline w-full py-2 px-4 text-sm cursor-pointer"
            >
              Got it
            </button>
          </div>
        )}

        <div className="pt-2.5 sport-hair-top flex items-center justify-between text-xs text-muted">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-success" /> Offline Ready
          </span>
          <span>Lightweight Client</span>
        </div>
      </div>
    </div>
  )
}
