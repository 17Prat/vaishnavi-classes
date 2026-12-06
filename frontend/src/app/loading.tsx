export default function Loading() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 p-6">
      <div className="h-9 w-9 rounded-full border-4 border-indigo-600 border-t-transparent animate-spin" />
      <p className="text-sm font-semibold text-slate-600 animate-pulse">
        Loading data...
      </p>
    </div>
  );
}
