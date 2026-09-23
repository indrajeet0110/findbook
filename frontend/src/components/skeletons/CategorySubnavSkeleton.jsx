import React from 'react';
import SkeletonBase from './SkeletonBase';

export default function CategorySubnavSkeleton() {
  return (
    <div className="bg-[#08343A] text-slate-200 text-xs border-b border-[#105963]/30 py-2.5 px-4 overflow-hidden">
      <div className="max-w-[1360px] mx-auto flex items-center gap-6 overflow-x-auto scrollbar-none">
        <SkeletonBase className="h-5 w-20 bg-teal-800/80 rounded" />
        <SkeletonBase className="h-4 w-16 bg-teal-800/80 rounded" />
        <SkeletonBase className="h-4 w-24 bg-teal-800/80 rounded" />
        <SkeletonBase className="h-4 w-20 bg-teal-800/80 rounded" />
        <SkeletonBase className="h-4 w-28 bg-teal-800/80 rounded" />
        <SkeletonBase className="h-4 w-16 bg-teal-800/80 rounded" />
        <SkeletonBase className="h-4 w-22 bg-teal-800/80 rounded" />
      </div>
    </div>
  );
}
