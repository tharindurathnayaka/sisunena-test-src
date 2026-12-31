import { checkCatalog } from "./catalog-build.mjs";
import { reviewStatus } from "@sisunena/catalog";

console.log("Subject list review status:", reviewStatus);
for (const kind of ["resources", "listings"]) {
  try {
    await checkCatalog(kind);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
