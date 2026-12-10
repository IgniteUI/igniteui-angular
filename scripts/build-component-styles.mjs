import { buildComponents } from "./sass.mjs";
import getArgs from "./get-args.mjs";

// --force ignores the style cache and compiles every entry.
const { force } = getArgs();

await buildComponents({ force: force === true });
