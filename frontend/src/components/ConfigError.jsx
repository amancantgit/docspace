import { AlertTriangle } from 'lucide-react';

export default function ConfigError({ message }) {
  return (
    <div className="grid min-h-screen place-items-center bg-slate-50 p-4">
      <div role="alert" className="max-w-lg rounded-2xl border border-red-200 bg-white p-8 shadow-lg">
        <AlertTriangle className="mb-3 text-red-500" size={32} />
        <h1 className="text-lg font-semibold text-slate-900">DocSpace is misconfigured</h1>
        <p className="mt-2 text-sm text-slate-600">{message}</p>
        <p className="mt-4 text-xs text-slate-400">This is a deployment configuration problem, not something you did wrong.</p>
      </div>
    </div>
  );
}
