(function(root){
'use strict';
function mount(container,data,options={}){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
 svg.setAttribute('viewBox','0 0 360 140');svg.setAttribute('role','img');svg.setAttribute('aria-label',options.label||'Анимация кота');svg.style.cssText='width:100%;height:100%;display:block';path.setAttribute('fill','#FDA867');svg.append(path);container.replaceChildren(svg);
 let raf=0,start=0,loop=false,speed=1,done=false;const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 function draw(t){let f;if(loop){path.setAttribute('d',data.cycle[Math.floor((t%data.period)/data.period*data.cycle.length)%data.cycle.length]);path.setAttribute('transform','translate(114 24)');}else{f=data.frames[Math.min(data.frames.length-1,Math.max(0,Math.floor(t*data.fps)))];path.setAttribute('d',f.d);path.setAttribute('transform',`translate(${f.x} ${f.y})`);}}
 function complete(){if(!done){done=true;options.onComplete?.();container.dispatchEvent(new CustomEvent('cat-animation-complete',{bubbles:true}));}}
 function tick(now){const t=(now-start)/1000*speed;draw(t);if(loop||t<data.duration)raf=requestAnimationFrame(tick);else complete();}
 function play(config={}){cancelAnimationFrame(raf);loop=!!config.loop;speed=config.speed||1;done=false;if(reduce.matches){loop=false;draw(data.duration);complete();return;}start=performance.now();draw(0);raf=requestAnimationFrame(tick);}
 function changed(){if(reduce.matches){cancelAnimationFrame(raf);loop=false;draw(data.duration);complete();}}
 reduce.addEventListener('change',changed);play();return {play,pause(){cancelAnimationFrame(raf)},seek(seconds){cancelAnimationFrame(raf);loop=false;draw(seconds)},destroy(){cancelAnimationFrame(raf);reduce.removeEventListener('change',changed);container.replaceChildren();}};
}
root.CatAnimation={mount};
})(typeof window!=='undefined'?window:globalThis);
