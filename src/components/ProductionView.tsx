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
    const groundAnchor = () => page.current?.querySelector<HTMLElement>('[data-drone-ground]');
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
      const hover = gltf.animations.find(clip => clip.name.toLowerCase() === 'hover');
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
      fallback.forEach(o => o.visible = false);
      el.dataset.droneAnimation = 'hover';
      el.dataset.propellerTracks = String(hover.tracks.filter(t => /^prop_[1-4]_jnt/i.test(t.name) && t.name.endsWith('.quaternion')).length);
    }, undefined, error => { console.warn('Animated drone could not load; using original drone.', error); });
    scene.add(new THREE.HemisphereLight(0xdfe8f5,0x24262b,.8));
    const key=new THREE.DirectionalLight(0xf7fbff,2.0);key.position.set(-3,5,6);scene.add(key);
    const rim=new THREE.DirectionalLight(0xff783c,1.1);rim.position.set(4,1,-4);scene.add(rim);
    const fill = new THREE.DirectionalLight(0xa9bfdc,.6); fill.position.set(3,2,5); scene.add(fill);
    // A separate reflected image of the actual drone, composited below the contact line.
    const reflectionCanvas=document.createElement('canvas');
    reflectionCanvas.setAttribute('aria-hidden','true');
    Object.assign(reflectionCanvas.style,{position:'absolute',pointerEvents:'none',transform:'scaleY(-1)',transformOrigin:'center',filter:'blur(2px)',maskImage:'linear-gradient(to top, black, transparent 85%)',WebkitMaskImage:'linear-gradient(to top, black, transparent 85%)'});
    el.insertBefore(reflectionCanvas,renderer.domElement);
    const reflectionContext=reflectionCanvas.getContext('2d');
    const projectedBounds=new THREE.Box3();
    const screenPoint=new THREE.Vector3();
    const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();};
    resize();window.addEventListener('resize',resize);
    let frame=0,p=0,last=performance.now(),launch=0,landing=0,started=false;

    const tick=()=>{frame=requestAnimationFrame(tick);const now=performance.now();const dt=Math.min((now-last)/1000,.05);last=now;const rect=page.current?.getBoundingClientRect();if(!rect)return;
      const target=Math.max(0,Math.min(1,-rect.top/Math.max(1,rect.height-innerHeight)));p+=(target-p)*.075;
      el.style.opacity=rect.bottom<80||rect.top>innerHeight?'0':'1';
      const mobile=innerWidth<768;const amplitude=mobile?1.05:2.65;
      // Reverse take-off as the scroll returns to the hero; use the page's own top.
      const offset=Math.max(0,-rect.top);
      started=offset>2;
      const launchTarget=started?THREE.MathUtils.smoothstep(offset,2,Math.min(180,innerHeight*.24)):0;
      const step=dt/1.05;
      launch+=THREE.MathUtils.clamp(launchTarget-launch,-step,step);
      if(!started&&launch<.015){launch=0;p=0;landing=0;}
      const anchor=groundAnchor()?.getBoundingClientRect();
      const groundNdc=anchor ? 1-2*(anchor.top+anchor.height*.66)/innerHeight : -.42;
      const ground=new THREE.Vector3(0,groundNdc,0).unproject(camera);
      const ray=ground.sub(camera.position);
      const groundPos=camera.position.clone().addScaledVector(ray,-camera.position.z/ray.z);
      const flightPos=new THREE.Vector3(Math.sin(p*Math.PI*3)*amplitude,.35+Math.sin(p*Math.PI*2)*.65,0);
      const blend=THREE.MathUtils.smoothstep(launch,.12,1);
      drone.position.copy(groundPos).lerp(flightPos,blend);
      drone.rotation.set(THREE.MathUtils.lerp(-.33,.1+Math.sin(p*8)*.16,blend),THREE.MathUtils.lerp(0,p*2.2-.25,blend),Math.sin(p*9)*.24*blend);
      drone.scale.setScalar(THREE.MathUtils.lerp(mobile?.62:1,(mobile?.62:1)*(1-p*.55),blend));
      const destination=page.current?.querySelector<HTMLElement>('[data-drone-landing]')?.getBoundingClientRect();
      const landingTarget=destination&&started ? 1-THREE.MathUtils.smoothstep(destination.top,innerHeight*.30,innerHeight*.88) : 0;
      landing=THREE.MathUtils.lerp(landing,landingTarget,1-Math.exp(-dt*9));
      if(destination&&landing>.001){
        const x=destination.left+destination.width*.5;
        const y=destination.top+destination.height*.52;
        const projected=new THREE.Vector3(2*x/innerWidth-1,1-2*y/innerHeight,0).unproject(camera);
        const direction=projected.sub(camera.position);
        const endpoint=camera.position.clone().addScaledVector(direction,-camera.position.z/direction.z);
        const settled=THREE.MathUtils.smoothstep(landing,0,1);
        const approach=endpoint.clone(); approach.y+=Math.sin(settled*Math.PI)*.28;
        drone.position.lerp(approach,settled);
        drone.rotation.set(THREE.MathUtils.lerp(drone.rotation.x,-.14,settled),THREE.MathUtils.lerp(drone.rotation.y,0,settled),drone.rotation.z*(1-settled));
        const worldWidth=2*camera.position.length()*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*camera.aspect;
        const finalScale=Math.min(.38,destination.width*.88/innerWidth*worldWidth/3.35);
        drone.scale.setScalar(THREE.MathUtils.lerp(drone.scale.x,finalScale,settled));
      }
      const spin=THREE.MathUtils.smoothstep(launch,0,.2)*(1-THREE.MathUtils.smoothstep(landing,.65,.98));
      for(const rotor of rotors)rotor.rotation.y+=dt*27*spin;
      mixer?.update(dt*spin);
      el.dataset.flightState=landing>.98?'landed':landing>.01?'landing':launch===0?'grounded':!started?'returning-to-hero':launch<1?'takeoff':'original-flight';
      if(destination&&landing>.98){el.style.opacity=destination.bottom<0||destination.top>innerHeight?'0':'1';}
      const grounded=1-blend;
      key.color.setRGB(1,1-grounded*.13,1-grounded*.28);
      rim.intensity=1.1+grounded*.85;
      fill.color.setRGB(.66+grounded*.34,.78-grounded*.10,.86-grounded*.36);
      const bg=page.current?.querySelector<HTMLImageElement>('[data-studio-background]')?.getBoundingClientRect();
      const shadow=page.current?.querySelector<HTMLElement>('[data-drone-shadow]');
      // Fit the lowest projected model point to the studio floor, not the model center.
      const floorY=bg&&anchor?Math.min(anchor.bottom-8,Math.max(anchor.top+anchor.height*.72,bg.top+bg.height*.78)):anchor?anchor.bottom-12:innerHeight*.8;
      const sampleBounds=()=>{
        drone.updateMatrixWorld(true);
        projectedBounds.setFromObject(aircraft??drone,true);
        let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
        for(const x of [projectedBounds.min.x,projectedBounds.max.x])for(const y of [projectedBounds.min.y,projectedBounds.max.y])for(const z of [projectedBounds.min.z,projectedBounds.max.z]){
          screenPoint.set(x,y,z).project(camera);
          const sx=(screenPoint.x+1)*innerWidth/2,sy=(1-screenPoint.y)*innerHeight/2;
          left=Math.min(left,sx);right=Math.max(right,sx);top=Math.min(top,sy);bottom=Math.max(bottom,sy);
        }
        return {left,right,top,bottom};
      };
      if(grounded>.001&&landing<.01&&anchor){
        const bounds=sampleBounds();
        const shift=(bounds.bottom-floorY)*2/innerHeight*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*camera.position.length();
        drone.position.y+=shift*grounded;
      }
      const floorBounds=grounded>.001&&landing<.01&&anchor?sampleBounds():null;
      if(shadow&&anchor){
        const width=floorBounds?Math.min(anchor.width*.9,(floorBounds.right-floorBounds.left)*.86):260;
        shadow.style.width=width+'px';shadow.style.top=(floorY-anchor.top)+'px';
        shadow.style.opacity=String(grounded*(1-landing));
        shadow.style.filter='blur('+(3+blend*9)+'px)';
        shadow.style.transform='translate(-50%,-45%) scaleY('+(1+blend*.8)+')';
      }
      renderer.render(scene,camera);
      if(reflectionContext&&floorBounds&&grounded>.01&&floorY>0&&floorY<innerHeight){
        const ratio=renderer.getPixelRatio();
        const x=Math.max(0,Math.floor(floorBounds.left)),y=Math.max(0,Math.floor(floorBounds.top));
        const w=Math.min(innerWidth-x,Math.ceil(floorBounds.right)-x),h=Math.min(innerHeight-y,Math.ceil(floorBounds.bottom)-y);
        if(w>0&&h>0){
          const reflectedHeight=Math.max(1,Math.round(h*.36));
          if(reflectionCanvas.width!==w||reflectionCanvas.height!==reflectedHeight){reflectionCanvas.width=w;reflectionCanvas.height=reflectedHeight;}
          reflectionContext.clearRect(0,0,w,reflectedHeight);
          reflectionContext.drawImage(renderer.domElement,x*ratio,y*ratio,w*ratio,h*ratio,0,0,w,reflectedHeight);
          Object.assign(reflectionCanvas.style,{display:'block',left:x+'px',top:floorY+'px',width:w+'px',height:reflectedHeight+'px',opacity:String(.14*grounded)});
        }else reflectionCanvas.style.display='none';
      }else reflectionCanvas.style.display='none';
    };tick();
    return()=>{disposed=true;mixer?.stopAllAction();if(aircraft)mixer?.uncacheRoot(aircraft.children[0]);cancelAnimationFrame(frame);window.removeEventListener('resize',resize);scene.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose();});[shell,dark,lens,orange,...modelMaterials].forEach(m=>m.dispose());environment.dispose();renderer.dispose();renderer.domElement.remove();reflectionCanvas.remove();};
  },[page]);
  return <div ref={mount} aria-hidden="true" className="pointer-events-none fixed inset-0 z-20 transition-opacity duration-300" />;
}
export function ProductionView({onOpenQuote}:{onOpenQuote:()=>void}) {
  const page=useRef<HTMLDivElement>(null);
  const [filter,setFilter]=useState('All work');
  const [aerialMuted,setAerialMuted]=useState(true);
  const aerialVideo=useRef<HTMLVideoElement>(null);
  return <div ref={page} className="relative bg-[#070709] text-white overflow-hidden">
    <Drone page={page}/>
    <section className="min-h-screen relative flex flex-col items-center justify-center text-center px-6 pt-28 pb-12 bg-[radial-gradient(ellipse_at_center,#382015_0%,#070709_70%)]">
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
        <img data-studio-background src="/Cinematic%20Studio%20Gear%20on%20Warm%20Reflections.png" alt="" fetchPriority="high" className="absolute bottom-0 left-0 w-full h-auto max-w-none" style={{maskImage:'linear-gradient(to bottom, transparent 0%, black 16%)',WebkitMaskImage:'linear-gradient(to bottom, transparent 0%, black 16%)'}}/>
      </div>
      <p className="relative text-[#f84900] tracking-[.35em] text-xs font-bold">DESIGNER INSIGHT / PRODUCTION</p>
      <h1 className="relative text-5xl md:text-8xl font-black tracking-tighter mt-5">BEYOND<br/>THE FRAME.</h1>
      <div data-drone-ground className="relative h-56 md:h-72 w-full" aria-hidden="true"><div data-drone-shadow className="absolute left-1/2 top-[86%] -translate-x-1/2 w-40 md:w-64 h-5 pointer-events-none" style={{background:'radial-gradient(ellipse at 13% 50%,rgba(0,0,0,.95),transparent 22%),radial-gradient(ellipse at 87% 50%,rgba(0,0,0,.95),transparent 22%),radial-gradient(ellipse at center,rgba(0,0,0,.72),transparent 69%)',filter:'blur(3px)'}}/></div>
      <p className="relative text-neutral-300">Photography. Cinematography. Creative Production.</p>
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
    <section className="max-w-7xl mx-auto px-6 py-24"><p className="text-[#f84900] text-xs tracking-widest">04 / AERIAL</p><div className="flex items-center gap-3 md:gap-6 my-5"><h2 className="text-4xl md:text-6xl font-black">Above the ordinary.</h2><div data-drone-landing aria-hidden="true" className="relative shrink-0 w-[76px] h-14 md:w-40 md:h-[72px]"/></div><div className="relative aspect-video bg-neutral-950 rounded-2xl overflow-hidden"><video ref={aerialVideo} src="/aerial-footage.mp4" autoPlay loop muted={aerialMuted} playsInline preload="auto" className="w-full h-full object-contain" aria-label="Aerial footage"/><button type="button" onClick={()=>{const video=aerialVideo.current;if(!video)return;video.muted=!video.muted;setAerialMuted(video.muted);if(video.paused)void video.play().catch(()=>{});}} aria-label={aerialMuted?'Unmute aerial footage':'Mute aerial footage'} className="absolute bottom-3 right-3 z-30 grid h-9 w-9 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">{aerialMuted?<VolumeX size={17}/>:<Volume2 size={17}/>}</button></div></section>
    <section className="text-center px-6 py-28 bg-[radial-gradient(ellipse_at_center,#382015_0%,#070709_75%)]"><h2 className="text-4xl md:text-6xl font-black">Your vision. Our production.</h2><button onClick={onOpenQuote} className="relative z-30 inline-flex items-center gap-2 bg-[#f84900] rounded-full px-7 py-4 font-bold mt-8">Start your production <ArrowUpRight size={18}/></button></section>
  </div>;
}
