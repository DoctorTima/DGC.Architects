// Тон как у визуализаций: мягкие светлые места, тёплая стена остаётся тёплой.
import * as THREE from 'three';
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
  color *= toneMappingExposure; float p = max( color.r, max( color.g, color.b ) ); const float s = .46; if ( p < s ) return color; float d = 1. - s, np = 1. - d * d / ( p + d - s ); color *= np / p; float g = 1. - 1. / ( .22 * ( p - np ) + 1. ); return mix( color, vec3( np ), g ); }`);
