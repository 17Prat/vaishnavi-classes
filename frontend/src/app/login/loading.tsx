export default function LoginLoading() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-3 p-6">
      <div className="h-9 w-9 rounded-full border-4 border-indigo-600 border-t-transparent animate-spin" />
      <p className="text-sm font-semibold text-slate-600 animate-pulse">
        Opening Portal Login...
      </p>
    </div>
  );
}
