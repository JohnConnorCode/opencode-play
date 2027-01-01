# Body Explorer reference atlas

The local GLB and its preview images adapt real adult reference anatomy for a children's learning activity. This is a composite educational atlas, not a patient scan or a clinical reference. Colors, lung registration, camera framing, organ highlighting, and movement are educational adaptations. Motion, particle routes, and timing are conceptual.

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International.

- Source: [BodyParts3D 4.0](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html), `isa_BP3D_4.0_obj_99.zip` and the English part membership tables.
- Current [BodyParts3D license](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html), updated February 27, 2025: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The old OBJ headers retain the prior license wording; the database's current license governs this distribution.
- Lung and bladder surfaces: [Human Reference Atlas 3D Reference Library](https://humanatlas.io/3d-reference-library), male Visible Human reference, v1.10, from [the united reference GLB](https://cdn.humanatlas.io/digital-objects/ref-organ/united-male/v1.10/assets/3d-vh-m-united.glb). HRA 3D reference objects are distributed under CC BY 4.0. Credit: Human Reference Atlas / HuBMAP, with the National Library of Medicine Visible Human Project as anatomical reference.

Adaptations: selected anatomical structures, normalized coordinates, simplified meshes, regenerated smooth normals, merged render batches, HRA lung and bladder surfaces registered to the BodyParts3D bronchial envelope, educational materials and animation. Source IDs and original anatomical names are retained on every GLB node.

The four original heart cavities retain their full source geometry in separate meshes: right atrium `FJ2424`, right ventricle `FJ2423`, left atrium `FJ2425`, and left ventricle `FJ2422`. The room controls highlight these real shapes in their original positions. Blue and coral distinguish the two sides for teaching; blood is always red. The drop journey illustrates the order of blood flow, including the trip through the lungs, rather than modeling valves or fluid dynamics. Explanations follow [NHLBI heart anatomy](https://www.nhlbi.nih.gov/health/heart/anatomy) and [blood flow](https://www.nhlbi.nih.gov/health/heart/blood-flow).

`body-lungs.js` creates an original magnified teaching model of alveoli and surrounding capillaries, separate from the reference GLB. A section of one sac is opened to reveal its interior; curved vessels and red blood cells illustrate the neighboring blood supply. Cyan dots represent oxygen, and gold dots represent carbon dioxide. Size, number, proportions, paths, motion, and colors serve readability rather than physical simulation. Oxygen entering blood and carbon dioxide entering the air sac are shown together. The lesson follows [NHLBI's respiratory system](https://www.nhlbi.nih.gov/health/lungs/respiratory-system) and [breathing and gas exchange](https://www.nhlbi.nih.gov/health/lungs/breathing-benefits). The geometry is original, not copied from the third-party illustrations linked on those pages. It adds no atlas download or runtime dependency. Reduced motion keeps the final gas destinations visible; an unavailable detail script leaves the body atlas and breathing experiment intact.

Rebuild the reference atlas with Python 3 + NumPy and the build-only MIT-licensed `meshoptimizer` npm package, version 1.3.0:

```sh
python3 scripts/build-body-atlas.py /path/to/downloads /tmp/body-atlas-build
node scripts/build-body-atlas.mjs /tmp/body-atlas-build /path/to/meshoptimizer/index.js
```

Downloads directory: `bodyparts.zip`, `isa-members.txt`, `part-members.txt`, `hra.glb`. The gzip download uses the browser’s native DecompressionStream. Browsers without it load the standard GLB. The source archives are not shipped to the browser. Three.js and its GLTFLoader are vendored under their existing MIT license. No new runtime package is required.

Preview PNGs are rendered from the same GLB by `scripts/render-body-previews.cjs`. They inherit the above source attribution and CC BY 4.0 terms. Science explanations link to NIH, NIDDK, NHLBI, NEI, NIAMS, NINDS, and NCI primary sources in the interface.

The home card `previews/home-body.png` is also rendered from this atlas. `scripts/render-home-previews.cjs` renders it and the other home illustrations at retina resolution. The Earth card reuses the existing local Earth textures; the other cards use original procedural geometry. Run the script against a local server with Playwright available through `PLAYWRIGHT_MODULE`. The home page links to the atlas credits from its grown-up menu.
