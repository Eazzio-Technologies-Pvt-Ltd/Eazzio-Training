import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function ErrorState({ message = 'Could not load data.', onRetry }) {
  return (
    <div className="bg-white border border-red-200 rounded-xl p-6 text-center space-y-3">
      <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto">
        <AlertTriangle size={18} />
      </div>
      <p className="text-sm text-slate-700 m-0">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold border border-slate-300 bg-white cursor-pointer hover:border-emerald-400"
        >
          <RefreshCw size={13} /> Try Again
        </button>
      )}
    </div>
  );
}
