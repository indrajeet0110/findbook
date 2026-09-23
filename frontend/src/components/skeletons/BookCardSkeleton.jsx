import React from 'react';
import SkeletonBase from './SkeletonBase';

/**
 * Skeleton for individual book card (supports grid and list mode)
 */
export default function BookCardSkeleton({ layoutMode = 'grid' }) {
  if (layoutMode === 'list') {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 flex flex-col sm:flex-row items-center gap-6">
        <SkeletonBase className="w-full sm:w-48 h-36 rounded-xl shrink-0" />
        <div className="flex-1 w-full space-y-3">
          <div className="flex items-center justify-between gap-4">
            <SkeletonBase className="h-5 w-1/2" />
            <SkeletonBase className="h-5 w-16 rounded-full" />
          </div>
          <SkeletonBase className="h-3.5 w-1/3" />
          <div className="flex items-center gap-2">
            <SkeletonBase className="h-4 w-12 rounded" />
            <SkeletonBase className="h-3 w-16" />
          </div>
          <div className="flex items-baseline gap-2 pt-1">
            <SkeletonBase className="h-6 w-20" />
            <SkeletonBase className="h-4 w-14" />
          </div>
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <SkeletonBase className="h-4 w-14 rounded" />
            <SkeletonBase className="h-3 w-20" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col justify-between">
      {/* Book Cover Banner Skeleton */}
      <div className="p-6 bg-slate-100 min-h-[160px] flex flex-col justify-between relative">
        <div className="flex items-center justify-between gap-2">
          <SkeletonBase className="h-4 w-20 rounded" />
          <SkeletonBase className="h-4 w-12 rounded-full" />
        </div>
        <div className="space-y-2 my-auto">
          <SkeletonBase className="h-5 w-4/5" />
          <SkeletonBase className="h-4 w-1/2" />
        </div>
        <SkeletonBase className="h-3.5 w-16 self-end rounded-full" />
      </div>

      {/* Book Card Bottom Details Skeleton */}
      <div className="p-4 space-y-3">
        <SkeletonBase className="h-4 w-3/4" />
        <SkeletonBase className="h-3 w-1/2" />
        <div className="flex items-center gap-2">
          <SkeletonBase className="h-3.5 w-8 rounded" />
          <SkeletonBase className="h-3 w-12" />
        </div>
        <div className="flex items-baseline gap-2">
          <SkeletonBase className="h-5 w-16" />
          <SkeletonBase className="h-3.5 w-10" />
        </div>
        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <SkeletonBase className="h-4 w-12 rounded" />
          <SkeletonBase className="h-3 w-16" />
        </div>
      </div>
    </div>
  );
}
