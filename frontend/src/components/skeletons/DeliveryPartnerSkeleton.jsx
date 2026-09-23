import React from 'react';
import SkeletonBase from './SkeletonBase';

export default function DeliveryPartnerSkeleton() {
  return (
    <div className="max-w-[1360px] mx-auto px-4 py-8 space-y-8 animate-fadeIn">
      {/* Shift Banner Skeleton */}
      <div className="bg-slate-900 text-white p-6 rounded-3xl flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <SkeletonBase className="w-14 h-14 rounded-2xl bg-slate-800" />
          <div className="space-y-2">
            <SkeletonBase className="h-6 w-44 bg-slate-800" />
            <SkeletonBase className="h-3.5 w-60 bg-slate-800" />
          </div>
        </div>
        <SkeletonBase className="h-10 w-36 rounded-xl bg-slate-800" />
      </div>

      {/* 4 Stat Cards Skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex justify-between items-center">
              <SkeletonBase className="h-4 w-24" />
              <SkeletonBase className="w-8 h-8 rounded-lg" />
            </div>
            <SkeletonBase className="h-8 w-20" />
            <SkeletonBase className="h-3 w-28" />
          </div>
        ))}
      </div>

      {/* TomTom Map Frame Skeleton */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden space-y-3">
        <div className="bg-slate-900 px-4 py-3 flex justify-between items-center">
          <SkeletonBase className="h-4 w-48 bg-slate-700" />
          <SkeletonBase className="h-4 w-24 bg-slate-700" />
        </div>
        <div className="p-4">
          <SkeletonBase className="h-64 w-full rounded-2xl" />
        </div>
      </div>

      {/* Delivery Task Cards Skeleton */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <SkeletonBase className="h-6 w-44" />
          <SkeletonBase className="h-4 w-20" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                <SkeletonBase className="h-5 w-32" />
                <SkeletonBase className="h-6 w-24 rounded-full" />
              </div>
              <div className="space-y-2">
                <SkeletonBase className="h-4 w-40" />
                <SkeletonBase className="h-3.5 w-full" />
                <SkeletonBase className="h-3.5 w-3/4" />
              </div>
              <div className="pt-2 flex justify-between gap-3">
                <SkeletonBase className="h-10 flex-1 rounded-xl" />
                <SkeletonBase className="h-10 flex-1 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
