import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ArrowUpRight, ChevronDown } from 'lucide-react';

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
    renderer.toneMappingExposure = 0.9;
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, 0.04);
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.7;
    room.dispose();
    pmrem.dispose();
    const camera = new THREE.PerspectiveCamera(38, 1, .1, 100);
    camera.position.set(0, 3.2, 9);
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
    const nativeRotors: THREE.Group[] = [];
    const loadedMaterials: THREE.Material[] = [];
    let disposed = false;
    const fallbackParts = [...drone.children];
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    loader.load('/models/mavic-cine-hd.glb', ({scene: aircraft}) => {
      if (disposed) { aircraft.traverse(o => { if(o instanceof THREE.Mesh) o.geometry.dispose(); }); return; }
      const bounds = new THREE.Box3().setFromObject(aircraft);
      const center = bounds.getCenter(new THREE.Vector3());
      const size = bounds.getSize(new THREE.Vector3());
      const normalized = new THREE.Group();
      // Use the higher-detail model's authored geometry and PBR textures.
      aircraft.position.sub(center);
      normalized.add(aircraft);
      aircraft.traverse(object => {
        if (!(object instanceof THREE.Mesh)) return;
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) {
          if (material instanceof THREE.MeshStandardMaterial) {
            material.envMapIntensity = 1;
            material.needsUpdate = true;
          }
          loadedMaterials.push(material);
        }
      });
      // Include mesh leaves as well as authored rotor groups. Use a common
      // aircraft-space pivot to avoid rotating around a remote mesh origin.
      normalized.updateMatrixWorld(true);
      const candidates: THREE.Object3D[] = [];
      const rotorPattern = /propeller|propellor|propell|rotor|blade|prop[_ .-]?\d|fan[_ .-]?\d|螺旋桨/i;
      aircraft.traverse(object => {
        const materialNames = object instanceof THREE.Mesh
          ? (Array.isArray(object.material) ? object.material : [object.material]).map(m => m.name).join(' ') : '';
        if (!rotorPattern.test(object.name + ' ' + materialNames)) return;
        if (object instanceof THREE.Mesh || object.children.length) candidates.push(object);
      });
      const roots = candidates.filter(o => !candidates.some(p => {
        if(p===o) return false;
        for(let a=o.parent;a;a=a.parent) if(a===p) return true;
        return false;
      }));
      const parts = roots.map(object => {
        const box = new THREE.Box3().setFromObject(object);
        return {object,box,center:box.getCenter(new THREE.Vector3()),size:box.getSize(new THREE.Vector3())};
      }).filter(p => !p.box.isEmpty() && p.size.x < size.x*.65 && p.size.z < size.z*.65 && p.size.y < size.y*.65);
      // Collect blade pieces belonging to each motor quadrant.
      const quadrants = new Map<string, typeof parts>();
      for(const part of parts){
        const k = (part.center.x < 0 ? 'L':'R') + (part.center.z < 0 ? 'F':'B');
        const bucket = quadrants.get(k) ?? [];
        bucket.push(part); quadrants.set(k,bucket);
      }
      if(quadrants.size === 4){
        for(const bucket of quadrants.values()){
          const combined = new THREE.Box3();
          bucket.forEach(p=>combined.union(p.box));
          const hub = combined.getCenter(new THREE.Vector3());
          const pivot = new THREE.Group();
          pivot.position.copy(normalized.worldToLocal(hub));
          normalized.add(pivot); pivot.updateMatrixWorld(true);
          bucket.forEach(p=>pivot.attach(p.object));
          nativeRotors.push(pivot);
        }
      }
      // Never rotate the whole drone or unrelated body parts.
      el.dataset.rotorCount = String(nativeRotors.length);
      normalized.scale.setScalar(3.35 / Math.max(size.x,size.y,size.z,0.001));
      fallbackParts.forEach(part => { part.visible = false; });
      drone.add(normalized);
    }, undefined, () => { /* Keep transparent native fallback if the asset is missing. */ });
    scene.add(new THREE.HemisphereLight(0xdbe6ff,0x27282b,.65));
    const key=new THREE.DirectionalLight(0xf4f7ff,2.1);key.position.set(-3,5,6);scene.add(key);
    const rim=new THREE.DirectionalLight(0xff783c,1.25);rim.position.set(4,1,-4);scene.add(rim);
    const fill = new THREE.DirectionalLight(0xa6c5ef, .7); fill.position.set(4,2,5); scene.add(fill);
    const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();};
    resize();window.addEventListener('resize',resize);
    let frame=0,p=0,last=performance.now();
    const tick=()=>{frame=requestAnimationFrame(tick);const now=performance.now();const dt=Math.min((now-last)/1000,.05);last=now;const rect=page.current?.getBoundingClientRect();if(!rect)return;
      const target=Math.max(0,Math.min(1,-rect.top/Math.max(1,rect.height-innerHeight)));p+=(target-p)*.075;
      el.style.opacity=rect.bottom<80||rect.top>innerHeight?'0':'1';
      const mobile=innerWidth<768;const amplitude=mobile?1.05:2.65;
      drone.position.set(Math.sin(p*Math.PI*3)*amplitude, -.3+Math.sin(p*Math.PI*2)*.65+Math.sin(now*.002)*.07,0);
      drone.rotation.set(.1+Math.sin(p*8)*.16,p*2.2-.25,Math.sin(p*9)*.24);
      drone.scale.setScalar((mobile?.62:1)*(1-p*.55));
      for(const rotor of rotors)rotor.rotation.y+=dt*27;
      nativeRotors.forEach(rotor=>{const direction = rotor.position.x*rotor.position.z>=0?1:-1;rotor.rotation.y=(rotor.rotation.y+dt*34*direction)%(Math.PI*2);});
      renderer.render(scene,camera);
    };tick();
    return()=>{disposed=true;cancelAnimationFrame(frame);window.removeEventListener('resize',resize);scene.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose();});[shell,dark,lens,orange,...loadedMaterials].forEach(m=>m.dispose());environment.dispose();renderer.dispose();renderer.domElement.remove();};
  },[page]);
  return <div ref={mount} aria-hidden="true" className="pointer-events-none fixed inset-0 z-20 transition-opacity duration-300" />;
}
export function ProductionView({onOpenQuote}:{onOpenQuote:()=>void}) {
  const page=useRef<HTMLDivElement>(null);
  const [filter,setFilter]=useState('All work');
  return <div ref={page} className="relative bg-[#070709] text-white overflow-hidden">
    <Drone page={page}/>
    <section className="min-h-screen relative flex flex-col items-center justify-center text-center px-6 pt-28 pb-12 bg-[radial-gradient(ellipse_at_center,#382015_0%,#070709_70%)]">
      <p className="text-[#f84900] tracking-[.35em] text-xs font-bold">DESIGNER INSIGHT / PRODUCTION</p>
      <h1 className="text-5xl md:text-8xl font-black tracking-tighter mt-5">BEYOND<br/>THE FRAME.</h1>
      <div className="h-56 md:h-72" aria-hidden="true"/>
      <p className="relative z-30 mb-3 text-[10px] text-neutral-400">Mavic 3 Cine model: <a className="underline" href="https://sketchfab.com/3d-models/mavic-3-cine-60d4a042a6eb4a1e944b1af2d4e9368b" target="_blank" rel="noreferrer">aurumjuda747</a> / <a className="underline" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. Display scale and animation adapted.</p>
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
    <section className="max-w-7xl mx-auto px-6 py-24"><p className="text-[#f84900] text-xs tracking-widest">04 / AERIAL</p><h2 className="text-4xl md:text-6xl font-black my-5">Above the ordinary.</h2><div className="aspect-video bg-gradient-to-b from-neutral-800 to-neutral-950 rounded-2xl grid place-items-center text-neutral-500 text-sm">Aerial footage pending</div></section>
    <section className="text-center px-6 py-28 bg-[radial-gradient(ellipse_at_center,#382015_0%,#070709_75%)]"><h2 className="text-4xl md:text-6xl font-black">Your vision. Our production.</h2><button onClick={onOpenQuote} className="relative z-30 inline-flex items-center gap-2 bg-[#f84900] rounded-full px-7 py-4 font-bold mt-8">Start your production <ArrowUpRight size={18}/></button></section>
  </div>;
}
