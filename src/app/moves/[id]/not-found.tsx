import Link from "next/link";

export default function MoveNotFound() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
      <h1 className="text-xl font-semibold">Technique not found</h1>
      <p className="mt-2 text-sm text-slate-600">
        That technique is not in the library yet.
      </p>
      <Link
        href="/"
        className="mt-4 inline-flex rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
      >
        Browse all techniques
      </Link>
    </div>
  );
}
