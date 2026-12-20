/* Three.js r170 (modules ES, copie locale dans js/vendor/three/) exposé en global window.THREE
   pour garder le code existant (const T=THREE). Importé en tout premier par js/main.js.
   Copie locale plutôt qu'un CDN + importmap : marche hors ligne, et les navigateurs de télé
   (Tizen) n'ont souvent pas les importmaps. */
import * as NS from './three/three.module.min.js';
import { GLTFLoader } from './three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from './three/addons/utils/SkeletonUtils.js';
import { Font } from './three/addons/loaders/FontLoader.js';
import { TextGeometry } from './three/addons/geometries/TextGeometry.js';
import { EffectComposer } from './three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from './three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from './three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from './three/addons/shaders/FXAAShader.js';

const T = Object.assign({}, NS, { GLTFLoader, SkeletonUtils, Font, TextGeometry, EffectComposer, RenderPass, UnrealBloomPass, OutputPass, ShaderPass, FXAAShader });
/* r155+ : lumières physiques (plus de useLegacyLights). Les intensités héritées de r128 sont multipliées par LI = PI. */
T.LI = Math.PI;
window.THREE = T;
export default T;
