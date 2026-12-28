// The 3D world. Engine, coaches, station and the impostor are modelled in Blender (models/*.glb); land, light and camera are set up here. The game rules live in game.js.
const World = (() => {
const T = THREE;
const EMERALD = 0x0b5a45, DARKGREEN = 0x083f32, CREAM = 0xf0dcae, GOLD = 0xd2a656, BLACK = 0x17191a, SILVER = 0xb4b8b6, STEEL = 0xd9dcdb, UNDER = 0x4a443d;
const LEN = 9.6, PITCH = 10.3, HALF = 1.35, FLOOR = 1.15, SIDING = 4.4, ENGINE = 11, RAIL = .22, WRAP = 192;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.getElementById('view');
const renderer = new T.WebGLRenderer({ canvas, antialias:true, powerPreference:'high-performance' });
renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
// From best to fastest: [pixels per screen point, shadow size]. A phone that is slow moves down one step at a time.
// The step it settled on is kept, and the next launch starts one step above it.
const LEVELS = [[2,2048],[1.65,2048],[1.3,1024],[1,1024],[.8,1024],[.65,0]], dpr = devicePixelRatio || 1;
let level = 0; try { level = Math.min(LEVELS.length-1, Math.max(0, (Number(localStorage.getItem('impostor-speed')) || 0)-1)); } catch {}
let quality = Math.min(dpr, LEVELS[level][0]);
const scene = new T.Scene(); scene.fog = new T.Fog(0xb9ccd0, 70, 620);
const camera = new T.PerspectiveCamera(36, 1, .3, 900);
const SUN = new T.Vector3(-.42,.5,.55).normalize();

// ---------- pictures ----------
const loads = [], loader = new T.TextureLoader();
function pic(name, { color=true, wrap=T.RepeatWrapping, size=1 }={}) {
  let t; loads.push(new Promise((ok,bad) => { t = loader.load(window.TEXTURES[name], ok, undefined, bad); }));
  t.wrapS = t.wrapT = wrap; t.anisotropy = 8; if (color) t.colorSpace = T.SRGBColorSpace; t.repeat.setScalar(1/size); return t;
}
function paint(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ---------- materials ----------
const glassMat = new T.MeshPhysicalMaterial({ color:0x0c1514, roughness:.04, metalness:.1, clearcoat:1, clearcoatRoughness:.02, envMapIntensity:1.5 });
const ballastMat = new T.MeshStandardMaterial({ color:0xa59a8e, map:pic('ballast',{size:2.6}), normalMap:pic('ballast_n',{size:2.6,color:false}), normalScale:new T.Vector2(1.5,1.5), roughness:.95 });
const pavingMat = new T.MeshStandardMaterial({ map:pic('paving',{size:3}), normalMap:pic('paving_n',{size:3,color:false}), roughness:.8 });
const grassMat = new T.MeshStandardMaterial({ color:0xa3b377, map:pic('grass',{size:4}), normalMap:pic('grass_n',{size:4,color:false}), roughness:1 });
const sign = (w,h,draw,x,y,z,opt={}) => { const m = new T.Mesh(new T.PlaneGeometry(w,h), new T.MeshPhysicalMaterial({ map:draw ? paint(Math.round(1024*Math.min(1,w/h/2)),Math.round(1024*Math.min(1,w/h/2)*h/w),draw) : null, roughness:.4, clearcoat:.4, transparent:!!opt.clear })); m.position.set(x,y,z); if (opt.ry) m.rotation.y = opt.ry; m.receiveShadow = true; return m; };

// ---------- real surfaces ----------
// Photos from Poly Haven (CC0): [tile in metres, roughness, metalness, bump, shine of the clear coat]
const PHOTO = { paint:[1.6,.6,.3,.5,1], rough:[2.5,1,0,.35], steel:[1.6,.75,1,.4], iron:[.8,.85,.7,1.1], wood:[1.2,1,0,1], wall:[2.5,1,0,1], tin:[2.2,.9,.45,.6], cloth:[.5,1,0,1] }, PICTURE = { rough:'wall', steel:'paint' };
const photos = {};
function photo(kind, suffix) { const k = (PICTURE[kind] || kind)+suffix; return photos[k] = photos[k] || (() => { const t = pic(k, { color:!suffix, size:PHOTO[kind][0] }); t.channel = 1; return t; })(); }
function photoMat(kind, map) {
  const [size,roughness,metalness,bump,coat] = PHOTO[kind], M = coat ? T.MeshPhysicalMaterial : T.MeshStandardMaterial;
  const m = new M({ vertexColors:true, map, roughnessMap:TEXTURES[(PICTURE[kind] || kind)+'_r'] ? photo(kind,'_r') : null, normalMap:photo(kind,'_n'), normalScale:new T.Vector2(bump,bump), roughness, metalness, ...(coat ? { clearcoat:coat, clearcoatRoughness:.05 } : {}) }), pictureOf = { value:photo(kind,'') };
  // The baked picture gives shade and dirt. Dirt also dulls the shine, and shaded corners reflect no sky.
  m.onBeforeCompile = sh => { sh.uniforms.photo = pictureOf; sh.fragmentShader = sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D photo;')
    .replace('#include <map_fragment>','#include <map_fragment>\nfloat clean = clamp(dot(texture2D(map,vMapUv).rgb,vec3(.45)),0.,1.);\ndiffuseColor.rgb *= mix(vec3(1.),texture2D(photo,vNormalMapUv).rgb*2.,'+(kind === 'tin' ? '.55' : '1.')+');')
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor = mix(1.,roughnessFactor,clean);')
    .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse *= .35+.65*clean; reflectedLight.indirectSpecular *= clean;\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect *= clean;\n#endif'); };
  m.customProgramCacheKey = () => 'photo'+(kind === 'tin'); if (coat) m.envMapIntensity = 1.5; return m;
}
// The same surfaces for shapes made here, which have no baked picture.
const plain = (kind, more={}) => { const [,roughness,metalness,bump] = PHOTO[kind]; return new T.MeshStandardMaterial({ vertexColors:true, color:new T.Color(2,2,2), map:photo(kind,''), normalMap:photo(kind,'_n'), normalScale:new T.Vector2(bump,bump), roughness, metalness, ...more }); };
const roughMat = plain('rough'), ironMat = plain('iron'), steelMat = new T.MeshStandardMaterial({ vertexColors:true, roughness:.26, metalness:1 });

// ---------- shapes ----------
const box = (w,h,d,x=0,y=0,z=0) => new T.BoxGeometry(w,h,d).translate(x,y,z);
const cyl = (r1,r2,h,x=0,y=0,z=0,axis='y',n=20) => { const g = new T.CylinderGeometry(r1,r2,h,n); if (axis==='x') g.rotateZ(Math.PI/2); if (axis==='z') g.rotateX(Math.PI/2); return g.translate(x,y,z); };
const tube = (a,b,r,n=8) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), g = new T.CylinderGeometry(r,r,A.distanceTo(B),n); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0), B.clone().sub(A).normalize())); const m = A.add(B).multiplyScalar(.5); return g.translate(m.x,m.y,m.z); };
function rounded(p, x0,y0,x1,y1,r) { p.moveTo(x0+r,y0); p.lineTo(x1-r,y0); p.quadraticCurveTo(x1,y0,x1,y0+r); p.lineTo(x1,y1-r); p.quadraticCurveTo(x1,y1,x1-r,y1); p.lineTo(x0+r,y1); p.quadraticCurveTo(x0,y1,x0,y1-r); p.lineTo(x0,y0+r); p.quadraticCurveTo(x0,y0,x0+r,y0); return p; }
const extrude = (shape, depth, bevel=0, seg=6) => new T.ExtrudeGeometry(shape, { depth, bevelEnabled:bevel>0, bevelSize:bevel, bevelThickness:bevel, bevelSegments:4, curveSegments:seg });
const poly = pts => { const s = new T.Shape(); pts.forEach(([x,y],i) => i ? s.lineTo(x,y) : s.moveTo(x,y)); return s; };
// Joins many shapes into one mesh, so a phone draws a whole coach in a few calls. Texture positions come from real size.
function join(parts, material, cast=true) {
  const pos = [], nor = [], col = [], uv = [], c = new T.Color();
  for (const [geo, color=0xffffff] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo; c.set(color); const p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) { pos.push(p[i],p[i+1],p[i+2]); nor.push(n[i],n[i+1],n[i+2]); col.push(c.r,c.g,c.b);
      const ax = Math.abs(n[i]), ay = Math.abs(n[i+1]), az = Math.abs(n[i+2]); if (ay >= ax && ay >= az) uv.push(p[i],p[i+2]); else if (ax > az) uv.push(p[i+2],p[i+1]); else uv.push(p[i],p[i+1]); }
  }
  const g = new T.BufferGeometry(); for (const [k,a,s] of [['position',pos,3],['normal',nor,3],['color',col,3],['uv',uv,2]]) g.setAttribute(k, new T.Float32BufferAttribute(a,s)); g.setAttribute('uv1',g.attributes.uv);
  const m = new T.Mesh(g, material); m.castShadow = cast; m.receiveShadow = true; return m;
}
function metres(g) { // second set of picture positions, in real metres, so rust and scratches keep their true size
  const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count*2);
  for (let i = 0; i < p.count; i++) { const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i)); if (y >= x && y >= z) { u[i*2] = p.getX(i); u[i*2+1] = p.getZ(i); } else if (x > z) { u[i*2] = p.getZ(i); u[i*2+1] = p.getY(i); } else { u[i*2] = p.getX(i); u[i*2+1] = p.getY(i); } }
  g.setAttribute('uv1', new T.BufferAttribute(u,2));
}

// ---------- Blender models ----------
// Reads the plain GLB files that Blender writes: named meshes, one piece per material, one baked picture per file.
const KINDS = { 5120:[Int8Array,1], 5121:[Uint8Array,1], 5123:[Uint16Array,2], 5125:[Uint32Array,4], 5126:[Float32Array,4] }, SIZES = { SCALAR:1, VEC2:2, VEC3:3, VEC4:4 };
function model(name, glassMaterial) {
  const raw = Uint8Array.from(atob(window.MODELS[name]), c => c.charCodeAt(0)), dv = new DataView(raw.buffer), jl = dv.getUint32(12,true);
  const doc = JSON.parse(new TextDecoder().decode(raw.subarray(20,20+jl))), bin = 28+jl;
  const read = id => { const a = doc.accessors[id], v = doc.bufferViews[a.bufferView], [K,b] = KINDS[a.componentType], n = SIZES[a.type], at = bin+(v.byteOffset||0)+(a.byteOffset||0);
    if (v.byteStride && v.byteStride !== n*b) { const w = v.byteStride/b; return new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new K(raw.buffer.slice(at,at+a.count*v.byteStride)),w),n,0,!!a.normalized); }
    return new T.BufferAttribute(new K(raw.buffer.slice(at,at+a.count*n*b)),n,!!a.normalized); };
  const view = doc.bufferViews[doc.images[0].bufferView], url = URL.createObjectURL(new Blob([raw.subarray(bin+(view.byteOffset||0),bin+(view.byteOffset||0)+view.byteLength)],{ type:doc.images[0].mimeType }));
  let map; loads.push(new Promise((ok,bad) => { map = loader.load(url, () => { URL.revokeObjectURL(url); ok(); }, undefined, bad); })); map.flipY = false; map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  const mats = { lamp:new T.MeshBasicMaterial({ vertexColors:true, toneMapped:false }), glass:glassMaterial || glassMat };
  for (const k in PHOTO) mats[k] = photoMat(k, map);
  const out = { mats };
  for (const node of doc.nodes) { if (node.mesh === undefined) continue;
    out[node.name] = doc.meshes[node.mesh].primitives.map(p => { const g = new T.BufferGeometry(); for (const [k,a] of [['position','POSITION'],['normal','NORMAL'],['uv','TEXCOORD_0'],['color','COLOR_0']]) if (p.attributes[a] !== undefined) g.setAttribute(k,read(p.attributes[a])); g.setIndex(read(p.indices)); metres(g); return { g, kind:doc.materials[p.material].name }; }); }
  return out;
}
function put(m, node, swap={}) { const o = new T.Group(); for (const { g, kind } of m[node]) { const x = new T.Mesh(g, swap[kind] || m.mats[kind]); x.receiveShadow = true; x.castShadow = kind !== 'glass' && kind !== 'lamp'; o.add(x); } return o; }
const flat = (g, y, material) => { const m = join([[g]], material, false); m.position.y = y; return m; };
const smooth = t => { t = Math.min(1, Math.max(0, t)); return t*t*(3-2*t); };

// ---------- sky, sun, reflections: one real photo of an open field, shot in all directions ----------
const TURN = (-36.1*Math.PI/180)-Math.atan2(SUN.z,SUN.x); // turns the photo so its sun stands where our sun light is
const skyTex = pic('sky',{ wrap:T.ClampToEdgeWrapping }); skyTex.wrapS = T.MirroredRepeatWrapping; skyTex.repeat.set(6,1); // a 60 degree view with a far horizon, mirrored around
const dome = new T.Mesh(new T.SphereGeometry(600,64,24,0,Math.PI*2,35/180*Math.PI,65/180*Math.PI), new T.MeshBasicMaterial({ map:skyTex, color:new T.Color(2,2,2), side:T.BackSide, fog:false, depthWrite:false })); dome.renderOrder = -10; dome.rotation.y = 105*Math.PI/180; scene.add(dome);
const sun = new T.DirectionalLight(0xfff0d9, 4.2); sun.castShadow = true; sun.castShadow = LEVELS[level][1] > 0; sun.shadow.mapSize.set(LEVELS[level][1] || 1024,LEVELS[level][1] || 1024); sun.shadow.bias = -.0003; sun.shadow.normalBias = .025; sun.shadow.radius = 2.5;
Object.assign(sun.shadow.camera, { left:-15, right:15, top:13, bottom:-11, near:1, far:80 }); scene.add(sun, sun.target);
function bakeReflections() {
  const raw = Uint8Array.from(atob(window.TEXTURES.light), c => c.charCodeAt(0)), t = new T.DataTexture(new Uint16Array(raw.buffer),512,256,T.RGBAFormat,T.HalfFloatType); t.mapping = T.EquirectangularReflectionMapping; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = T.RepeatWrapping; t.needsUpdate = true;
  const s = new T.Scene(), m = new T.Mesh(new T.SphereGeometry(500,64,32), new T.MeshBasicMaterial({ map:t, side:T.BackSide, toneMapped:false })); t.mapping = T.UVMapping; m.rotation.y = TURN; s.add(m);
  const p = new T.PMREMGenerator(renderer); scene.environment = p.fromScene(s,0,.1,1000).texture; p.dispose();
}

// ---------- land ----------
const sets = { station:new T.Group(), run:new T.Group(), yard:new T.Group(), side:new T.Group() }; for (const k in sets) scene.add(sets[k]);
const rolling = [];
const roll = (set, obj, x, wrap=WRAP, speed=1) => { rolling.push({ obj, x, wrap, speed }); set.add(obj); return obj; };
scene.add(flat(box(900,.1,700,0,0,-150), -.16, grassMat));
const treeMat = new T.MeshBasicMaterial({ map:pic('trees',{wrap:T.ClampToEdgeWrapping}), color:new T.Color(3,3.1,2.2), alphaTest:.45, side:T.DoubleSide });
const treeGeo = [0,1,2,3].map(k => { const g = new T.PlaneGeometry(1.28,1).translate(0,.5,0), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i,(k+.004+u.getX(i)*.992)/4); return g; });
const tree = (k,size,z,y=-.2) => { const m = new T.Mesh(treeGeo[k], treeMat); m.scale.set(size,size,1); m.position.set(0,y,z); return m; };
const R = (() => { let s = 11; return () => (s = s*16807 % 2147483647)/2147483647; })();
for (let i = 0; i < 46; i++) { const far = i%3; roll(sets.side, tree(Math.floor(R()*4), 9+R()*6+far*3, -26-far*17-R()*10), (i+R()*.7)*WRAP*1.5/46, WRAP*1.5, 1); }
{ // a far line of trees, joined into three long strips
  const pos = [], uv = [], put = (x,z,s,k) => { const a = [[-.5,0],[.5,0],[.5,1],[-.5,0],[.5,1],[-.5,1]]; for (const [u,v] of a) { pos.push(x+u*s*1.28,v*s*.92-.6,z); uv.push((k+.004+(u+.5)*.992)/4,v); } };
  for (let i = 0; i < 84; i++) put(i*192/84-96+R()*2,-118+R()*24,11+R()*8,[0,1,3,1][i%4]); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv,2)); for (let k = 0; k < 3; k++) roll(sets.side, new T.Mesh(g,treeMat), k*WRAP, WRAP*3); }
// grass clumps and flowers beside the line
const tuftMat = new T.MeshBasicMaterial({ map:pic('tufts',{wrap:T.ClampToEdgeWrapping}), color:new T.Color(4.4,4.5,2.6), alphaTest:.35, side:T.DoubleSide }), tufts = [];
for (let k = 0; k < 4; k++) { const n = 60, g = new T.PlaneGeometry(1,1).translate(0,.5,0), u = g.attributes.uv, im = new T.InstancedMesh(g,tuftMat,n*5), o = new T.Object3D(); for (let i = 0; i < 4; i++) u.setX(i,(k+.006+u.getX(i)*.988)/4);
  for (let i = 0; i < n; i++) { const near = i%5, x = R()*32, z = near ? 8.9+R()*R()*9 : -4.2-R()*9, s = .3+R()*.5; for (let c = 0; c < 5; c++) { o.position.set(x+(c-2.5)*32,-.13,z); o.rotation.y = R()*.8-.4; o.scale.set(s*1.25,s,1); o.updateMatrix(); im.setMatrixAt(i*5+c,o.matrix); } } im.frustumCulled = false; tufts.push(im); }
{ // farm fields seen from the running train
  const cols = [0xd9b02c,0x7f9a3c,0xb99a5a,0x9fb04a,0xe0bd3a,0x6f8c38]; for (let i = 0; i < 18; i++) { const m = join([[box(30,.06,17,0,0,0),cols[i%6]]], new T.MeshStandardMaterial({ vertexColors:true, map:grassMat.map, roughness:1 }), false); m.position.set(0,-.1+(i%2)*.012,-34-(i%3)*19); roll(sets.run, m, Math.floor(i/3)*32+(i%3)*9, WRAP); }
  for (let i = 0; i < 9; i++) roll(sets.run, tree([2,0,2,1][i%4], 7+R()*4, -13-R()*5), i*21+R()*9); }

// ---------- track and overhead line ----------
const bed = poly([[-2.5,-.2],[2.5,-.2],[1.75,.08],[-1.75,.08]]);
scene.add(join([[extrude(bed,400).rotateY(Math.PI/2).translate(-200,0,0)]], ballastMat, false));
const rail = z => [[box(400,.05,.075,0,RAIL-.025,z),STEEL],[box(400,.09,.03,0,RAIL-.08,z),0x6b4630],[box(400,.02,.15,0,RAIL-.13,z),0x6b4630]];
scene.add(join([...rail(.84),...rail(-.84)], steelMat));
const sleeperGeo = join([[box(.27,.16,2.55,0,.05,0),0x878074],[box(.2,.05,.24,0,.13,.84),0x57463a],[box(.2,.05,.24,0,.13,-.84),0x57463a]], roughMat).geometry;
const STEP = .64, sleepers = new T.InstancedMesh(sleeperGeo, roughMat, 260); { const m = new T.Matrix4(); for (let i = 0; i < 260; i++) sleepers.setMatrixAt(i, m.makeTranslation((i-130)*STEP,0,0)); }
sleepers.frustumCulled = false; sleepers.receiveShadow = true; scene.add(sleepers);
const stones = new T.InstancedMesh(new T.IcosahedronGeometry(.055,0), new T.MeshStandardMaterial({ roughness:.95 }), 1400);
{ const o = new T.Object3D(), c = new T.Color(), one = Array.from({ length:100 }, () => [R()*STEP*10,(R()-.5)*4.6,R(),R()]); for (let i = 0; i < 1400; i++) { const [x,z,a,b] = one[i%100]; o.position.set(x+(Math.floor(i/100)-7)*STEP*10, Math.abs(z)<1.75 ? .09 : .09-(Math.abs(z)-1.75)*.37, z); o.rotation.set(a*6,b*6,a*3); o.scale.set(.8+a,.6+b*.7,.8+b); o.updateMatrix(); stones.setMatrixAt(i,o.matrix); stones.setColorAt(i,c.setHSL(.08,.08+.1*a,.12+b*.2)); } }
stones.frustumCulled = false; stones.receiveShadow = true; scene.add(stones);
const WIRE = 6.05, mast = new T.Group();
{ const steel = [], z = -3.1, S = 0x9aa09f; steel.push([box(.06,7.9,.3,-.14,3.9,z),S],[box(.06,7.9,.3,.14,3.9,z),S],[box(.26,7.9,.05,0,3.9,z),S],[box(.6,.5,.7,0,0,z),0xaaa598]);
  steel.push([tube([0,7.35,z],[0,7.25,.2],.035),S],[tube([0,6.1,z],[0,7.2,.1],.035),S],[tube([0,6.35,z+.7],[0,WIRE+.12,.3],.022),S]);
  for (let k = 0; k < 4; k++) steel.push([cyl(.09,.09,.045,0,7.34,z+.3+k*.08,'z',12),0x6a2f1c],[cyl(.09,.09,.045,0,6.2+k*.03,z+.3+k*.08,'z',12),0x6a2f1c]);
  steel.push([box(.42,.3,.02,0,2.6,z+.17),0xe8c22e]);
  mast.add(join(steel, ironMat)); const w = [[box(24,.022,.022,12,WIRE,0),BLACK]]; let last = null;
  for (let k = 0; k <= 8; k++) { const u = k/8, p = [u*24, 7.2-.95*(1-(2*u-1)**2), 0]; if (last) w.push([tube(last,p,.012,5),BLACK]); if (k%8) w.push([tube(p,[p[0],WIRE,0],.006,4),BLACK]); last = p; } mast.add(join(w, new T.MeshStandardMaterial({ vertexColors:true, roughness:.7 }), false)); }
for (let i = 0; i < 8; i++) roll(scene, mast.clone(), i*24+7);

// ---------- station ----------
const TOP = 1.04, EDGE = 1.68;
{ const s = sets.station, plat = (z0,z1) => join([[box(170,TOP+.2,z1-z0,0,TOP/2-.1,(z0+z1)/2)]], pavingMat);
  s.add(plat(EDGE,24), plat(-13,-5));
  const line = [[box(170,.012,.34,0,TOP+.008,EDGE+.18),0xe9e4d6],[box(170,.012,.36,0,TOP+.008,-5.2),0xe9e4d6]]; for (let i = 0; i < 90; i++) line.push([box(.58,.02,.58,(i-45)*.6,TOP+.008,EDGE+1.0),0xe2b21d]); s.add(join(line, roughMat, false));
  const studs = new T.InstancedMesh(new T.CylinderGeometry(.026,.034,.014,8), new T.MeshStandardMaterial({ color:0xd3a41a, roughness:.7 }), 24*36), m = new T.Matrix4(); let n = 0; for (let t = 0; t < 24; t++) for (let k = 0; k < 36; k++) studs.setMatrixAt(n++, m.makeTranslation((t-12)*.6+(k%6-2.5)*.092, TOP+.024, EDGE+1+(Math.floor(k/6)-2.5)*.092)); studs.receiveShadow = true; s.add(studs);
  s.add(put(model('station'),'station'));
  // a tree above the camera: only its leaf shadow is seen
  const shade = new T.Mesh(treeGeo[0], new T.MeshStandardMaterial({ map:treeMat.map, alphaTest:.45, side:T.DoubleSide, colorWrite:false, depthWrite:false })); shade.scale.set(11,11,1); shade.position.set(-14.5,4.2,13); shade.castShadow = true; s.add(shade); }

// ---------- yard: here the impostor's coach leaves the main line. Trains run towards -x. ----------
const branch = x => SIDING * smooth((17 - x) / 13);
const country = new T.Group(); country.add(...tufts); scene.add(country);
{ // second line beside ours in open country
  const r = sets.run, z = 5.2; r.add(join([[extrude(bed,400).rotateY(Math.PI/2).translate(-200,0,z)]], ballastMat, false), join([...rail(z+.84),...rail(z-.84)], steelMat)); const im = new T.InstancedMesh(sleeperGeo,roughMat,260), m = new T.Matrix4(); for (let i = 0; i < 260; i++) im.setMatrixAt(i,m.makeTranslation((i-130)*STEP,0,z)); im.frustumCulled = false; im.receiveShadow = true; r.add(im); r.userData.sleepers = im; }
{ const s = sets.yard, line = off => { const a = []; for (let x = 21; x >= -90; x -= x > 3 ? .5 : 5) a.push(new T.Vector3(x,RAIL-.04,branch(x)+off)); return new T.CatmullRomCurve3(a); };
  for (const off of [.84,-.84]) { const m = new T.Mesh(new T.TubeGeometry(line(off),220,.042,6), steelMat.clone()); m.material.vertexColors = false; m.material.color.set(STEEL); m.castShadow = m.receiveShadow = true; s.add(m); }
  const n = 130, im = new T.InstancedMesh(sleeperGeo, roughMat, n), m = new T.Matrix4(); for (let i = 0; i < n; i++) { const x = 14-i*STEP; im.setMatrixAt(i, m.makeTranslation(x,-.01,branch(x))); } im.frustumCulled = false; im.receiveShadow = true; s.add(im);
  s.add(flat(box(400,.1,9.4,0,0,4), -.02, ballastMat));
  s.add(join([[box(.5,.3,.5,8.5,.15,7),0x8d8a82],[tube([8.5,.2,7],[8.9,1.35,7],.03),0xe9e4d6],[cyl(.2,.2,.02,8.9,1.4,7.02,'z',24),0xc23a24],[cyl(.06,.06,4.6,-7.5,2.3,-2.6,'y',12),0xe9e4d6],[box(.42,1.15,.3,-7.5,4.6,-2.5),BLACK]], roughMat));
  const red = new T.Mesh(new T.SphereGeometry(.12,16,12), new T.MeshBasicMaterial({ color:0xff3018 })); red.position.set(-7.5,4.85,-2.33); s.add(red);
  for (let i = 0; i < 5; i++) { const t = tree([1,2,0,3,2][i], 8+i%3*2, -11-i%2*4); t.position.x = -26+i*13; s.add(t); } }
function place(name) { sets.station.visible = name === 'station'; sets.run.visible = name === 'run'; sets.yard.visible = name === 'yard'; country.visible = name !== 'station'; }

// ---------- shared train parts ----------
const paneMat = new T.MeshPhysicalMaterial({ color:0x9fb6b4, roughness:.04, clearcoat:1, clearcoatRoughness:.02, transparent:true, opacity:.34, depthWrite:false });
const coachModel = model('coach', paneMat), spyModel = model('spy'), sadModel = model('sad');
function addWheels(group, xs) { return xs.map(x => { const p = put(coachModel,'wheelset'); p.position.set(x,RAIL+.46,0); group.add(p); return p; }); }
const lettering = (w,h,text,x,y,z,color='#d9b25f',opt={}) => sign(w,h,(g,W,H) => { g.fillStyle = color; g.textAlign = opt.align || 'center'; g.textBaseline = 'middle'; g.font = `800 ${H*.78}px Nunito, Arial, sans-serif`; g.fillText(text, opt.align === 'left' ? 4 : W/2, H*.54, W-8); },x,y,z,{ clear:true, ...opt });

// ---------- engine ----------
const train = new T.Group(); scene.add(train);
const engine = put(model('engine'),'engine');
const engineWheels = addWheels(engine, [-4.65,-3.3,-1.95,1.95,3.3,4.65]); train.add(engine);

// ---------- coaches ----------
function nameTexture(name) {
  return paint(1024,134,(g,w,h) => { g.fillStyle = '#f5c518'; g.fillRect(0,0,w,h); g.strokeStyle = '#141414'; g.lineWidth = 7; g.strokeRect(10,10,w-20,h-20); let s = 108; do { g.font = `900 ${s}px Nunito, Arial, sans-serif`; s -= 4; } while (g.measureText(name).width > w-80 && s > 30);
    g.fillStyle = '#141414'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name,w/2,h/2+6); });
}
const coaches = [];
function makeCoach(i) {
  const g = new T.Group(), glass = paneMat.clone(); glass.emissive = new T.Color(0xffc56b); glass.emissiveIntensity = 0;
  g.add(put(coachModel,'body',{ glass }));
  const doors = [-1,1].map(s => { const d = put(coachModel,'door'); d.position.set(s*.41,0,1.265); if (s < 0) d.rotation.y = 0; g.add(d); return d; });
  const plate = sign(2.34,.305,null,0,3.437,1.402), link = put(coachModel,'bellows');
  g.add(plate, link, lettering(2.9,.27,'IMPOSTOR EXPRESS',-3.05,1.62,1.392), lettering(1.5,.27,`COACH ${i+1}`,3.1,1.62,1.392));
  const spy = put(spyModel,'spy'); spy.visible = false; spy.position.set(0,1.19,.62); g.add(spy);
  const sad = put(sadModel,'sad'), body = put(sadModel,'sadtop'); body.position.y = .5; body.children.forEach(m => m.position.y = -.5); sad.add(body); sad.visible = false; sad.position.set(0,1.19,.62); g.add(sad);
  const wheels = addWheels(g, [-4.3,-2.4,2.4,4.3]); train.add(g);
  return { g, doors, glass, plate, link, spy, sad, body, wheels, x:null, name:null };
}
// one small lamp, moved into whichever coach needs it: warm for the torch, red for the impostor
const inside = new T.PointLight(0xffe2b0,0,5,1.6); inside.position.set(0,2.5,.6); train.add(inside);
let count = 0;
function setPlayers(names) {
  while (coaches.length < names.length) coaches.push(makeCoach(coaches.length));
  coaches.forEach((c,i) => { c.g.visible = i < names.length; if (i < names.length && c.name !== names[i]) { c.name = names[i]; c.plate.material.map && c.plate.material.map.dispose(); c.plate.material.map = nameTexture(names[i]); c.plate.material.needsUpdate = true; } });
  count = names.length;
}
function setOpen(i, v) { coaches[i].doors.forEach((d,k) => { d.position.x = (k ? 1 : -1)*(.41+.82*v); }); }
function setLit(i, v) { coaches[i].glass.emissiveIntensity = .07*v; }
function setSpy(i, v) { const c = coaches[i]; c.spy.visible = v > 0; c.g.add(inside); inside.color.set(0xff5a38); inside.position.set(.75,2.7,1.15); inside.intensity = 3.5*v; }

// An innocent player sits on a trunk and cries: the back shakes with each sob and tears drop to the floor.
const tearGeo = new T.SphereGeometry(.011,10,8).scale(1,1.5,1), tearMat = new T.MeshPhysicalMaterial({ color:0xcfeaff, roughness:.02, clearcoat:1, transparent:true, opacity:.85, envMapIntensity:2 });
const tears = Array.from({ length:8 }, (_,k) => { const m = new T.Mesh(tearGeo,tearMat); m.userData.at = k/8; return m; });
let crying = null;
function setSad(i, v) {
  const c = coaches[i]; c.sad.visible = v > 0; crying = v > 0 ? c : null; if (v > 0) c.sad.add(...tears);
  c.g.add(inside); inside.color.set(0xdfeaff); inside.position.set(.5,2.6,1.3); inside.intensity = 3*v;
}
function cry() {
  if (!crying) return; const t = calm ? 0 : clock, sob = Math.max(0,Math.sin(t*2.1))*Math.sin(t*17);
  crying.body.rotation.x = .02*Math.sin(t*2.1)+.012*sob; crying.body.position.y = .5+.006*sob;
  tears.forEach((m,k) => { const p = (t*.75+m.userData.at)%1, side = k%2 ? 1 : -1; m.position.set(side*(.045+.012*(k%3)), .97-.96*p*p, .545+.02*(k%3)); m.scale.setScalar(calm ? 0 : Math.min(1,p*8)*(p > .97 ? .3 : 1)); });
}

// ---------- torch and secret word ----------
const torch = new T.Group(); scene.add(torch);
const flash = new T.Group(); { const a = [[cyl(.115,.115,.8,0,-.68,0,'y',28),0x565c60],[cyl(.19,.12,.24,0,-.16,0,'y',32),0x767d82],[cyl(.195,.195,.05,0,-.02,0,'y',32),0xc9ccca],[cyl(.122,.122,.05,0,-.36,0,'y',28),0xc9ccca],[cyl(.122,.122,.05,0,-1.05,0,'y',28),0xc9ccca]]; for (let k = 0; k < 9; k++) a.push([cyl(.122,.122,.018,0,-.5-k*.055,0,'y',28),0x3b3f43]); a.push([box(.05,.1,.03,0,-.27,.12),0xb3301f]); const m = join(a, steelMat); m.castShadow = false; m.rotation.x = -1.02; flash.add(m); flash.position.set(0,.98,3.5); torch.add(flash); }
const wordMat = new T.MeshBasicMaterial({ transparent:true, depthWrite:false, toneMapped:false, fog:false }), wordPlane = new T.Mesh(new T.PlaneGeometry(2.1,2.1), wordMat); wordPlane.position.set(0,2.25,-1.05); wordPlane.renderOrder = 2; torch.add(wordPlane);
const beamMat = new T.ShaderMaterial({ transparent:true, depthWrite:false, side:T.DoubleSide, blending:T.AdditiveBlending, uniforms:{ power:{ value:0 } },
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader:'varying vec2 v;uniform float power;void main(){float e=1.-abs(v.x-.5)*2.;gl_FragColor=vec4(1.,.93,.76,power*smoothstep(0.,.5,e)*(.05+.3*pow(1.-v.y,2.)));}' });
{ const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.17,1.29,3.4,.17,1.29,3.4,.92,2.25,-1,-.92,2.25,-1],3)); g.setAttribute('uv', new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2)); g.setIndex([0,1,2,0,2,3]); const m = new T.Mesh(g,beamMat); m.renderOrder = 1; m.frustumCulled = false; torch.add(m); }
function setWord(word) {
  wordMat.map && wordMat.map.dispose();
  wordMat.map = paint(1024,1024,(g) => { const r = g.createRadialGradient(512,512,0,512,512,512); r.addColorStop(0,'#fffbee'); r.addColorStop(.55,'#fff2d0'); r.addColorStop(.8,'rgba(246,220,160,.96)'); r.addColorStop(.88,'rgba(230,196,128,.45)'); r.addColorStop(1,'rgba(200,160,90,0)'); g.fillStyle = r; g.fillRect(0,0,1024,1024);
    // Try one to four lines and keep the split that allows the biggest letters inside the round light.
    const bits = word.split(' '); let lines = [word], s = 0; g.font = '100px "Lilita One", sans-serif';
    for (let n = 1; n <= Math.min(4,bits.length); n++) { const widest = l => Math.max(...l.map(x => g.measureText(x).width)); let best = null;
      (function cut(rest, got) { if (got.length === n-1) { const l = [...got,rest.join(' ')]; if (!best || widest(l) < widest(best)) best = l; return; } for (let k = 1; k <= rest.length-(n-1-got.length); k++) cut(rest.slice(k),[...got,rest.slice(0,k).join(' ')]); })(bits,[]);
      const size = Math.min(244, 78000/widest(best), 640/(n*1.05)); if (size > s*1.04) { s = size; lines = best; } }
    g.font = `${s}px "Lilita One", sans-serif`;
    g.fillStyle = '#07352D'; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((l,i) => g.fillText(l,512,522+(i-(lines.length-1)/2)*s*1.05)); });
  wordMat.needsUpdate = true;
}
function setTorch(v) { torch.add(inside); inside.color.set(0xffe2b0); inside.position.set(0,2.2,.5); inside.intensity = 5*v; for (const o of torch.children) if (o !== inside) o.visible = v > .001; wordMat.opacity = v; beamMat.uniforms.power.value = v; flash.position.y = 1.24-(1-v)*1.6; }

// ---------- camera ----------
const views = {
  setup:  { x:12.6, y:2.8, z:0, w:8.2, h:5.6, yaw:-.86, pitch:.05 },
  coach:  { x:0, y:3.7, z:1.35, w:6.1, h:5.4, yaw:-.12, pitch:.05 },
  open:   { x:0, y:2.38, z:1.35, w:2.15, h:2.72, yaw:0, pitch:0 },
  run:    { x:4.5, y:3.6, z:0, w:11, h:6.5, yaw:-.72, pitch:.07 },
  vote:   { x:0, y:3.3, z:1.35, w:6.5, h:4.7, yaw:-.1, pitch:.05 },
  branch: { x:2, y:3.9, z:2, w:13.5, h:8.5, yaw:.5, pitch:.13 },
  result: { x:0, y:2.7, z:SIDING+1.35, w:4.7, h:3.9, yaw:-.14, pitch:.02 },
  sad:    { x:0, y:2.12, z:SIDING+1.35, w:2.5, h:2.35, yaw:-.1, pitch:.08 }
};
const now = { ...views.setup }; let want = views.setup, pace = 3, top = 0, bottom = 0, nowTop = null, nowBottom = 0;
function look(name, speed=3, jump=false) { want = views[name]; pace = speed; if (jump || calm) { Object.assign(now, want); nowTop = null; } }
function frameEdges(t,b) { top = t; bottom = b; }
function placeCamera(dt) {
  const k = 1-Math.exp(-pace*dt); for (const p in now) now[p] += (want[p]-now[p])*k;
  if (nowTop === null) { nowTop = top; nowBottom = bottom; } nowTop += (top-nowTop)*k; nowBottom += (bottom-nowBottom)*k;
  const W = innerWidth, H = innerHeight, free = Math.max(120, H-nowTop-nowBottom), tan = Math.tan(camera.fov*Math.PI/360), d = Math.max(now.w/(2*tan*W/H), now.h/(2*tan*free/H));
  camera.position.set(now.x+Math.sin(now.yaw)*Math.cos(now.pitch)*d, Math.max(1.5,now.y+Math.sin(now.pitch)*d), now.z+Math.cos(now.yaw)*Math.cos(now.pitch)*d);
  camera.lookAt(now.x,now.y,now.z); camera.setViewOffset(W,H,0,H/2-(nowTop+free/2),W,H);
  dome.position.set(camera.position.x,camera.position.y-14,camera.position.z);
  sun.target.position.set(now.x,1,now.z+2); sun.position.copy(sun.target.position).addScaledVector(SUN,40);
}
function resize() { renderer.setPixelRatio(quality); renderer.setSize(innerWidth,innerHeight,false); camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix(); }
// Resizing empties the canvas, so it waits for the next frame and happens just before the drawing; otherwise the screen flashes blank.
let stale = false; addEventListener('resize', () => { stale = true; }); resize();

// ---------- motion ----------
// at: how far the train has pulled forward. scroll: land passing by. split: reveal positions or null.
const START = -25, state = { at:START, scroll:0, speed:0, split:null };
let clock = 0, lastAt = state.at;
const turn = (wheels, dx) => { for (const w of wheels) w.rotation.z += dx/.46; };
function moveTrain(dt) {
  state.scroll += state.speed*dt; const move = state.at-lastAt+state.speed*dt; lastAt = state.at;
  const busy = calm ? 0 : Math.min(1, Math.abs(move)/Math.max(dt,.001)/5), s = state.split;
  engine.position.set(s ? s.main-s.i*PITCH-ENGINE : -state.at-ENGINE, Math.sin(clock*13)*.005*busy, 0); turn(engineWheels, move);
  for (let i = 0; i < count; i++) { const c = coaches[i]; let x = i*PITCH-state.at, z = 0, r = 0;
    if (s) { if (i === s.i) { x = s.odd; const a = branch(x-3.3), b = branch(x+3.3); z = (a+b)/2; r = Math.atan2(a-b,6.6); } else x = s.main+(i-s.i)*PITCH-(i > s.i ? s.close*PITCH : 0); }
    turn(c.wheels, c.x === null ? 0 : c.x-x+state.speed*dt); c.x = x; c.g.position.set(x, Math.sin(clock*12+i*1.7)*.007*busy, z); c.g.rotation.set(Math.sin(clock*4+i)*.003*busy,r,0); c.link.visible = !(s && i === s.i); }
  for (const o of rolling) { const p = o.x+state.scroll*o.speed; o.obj.position.x = ((p+o.wrap/2)%o.wrap+o.wrap)%o.wrap-o.wrap/2; }
  sleepers.position.x = state.scroll%STEP; stones.position.x = state.scroll%(STEP*10); sets.run.userData.sleepers.position.x = state.scroll%STEP; country.position.x = state.scroll%32;
  for (const [m,size] of [[ballastMat,2.6],[grassMat,4]]) for (const t of [m.map,m.normalMap]) if (t) t.offset.x = -(state.scroll/size)%1;
}

// ---------- timed changes and the loop ----------
const tweens = [];
const tween = (seconds, step, ease=smooth) => new Promise(done => tweens.push({ t:0, d:calm ? Math.min(seconds,.25) : seconds, step, ease, done }));
let last = 0, slow = 0, seen = 0;
function slower(steps) {
  level = Math.min(LEVELS.length-1, level+steps); const [pixels,shadow] = LEVELS[level];
  quality = Math.min(dpr,pixels); stale = true; seen = 0; slow = .016;
  if (!shadow) sun.castShadow = false; else if (sun.shadow.mapSize.x > shadow) { sun.shadow.mapSize.set(shadow,shadow); if (sun.shadow.map) sun.shadow.map.dispose(); sun.shadow.map = null; }
  try { localStorage.setItem('impostor-speed', level); } catch {}
}
function frame(ms) {
  requestAnimationFrame(frame);
  const gap = (ms-last)/1000||.016, raw = Math.min(.25,gap), dt = Math.min(raw,.1); last = ms; clock += dt;
  for (const w of [...tweens]) { w.t += dt; const p = Math.min(1,w.t/w.d); w.step(w.ease(p)); if (p === 1) { tweens.splice(tweens.indexOf(w),1); w.done(); } }
  if (stale) { stale = false; resize(); }
  moveTrain(dt); cry(); placeCamera(dt); renderer.render(scene,camera);
  // A slow phone gets fewer pixels first, then simpler shadows, instead of a jerky train. A gap over a second is the app coming back, not slowness.
  if (++seen > 40 && gap < 1) { slow += (raw-slow)*.05; if (slow > .029 && level < LEVELS.length-1) slower(slow > .06 ? 2 : 1); }
}
place('station');
setTorch(0);
return { PITCH, renderer, scene, camera, views, START, state, coaches, place, setPlayers, setOpen, setLit, setSpy, setSad, setWord, setTorch, look, frameEdges, tween, canvas, calm,
  ready:Promise.all(loads).then(bakeReflections), jump(at) { state.at = lastAt = at; }, speed:() => ({ level, quality, slow }),
  // Everything is prepared while the loading text shows, so the first door does not stutter. The packed files are then let go.
  start() { renderer.compile(scene,camera); window.MODELS = window.TEXTURES = null; requestAnimationFrame(frame); } };
})();
