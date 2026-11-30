import React, { useEffect, useRef, useState } from 'react';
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
  const model = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = mount.current, aircraft = model.current;
    if (!el || !aircraft) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0, p = 0;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      const rect = page.current?.getBoundingClientRect();
      if (!rect) return;
      const target = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height - innerHeight)));
      p += (target - p) * .075;
      const mobile = innerWidth < 768;
      const amplitude = Math.min(innerWidth * .25, mobile ? 75 : 350);
      const x = reduced.matches ? 0 : Math.sin(p * Math.PI * 3) * amplitude;
      const y = reduced.matches ? 0 : -Math.sin(p * Math.PI * 2) * (mobile ? 28 : 65);
      const scale = reduced.matches ? 1 : 1 - p * .55;
      const tilt = reduced.matches ? 0 : Math.sin(p * 9) * 8;
      aircraft.style.transform = 'translate(-50%, -50%) translate3d(' + x + 'px,' + y + 'px,0) rotate(' + tilt + 'deg) scale(' + scale + ')';
      el.style.opacity = rect.bottom < 80 || rect.top > innerHeight || (reduced.matches && target > .07) ? '0' : '1';
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [page]);
  return <div ref={mount} className="pointer-events-none fixed inset-0 z-20 transition-opacity duration-300">
    <div ref={model} className="absolute left-1/2 top-[53%] w-[min(88vw,560px)] aspect-[16/10] overflow-hidden rounded-xl" style={{transform:'translate(-50%, -50%)', willChange:'transform'}}>
      <iframe title="Mavic 3 drone — 3D model by maks_modeller" src="https://sketchfab.com/models/4cd812b26a5c4d8e90777db3ebf0db6e/embed?autostart=1&transparent=1&ui_infos=0&ui_controls=0&ui_stop=0" className="w-full h-full border-0 pointer-events-none" allow="autoplay; fullscreen; xr-spatial-tracking" allowFullScreen tabIndex={-1}/>
    </div>
  </div>;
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
      <p className="relative z-30 mb-3 text-[10px] text-neutral-400">3D model: <a className="underline hover:text-white" href="https://sketchfab.com/3d-models/mavic-3-drone-mavic-3-4cd812b26a5c4d8e90777db3ebf0db6e" target="_blank" rel="noreferrer">Mavic 3</a> by <a className="underline hover:text-white" href="https://sketchfab.com/maks_modeller" target="_blank" rel="noreferrer">maks_modeller</a> on Sketchfab.</p>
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
