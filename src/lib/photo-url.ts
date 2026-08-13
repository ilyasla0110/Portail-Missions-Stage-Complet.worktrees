const MAX_DATA_URL_CHARS = 1_200_000; // ~900 Ko encodés
const ALLOWED_PREFIXES = [
  "data:image/jpeg;base64,",
  "data:image/jpg;base64,",
  "data:image/png;base64,",
  "data:image/webp;base64,",
  "data:image/gif;base64,",
] as const;

/** Valide une photo profil (data URL image ou URL https Dicebear / http(s)). */
export function validatePhotoUrl(
  photoUrl: string,
): { ok: true; value: string } | { ok: false; error: string } {
  const value = photoUrl.trim();
  if (!value) {
    return { ok: false, error: "Photo manquante." };
  }

  if (value.startsWith("data:")) {
    const lower = value.toLowerCase();
    const allowed = ALLOWED_PREFIXES.some((p) => lower.startsWith(p));
    if (!allowed) {
      return {
        ok: false,
        error: "Format d'image non accepté (JPEG, PNG, WebP ou GIF).",
      };
    }
    if (value.length > MAX_DATA_URL_CHARS) {
      return { ok: false, error: "Image trop lourde (max 800 Ko)." };
    }
    return { ok: true, value };
  }

  try {
    const u = new URL(value);
    if (u.protocol !== "https:" && u.protocol !== "http:") {
      return { ok: false, error: "URL de photo invalide." };
    }
    if (value.length > 2000) {
      return { ok: false, error: "URL de photo trop longue." };
    }
    return { ok: true, value };
  } catch {
    return { ok: false, error: "URL de photo invalide." };
  }
}
