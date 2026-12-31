import { checkOutput, checkDirectory } from "./output.mjs";

await checkOutput("site/dist", "resources");
await checkDirectory();
