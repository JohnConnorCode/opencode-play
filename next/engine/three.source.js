/* What the new build uses of three.js r188, one file for the whole app. Games import from three.js, the bundle next to this file. Bundled once, by hand:
   npm pack three@0.188.0, unpack to node_modules/three, then
   esbuild three.source.js --bundle --minify --format=esm --target=safari16,chrome110 --legal-comments=none --outfile=three.js
   Every name here is downloaded by every visitor: leave out what nobody uses. */
export {
  REVISION, Scene, Group, Object3D, Mesh, InstancedMesh, SkinnedMesh, Points, Line, LineSegments, Sprite,
  PerspectiveCamera, OrthographicCamera, WebGLRenderer, WebGLRenderTarget, PMREMGenerator,
  BufferGeometry, BufferAttribute, Float32BufferAttribute, Uint16BufferAttribute, InstancedBufferAttribute,
  BoxGeometry, PlaneGeometry, CircleGeometry, RingGeometry, SphereGeometry, CylinderGeometry, ConeGeometry, TorusGeometry, CapsuleGeometry, LatheGeometry, ExtrudeGeometry, ShapeGeometry, TubeGeometry, IcosahedronGeometry,
  Shape, Path, ShapePath, ShapeUtils, CatmullRomCurve3, QuadraticBezierCurve3, CubicBezierCurve3, LineCurve3,
  MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, MeshLambertMaterial, MeshDepthMaterial, ShaderMaterial, PointsMaterial, SpriteMaterial, LineBasicMaterial, ShadowMaterial,
  DirectionalLight, HemisphereLight, AmbientLight, PointLight, SpotLight, Fog, FogExp2,
  Texture, CanvasTexture, DataTexture, TextureLoader, Vector2, Vector3, Vector4, Matrix3, Matrix4, Quaternion, Euler, Color, Box3, Sphere, Plane, Ray, Raycaster, Frustum, MathUtils,
  FrontSide, BackSide, DoubleSide, AdditiveBlending, NormalBlending, MultiplyBlending, SRGBColorSpace, LinearSRGBColorSpace, NoColorSpace, NoToneMapping, ACESFilmicToneMapping, AgXToneMapping, NeutralToneMapping,
  PCFShadowMap, VSMShadowMap, RepeatWrapping, ClampToEdgeWrapping, MirroredRepeatWrapping, LinearFilter, LinearMipmapLinearFilter, NearestFilter, DynamicDrawUsage, StaticDrawUsage, HalfFloatType, UnsignedByteType, FloatType, RGBAFormat,
} from "three";
export { mergeGeometries, mergeVertices, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
