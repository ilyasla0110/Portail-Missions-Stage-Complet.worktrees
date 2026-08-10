import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ms-bg px-6 text-center">
      <p className="text-8xl font-bold text-ms-blue-dark">404</p>
      <h1 className="mt-4 text-2xl font-semibold text-gray-900">Page introuvable</h1>
      <p className="mt-2 max-w-sm text-sm text-ms-muted">
        La page que vous recherchez n&apos;existe pas ou a été déplacée.
      </p>
      <Link
        href="/dashboard"
        className="mt-8 inline-flex items-center gap-2 rounded-lg bg-ms-blue-dark px-6 py-3 text-sm font-semibold text-white hover:bg-ms-blue-darker transition"
      >
        ← Retour au tableau de bord
      </Link>
    </div>
  );
}
