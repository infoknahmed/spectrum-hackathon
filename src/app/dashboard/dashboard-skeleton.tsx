export function DashboardSkeleton() {
  return (
    <div className="animate-pulse" aria-hidden="true">
      <div className="mb-6 px-1">
        <div className="h-2.5 w-28 rounded-full bg-white/[0.06]" />
        <div className="mt-3 h-8 w-64 max-w-full rounded-xl bg-white/[0.06]" />
        <div className="mt-2 h-3 w-80 max-w-full rounded-full bg-white/[0.04]" />
      </div>

      <div className="grid grid-cols-2 gap-3.5 md:grid-cols-12 md:gap-5">
        <div className="col-span-2 h-72 rounded-3xl bg-gradient-to-br from-orange-400/20 via-orange-600/10 to-red-600/10 md:col-span-8 md:h-[318px]" />
        <div className="col-span-2 h-72 rounded-3xl bg-zinc-900/70 md:col-span-4 md:h-[318px]" />
        <div className="col-span-2 h-96 rounded-3xl bg-zinc-900/70 md:col-span-8" />
        <div className="col-span-2 flex flex-col gap-3.5 md:col-span-4 md:gap-5">
          <div className="h-56 rounded-3xl bg-zinc-900/70" />
          <div className="h-24 rounded-3xl bg-zinc-900/70" />
        </div>
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="col-span-1 h-36 rounded-3xl bg-zinc-900/70 md:col-span-3" />
        ))}
      </div>
    </div>
  );
}
