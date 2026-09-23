import React from 'react';

/**
 * Base shimmering skeleton block
 */
export default function SkeletonBase({ className = '', style = {}, rounded = 'rounded-xl' }) {
  return (
    <div
      className={`bg-slate-200/80 animate-shimmer ${rounded} ${className}`}
      style={style}
      aria-hidden="true"
    />
  );
}
