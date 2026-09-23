import React from 'react';
import SkeletonBase from './SkeletonBase';
import BookCardSkeleton from './BookCardSkeleton';

export default function HomePageSkeleton() {
  return (
    <div className="space-y-12 pb-16">
      {/* Hero Section Skeleton */}
      <section className="bg-gradient-to-b from-[#08343A] via-[#0B444C] to-[#08343A] text-white py-16 px-4">
        <div className="max-w-[1360px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left Column Content */}
          <div className="space-y-6">
            <SkeletonBase className="h-6 w-36 rounded-full bg-teal-800/60" />
            <div className="space-y-3">
              <SkeletonBase className="h-12 w-4/5 bg-teal-800/60" />
              <SkeletonBase className="h-12 w-3/5 bg-teal-800/60" />
            </div>
            <SkeletonBase className="h-5 w-2/3 bg-teal-800/60" />
            <div className="flex gap-4 pt-2">
              <SkeletonBase className="h-12 w-40 rounded-xl bg-teal-800/60" />
              <SkeletonBase className="h-12 w-40 rounded-xl bg-teal-800/60" />
            </div>
          </div>

          {/* Right Column Featured Card Skeleton */}
          <div className="flex justify-center">
            <div className="w-full max-w-md bg-white/10 backdrop-blur-md border border-white/20 rounded-3xl p-6 space-y-4">
              <SkeletonBase className="h-60 w-full rounded-2xl bg-white/20" />
              <div className="space-y-2">
                <SkeletonBase className="h-5 w-3/4 bg-white/20" />
                <SkeletonBase className="h-4 w-1/2 bg-white/20" />
              </div>
              <div className="flex justify-between items-center pt-2">
                <SkeletonBase className="h-7 w-24 bg-white/20" />
                <SkeletonBase className="h-10 w-28 rounded-xl bg-white/20" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Flash Deals Strip Skeleton */}
      <div className="max-w-[1360px] mx-auto px-4">
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <SkeletonBase className="w-12 h-12 rounded-2xl" />
            <div className="space-y-2">
              <SkeletonBase className="h-5 w-48" />
              <SkeletonBase className="h-3.5 w-64" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <SkeletonBase className="h-10 w-12 rounded-xl" />
            <SkeletonBase className="h-10 w-12 rounded-xl" />
            <SkeletonBase className="h-10 w-12 rounded-xl" />
          </div>
        </div>
      </div>

      {/* Trending Books Grid Skeleton */}
      <div className="max-w-[1360px] mx-auto px-4 space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <SkeletonBase className="h-7 w-48" />
            <SkeletonBase className="h-4 w-64" />
          </div>
          <SkeletonBase className="h-9 w-24 rounded-xl" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => (
            <BookCardSkeleton key={i} layoutMode="grid" />
          ))}
        </div>
      </div>
    </div>
  );
}
