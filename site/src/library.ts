import { loadCatalog } from "@sisunena/catalog/loader";

// Only read approved records during static generation. The two interfaces share them.
declare const __CATALOG_ROOT__: string;
export const { records: resources } = await loadCatalog("resources", __CATALOG_ROOT__);
