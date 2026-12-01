# Media test fixtures

Sample video entries for local QA of the Media section (D-57). **Not real content**: titles and
IDs are placeholders, and the players can't play them. Build with one set:

`MEDIA_FIXTURES=videos node node_modules/astro/astro.js build`

A build made from fixtures carries a `tt-media-fixtures` meta tag, and `scripts/deploy-pages.mjs`
refuses to deploy it. The `videos-invalid-*` sets must each fail the build.
