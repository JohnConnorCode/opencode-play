# Aury

[Play online](https://opencode-play.vercel.app/) or visit [Install and updates](https://opencode-play.vercel.app/grownups#offline) to set up offline play.

The 3D home and its games are in `next/`. The earlier games are still available from the same world. Keep both sets of files together when publishing.

Use Node 22. Check game logic with `node scripts/check.mjs`. Set `PLAYWRIGHT_MODULE` to an installed Playwright module for browser checks. Run `node scripts/next-release.mjs /path/to/empty-folder` from a clean checkout and serve the resulting folder with `node scripts/next-serve.mjs /path/to/empty-folder 4193`. Only publish the packaged folder.
