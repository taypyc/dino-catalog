import { listClades, listDinosaurs } from "@/lib/catalog-service";
import CatalogApp from "@/components/CatalogApp";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function HomePage() {
  const [{ dinosaurs, stats, storageMode }, { clades }] = await Promise.all([
    listDinosaurs(),
    listClades(),
  ]);

  return (
    <CatalogApp
      initialDinosaurs={dinosaurs}
      initialClades={clades}
      initialStats={stats}
      storageMode={storageMode}
    />
  );
}
