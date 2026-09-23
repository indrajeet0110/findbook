import React from 'react';
import SkeletonBase from './SkeletonBase';

export default function AdminDashboardSkeleton() {
  return (
    <div className="max-w-[1440px] mx-auto px-4 py-8 space-y-8 animate-fadeIn">
      {/* Top Banner Skeleton */}
      <div className="bg-[#08343A] text-white p-6 sm:p-8 rounded-3xl flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="space-y-2 text-center sm:text-left">
          <SkeletonBase className="h-7 w-56 bg-teal-800/80" />
          <SkeletonBase className="h-4 w-72 bg-teal-800/80" />
        </div>
        <div className="flex gap-3">
          <SkeletonBase className="h-10 w-28 rounded-xl bg-teal-800/80" />
          <SkeletonBase className="h-10 w-28 rounded-xl bg-teal-800/80" />
        </div>
      </div>

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex justify-between items-center">
              <SkeletonBase className="h-4 w-24" />
              <SkeletonBase className="w-9 h-9 rounded-xl" />
            </div>
            <SkeletonBase className="h-8 w-28" />
            <SkeletonBase className="h-3 w-36" />
          </div>
        ))}
      </div>

      {/* Navigation Tabs Skeleton */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-2 overflow-x-auto">
        {[...Array(6)].map((_, i) => (
          <SkeletonBase key={i} className="h-10 w-28 rounded-xl shrink-0" />
        ))}
      </div>

      {/* Main Table Container Skeleton */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
          <SkeletonBase className="h-6 w-44" />
          <div className="flex gap-3 w-full sm:w-auto">
            <SkeletonBase className="h-10 w-full sm:w-60 rounded-xl" />
            <SkeletonBase className="h-10 w-28 rounded-xl" />
          </div>
        </div>

        {/* Table Rows Skeleton */}
        <div className="space-y-3">
          <div className="grid grid-cols-5 gap-4 pb-3 border-b border-slate-100 px-3">
            <SkeletonBase className="h-4 w-20" />
            <SkeletonBase className="h-4 w-28" />
            <SkeletonBase className="h-4 w-24" />
            <SkeletonBase className="h-4 w-20" />
            <SkeletonBase className="h-4 w-16 justify-self-end" />
          </div>

          {[...Array(6)].map((_, i) => (
            <div key={i} className="grid grid-cols-5 gap-4 items-center p-3 rounded-xl bg-slate-50/60">
              <SkeletonBase className="h-4 w-24" />
              <SkeletonBase className="h-4 w-36" />
              <SkeletonBase className="h-4 w-20" />
              <SkeletonBase className="h-6 w-20 rounded-full" />
              <SkeletonBase className="h-8 w-20 rounded-lg justify-self-end" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
