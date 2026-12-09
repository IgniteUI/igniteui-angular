import { buildComponents } from "./sass.mjs";
import getArgs from "./get-args.mjs";

// --force compiles every entry, also those whose files did not change since the last build.
const { force } = getArgs();

await buildComponents({ force: force === true });
