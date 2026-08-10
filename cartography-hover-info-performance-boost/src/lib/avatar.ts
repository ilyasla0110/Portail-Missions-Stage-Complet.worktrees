/** URL avatar gratuite (Dicebear) à partir d'un nom / seed. */
export function defaultPhotoUrl(seed: string): string {
  return `https://api.dicebear.com/9.x/notionists/svg?seed=${encodeURIComponent(seed)}&backgroundColor=b6e3f4,c0aede,d1d4f9`;
}

/** Lit un fichier image et renvoie un data URL (max ~800 Ko). */
export function readImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Fichier image requis."));
      return;
    }
    if (file.size > 800_000) {
      reject(new Error("Image trop lourde (max 800 Ko)."));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Lecture de l'image impossible."));
    reader.readAsDataURL(file);
  });
}
