import { normalize as fold } from "@/lib/cv/parse-text";
import type { Embedder } from "./types";

/** Size of the `embedding` columns (migration 20261215000000). */
export const EMBEDDING_DIMENSION = 1024;

const STOP_WORDS = new Set(
  "a au aux avec ce ces dans de des du en et il la le les leur ma mon ne nos notre ou par pas pour qu que qui sa se ses son sur ta te tes ton tu un une vos votre vous d l j n s t y est sont etre avoir h f".split(
    " ",
  ),
);

function tokens(text: string): string[] {
  return (
    fold(text)
      .replace(/[^a-z0-9+#.]+/g, " ")
      .split(" ")
      .map((t) => t.replace(/^\.+|\.+$/g, ""))
      .filter((t) => t.length > 1 && !STOP_WORDS.has(t))
      // Crude French stemming: "logistiques" ~ "logistique", "commerciaux" ~ "commercial".
      .map((t) => t.replace(/(aux)$/, "al").replace(/(s|x)$/, ""))
  );
}

/** FNV-1a 32-bit hash. */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Local embedder (no external service): hashed bag of words and word pairs, L2-normalised. Texts sharing
 * vocabulary get a high cosine similarity, which is enough to test matching end to end
 * without a paid service. A real provider replaces it behind `Embedder` (EMBEDDINGS_PROVIDER).
 */
export function embedText(
  text: string,
  dimension = EMBEDDING_DIMENSION,
): number[] {
  const vector = new Array<number>(dimension).fill(0);
  const words = tokens(text);
  const features = [
    ...words,
    ...words.slice(1).map((w, i) => `${words[i]}_${w}`),
  ];
  for (const feature of features) {
    const h = hash(feature);
    vector[h % dimension]! += (h & 0x80000000) === 0 ? 1 : -1;
  }
  const norm = Math.hypot(...vector);
  return norm ? vector.map((v) => Number((v / norm).toFixed(6))) : vector;
}

export const localEmbedder: Embedder = {
  name: "local",
  dimension: EMBEDDING_DIMENSION,
  async embed(texts) {
    return texts.map((text) => embedText(text));
  },
};

export function cosine(a: number[], b: number[]): number {
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i]! * b[i]!;
  return dot;
}

/**
 * The embedder chosen by EMBEDDINGS_PROVIDER; only "local" exists until a provider is
 * approved ("demo" is kept as an old alias of "local").
 */
export function getEmbedder(
  provider = process.env.EMBEDDINGS_PROVIDER,
): Embedder {
  if (!provider || provider === "local" || provider === "demo")
    return localEmbedder;
  throw new Error(`Embeddings provider "${provider}" is not implemented yet.`);
}

/** pgvector text format: "[0.1,0.2,…]". */
export const toPgVector = (v: number[]) => `[${v.join(",")}]`;
