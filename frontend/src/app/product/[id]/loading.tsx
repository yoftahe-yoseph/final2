export default function ProductByIdLoading() {
  return (
    <div className="min-h-screen bg-harar-cream/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          <div className="card animate-pulse">
            <div className="w-full h-96 rounded-xl bg-harar-sand/40" />
            <div className="flex gap-3 mt-4">
              <div className="w-20 h-20 rounded-lg bg-harar-sand/40" />
              <div className="w-20 h-20 rounded-lg bg-harar-sand/40" />
              <div className="w-20 h-20 rounded-lg bg-harar-sand/40" />
            </div>
          </div>

          <div className="card animate-pulse">
            <div className="h-10 w-3/4 rounded bg-harar-sand/40 mb-4" />
            <div className="h-6 w-1/3 rounded bg-harar-sand/30 mb-6" />
            <div className="h-4 w-full rounded bg-harar-sand/30 mb-2" />
            <div className="h-4 w-11/12 rounded bg-harar-sand/30 mb-6" />
            <div className="h-20 w-full rounded-xl bg-harar-sand/30 mb-6" />
            <div className="h-12 w-full rounded-xl bg-harar-sand/40" />
          </div>
        </div>

        <div className="card animate-pulse">
          <div className="h-8 w-1/3 rounded bg-harar-sand/40 mb-4" />
          <div className="h-20 w-full rounded-xl bg-harar-sand/30 mb-3" />
          <div className="h-20 w-full rounded-xl bg-harar-sand/30" />
        </div>
      </div>
    </div>
  );
}
