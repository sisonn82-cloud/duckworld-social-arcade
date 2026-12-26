import duckPlayer from "@/assets/downloads/DuckPlayer-Windows.zip.asset.json";

/**
 * Duckdol packs offered in the shop.
 *
 * Real-money checkout stays disabled until the adult owner has configured an
 * approved provider and the server enforces verified parental authorization.
 * A client-side flag or a screenshot is never proof of payment or consent.
 */
export type DuckdolPack = { id: string; duckdol: number; priceLabel: string; highlight: boolean };

export const DUCKDOL_PACKS: readonly DuckdolPack[] = [
  { id: "pack-100", duckdol: 100, priceLabel: "R$ 4,90", highlight: false },
  { id: "pack-500", duckdol: 500, priceLabel: "R$ 19,90", highlight: true },
  { id: "pack-1200", duckdol: 1200, priceLabel: "R$ 39,90", highlight: false },
  { id: "pack-3000", duckdol: 3000, priceLabel: "R$ 89,90", highlight: false },
];

export const PAYMENTS_READY = false;

/** Download address of the Duck Player for Windows (a zip holding "Duck Player.exe"). */
export const CLIENT_DOWNLOAD_URL: string | null = duckPlayer.url;
export const CLIENT_DOWNLOAD_NAME = "DuckPlayer-Windows.zip";
export const CLIENT_DOWNLOAD_SIZE_MB = Math.round(duckPlayer.size / 1_000_000);
