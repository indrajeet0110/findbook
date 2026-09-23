import React from 'react';
import SkeletonBase from './SkeletonBase';

export default function SellBookPageSkeleton() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8 animate-fadeIn">
      {/* Header Banner Skeleton */}
      <div className="text-center space-y-3">
        <SkeletonBase className="h-8 w-64 mx-auto" />
        <SkeletonBase className="h-4 w-96 mx-auto" />
      </div>

      {/* Stepper Progress Bar Skeleton */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-around">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="flex items-center gap-2">
            <SkeletonBase className="w-8 h-8 rounded-full" />
            <SkeletonBase className="h-4 w-20 hidden sm:block" />
          </div>
        ))}
      </div>

      {/* Main Form Box Skeleton */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-6">
        <SkeletonBase className="h-6 w-48" />

        {/* Input fields */}
        <div className="space-y-4">
          <div className="space-y-2">
            <SkeletonBase className="h-4 w-28" />
            <SkeletonBase className="h-11 w-full rounded-xl" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <SkeletonBase className="h-4 w-32" />
              <SkeletonBase className="h-11 w-full rounded-xl" />
            </div>
            <div className="space-y-2">
              <SkeletonBase className="h-4 w-28" />
              <SkeletonBase className="h-11 w-full rounded-xl" />
            </div>
          </div>

          {/* Image Upload Dropzones */}
          <div className="space-y-2 pt-2">
            <SkeletonBase className="h-4 w-36" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <SkeletonBase className="h-40 rounded-2xl border-2 border-dashed border-slate-200" />
              <SkeletonBase className="h-40 rounded-2xl border-2 border-dashed border-slate-200" />
              <SkeletonBase className="h-40 rounded-2xl border-2 border-dashed border-slate-200" />
            </div>
          </div>
        </div>

        {/* Action Button Skeleton */}
        <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
          <SkeletonBase className="h-10 w-28 rounded-xl" />
          <SkeletonBase className="h-11 w-36 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
