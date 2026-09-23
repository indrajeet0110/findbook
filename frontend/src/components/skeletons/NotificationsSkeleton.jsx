import React from 'react';
import SkeletonBase from './SkeletonBase';

export default function NotificationsSkeleton() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6 animate-fadeIn">
      {/* Header Skeleton */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <SkeletonBase className="h-7 w-40" />
          <SkeletonBase className="h-4 w-60" />
        </div>
        <SkeletonBase className="h-8 w-24 rounded-xl" />
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        <SkeletonBase className="h-9 w-20 rounded-xl" />
        <SkeletonBase className="h-9 w-24 rounded-xl" />
        <SkeletonBase className="h-9 w-20 rounded-xl" />
      </div>

      {/* Notification items */}
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-start gap-4">
            <SkeletonBase className="w-10 h-10 rounded-full shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="flex justify-between items-center">
                <SkeletonBase className="h-4 w-48" />
                <SkeletonBase className="h-3 w-16" />
              </div>
              <SkeletonBase className="h-3.5 w-full" />
              <SkeletonBase className="h-3.5 w-2/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
