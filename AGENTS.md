# Publishing Zork I 3D

For each new version committed and pushed to `main`, publish a matching GitHub Release in `guygregory/zork`. Push the source code and tested web build first. Include player-facing release notes and links to the full changelog and the tested build in the tagged source ZIP. Attach the smaller web bundle and its checksum if the upload service is available.

Follow the [release steps](README.md#releases). Update the dated entry in `CHANGELOG.md`, both package versions and the generated `docs` together. Verify the deployed version on https://zork.guygregory.com/ and use `npm run release`. Check the published tag, notes and assets. Keep existing releases and tags intact. Routine commits without a new game version do not need a new release.
