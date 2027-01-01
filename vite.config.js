import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  worker: { format: 'es' },
  // The lighting extractor and image tests can run alongside one another.
  // Their different transforms must never invalidate another tab's imports.
  plugins: [
    {
      name: 'isolate-test-cache',
      apply: 'serve',
      config(config) {
        const { server } = config
        if (server?.hmr === false && server.port && !config.cacheDir)
          return { cacheDir: 'node_modules/.vite-' + server.port }
      },
    },
  ],
  build: {
    target: 'es2022',
    rolldownOptions: {
      output: {
        // Keep graphics libraries cacheable across changes to the rooms.
        // The title screen needs none of these until the adventure starts.
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [
            {
              name: 'lighting',
              priority: 3,
              includeDependenciesRecursively: true,
              test: /\/(?:src\/(?:lighting|grain|hdr|refraction|reflections|library|detail|wayfinding|targeting|preflight|batch|dust|jewels)\.ts|src\/probes\.json|tools\/art\/sources\.json)$/,
            },
            // Share the models used by the inventory, close-ups and
            // scenery. Keep each group's entire dependency tree together,
            // then let the renderer import them in dependency order.
            {
              name: 'models',
              priority: 2,
              includeDependenciesRecursively: true,
              test: /\/src\/(?:props|carry|grip|wraiths|encounter)\.ts$/,
            },
            { name: 'three-core', priority: 4, test: /\/three\/build\/three\.core\.js$/ },
            { name: 'webgl', priority: 4, test: /\/three\/build\/three\.module\.js$/ },
            {
              name: 'geometry',
              priority: 4,
              test: /\/(?:meshoptimizer|three-mesh-bvh|three\/examples\/jsm)\//,
            },
          ],
        },
      },
    },
  },
})
