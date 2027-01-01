/* Use installed packages, or supply WORDS_BUILD_MODULES=/path/to/node_modules. */
const path = require('node:path');
const fs = require('node:fs');
const modules = process.env.WORDS_BUILD_MODULES;
const resolve = (packageName) =>
  require.resolve(packageName, {
    paths: modules ? [modules] : [path.resolve(__dirname, '..')],
  });
const esbuild = require(resolve('esbuild'));
const threeDirectory = path.resolve(path.dirname(resolve('three')), '..');
esbuild.buildSync({
  entryPoints: [path.resolve(__dirname, '../words-scene.source.js')],
  outfile: path.resolve(__dirname, '../words-scene.js'),
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020'],
  legalComments: 'eof',
  alias: { three: path.join(threeDirectory, 'build/three.module.js') },
  banner: {
    js: '/* Generated from words-scene.source.js. Three.js MIT license: words-scene.LICENSE.txt */',
  },
});
fs.copyFileSync(
  path.join(threeDirectory, 'LICENSE'),
  path.resolve(__dirname, '../words-scene.LICENSE.txt'),
);
console.log('Built the self-contained Word Rocket scene.');
