import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

/** Static export: no server needed for Phase 0. Phase 1 (forum) removes the `output` line. */
export default (phase) => {
  const base = { images: { unoptimized: true }, trailingSlash: true };
  if (phase !== PHASE_DEVELOPMENT_SERVER) return { ...base, output: "export" };
  // Dev only: the descriptive image names are published after a build, so map them to the sources.
  return {
    ...base,
    rewrites: async () => [{ source: "/:dir*/:name([a-z0-9-]+?)--:id.webp", destination: "/:dir*/:id.webp" }],
  };
};
