// Shadows with a soft edge that is sharp where a thing touches the ground and wider the further the shadow falls from
// the thing that casts it, as under a real lamp or a hazy sun. LIGHT.md says the same in plain words.
//
// How. Each time three.js redraws the sun's shadow map, three small pictures are made from it: 1024, 512 and 256 dots
// across. Each dot holds the highest and the lowest thing the sun's map has in that square.
// A surface then:
//   1. looks round itself in the smallest picture for things above it, and takes how far above they are on average
//      (one reading tells it when there is nothing above it at all, which is most of the ground)
//   2. if they are close above, does three.js's usual sharp test against the shadow map
//   3. if they are far above, asks the dots round it "are you above me?" and blends their answers smoothly, in the
//      larger picture for a narrow edge and the smaller ones for a wide edge
//   4. in between, mixes the two.
// Nothing here is random, so the soft edge is smooth, not grainy.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

export const RANGE = 250; // from the near to the far side of the sun's shadow box, in world units: main.js sets the box to it
// spread: how wide the soft edge grows (to each side) for every unit between a surface and the thing shading it.
// 0.07 is a big soft lamp; the real sun on a clear day is 0.005 and would look hard.
export const SOFT = { spread: 0.07, plain: 2 }; // plain: the edge, in shadow map dots, when this is off: the same everywhere
const SIZE = 1024, LAST = 2; // the largest small picture, and how many times it is halved for the smallest
const SHEET = [SIZE * 1.5, SIZE], FROM = [[0, 0], [SIZE, 0], [SIZE, SIZE / 2]]; // all three sit on one sheet: where each starts
const NEAR = [SIZE * 1.25, SIZE / 2]; // and beside the smallest, a fourth: the highest thing in each of its dots and the eight round it
const f = (n) => n.toExponential(4), dots = (n) => f(n / SIZE), units = (n) => f(n / RANGE);


// The nine dots of a small picture round a place, and how much each counts: most in the middle, smoothly less outwards.
const NINE = (size, from) => `vec2 p = at * ${size} - 0.5, c = floor( p + 0.5 ), g = p - c; vec2 w[ 3 ];
			w[ 0 ] = 0.5 * ( 0.5 - g ) * ( 0.5 - g ); w[ 1 ] = 0.75 - g * g; w[ 2 ] = 0.5 * ( 0.5 + g ) * ( 0.5 + g );
			for ( int j = 0; j < 3; j ++ ) for ( int i = 0; i < 3; i ++ ) {
				vec2 d = texelFetch( sunSoft, ${from} + clamp( ivec2( c ) + ivec2( i - 1, j - 1 ), ivec2( 0 ), ivec2( ${size} - 1.0 ) ), 0 ).rg;
				float k = w[ i ].x * w[ j ].y;`;
const PARTS = `uniform highp sampler2D sunSoft;

		// How far below the things that shade it a place is, on average; 0 if nothing does. at: the place on the sun's
		// shadow map. z: its depth there, measured from level ground.
		float sunSoftUnder( vec2 at, float z ) {
			float sum = 0.0, n = 0.0;
			if ( z < texelFetch( sunSoft, ivec2( ${NEAR} ) + clamp( ivec2( floor( at * ${f(SIZE >> LAST)} ) ), ivec2( 0 ), ivec2( ${(SIZE >> LAST) - 1} ) ), 0 ).r ) return 0.0; // nothing round here is above it: most of the ground stops at this one reading
			${NINE(f(SIZE >> LAST), `ivec2( ${FROM[LAST]} )`)}
				k *= step( d.r, z ) + step( d.g, z ); sum += k * ( z - d.r ); n += k;
			}
			return n > 0.0 ? sum / n : 0.0;
		}

		// How lit a place is, from 0 to 1, by small picture l (0 is the largest).
		float sunSoftLit( int l, vec2 at, float z ) {
			float size = float( ${SIZE} >> l ), lit = 0.0;
			${NINE('size', `( l == 0 ? ivec2( ${FROM[0]} ) : l == 1 ? ivec2( ${FROM[1]} ) : ivec2( ${FROM[2]} ) )`)}
				lit += k * ( step( z, d.r ) + step( z, d.g ) );
			}
			return lit * 0.5;
		}

		`;
// What a surface does with them, in place of three.js's own five readings. `shadowRadius` below 1 means soft: main.js
// then sets it to how wide the edge grows, as a share of the shadow map, for each step of depth. 1 or more is
// three.js's own even edge, that many dots wide: the menus' lights and the lower detail levels. Every reading names
// its level of detail (textureLod, texelFetch), so the graphics card can truly skip the parts a surface does not need.
const tap = (i) => `textureLod( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( ${i}, 5, phi ) * radius, shadowCoord.z ), 0.0 )`;
const LOOK = `float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2, away = 0.0, soft = 1.0;
				vec2 radius = vec2( shadowRadius ) / shadowMapSize;
				if ( shadowRadius < 1.0 ) {
					float level = shadowCoord.z - dot( texelFetch( sunSoft, ivec2( ${SHEET[0] - 1}, ${SHEET[1] - 1} ), 0 ).rg, shadowCoord.xy );
					float under = sunSoftUnder( shadowCoord.xy, level - ${units(0.15)} ), wide = clamp( shadowRadius * under, 0.0, ${dots(1.5 * 2 ** LAST)} );
					away = smoothstep( ${dots(1)}, ${dots(2)}, wide );
					radius = vec2( clamp( wide, 0.8 / shadowMapSize.x, ${dots(1)} ) );
					if ( away > 0.0 ) {
						float l = clamp( log2( wide * ${f(SIZE / 1.5)} ), 0.0, ${LAST}.0 ), l0 = floor( min( l, ${LAST - 1}.0 ) );
						soft = mix( sunSoftLit( int( l0 ), shadowCoord.xy, level ), sunSoftLit( int( l0 ) + 1, shadowCoord.xy, level ), l - l0 );
					}
				}
				if ( away < 1.0 ) shadow = ( ${[0, 1, 2, 3, 4].map(tap).join(' +\n\t\t\t\t\t')} ) * 0.2;
				shadow = mix( shadow, soft, away );`;
let handle = null; // the sheet of small pictures, as the graphics card knows it
// Every material gets its own copy of this, and every copy leads to the one sheet.
class Shared extends THREE.ExternalTexture { get sourceTexture() { return handle; } set sourceTexture(v) { /* always the one above */ } }

// Puts the soft test into three.js's shadow code and hands every lit material the sheet. False if this three.js is not
// laid out as expected: shadows then stay as they were.
function install() {
  const C = THREE.ShaderChunk, old = C.shadowmap_pars_fragment; if (old.includes('sunSoft')) return true;
  const head = old.indexOf('float getShadow( sampler2DShadow shadowMap'), from = old.indexOf('vec2 texelSize = vec2( 1.0 ) / shadowMapSize;', head), end = ') * 0.2;', to = old.indexOf(end, from) + end.length;
  if (head < 0 || from < 0 || to < end.length || !old.slice(from, to).includes('vogelDiskSample( 4, 5, phi )')) return false;
  C.shadowmap_pars_fragment = `${old.slice(0, head)}${PARTS}${old.slice(head, from)}${LOOK}${old.slice(to)}`;
  const shared = new Shared();
  for (const k in THREE.ShaderLib) if (THREE.ShaderLib[k].uniforms?.directionalShadowMatrix) THREE.ShaderLib[k].uniforms.sunSoft = { value: shared };
  THREE.UniformsLib.lights.sunSoft = { value: shared };
  return true;
}

const VS = 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }';
// From the shadow map to the largest small picture: each dot takes a square of the map's dots and keeps the highest
// and the lowest. uLean: how much deeper level ground gets from one side of the map to the other. It is taken off, so
// that high and low are measured from level ground and not from the sun, which looks down at a slant.
const GATHER = `uniform highp sampler2D tDepth; uniform int uN; uniform vec2 uLean; uniform float uAcross;
  void main(){
    ivec2 from = ivec2(gl_FragCoord.xy) * uN; float high = 1e9, low = -1e9;
    for (int j = 0; j < uN; j++) for (int i = 0; i < uN; i++) {
      ivec2 p = from + ivec2(i, j); float l = texelFetch(tDepth, p, 0).x - dot(uLean, (vec2(p) + .5) / uAcross);
      high = min(high, l); low = max(low, l);
    }
    gl_FragColor = vec4(high, low, 0., 1.);
  }`;
// From one small picture to the next: half the size, each dot the highest and lowest of four.
const HALVE = `uniform highp sampler2D tIn;
  void main(){
    ivec2 p = ivec2(gl_FragCoord.xy) * 2; vec2 a = texelFetch(tIn, p, 0).rg, b = texelFetch(tIn, p + ivec2(1, 0), 0).rg, c = texelFetch(tIn, p + ivec2(0, 1), 0).rg, d = texelFetch(tIn, p + ivec2(1, 1), 0).rg;
    gl_FragColor = vec4(min(min(a.r, b.r), min(c.r, d.r)), max(max(a.g, b.g), max(c.g, d.g)), 0., 1.);
  }`;
// All three on to one sheet, so a surface needs only one more picture to read. The last dot carries the lean.
const JOIN = `uniform highp sampler2D t0, t1, t2; uniform vec2 uLean;
  void main(){
    ivec2 p = ivec2(gl_FragCoord.xy); vec2 v = vec2(0.);
    if (p.x < ${FROM[1][0]}) v = texelFetch(t0, p, 0).rg;
    else if (p.y < ${FROM[2][1]}) v = texelFetch(t1, p - ivec2(${FROM[1]}), 0).rg;
    else if (p.x < ${FROM[2][0] + SIZE / 4} && p.y < ${FROM[2][1] + SIZE / 4}) v = texelFetch(t2, p - ivec2(${FROM[2]}), 0).rg;
    else if (p.y < ${NEAR[1] + SIZE / 4}) { // the highest thing in a dot of the smallest picture and the eight round it
      ivec2 q = p - ivec2(${NEAR}); float high = 1e9;
      for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) high = min(high, texelFetch(t2, clamp(q + ivec2(i, j), ivec2(0), ivec2(${(SIZE >> LAST) - 1})), 0).r);
      v = vec2(high, 0.);
    }
    else if (p == ivec2(${SHEET[0] - 1}, ${SHEET[1] - 1})) v = uLean;
    gl_FragColor = vec4(v, 0., 1.);
  }`;

export class Soft {
  // Make it before anything is drawn. sun: the light whose shadows it softens.
  constructor(renderer, sun) {
    this.renderer = renderer; this.sun = sun; this.is = false; this.look = SOFT;
    this.able = renderer.capabilities.isWebGL2 !== false && renderer.extensions.has('EXT_color_buffer_float') && install();
    if (!this.able) return;
    const gl = renderer.getContext(), exact = { type: THREE.FloatType, format: THREE.RGFormat, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
    this.small = FROM.map((_, k) => new THREE.WebGLRenderTarget(SIZE >> k, SIZE >> k, exact)); this.sheet = new THREE.WebGLRenderTarget(SHEET[0], SHEET[1], exact);
    renderer.initRenderTarget(this.sheet); handle = renderer.properties.get(this.sheet.texture).__webglTexture;
    // The shadow map is set up to answer "is this in shadow?". Read through this, it gives its depths instead.
    this.raw = gl.createSampler();
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.NONE]]) gl.samplerParameteri(this.raw, k, v);
    const quad = (fragmentShader, uniforms) => new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: VS, fragmentShader, uniforms }));
    this.gather = quad(GATHER, { tDepth: { value: null }, uN: { value: 2 }, uLean: { value: new THREE.Vector2() }, uAcross: { value: 2048 } });
    this.halve = quad(HALVE, { tIn: { value: null } });
    this.join = quad(JOIN, { t0: { value: this.small[0].texture }, t1: { value: this.small[1].texture }, t2: { value: this.small[2].texture }, uLean: { value: new THREE.Vector2() } });
    // Right after three.js has drawn the sun's shadow map, and before anything is drawn with it.
    const maps = renderer.shadowMap, draw = maps.render;
    maps.render = (lights, scene, camera) => {
      const due = this.live && maps.enabled && (maps.autoUpdate || maps.needsUpdate) && lights.includes(sun);
      draw.call(maps, lights, scene, camera);
      if (due && sun.shadow.map) this.build();
    };
  }
  get on() { return this.is; }
  set on(v) { v = !!v && this.able; if (v !== this.is) { this.is = v; this.renderer.shadowMap.needsUpdate = true; } this.fit(this.sun.shadow.camera.right); }
  get live() { return this.is && this.sun.shadow.mapSize.x >= SIZE; } // a shadow map smaller than the largest small picture has nothing to add
  // Call when the sun's shadow box changes size. half: half its width.
  fit(half) { this.sun.shadow.radius = this.live ? (SOFT.spread * RANGE) / (2 * half) : SOFT.plain; }
  build() {
    const R = this.renderer, gl = R.getContext(), shadow = this.sun.shadow, across = shadow.map.width, was = [R.getRenderTarget(), R.getActiveCubeFace(), R.getActiveMipmapLevel()];
    // Level ground gets deeper across the map by this much for the map's whole width: from where the sun's map puts each place.
    const e = shadow.matrix.elements, det = e[0] * e[9] - e[8] * e[1], gx = (e[2] * e[9] - e[10] * e[1]) / det, gy = (e[10] * e[0] - e[2] * e[8]) / det;
    const u = this.gather.material.uniforms; u.tDepth.value = shadow.map.depthTexture; u.uN.value = Math.max(1, Math.round(across / SIZE)); u.uLean.value.set(gx, gy); u.uAcross.value = across;
    R.setRenderTarget(this.small[0]); for (let k = 0; k < 4; k++) gl.bindSampler(k, this.raw);
    this.gather.render(R); for (let k = 0; k < 4; k++) gl.bindSampler(k, null);
    for (let k = 1; k <= LAST; k++) { this.halve.material.uniforms.tIn.value = this.small[k - 1].texture; R.setRenderTarget(this.small[k]); this.halve.render(R); }
    this.join.material.uniforms.uLean.value.set(gx, gy); R.setRenderTarget(this.sheet); this.join.render(R);
    R.setRenderTarget(...was);
  }
}
