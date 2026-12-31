# S15 motion source

MIT, Khazix0616. Import from `s15/index.ts` in a TypeScript-aware browser bundler. Supply Three.js (tested with 0.186.1), a host element with explicit dimensions and your own text or licensed assets. Three.js and any supplied assets retain their own licenses.

Use `createBroadcast(host, options)` or `createIdentity(host, options)`. Call `seek(seconds)` for deterministic positioning, `update(options)` to change settings and `dispose()` when the host is removed. Use `forceFallback: true` in the identity options when a WebGL material is unavailable. The browser smoke check covered title and score changes in fallback mode. The release carries no original footage, reference media or fonts. The asset catalog and paired production locks remain at v1.0.0.
