import React from 'react';
import SkeletonBase from './SkeletonBase';

export default function ProfilePageSkeleton() {
  return (
    <div className="max-w-[1200px] mx-auto px-4 py-8 space-y-8 animate-fadeIn">
      {/* Profile Header Skeleton */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center sm:items-start gap-6">
        <SkeletonBase className="w-24 h-24 rounded-full shrink-0" />
        <div className="flex-1 text-center sm:text-left space-y-3 w-full">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <SkeletonBase className="h-7 w-48 mx-auto sm:mx-0" />
              <SkeletonBase className="h-4 w-60 mx-auto sm:mx-0" />
            </div>
            <SkeletonBase className="h-9 w-28 rounded-xl mx-auto sm:mx-0" />
          </div>
          {/* Quick Metrics */}
          <div className="grid grid-cols-3 gap-4 pt-3 border-t border-slate-100 max-w-md">
            <div className="space-y-1">
              <SkeletonBase className="h-5 w-12" />
              <SkeletonBase className="h-3 w-16" />
            </div>
            <div className="space-y-1">
              <SkeletonBase className="h-5 w-12" />
              <SkeletonBase className="h-3 w-16" />
            </div>
            <div className="space-y-1">
              <SkeletonBase className="h-5 w-12" />
              <SkeletonBase className="h-3 w-16" />
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Skeleton */}
      <div className="flex items-center gap-3 overflow-x-auto pb-2">
        <SkeletonBase className="h-10 w-28 rounded-xl shrink-0" />
        <SkeletonBase className="h-10 w-28 rounded-xl shrink-0" />
        <SkeletonBase className="h-10 w-28 rounded-xl shrink-0" />
        <SkeletonBase className="h-10 w-36 rounded-xl shrink-0" />
      </div>

      {/* Content List Skeleton (e.g. Orders list) */}
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="space-y-1">
                <SkeletonBase className="h-4 w-32" />
                <SkeletonBase className="h-3 w-24" />
              </div>
              <SkeletonBase className="h-6 w-24 rounded-full" />
            </div>
            <div className="flex items-center gap-4">
              <SkeletonBase className="w-16 h-20 rounded-lg shrink-0" />
              <div className="flex-1 space-y-2">
                <SkeletonBase className="h-4 w-48" />
                <SkeletonBase className="h-3.5 w-32" />
                <SkeletonBase className="h-4 w-20" />
              </div>
              <SkeletonBase className="h-9 w-24 rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
