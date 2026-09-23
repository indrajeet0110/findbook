import React from 'react';
import SkeletonBase from './SkeletonBase';

export default function ProductDetailsSkeleton() {
  return (
    <div className="max-w-[1360px] mx-auto px-4 py-8 space-y-8 animate-fadeIn">
      {/* Breadcrumbs Skeleton */}
      <div className="flex items-center gap-2">
        <SkeletonBase className="h-4 w-16" />
        <span className="text-slate-300">&rsaquo;</span>
        <SkeletonBase className="h-4 w-20" />
        <span className="text-slate-300">&rsaquo;</span>
        <SkeletonBase className="h-4 w-40" />
      </div>

      {/* Main Product Card Grid */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        {/* Left Column: Image Gallery Skeleton */}
        <div className="lg:col-span-5 space-y-4">
          {/* Main Book Cover */}
          <div className="aspect-3/4 rounded-2xl bg-slate-100 p-8 flex items-center justify-center relative overflow-hidden border border-slate-100">
            <SkeletonBase className="w-full h-full rounded-xl" />
          </div>

          {/* 3 Thumbnails */}
          <div className="grid grid-cols-3 gap-3">
            <SkeletonBase className="h-24 rounded-xl border border-slate-200" />
            <SkeletonBase className="h-24 rounded-xl border border-slate-200" />
            <SkeletonBase className="h-24 rounded-xl border border-slate-200" />
          </div>
        </div>

        {/* Right Column: Book Details Skeleton */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            {/* Tags row */}
            <div className="flex items-center gap-3">
              <SkeletonBase className="h-6 w-20 rounded-full" />
              <SkeletonBase className="h-6 w-28 rounded-full" />
            </div>

            {/* Book Title & Author */}
            <div className="space-y-2">
              <SkeletonBase className="h-9 w-4/5" />
              <SkeletonBase className="h-5 w-2/5" />
            </div>

            {/* Ratings & Seller info */}
            <div className="flex items-center gap-4 py-2 border-y border-slate-100">
              <SkeletonBase className="h-5 w-28 rounded" />
              <div className="h-4 w-[1px] bg-slate-200" />
              <SkeletonBase className="h-5 w-32" />
            </div>

            {/* Price Box */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
              <div className="flex items-baseline gap-3">
                <SkeletonBase className="h-8 w-24" />
                <SkeletonBase className="h-5 w-16" />
                <SkeletonBase className="h-6 w-20 rounded-full" />
              </div>
              <SkeletonBase className="h-3.5 w-60" />
            </div>

            {/* Key Value Highlights */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
              <SkeletonBase className="h-14 rounded-xl" />
              <SkeletonBase className="h-14 rounded-xl" />
              <SkeletonBase className="h-14 rounded-xl" />
            </div>
          </div>

          {/* Action CTA Buttons */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <div className="flex flex-col sm:flex-row gap-4">
              <SkeletonBase className="h-12 flex-1 rounded-xl" />
              <SkeletonBase className="h-12 flex-1 rounded-xl" />
            </div>
            <SkeletonBase className="h-4 w-72 mx-auto" />
          </div>
        </div>
      </div>

      {/* Tabs & Description Details Skeleton */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 lg:p-8 space-y-6">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-3">
          <SkeletonBase className="h-8 w-32 rounded-lg" />
          <SkeletonBase className="h-8 w-32 rounded-lg" />
          <SkeletonBase className="h-8 w-32 rounded-lg" />
        </div>
        <div className="space-y-3 max-w-3xl">
          <SkeletonBase className="h-4 w-full" />
          <SkeletonBase className="h-4 w-11/12" />
          <SkeletonBase className="h-4 w-4/5" />
          <SkeletonBase className="h-4 w-3/4" />
        </div>
      </div>
    </div>
  );
}
