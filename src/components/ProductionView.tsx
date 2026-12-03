import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ArrowUpRight, ChevronDown, Volume2, VolumeX } from 'lucide-react';

const categories = ['All work', 'Weddings', 'Fashion', 'Products', 'Events', 'Aerial'];
const albums = [
  { title: 'Wedding stories', category: 'Weddings', detail: 'Mehndi · Nikkah · Barat · Walima' },
  { title: 'Couple sessions', category: 'Weddings', detail: 'Portraits · Engagements' },
  { title: 'Fashion editorials', category: 'Fashion', detail: 'Lookbooks · Campaigns' },
  { title: 'Product imagery', category: 'Products', detail: 'Studio · Lifestyle' },
  { title: 'Event coverage', category: 'Events', detail: 'Corporate · Celebrations' },
  { title: 'Above the ordinary', category: 'Aerial', detail: 'Landscape · Drone photography' },
];
function Drone({ page }: { page: React.RefObject<HTMLDivElement | null> }) {
  const mount = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = mount.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }); } catch { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = .95;
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, .04);
    scene.environment = environment.texture;
    room.dispose(); pmrem.dispose();
    const camera = new THREE.PerspectiveCamera(38, 1, .1, 100);
    camera.position.set(0, 3.2, 9);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    camera.lookAt(0, 0, 0);
    const drone = new THREE.Group();
    scene.add(drone);
    const shell = new THREE.MeshStandardMaterial({ color: 0x45494e, metalness: .65, roughness: .35 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x15171b, metalness: .35, roughness: .5 });
    const lens = new THREE.MeshPhysicalMaterial({ color: 0x183448, metalness: .7, roughness: .08, clearcoat: 1 });
    const orange = new THREE.MeshStandardMaterial({ color: 0xf84900, emissive: 0xf84900, emissiveIntensity: 2 });
    const box = (w:number,h:number,d:number,x:number,y:number,z:number,mat:THREE.Material,group:THREE.Group=drone) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat); m.position.set(x,y,z); group.add(m); return m;
    };
    const body = new THREE.Mesh(new THREE.SphereGeometry(1,40,24),shell); body.scale.set(.49,.27,.82); drone.add(body);
    box(.64,.15,.8,0,.16,-.12,dark);
    box(.48,.1,.64,0,-.22,-.08,shell);
    const rotors:THREE.Group[]=[];
    for(const sx of [-1,1]) for(const sz of [-1,1]) {
      const x=sx*1.12,z=sz*.88;
      const arm=box(1.02,.13,.2,sx*.68,0,sz*.52,shell); arm.rotation.y=-sx*sz*.52;
      const motor=new THREE.Mesh(new THREE.CylinderGeometry(.18,.21,.22,32),dark); motor.position.set(x,.09,z); drone.add(motor);
      const rotor=new THREE.Group(); rotor.position.set(x,.25,z); drone.add(rotor); rotors.push(rotor);
      box(.98,.025,.095,0,0,0,dark,rotor);
      box(.095,.025,.98,0,0,0,dark,rotor);
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.07,24),shell); rotor.add(hub);
      box(.09,.04,.08,x,.05,z+.18,orange);
    }
    const gimbal=new THREE.Mesh(new THREE.SphereGeometry(.26,32,24),dark); gimbal.position.set(0,-.32,.68); drone.add(gimbal);
    const cameraLens=new THREE.Mesh(new THREE.CylinderGeometry(.15,.19,.13,32),lens); cameraLens.rotation.x=Math.PI/2; cameraLens.position.set(0,-.32,.88); drone.add(cameraLens);
    const fallback = [...drone.children];
    let groundOffset = .45;
    const studio = new THREE.Group(); scene.add(studio);
    const steel = new THREE.MeshStandardMaterial({color:0x34363a,metalness:.7,roughness:.42});
    const fabric = new THREE.MeshStandardMaterial({color:0x17171a,roughness:.92});
    const warm = new THREE.MeshStandardMaterial({color:0xffd6a2,emissive:0xffaa55,emissiveIntensity:2});
    const screen = new THREE.MeshStandardMaterial({color:0x254657,emissive:0x173745,emissiveIntensity:.6});
    const floorY = -1.35;
    const floorMat = new THREE.MeshStandardMaterial({color:0x211a18,roughness:.66,metalness:.15,transparent:true,opacity:.92});
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(28,12),floorMat);
    floor.rotation.x=-Math.PI/2;floor.position.set(0,floorY,-1);floor.receiveShadow=true;studio.add(floor);
    const rod=(a:THREE.Vector3,b:THREE.Vector3,r:number,mat:THREE.Material,g:THREE.Group)=>{
      const d=b.clone().sub(a);const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),12),mat);
      m.position.copy(a.clone().add(b).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());g.add(m);return m;
    };
    const tripod=(g:THREE.Group,h:number)=>{
      for(let i=0;i<3;i++){const t=i*Math.PI*2/3;rod(new THREE.Vector3(0,h,0),new THREE.Vector3(Math.cos(t)*.58,0,Math.sin(t)*.58),.035,steel,g);}
      rod(new THREE.Vector3(0,0,0),new THREE.Vector3(0,h,0),.045,steel,g);
    };
    const gear=(x:number,z:number)=>{const g=new THREE.Group();g.position.set(x,floorY,z);studio.add(g);return g;};
    const cinema=(x:number,z:number,h:number)=>{
      const g=gear(x,z);tripod(g,h);
      box(.62,.42,.47,0,h+.24,0,dark,g);box(.29,.14,.35,0,h+.52,0,steel,g);
      const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.19,.23,.48,32),dark);barrel.rotation.x=Math.PI/2;barrel.position.set(0,h+.24,.43);g.add(barrel);
      const glass=new THREE.Mesh(new THREE.CircleGeometry(.15,32),lens);glass.position.set(0,h+.24,.68);g.add(glass);
      box(.48,.32,.055,-.42,h+.48,0,steel,g);box(.41,.25,.012,-.42,h+.48,.035,screen,g);g.rotation.y=x<0?.27:-.27;return g;
    };
    const leftCamera=cinema(-3.7,-.5,1.65);
    const rightGimbal=cinema(3.05,.25,.85);
    const light=gear(3.95,-.65);tripod(light,2.3);
    const head=new THREE.Group();head.position.y=2.35;head.rotation.y=-.38;head.rotation.x=-.16;light.add(head);
    box(.95,.95,.32,0,0,0,fabric,head);box(.8,.8,.025,0,0,.18,warm,head);
    for(let i=-3;i<=3;i++){box(.018,.8,.035,i*.1,0,.21,dark,head);box(.8,.018,.035,0,i*.1,.21,dark,head);}
    const flightCase=(x:number,z:number)=>{const g=gear(x,z);box(1.05,.57,.7,0,.3,0,dark,g);for(const sx of [-1,1]){box(.035,.59,.72,sx*.51,.3,0,steel,g);box(.1,.12,.035,sx*.3,.43,.37,steel,g);}box(1.07,.035,.72,0,.59,0,steel,g);return g;};
    const leftCase=flightCase(-2.75,.7);box(.65,.43,.05,0,.86,0,steel,leftCase);box(.58,.36,.012,0,.86,.035,screen,leftCase);
    const rightCase=flightCase(4.45,.9);
    const chair=gear(4.65,-.05);
    for(const sx of [-1,1]){rod(new THREE.Vector3(sx*.42,0,-.34),new THREE.Vector3(-sx*.42,.92,.34),.035,steel,chair);rod(new THREE.Vector3(sx*.42,0,.34),new THREE.Vector3(-sx*.42,.92,-.34),.035,steel,chair);rod(new THREE.Vector3(sx*.42,.8,-.34),new THREE.Vector3(sx*.42,1.56,-.34),.035,steel,chair);}
    box(.86,.045,.68,0,.86,0,fabric,chair);box(.84,.43,.045,0,1.34,-.34,fabric,chair);
    box(.52,.3,.05,0,.78,.2,dark,rightCase);for(let i=0;i<4;i++)box(.06,.045,.055,-.2+i*.13,.96,.2,steel,rightCase);
    const props=[leftCamera,rightGimbal,light,leftCase,rightCase,chair];
    studio.traverse(o=>{if(o instanceof THREE.Mesh&&o!==floor){o.castShadow=true;o.receiveShadow=true;}});
    drone.traverse(o=>{if(o instanceof THREE.Mesh)o.castShadow=true;});
    let mixer: THREE.AnimationMixer | undefined;
    let aircraft: THREE.Object3D | undefined;
    let disposed = false;
    const loader = new GLTFLoader();
    // Three.js no longer supports legacy specular-glossiness. Recover
    // the supplied GLB's diffuse texture via its parser, preserving UVs and skinning.
    const modelMaterials = new Set<THREE.Material>();
    loader.load('/models/flying_drone_animation.glb', async gltf => {
      if (disposed) return;
      const model = gltf.scene;
      const definitions = gltf.parser.json.materials ?? [];
      const diffuseIndex = definitions[0]?.extensions?.KHR_materials_pbrSpecularGlossiness?.diffuseTexture?.index;
      let diffuse: THREE.Texture | null = null;
      if (typeof diffuseIndex === 'number') {
        try { diffuse = await gltf.parser.getDependency('texture', diffuseIndex); if(diffuse) diffuse.colorSpace = THREE.SRGBColorSpace; } catch { /* Use graphite fallback. */ }
      }
      if (disposed) return;
      model.traverse(obj => {
        if (!(obj instanceof THREE.Mesh)) return;
        const originals = Array.isArray(obj.material) ? obj.material : [obj.material];
        const replacements = originals.map(original => {
          const index = Number(original.name.match(/material_(\d+)/)?.[1] ?? -1);
          const blade = [37,40,43,46].includes(index);
          const metal = (index >= 49 && index <= 76) || [4,5,6,7,15,16,17,18,19,20,25,26,27,28,30,31,32,38,41,44,47].includes(index);
          const camera = index === 29;
          const source = original as THREE.MeshStandardMaterial;
          const material = new THREE.MeshStandardMaterial({
            color: blade ? 0x22252a : camera ? 0x353c44 : metal ? 0x646b73 : 0x666e77,
            map: diffuse ?? source.map ?? null,
            normalMap: source.normalMap ?? null,
            aoMap: source.aoMap ?? null,
            roughness: blade ? .64 : camera ? .28 : metal ? .38 : .48,
            metalness: blade ? .12 : camera ? .35 : metal ? .65 : .25,
            envMapIntensity: .85,
            side: original.side,
          });
          modelMaterials.add(material);
          return material;
        });
        obj.material = Array.isArray(obj.material) ? replacements : replacements[0];
      });
      const sourceHover = gltf.animations.find(clip => clip.name.toLowerCase() === 'hover');
      const hover = sourceHover ? new THREE.AnimationClip('hover',sourceHover.duration,sourceHover.tracks.filter(t=>/^prop_[1-4]_jnt/i.test(t.name)&&t.name.endsWith('.quaternion'))) : undefined;
      if (!hover) return;
      mixer = new THREE.AnimationMixer(model);
      mixer.clipAction(hover).setLoop(THREE.LoopRepeat, Infinity).play();
      mixer.update(0);
      model.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(model, true);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      if (!Number.isFinite(size.length()) || size.length() < 1e-6) { mixer.stopAllAction(); mixer = undefined; return; }
      const normalized = new THREE.Group();
      model.position.sub(center);
      normalized.add(model);
      normalized.scale.setScalar(3.35 / Math.max(size.x,size.y,size.z));
      aircraft = normalized;
      drone.add(normalized);
      drone.updateMatrixWorld(true);
      groundOffset=(center.y-bounds.min.y)*normalized.scale.x;
      model.traverse(o=>{if(o instanceof THREE.Mesh)o.castShadow=true;});
      fallback.forEach(o => o.visible = false);
      el.dataset.droneAnimation = 'hover';
      el.dataset.propellerTracks = String(hover.tracks.filter(t => /^prop_[1-4]_jnt/i.test(t.name) && t.name.endsWith('.quaternion')).length);
    }, undefined, error => { console.warn('Animated drone could not load; using original drone.', error); });
    scene.add(new THREE.HemisphereLight(0xdfe8f5,0x24262b,.8));
    const key=new THREE.DirectionalLight(0xf7fbff,2.0);key.position.set(-3,5,6);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-7;key.shadow.camera.right=7;key.shadow.camera.top=5;key.shadow.camera.bottom=-5;key.shadow.bias=-.0005;scene.add(key);
    const rim=new THREE.DirectionalLight(0xff783c,1.1);rim.position.set(4,1,-4);scene.add(rim);
    const fill = new THREE.DirectionalLight(0xa9bfdc,.6); fill.position.set(3,2,5); scene.add(fill);
    const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.position.set(0,3.2,Math.max(9,14/Math.max(1,camera.aspect)));camera.lookAt(0,-.15,0);camera.updateProjectionMatrix();};
    resize();window.addEventListener('resize',resize);
    let frame=0,p=0,last=performance.now(),started=false;
    const initialScroll=window.scrollY;
    const launch=()=>{if(Math.abs(window.scrollY-initialScroll)>2)started=true;};
    window.addEventListener('scroll',launch,{passive:true});
    const tick=()=>{frame=requestAnimationFrame(tick);const now=performance.now();const dt=Math.min((now-last)/1000,.05);last=now;const rect=page.current?.getBoundingClientRect();if(!rect)return;
      const target=started?1:0;
      p+=(target-p)*(1-Math.exp(-dt*3.8));
      const lift=THREE.MathUtils.smoothstep(p,.12,.96);
      const mobile=innerWidth<768;
      const scale=mobile?.72:1;
      drone.scale.setScalar(scale);
      drone.position.set(0,floorY+groundOffset*scale+lift*1.15+(started?Math.sin(now*.0024)*.035*lift:0),0);
      drone.rotation.set(0,-.12,0);
      props.forEach(g=>g.visible=!mobile);
      for(const rotor of rotors)rotor.rotation.y+=dt*35*p;
      mixer?.update(dt*p);
      el.dataset.flightState=!started?'grounded':p<.94?'takeoff':'hover';
      renderer.render(scene,camera);
    };tick();
    return()=>{disposed=true;mixer?.stopAllAction();if(aircraft)mixer?.uncacheRoot(aircraft.children[0]);cancelAnimationFrame(frame);window.removeEventListener('resize',resize);window.removeEventListener('scroll',launch);scene.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose();});[shell,dark,lens,orange,steel,fabric,warm,screen,floorMat,...modelMaterials].forEach(m=>m.dispose());environment.dispose();renderer.dispose();renderer.domElement.remove();};
  },[page]);
  return <div ref={mount} aria-hidden="true" className="pointer-events-none absolute inset-0 z-10" />;
}
export function ProductionView({onOpenQuote}:{onOpenQuote:()=>void}) {
  const page=useRef<HTMLDivElement>(null);
  const [filter,setFilter]=useState('All work');
  const [aerialMuted,setAerialMuted]=useState(true);
  const aerialVideo=useRef<HTMLVideoElement>(null);
  return <div ref={page} className="relative bg-[#070709] text-white overflow-hidden">
    <section className="min-h-screen relative flex flex-col items-center justify-center text-center px-6 pt-28 pb-12 bg-[radial-gradient(ellipse_at_center,#382015_0%,#070709_70%)]">
      <p className="text-[#f84900] tracking-[.35em] text-xs font-bold">DESIGNER INSIGHT / PRODUCTION</p>
      <h1 className="text-5xl md:text-8xl font-black tracking-tighter mt-5">BEYOND<br/>THE FRAME.</h1>
      <div className="relative w-full max-w-7xl h-[300px] md:h-[420px] mt-3" aria-hidden="true"><Drone page={page}/></div>
      <p className="relative z-30 mb-3 text-[10px] text-neutral-400"><a href="https://sketchfab.com/3d-models/flying-drone-animation-3d24cf2b6c5d4dc78bbaca4fcdce5c0a" target="_blank" rel="noreferrer">Flying Drone animation</a> by Ervinas · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a> · scaled and integrated into scroll flight.</p>
      <p className="text-neutral-300">Photography. Cinematography. Creative Production.</p>
      <a href="#production-portfolio" className="relative z-30 mt-8 inline-flex items-center gap-2 rounded-full bg-[#f84900] px-6 py-3 font-bold">Explore production <ChevronDown size={18}/></a>
    </section>
    <section id="production-portfolio" className="max-w-7xl mx-auto px-6 py-24 scroll-mt-24">
      <p className="text-[#f84900] text-xs tracking-widest">02 / PHOTOGRAPHY</p>
      <h2 className="text-4xl md:text-6xl font-black mt-3">Moments worth keeping.</h2>
      <p className="text-neutral-400 mt-4">Explore our production categories. Portfolio imagery will be added as approved assets become available.</p>
      <div className="relative z-30 flex flex-wrap gap-2 my-10">{categories.map(c=><button key={c} aria-pressed={filter===c} onClick={()=>setFilter(c)} className={'rounded-full px-5 py-2 text-sm border '+(filter===c?'bg-[#f84900] border-[#f84900]':'border-neutral-700 bg-neutral-900')}>{c}</button>)}</div>
      <div className="grid md:grid-cols-2 gap-8">{albums.filter(a=>filter==='All work'||a.category===filter).map((a,i)=><article key={a.title} className="min-w-0"><div className={'rounded-2xl border border-neutral-800 bg-gradient-to-br from-neutral-800 to-neutral-950 flex items-center justify-center '+(i%3===0?'aspect-[4/3]':'aspect-video')}><span className="text-neutral-500 text-xs uppercase tracking-widest">Portfolio imagery pending</span></div><h3 className="text-2xl font-bold mt-4">{a.title}</h3><p className="text-neutral-400 text-sm">{a.detail}</p></article>)}</div>
    </section>
    <section className="bg-neutral-950 border-y border-neutral-800 px-6 py-24"><div className="max-w-7xl mx-auto"><p className="text-[#f84900] text-xs tracking-widest">03 / CINEMATOGRAPHY</p><h2 className="text-4xl md:text-6xl font-black my-5">Stories in motion.</h2><div className="grid md:grid-cols-3 gap-6">{['Wedding films','Commercial productions','Event highlights'].map(t=><article key={t}><div className="aspect-video bg-neutral-900 border border-neutral-800 rounded-2xl grid place-items-center text-neutral-500 text-sm">Film pending</div><h3 className="font-bold mt-3">{t}</h3></article>)}</div></div></section>
    <section className="max-w-7xl mx-auto px-6 py-24"><p className="text-[#f84900] text-xs tracking-widest">04 / AERIAL</p><h2 className="text-4xl md:text-6xl font-black my-5">Above the ordinary.</h2><div className="relative aspect-video bg-neutral-950 rounded-2xl overflow-hidden"><video ref={aerialVideo} src="/aerial-footage.mp4" autoPlay loop muted={aerialMuted} playsInline preload="auto" className="w-full h-full object-contain" aria-label="Aerial footage"/><button type="button" onClick={()=>{const video=aerialVideo.current;if(!video)return;video.muted=!video.muted;setAerialMuted(video.muted);if(video.paused)void video.play().catch(()=>{});}} aria-label={aerialMuted?'Unmute aerial footage':'Mute aerial footage'} className="absolute bottom-3 right-3 z-30 grid h-9 w-9 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">{aerialMuted?<VolumeX size={17}/>:<Volume2 size={17}/>}</button></div></section>
    <section className="text-center px-6 py-28 bg-[radial-gradient(ellipse_at_center,#382015_0%,#070709_75%)]"><h2 className="text-4xl md:text-6xl font-black">Your vision. Our production.</h2><button onClick={onOpenQuote} className="relative z-30 inline-flex items-center gap-2 bg-[#f84900] rounded-full px-7 py-4 font-bold mt-8">Start your production <ArrowUpRight size={18}/></button></section>
  </div>;
}
