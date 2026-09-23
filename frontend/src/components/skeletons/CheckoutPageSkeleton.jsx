import React from 'react';
import SkeletonBase from './SkeletonBase';

export default function CheckoutPageSkeleton() {
  return (
    <div className="max-w-[1360px] mx-auto px-4 py-8 space-y-8 animate-fadeIn">
      {/* Checkout Stepper Skeleton */}
      <div className="flex items-center justify-center gap-4 py-4">
        <SkeletonBase className="h-8 w-28 rounded-full" />
        <div className="w-12 h-[2px] bg-slate-200" />
        <SkeletonBase className="h-8 w-28 rounded-full" />
        <div className="w-12 h-[2px] bg-slate-200" />
        <SkeletonBase className="h-8 w-28 rounded-full" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Address Selection Skeleton */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <SkeletonBase className="h-6 w-48" />
              <SkeletonBase className="h-8 w-32 rounded-xl" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl border-2 border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <SkeletonBase className="h-4 w-24 rounded-full" />
                  <SkeletonBase className="w-5 h-5 rounded-full" />
                </div>
                <SkeletonBase className="h-5 w-32" />
                <SkeletonBase className="h-3.5 w-full" />
                <SkeletonBase className="h-3.5 w-4/5" />
                <SkeletonBase className="h-4 w-28" />
              </div>

              <div className="p-5 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <SkeletonBase className="h-4 w-20 rounded-full" />
                  <SkeletonBase className="w-5 h-5 rounded-full" />
                </div>
                <SkeletonBase className="h-5 w-36" />
                <SkeletonBase className="h-3.5 w-full" />
                <SkeletonBase className="h-3.5 w-3/4" />
                <SkeletonBase className="h-4 w-28" />
              </div>
            </div>
          </div>

          {/* Payment Method Skeleton */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <SkeletonBase className="h-6 w-40" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <SkeletonBase className="h-16 rounded-2xl" />
              <SkeletonBase className="h-16 rounded-2xl" />
              <SkeletonBase className="h-16 rounded-2xl" />
            </div>
          </div>
        </div>

        {/* Right Column: Order Summary Skeleton */}
        <div className="lg:col-span-4">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <SkeletonBase className="h-6 w-36 pb-2" />

            {/* Cart Items Thumbnails */}
            <div className="space-y-3 pb-4 border-b border-slate-100">
              {[...Array(2)].map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <SkeletonBase className="w-12 h-16 rounded-lg shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <SkeletonBase className="h-4 w-3/4" />
                    <SkeletonBase className="h-3 w-1/2" />
                    <SkeletonBase className="h-4 w-16" />
                  </div>
                </div>
              ))}
            </div>

            {/* Calculation rows */}
            <div className="space-y-3">
              <div className="flex justify-between">
                <SkeletonBase className="h-4 w-20" />
                <SkeletonBase className="h-4 w-16" />
              </div>
              <div className="flex justify-between">
                <SkeletonBase className="h-4 w-24" />
                <SkeletonBase className="h-4 w-12" />
              </div>
              <div className="flex justify-between pt-3 border-t border-slate-100">
                <SkeletonBase className="h-6 w-28" />
                <SkeletonBase className="h-6 w-20" />
              </div>
            </div>

            {/* Place Order CTA */}
            <SkeletonBase className="h-12 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
