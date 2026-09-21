import React from 'react';
import { useApp } from '../context/AppContext';
import { CheckCircle2, AlertCircle } from 'lucide-react';

export default function ToastNotification() {
  const { toast } = useApp();

  if (!toast) return null;

  const isOrange = toast.type === 'orange';

  return (
    <div className="fixed bottom-6 right-6 z-50 animate-bounce-in transition-all">
      <div className={`flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl text-xs font-semibold text-white border ${
        isOrange
          ? 'bg-slate-900 border-[#F39800]/50 shadow-[#F39800]/20'
          : 'bg-[#08343A] border-[#105963] shadow-[#08343A]/30'
      }`}>
        {isOrange ? (
          <AlertCircle className="w-4 h-4 text-[#F39800] shrink-0" />
        ) : (
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
        )}
        <span dangerouslySetInnerHTML={{ __html: toast.message }} />
      </div>
    </div>
  );
}
