import { getPosInitialDataAction } from "./actions";
import { PosApp } from "@/components/pos/PosApp";
import type { Product } from "@/lib/db/schema";

export default async function HomePage() {
  const initialData = await getPosInitialDataAction();

  return (
    <PosApp
      initialData={{
        ...initialData,
        products: initialData.products as Product[],
      }}
    />
  );
}
