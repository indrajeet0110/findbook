import React from 'react';
import SkeletonBase from './SkeletonBase';

export default function OrderTrackingSkeleton() {
  return (
    <div className="max-w-[1100px] mx-auto px-4 py-8 space-y-6 animate-fadeIn">
      {/* Order Header Skeleton */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <SkeletonBase className="h-6 w-36" />
            <SkeletonBase className="h-6 w-28 rounded-full" />
          </div>
          <SkeletonBase className="h-4 w-52" />
        </div>
        <SkeletonBase className="h-9 w-32 rounded-xl" />
      </div>

      {/* TomTom Map Placeholder Skeleton */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden space-y-3">
        <div className="bg-slate-900 px-4 py-3 flex justify-between items-center">
          <SkeletonBase className="h-4 w-44 bg-slate-700" />
          <SkeletonBase className="h-4 w-24 bg-slate-700" />
        </div>
        <div className="p-4">
          <div className="h-72 w-full bg-slate-100 rounded-2xl flex items-center justify-center relative overflow-hidden">
            <SkeletonBase className="w-full h-full" />
            <div className="absolute flex flex-col items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-teal-700/80 animate-ping" />
              <SkeletonBase className="h-4 w-40 bg-white/70 backdrop-blur-md rounded-lg" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Timeline Stepper Skeleton */}
        <div className="lg:col-span-8 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <SkeletonBase className="h-6 w-40" />

          <div className="space-y-6 pl-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex gap-4">
                <SkeletonBase className="w-6 h-6 rounded-full shrink-0" />
                <div className="flex-1 space-y-1.5 pb-4">
                  <SkeletonBase className="h-4 w-48" />
                  <SkeletonBase className="h-3.5 w-72" />
                  <SkeletonBase className="h-3 w-28" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Delivery Partner & Destination Card Skeleton */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <SkeletonBase className="h-5 w-32" />
            <div className="flex items-center gap-3 pt-2">
              <SkeletonBase className="w-12 h-12 rounded-full" />
              <div className="space-y-1.5 flex-1">
                <SkeletonBase className="h-4 w-32" />
                <SkeletonBase className="h-3 w-24" />
              </div>
            </div>
            <SkeletonBase className="h-10 w-full rounded-xl" />
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-3">
            <SkeletonBase className="h-5 w-36" />
            <SkeletonBase className="h-4 w-full" />
            <SkeletonBase className="h-4 w-3/4" />
          </div>
        </div>
      </div>
    </div>
  );
}
