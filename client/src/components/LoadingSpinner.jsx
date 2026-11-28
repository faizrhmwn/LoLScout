import React from 'react'

export default function LoadingSpinner({ message = 'Loading data...' }) {
  return (
    <div className="py-16 flex flex-col items-center justify-center gap-3" role="status">
      <div className="w-8 h-8 rounded-full border-2 border-rule border-t-ink animate-spin motion-reduce:animate-none" />
      <span className="text-xs text-muted font-medium">
        {message}
      </span>
    </div>
  )
}
