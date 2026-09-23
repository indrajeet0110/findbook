import React from 'react';
import SkeletonBase from './SkeletonBase';
import BookCardSkeleton from './BookCardSkeleton';

export default function BooksPageSkeleton({ layoutMode = 'grid', count = 8 }) {
  return (
    <div className="max-w-[1360px] mx-auto px-4 py-8 flex flex-col lg:flex-row gap-8">
      {/* Sidebar Skeleton (Hidden on mobile) */}
      <aside className="hidden lg:block w-72 shrink-0 space-y-6">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <SkeletonBase className="h-5 w-24" />
            <SkeletonBase className="h-4 w-12" />
          </div>

          {/* Book Type Chips Skeleton */}
          <div className="space-y-2">
            <SkeletonBase className="h-3 w-16" />
            <div className="grid grid-cols-3 gap-2">
              <SkeletonBase className="h-8 rounded-lg" />
              <SkeletonBase className="h-8 rounded-lg" />
              <SkeletonBase className="h-8 rounded-lg" />
            </div>
          </div>

          {/* Categories List Skeleton */}
          <div className="space-y-2 pt-3 border-t border-slate-100">
            <SkeletonBase className="h-3 w-20" />
            <div className="space-y-2">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="flex items-center justify-between py-1">
                  <SkeletonBase className="h-4 w-3/4" />
                  <SkeletonBase className="h-3 w-6" />
                </div>
              ))}
            </div>
          </div>

          {/* Price Range Slider Skeleton */}
          <div className="space-y-2 pt-3 border-t border-slate-100">
            <div className="flex justify-between items-center">
              <SkeletonBase className="h-3 w-20" />
              <SkeletonBase className="h-3 w-12" />
            </div>
            <SkeletonBase className="h-2 w-full rounded-full" />
          </div>
        </div>
      </aside>

      {/* Main Content Skeleton */}
      <div className="flex-1 min-w-0 space-y-6">
        {/* Top Filter & View Mode Toolbar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <SkeletonBase className="h-6 w-36" />
            <SkeletonBase className="h-3 w-48" />
          </div>
          <div className="flex items-center gap-3">
            <SkeletonBase className="h-9 w-40 rounded-xl" />
            <SkeletonBase className="h-9 w-20 rounded-xl" />
          </div>
        </div>

        {/* Cards Grid / List */}
        <div className={layoutMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4' : 'space-y-4'}>
          {[...Array(count)].map((_, i) => (
            <BookCardSkeleton key={i} layoutMode={layoutMode} />
          ))}
        </div>
      </div>
    </div>
  );
}
