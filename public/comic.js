// The drawn looks. All have drawn surfaces and one shadow, and differ in how they shade and outline:
//   comic  flat colour, a hard shadow, halftone dots in the shade and black ink lines
//   cel    a 1980s television cartoon: lit paint, shadow paint, even brown-black lines and a little film grain
//   toon   a modern stylised game: soft bright light, blue shade, light on every edge and lines in a darker shade of the colour itself
// view.js loads this the first time a level is drawn. Three steps per frame: the room is drawn as flat colour plus
// a second picture that says which way each pixel faces, then both are turned into the finished page.
// Shadows and dots belong to the room, not to the screen, so nothing slides about while you walk.
const SUN = [-0.5, 0.8, 0.36]; // where the hard shadow comes from: up, left and in front
const UNLIT = ['glow', 'fire', 'lamp'], EVEN = [...UNLIT, 'glass', 'water', 'smoke', 'goods']; // EVEN: the builder does not darken these near the floor
const PLAIN = { glass: '#cfe6ee', fire: '#ffa53c', lamp: '#ffdc8c', smoke: '#d8d8d8' };

const VERTEX = `
  in vec3 litSoft, litLamp, litFrom;
  uniform mat4 shadowFrom;
  uniform vec3 paint;
  out vec3 vPaint, vAt, vSoft, vLamp, vFrom, vFace, vShadow; out vec2 vTile; flat out float vKind;
  #ifdef GOODS
    in vec2 part; in vec3 tint;
  #endif
  void main() {
    vec4 at = vec4( position, 1.0 ); vec3 face = normal; vPaint = color;
    #ifdef GOODS
      vPaint = mix( color, tint, part.x );
    #endif
    #if defined( GRADED ) && ! defined( TOON ) // the builder darkens walls towards the floor; flat colour has none of that
      vec3 a = abs( normal ); if ( a.y < max( a.x, a.z ) ) vPaint /= 0.6 + 0.4 * min( 1.0, max( 0.0, position.y ) / 1.3 );
    #endif
    vPaint = pow( max( vPaint, 0.0 ), vec3( 1.0 / 2.2 ) );
    vKind = fract( dot( vPaint * paint, vec3( 1.7, 2.9, 4.3 ) ) ); // tells neighbouring colours apart, so painted panels get a line between them
    #ifdef USE_INSTANCING
      at = instanceMatrix * at; face = mat3( instanceMatrix ) * face;
    #endif
    at = modelMatrix * at; vAt = at.xyz; vFace = mat3( modelMatrix ) * face; vTile = uv;
    vSoft = litSoft; vLamp = litLamp; vFrom = litFrom;
    vShadow = ( shadowFrom * vec4( at.xyz + normalize( vFace ) * 0.03, 1.0 ) ).xyz * 0.5 + 0.5;
    gl_Position = projectionMatrix * viewMatrix * at;
  }`;
const FRAGMENT = `
  in vec3 vPaint, vAt, vSoft, vLamp, vFrom, vFace, vShadow; in vec2 vTile; flat in float vKind;
  layout( location = 0 ) out vec4 outColour; layout( location = 1 ) out vec4 outFace;
  uniform sampler2D tile, shadow; uniform vec3 paint, sun; uniform float shadowSize, dotSize;
  // How far a dot of the halftone screen covers this pixel. Dots lie on the surface and double in size with distance, to stay a few pixels wide.
  float dots( vec3 n, float amount ) {
    vec2 p = abs( n.y ) > 0.7 ? vAt.xz : abs( n.x ) > abs( n.z ) ? vAt.zy : vAt.xy;
    float f = max( length( dFdx( p ) ), length( dFdy( p ) ) ) + 1e-6, cell = exp2( ceil( log2( f * dotSize ) ) );
    float r = 0.62 * sqrt( clamp( amount, 0.0, 1.0 ) ), soft = 0.8 * f / cell;
    return amount <= 0.01 ? 0.0 : 1.0 - smoothstep( r - soft, r + soft, length( fract( mat2( 0.7071, -0.7071, 0.7071, 0.7071 ) * p / cell ) - 0.5 ) );
  }
  float shadowed() {
    if ( shadowSize < 1.0 || any( lessThan( vShadow, vec3( 0.0 ) ) ) || any( greaterThan( vShadow, vec3( 1.0 ) ) ) ) return 0.0;
    float sum = 0.0; vec2 p = vShadow.xy * shadowSize - 0.5, f = fract( p ), at = ( floor( p ) + 0.5 ) / shadowSize;
    for ( int j = -1; j < 3; j ++ ) for ( int i = -1; i < 3; i ++ ) {
      vec2 w = vec2( i == -1 ? 1.0 - f.x : i == 2 ? f.x : 1.0, j == -1 ? 1.0 - f.y : j == 2 ? f.y : 1.0 );
      sum += w.x * w.y * step( texture( shadow, at + vec2( i, j ) / shadowSize ).r + 0.0004, vShadow.z );
    }
    #ifdef TOON
      return smoothstep( 0.1, 0.9, sum / 9.0 );
    #endif
    float edge = max( fwidth( sum / 9.0 ), 0.04 ); return smoothstep( 0.5 - edge, 0.5 + edge, sum / 9.0 );
  }
  void main() {
    vec3 n = normalize( vFace ) * ( gl_FrontFacing ? 1.0 : -1.0 ), c = vPaint * paint;
    #ifdef TILED
      #ifdef SIGN
        c = pow( texture( tile, vTile ).rgb, vec3( 1.0 / 2.2 ) );
      #else
        c *= texture( tile, vTile ).rgb;
      #endif
    #endif
    #ifndef UNLIT
      vec3 lamp = vLamp * max( dot( n, normalize( vFrom + vec3( 0.0, 1e-4, 0.0 ) ) ), 0.0 ), light = vSoft + lamp, hue = light / max( max( light.r, light.g ), max( light.b, 1e-3 ) );
      float level = dot( light, vec3( 0.3, 0.59, 0.11 ) ), turned = dot( n, sun );
    #if defined( CEL )
      // Three paints, mixed once each: lit, half lit and dark. A brushed edge between them, no dots.
      float shade = n.y < -0.5 ? 0.0 : max( smoothstep( 0.02, -0.02, turned ), shadowed() );
      c *= mix( vec3( 1.0 ), hue, 0.4 ) * ( n.y > 0.7 ? 1.0 : n.y < -0.5 ? 0.84 : turned > 0.42 ? 1.0 : 0.88 );
      c *= mix( vec3( 0.8, 0.77, 0.88 ), vec3( 1.0 ), smoothstep( 0.27, 0.33, level ) ) * mix( vec3( 0.72, 0.68, 0.84 ), vec3( 1.0 ), smoothstep( 0.1, 0.15, level ) );
      c *= mix( vec3( 1.0 ), vec3( 0.66, 0.62, 0.8 ), shade );
      c = mix( vec3( dot( c, vec3( 0.3, 0.59, 0.11 ) ) ), c, 1.22 ) * 1.22; c = mix( c, 1.0 - 0.2 * exp( ( 0.8 - c ) / 0.2 ), step( 0.8, c ) );
    #elif defined( TOON )
      // Soft light that turns blue in the shade, brighter towards the top, with a glow where a shape turns away from you.
      float shade = n.y < -0.5 ? 0.0 : max( smoothstep( 0.35, -0.25, turned ), shadowed() ), top = n.y > 0.7 ? 1.0 : mix( 0.86, 1.06, clamp( vAt.y / 2.2, 0.0, 1.0 ) );
      vec3 eye = normalize( cameraPosition - vAt );
      c *= mix( vec3( 1.0 ), hue, 0.45 ) * top * mix( vec3( 0.5, 0.5, 0.74 ), vec3( 1.1, 1.06, 1.0 ), smoothstep( 0.0, 0.62, level ) );
      c *= mix( vec3( 1.0 ), vec3( 0.64, 0.68, 0.9 ), shade );
      c += c * 0.45 * pow( 1.0 - clamp( dot( n, eye ), 0.0, 1.0 ), 3.0 ) * step( abs( n.y ), 0.7 );
      c = mix( vec3( dot( c, vec3( 0.3, 0.59, 0.11 ) ) ), c, 1.2 ) * 1.08; c = mix( c, 1.0 - 0.3 * exp( ( 0.7 - c ) / 0.3 ), step( 0.7, c ) ); // the brightest colours roll off, or they would turn neon
    #else
      // Three flat tones of lamp light. Dots carry one tone into the next, as in print.
      float dim = 1.0 - smoothstep( 0.24, 0.46, level ), dark = 1.0 - smoothstep( 0.07, 0.2, level );
      float shade = n.y < -0.5 ? 0.0 : max( smoothstep( 0.03, -0.03, turned ), shadowed() );
      c *= mix( vec3( 1.0 ), hue, 0.28 );
      c *= n.y > 0.7 ? 1.0 : n.y < -0.5 ? 0.86 : turned > 0.42 ? 0.97 : 0.9;
      c *= mix( 1.0, 0.8, dots( n, dim ) ) * mix( 1.0, 0.62, dots( n, dark ) ) * mix( 1.0, 0.86, step( 0.98, dim ) ) * mix( 1.0, 0.7, step( 0.98, dark ) );
      c *= mix( vec3( 1.0 ), vec3( 0.73, 0.745, 0.86 ), shade ) * ( 1.0 - 0.09 * shade * dots( n, 0.3 ) );
      c = mix( vec3( dot( c, vec3( 0.3, 0.59, 0.11 ) ) ), c, 1.16 ) * 1.12; // printer's colours
    #endif
    #endif
    outColour = vec4( c, 1.0 );
    outFace = vec4( n * 0.5 + 0.5, vKind );
  }`;
const PAGE = `
  in vec2 at; out vec4 outColour;
  uniform sampler2D colour, face, depth; uniform mat4 unproject; uniform mat3 turn; uniform vec2 px; uniform vec3 ink, fogColour, fog; uniform float ratio, flat_, scale; uniform int taps;
  vec3 place( vec2 p ) { vec4 v = unproject * vec4( p * 2.0 - 1.0, texture( depth, p ).r * 2.0 - 1.0, 1.0 ); return v.xyz / v.w; }
  void main() {
    vec4 c = texture( colour, at ), f = texture( face, at ); float d = texture( depth, at ).r;
    vec3 p = place( at ), n = normalize( turn * ( f.xyz * 2.0 - 1.0 ) );
    float away = flat_ > 0.5 ? 1.0 : max( -p.z, 0.05 ), dense = scale / away; // pixels per square here
    float wide = ratio * clamp( 0.6 + dense / 300.0, 0.8, 1.5 ), step_ = 0.012 + 1.4 / dense, line = 0.0;
    float creased = smoothstep( 9.0, 34.0, dense / ratio ), panel = 0.6 * smoothstep( 40.0, 130.0, dense / ratio ), bent = 0.0;
    for ( int i = 0; i < taps; i ++ ) {
      float a = float( i ) * 2.39996 + 0.4, r = wide * ( 0.8 + 0.8 * float( i ) / float( taps ) ), w = 1.0 - 0.45 * float( i ) / float( taps ); // a small spiral
      vec2 o = at + vec2( cos( a ), sin( a ) ) * r * px;
      vec4 g = texture( face, o ); float e = texture( depth, o ).r;
      if ( ( d == 1.0 ) != ( e == 1.0 ) ) { line += w; continue; }
      if ( d == 1.0 ) continue;
      vec3 q = place( o ) - p, m = normalize( turn * ( g.xyz * 2.0 - 1.0 ) );
      float gap = min( abs( dot( q, n ) ), abs( dot( q, m ) ) ); // off the plane of both: a real step, however steeply the floor runs away
      float s = smoothstep( step_, step_ * 2.0, gap );
      #ifdef TOON
        bent += w * ( 1.0 - s ) * smoothstep( 0.9, 0.4, dot( n, m ) ) * ( dot( q, n ) < 0.0 ? 1.0 : -1.0 ); // an edge that sticks out, or a corner that goes in
      #else
      s = max( s, 0.8 * creased * smoothstep( 0.42, 0.2, dot( n, m ) ) );
      float other = abs( f.a - g.a ); s = max( s, panel * step( 0.014, min( other, 1.0 - other ) ) );
      #endif
      line += w * s;
    }
    line = clamp( line / float( taps ) * 3.0, 0.0, 1.0 ) * mix( 0.55, 1.0, smoothstep( 5.0, 30.0, dense / ratio ) );
    float mist = fog.z > 0.0 && d < 1.0 ? floor( smoothstep( fog.x, fog.y, away ) * 5.0 + 0.5 ) / 5.0 : 0.0;
    float a = max( c.a, line );
    #if defined( MAINSTREET )
      float grain = fract( sin( dot( floor( gl_FragCoord.xy / ratio ), vec2( 12.99, 78.23 ) ) ) * 43758.5 ) - 0.5;
      vec3 drawn = mix( c.rgb * vec3( 1.05, 0.98, 0.86 ), ink, line ) + grain * 0.06;
    #elif defined( CEL )
      vec3 drawn = mix( c.rgb * vec3( 1.02, 0.99, 0.94 ), ink, line ) + ( fract( sin( dot( floor( gl_FragCoord.xy / ratio ), vec2( 12.99, 78.23 ) ) ) * 43758.5 ) - 0.5 ) * 0.035;
    #elif defined( TOON )
      bent *= creased / float( taps ) * 2.2;
      vec3 drawn = mix( c.rgb * ( 1.0 + clamp( bent, -0.3, 0.5 ) ) + 0.05 * clamp( bent, 0.0, 1.0 ), c.rgb * c.rgb * vec3( 0.42, 0.36, 0.46 ), line * 0.7 );
    #else
      vec3 drawn = mix( c.rgb * vec3( 1.0, 0.99, 0.965 ), ink, line );
    #endif
    outColour = vec4( mix( drawn, fogColour, mist ) * a, a );
  }`;
// Smooths stair-stepped lines: a pixel on a hard edge is mixed with its neighbours along the edge.
const SMOOTH = `
  in vec2 at; out vec4 outColour; uniform sampler2D page, depth; uniform vec2 px; uniform bool linear;
  float grey( vec2 o ) { return dot( texture( page, at + o * px ).rgb, vec3( 0.3, 0.59, 0.11 ) ); }
  void main() {
    gl_FragDepth = texture( depth, at ).r;
    float a = grey( vec2( -1, -1 ) ), b = grey( vec2( 1, -1 ) ), c = grey( vec2( -1, 1 ) ), e = grey( vec2( 1, 1 ) ), m = grey( vec2( 0 ) );
    float lo = min( m, min( min( a, b ), min( c, e ) ) ), hi = max( m, max( max( a, b ), max( c, e ) ) );
    outColour = texture( page, at ); if ( hi - lo >= 0.09 ) {
    vec2 dir = vec2( ( c + e ) - ( a + b ), ( a + c ) - ( b + e ) ); dir /= min( abs( dir.x ), abs( dir.y ) ) + max( ( a + b + c + e ) * 0.03, 0.008 ); dir = clamp( dir, -6.0, 6.0 ) * px;
    vec4 near = 0.5 * ( texture( page, at - dir / 6.0 ) + texture( page, at + dir / 6.0 ) ), wide = near * 0.5 + 0.25 * ( texture( page, at - dir * 0.5 ) + texture( page, at + dir * 0.5 ) );
    float l = dot( wide.rgb, vec3( 0.3, 0.59, 0.11 ) ); outColour = l < lo || l > hi ? near : wide; }
    if ( linear ) outColour.rgb = pow( max( outColour.rgb, 0.0 ), vec3( 2.2 ) ); // for the press
  }`;

// Noir: prints the finished picture again in black, white, crimson and at most one more ink, as the town's overlay does.
// `balance` is one over the level's average lamp light. It takes the colour of the lamps out, so torches do not turn a wall crimson.
const PRESS = `
  in vec2 at; out vec4 outColour;
  uniform sampler2D page, depth; uniform vec2 px; uniform vec3 balance, crimson, accent; uniform float ratio, range, near, pixel, red; uniform int mode; uniform bool dots, grain;
  vec3 seen( vec2 p ) { return pow( max( texture( page, p ).rgb * balance, 0.0 ), vec3( 1.0 / 2.2 ) ); } // not cut off at 1: a red lamp up close is bright, not dark
  float grey( vec3 c ) { return dot( c, vec3( 0.299, 0.587, 0.114 ) ); }
  void main() {
    gl_FragDepth = texture( depth, at ).r;
    vec2 x = vec2( px.x * ratio, 0.0 ), y = vec2( 0.0, px.y * ratio ), o = clamp( at, x + y, 1.0 - x - y ); // the frame's own edge is not a line
    float d = texture( depth, o ).r, l = texture( depth, o - x ).r, r = texture( depth, o + x ).r, u = texture( depth, o + y ).r, b = texture( depth, o - y ).r;
    // Depth runs straight across a flat face, so what is left is a bend. Over the width of a pixel it is how sharply the surface turns, near or far.
    float away = range > 0.0 ? 1.0 / range : max( 1.0 - min( d, min( min( l, r ), min( u, b ) ) ), 1e-5 ), bend = ( abs( l + r - 2.0 * d ) + abs( u + b - 2.0 * d ) ) / away;
    float dense = range > 0.0 ? 1.0 / pixel : away / ( near * pixel ); // pixels per square here: far off, corners would run together
    float line = max( smoothstep( 9.0, 20.0, bend / pixel ), smoothstep( 10.0, 30.0, dense ) * smoothstep( 0.8, 1.5, bend / pixel ) );
    float around = max( max( grey( seen( at - 3.0 * x ) ), grey( seen( at + 3.0 * x ) ) ), max( grey( seen( at - 3.0 * y ) ), grey( seen( at + 3.0 * y ) ) ) ); // a line in the dark is white
    vec3 c = seen( at );
    float tone = grey( c ), top = max( c.r, max( c.g, c.b ) ), low = min( c.r, min( c.g, c.b ) );
    if ( dots ) { vec2 p = gl_FragCoord.xy * 1.0472 / ratio; tone += ( cos( p.x + p.y ) + cos( p.x - p.y ) ) * 0.075; }
    if ( grain ) tone += ( fract( sin( dot( floor( gl_FragCoord.xy / ratio ), vec2( 12.99, 78.23 ) ) ) * 43758.5 ) - 0.5 ) * 0.24;
    vec3 ink = vec3( step( 0.455, tone ) );
    if ( mode == 2 ) ink = tone < 0.31 ? vec3( 0.0 ) : tone < 0.61 ? accent : vec3( 1.0 );
    if ( mode == 3 && ( ( c.b - c.r > 0.19 && c.g > 0.3 ) || ( c.r - c.b > 0.38 && c.g > 0.52 ) ) ) ink = accent;
    if ( c.r == top && top > 0.34 && top - low > red * top && abs( c.g - c.b ) < 0.2 * ( top - low ) ) ink = crimson; // true red: brown wood and brick have more green than blue
    outColour = vec4( line > 0.55 ? vec3( step( around, 0.3 ) ) : ink, 1.0 ) * step( 0.5, texture( page, at ).a );
  }`;

const EXPOSE = 0.35; // how bright noir prints a realistic level
const INK = { mainstreet: '#2e1d19', comic: '#071422', cel: '#1c0f16', toon: '#000000' };

export default function comic(world) {
  const { THREE, renderer, scene } = world, books = {}; // each style's own list of tiles and colours
  let style;
  const load = async name => { books[name] ||= await fetch(`${name}/${name}.json`).then(r => { if (!r.ok) throw new Error(`${name}/${name}.json is missing`); return r.json(); }); };
  const loader = new THREE.TextureLoader(), made = new Map(), coming = new Map(), drawn = new Map(), rgb = hex => new THREE.Vector3(...new THREE.Color(hex).convertLinearToSRGB().toArray());
  const sun = new THREE.Vector3(...SUN).normalize(), shared = { shadow: { value: null }, shadowFrom: { value: new THREE.Matrix4() }, shadowSize: { value: 0 }, dotSize: { value: 5 }, sun: { value: sun } };
  const picture = name => {
    if (!drawn.has(name)) {
      let t;
      coming.set(name, new Promise(done => { t = loader.load(`${name}.jpg`, () => done(), undefined, () => done(name)); })); // a name means it failed
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      drawn.set(name, t);
    }
    return drawn.get(name);
  };
  // A surface by the name the rest of the code uses. The style's list says which drawing and colour stand in for it.
  function material(name, sign) {
    const id = `${style} ${name}`, { tiles, surfaces } = books[style];
    if (made.has(id)) return made.get(id);
    const [tile, colour] = surfaces[name] || [null, PLAIN[name] || '#ffffff'], paint = rgb(colour || '#ffffff');
    if (tile && colour) paint.divide(rgb(tiles[tile][1])); // the drawing's own colour is taken out first
    const m = new THREE.ShaderMaterial({ name, glslVersion: THREE.GLSL3, vertexColors: true, side: THREE.DoubleSide, vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { ...shared, tile: { value: sign || tile && picture(`${style}/${tile}`) }, paint: { value: paint } } });
    for (const [key, on] of [['SIGN', sign], ['TILED', tile || sign], ['UNLIT', sign || UNLIT.includes(name)], ['GRADED', !sign && !EVEN.includes(name)], ['GOODS', name === 'goods'], [style.toUpperCase(), true]]) if (on) m.defines[key] = '';
    made.set(id, m);
    return m;
  }
  // Waits for every drawing, also those an earlier level asked for. Failed ones are forgotten, so the next level fetches them again.
  async function ready() {
    const lost = (await Promise.all(coming.values())).filter(Boolean);
    for (const name of lost) { for (const [k, m] of made) if (m.uniforms.tile.value === drawn.get(name)) made.delete(k); drawn.delete(name); coming.delete(name); }
    if (lost.length) throw new Error(`${lost[0]}.jpg is missing`);
  }

  const target = (options) => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, ...options });
  const room = target({ count: 2, samples: 4, depthBuffer: true, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) }), page = target({});
  room.textures[1].minFilter = room.textures[1].magFilter = THREE.NearestFilter;
  const cast = target({ depthBuffer: true, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) });
  const px = { value: new THREE.Vector2() }, flat = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: 'out vec2 at; void main() { at = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }' });
  const paper = { colour: { value: room.textures[0] }, face: { value: room.textures[1] }, depth: { value: room.depthTexture }, unproject: { value: new THREE.Matrix4() }, turn: { value: new THREE.Matrix3() }, px, ink: { value: rgb('#071422') }, fogColour: { value: rgb('#0c0d10') }, fog: { value: new THREE.Vector3() }, ratio: { value: 1 }, flat_: { value: 0 }, scale: { value: 1 }, taps: { value: 12 } }, finishes = Object.fromEntries(Object.keys(INK).map(k => [k, Object.assign(flat(PAGE, { ...paper, ink: { value: rgb(INK[k]) } }), { defines: { [k.toUpperCase()]: '' } })]));
  const smooth = Object.assign(flat(SMOOTH, { page: { value: page.texture }, depth: { value: room.depthTexture }, px, linear: { value: false } }), { depthTest: true, depthFunc: THREE.AlwaysDepth, depthWrite: true }), sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), smooth), desk = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), size = new THREE.Vector2();
  sheet.frustumCulled = false; desk.add(sheet);
  const original = renderer.render, straight = original.bind(renderer), blocker = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }), lamp = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 200);
  const proof = target({ type: THREE.HalfFloatType, depthBuffer: true, depthTexture: new THREE.DepthTexture(1, 1) }), press = Object.assign(flat(PRESS, { page: { value: proof.texture }, depth: { value: proof.depthTexture }, px, balance: { value: new THREE.Vector3(1, 1, 1) }, crimson: { value: new THREE.Vector3() }, accent: { value: new THREE.Vector3() }, ratio: { value: 1 }, range: { value: 0 }, near: { value: 1 }, pixel: { value: 1 }, red: { value: 0.3 }, mode: { value: 1 }, dots: { value: true }, grain: { value: false } }), { depthTest: true, depthFunc: THREE.AlwaysDepth, depthWrite: true });
  let level, around, noir = false;

  // What stands on the floor throws the shadow, not the ceiling. Drawn once from above, or around whoever is walking.
  function shadows(x, z, reach) {
    around = { x, z, reach };
    lamp.left = lamp.bottom = -reach; lamp.right = lamp.top = reach;
    lamp.position.set(x, 0, z).addScaledVector(sun, 90); lamp.lookAt(x, 0, z); lamp.updateProjectionMatrix(); lamp.updateMatrixWorld();
    const hidden = [], hide = o => { if (o.visible) { o.visible = false; hidden.push(o); } }, { background, fog } = scene, was = renderer.getRenderTarget();
    for (const g of level.group.children) if (!['base', 'deck'].includes(g.name)) hide(g); else g.children.forEach(o => { if (o.isLOD) hide(o); });
    scene.overrideMaterial = blocker; scene.background = null; shared.shadow.value = null;
    renderer.setRenderTarget(cast); renderer.clear(); straight(scene, lamp); renderer.setRenderTarget(was);
    scene.overrideMaterial = null; Object.assign(scene, { background, fog }); hidden.forEach(o => { o.visible = true; });
    shared.shadow.value = cast.depthTexture; shared.shadowFrom.value.multiplyMatrices(lamp.projectionMatrix, lamp.matrixWorldInverse);
  }

  function render(camera, out) {
    const u = paper, low = level.quality === 'low', near = camera.isPerspectiveCamera && camera.position.y < 3 + level.deck, whole = Math.max(level.width, level.height) * 0.75 + 2;
    if (shared.shadowSize.value) { // sharp around the walker; the whole level from above
      const [x, z, reach] = near && whole > 18 ? [camera.position.x, camera.position.z, 18] : [level.width / 2, level.height / 2, whole];
      if (!around || around.reach !== reach || Math.hypot(around.x - x, around.z - z) > 5) shadows(x, z, reach);
    }
    renderer.getDrawingBufferSize(size);
    if (room.width !== size.x || room.height !== size.y) { room.setSize(size.x, size.y); page.setSize(size.x, size.y); }
    const ratio = Math.max(1, size.y / 1080); // lines keep their weight on dense screens
    camera.updateMatrixWorld();
    px.value.set(1 / size.x, 1 / size.y); shared.dotSize.value = 4 * ratio;
    u.ratio.value = ratio; u.flat_.value = camera.isOrthographicCamera ? 1 : 0; u.scale.value = camera.projectionMatrix.elements[5] * size.y / 2; u.taps.value = low ? 6 : 12;
    u.unproject.value.copy(camera.projectionMatrixInverse); u.turn.value.setFromMatrix4(camera.matrixWorldInverse); u.fog.value.set(scene.fog.near, scene.fog.far, camera.isPerspectiveCamera ? 1 : 0);
    renderer.setRenderTarget(room); straight(scene, camera);
    sheet.material = finishes[level.style]; renderer.setRenderTarget(page); straight(desk, eye);
    sheet.material = smooth; smooth.uniforms.linear.value = !!out; renderer.setRenderTarget(out); straight(desk, eye); // leaves the room's depth behind, so walls hide the guests
  }
  const inked = () => level && world.group === level.group, shown = test => scene.children.filter(o => o.visible && !o.isLight && test(o));
  const without = (list, draw) => { list.forEach(o => { o.visible = false; }); draw(); list.forEach(o => { o.visible = true; }); };
  // Draws these alone, over the picture that is already there.
  function over(camera, guests) {
    if (!guests.length) return;
    const { background } = scene, { autoClear } = renderer;
    scene.background = null; renderer.autoClear = false; without(shown(o => !guests.includes(o)), () => straight(scene, camera));
    scene.background = background; renderer.autoClear = autoClear;
  }
  function finished(camera, out) {
    if (!inked()) { renderer.setRenderTarget(out); return straight(scene, camera); }
    const guests = shown(o => o !== level.group); // the grid, and what other programs add: not inked, no shadow
    without(guests, () => render(camera, out)); over(camera, guests);
  }
  // Noir prints everything but the grid and the player starts, which have to stay readable.
  function printed(camera) {
    const marks = shown(o => ['grid', 'players'].includes(o.name)), u = press.uniforms, samples = !inked() && renderer.shadowMap.enabled ? 4 : 0; // off on low quality
    renderer.getDrawingBufferSize(size);
    if (proof.width !== size.x || proof.height !== size.y) proof.setSize(size.x, size.y);
    if (proof.samples !== samples) { proof.samples = samples; proof.dispose(); }
    without(marks, () => finished(camera, proof));
    px.value.set(1 / size.x, 1 / size.y); u.ratio.value = Math.max(1, size.y / 1080); u.range.value = camera.isOrthographicCamera ? camera.far - camera.near : 0; u.near.value = camera.near; u.pixel.value = 2 * u.ratio.value / size.y / camera.projectionMatrix.elements[5];
    sheet.material = press; renderer.setRenderTarget(null); straight(desk, eye); over(camera, marks);
  }
  // Every way of drawing the scene goes through here, so other programs' own cameras get the comic too.
  const renderRoom = renderer.render = (what, camera) => what !== scene || renderer.getRenderTarget() ? straight(what, camera) : noir ? printed(camera) : finished(camera, null);

  return {
    material, ready, load, use(name) { style = name; }, // load it first
    scale: name => { const { tiles, surfaces } = books[style]; return surfaces[name]?.[2] || tiles[surfaces[name]?.[0]]?.[0]; }, // squares per repeat
    enter(group, map, quality, style) {
      if (style === 'comic' && map.era === 'mainstreet') style = 'mainstreet';
      level = { style, group, width: map.width, height: map.height, deck: map.deck?.height || 0, quality }; around = null;
      const wide = { high: 4096, medium: 2048, low: 0 }[quality], samples = quality === 'low' ? 0 : 4;
      shared.shadowSize.value = wide; if (!wide) { cast.dispose(); shared.shadow.value = null; } else if (cast.width !== wide) cast.setSize(wide, wide);
      if (room.samples !== samples) { room.samples = samples; room.dispose(); }
    },
    leave() {
      if (!level) return;
      level = null; shared.shadow.value = null;
      for (const t of [room, page, cast]) t.dispose();
    },
    dispose() {
      if (renderer.render === renderRoom) renderer.render = original;
      for (const t of [room, page, cast, proof, blocker, press, smooth, sheet.geometry,
        ...Object.values(finishes), ...made.values(), ...drawn.values()]) t.dispose();
      level = null;
    },
    // `style` comes from the town's noir.options; nothing turns it off. `lamps` is the level's average light and `wall` its walls' average colour.
    // Drawn styles hardly take on the light and have no shine to thin their reds, so they need neither.
    print(style, { lamps, wall }) {
      if (noir && !style) proof.dispose();
      noir = !!style; if (!noir) return;
      const u = press.uniforms, ink = c => c.map(v => v / 255), pull = inked() ? [0.55, 0.55, 0.55] : lamps.map(v => EXPOSE / Math.max(v, Math.max(...lamps) / 6));
      u.balance.value.fromArray(pull); u.crimson.value.fromArray(ink(style.red)); if (style.accent) u.accent.value.fromArray(ink(style.accent));
      const [r, g, b] = wall.map((v, i) => (v * pull[i]) ** (1 / 2.2)), rosy = r > g && r > b && Math.abs(g - b) < 0.3 * (r - Math.min(g, b)) ? 1 - Math.min(g, b) / r : 0;
      u.red.value = inked() ? 0.42 : Math.max(0.3, rosy + 0.15); // crimson is for details: red brick walls stay black and white
      u.mode.value = style.steel ? 2 : style.accent ? 3 : 1; u.dots.value = !!style.dots; u.grain.value = !!style.grain;
    },
  };
}
