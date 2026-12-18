(() => {
 const $ = (sel) => document.querySelector(sel);
 const all = (sel) => [...document.querySelectorAll(sel)];
 const state = {page:'catalog',tier:'all',search:'',rolls:[],rolling:false};
 const map = window.WEAPON_IMAGES || {};
 const el = (tag, cls, value) => {const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;};
 const count=TIERS.reduce((sum,t)=>sum+t.weapons.length,0);
 $('#weaponCount').textContent=count;
 const describeSpins = t => t.spins===0?'No spins':`${t.spins} spins`;
 function picture(container, code, name, lazy=true){
   const missing=()=>{container.replaceChildren(el('span','image-unavailable','Image pending'));};
   if(!map[code]){missing();return;}
   const img=el('img');img.src=map[code];img.alt=name+' in-game inventory image';if(lazy)img.loading='lazy';img.addEventListener('error',missing,{once:true});container.append(img);
 }
 function card(w,t){
   const [code,name]=w;const button=el('button','weapon-card');button.type='button';button.style.setProperty('--tier',t.color);button.setAttribute('aria-label',`View ${name}, ${code}`);
   const image=el('div','weapon-image');picture(image,code,name);const info=el('div','card-info');info.append(el('span','weapon-name',name),el('span','weapon-code',code));button.append(image,info);button.addEventListener('click',()=>openDetail(w,t));return button;
 }
 function openDetail(w,t){
   $('#detailTier').textContent=`${t.name} · ${describeSpins(t)}`;$('#detailName').textContent=w[1];$('#detailCode').textContent=w[0];const image=$('#detailPicture');image.replaceChildren();picture(image,w[0],w[1],false);$('#detailDialog').showModal();
 }
 $('#closeDetail').addEventListener('click',()=>$('#detailDialog').close());
 $('#detailDialog').addEventListener('click',e=>{if(e.target===$('#detailDialog'))$('#detailDialog').close();});
 let toastTimer;function toast(value){const t=$('#toast');t.textContent=value;t.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('visible'),2000);}
 $('#copyCode').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('#detailCode').textContent);toast('Spawn code copied');}catch{const r=document.createRange();r.selectNodeContents($('#detailCode'));const s=window.getSelection();s.removeAllRanges();s.addRange(r);toast('Code selected. Press Ctrl+C to copy.');}});
 function renderTabs(){const tabs=$('#tierTabs');tabs.replaceChildren();for(const t of [{id:'all',name:'All tiers'},...TIERS]){const b=el('button','tier-tab'+(state.tier===t.id?' active':''),t.name);b.type='button';b.setAttribute('aria-pressed',String(state.tier===t.id));b.addEventListener('click',()=>{state.tier=t.id;renderTabs();renderCatalog();});tabs.append(b);}}
 function renderCatalog(){const root=$('#catalog');root.replaceChildren();let any=false;const query=state.search.toLowerCase().trim();for(const t of TIERS){if(state.tier!=='all'&&state.tier!==t.id)continue;const list=t.weapons.filter(([c,n])=>`${c} ${n}`.toLowerCase().includes(query));if(query&&!list.length)continue;any=true;const section=el('section','tier-section');section.style.setProperty('--tier',t.color);const heading=el('div','section-heading');heading.append(el('h2','',t.name),el('span','count',`${list.length} weapon${list.length===1?'':'s'}`),el('span','spin-tag',describeSpins(t)));section.append(heading);if(list.length){const grid=el('div','weapon-grid');list.forEach(w=>grid.append(card(w,t)));section.append(grid);}else{section.append(el('div','empty-tier','Probation receives no weapon spins.'));}root.append(section);}if(!any)root.append(el('div','no-match','No weapons match your search.'));}
 $('#searchInput').addEventListener('input',e=>{state.search=e.target.value;renderCatalog();});
 const pages={catalog:['Weapon','Catalog','Browse faction weapon pools by rank and see how many drops each tier receives.'],randomizer:['Faction Drop','Simulator','Roll in-game weapons from a faction tier.'],drugs:['Drug','Catalog','Drug tiers and drop pools will be added later.']};
 function setPage(page,changeHash=true){if(!pages[page])page='catalog';state.page=page;for(const p of Object.keys(pages))$('#'+p+'Page').hidden=p!==page;all('.nav-link').forEach(b=>{b.classList.toggle('active',b.dataset.page===page);if(b.dataset.page===page)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});const [first,second,subtitle]=pages[page];const title=$('#pageTitle');title.replaceChildren(document.createTextNode(first+' '),el('span','',second));$('#pageSubtitle').textContent=subtitle;$('#heroStats').hidden=page==='drugs';if(changeHash&&location.hash!=='#'+page)history.pushState({},'',`#${page}`);window.scrollTo({top:0,behavior:'instant'});}
 all('[data-page]').filter(b=>!b.classList.contains('tier-tab')).forEach(b=>b.addEventListener('click',()=>setPage(b.dataset.page)));window.addEventListener('hashchange',()=>setPage(location.hash.slice(1),false));
 const select=$('#spinTier');const viewport=$('#reelViewport');const track=$('#reelTrack');
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const INCLUDE_LOWER_TIERS=false;
 let activeReelIndex=0;
 TIERS.forEach(t=>{const o=el('option','',`${t.name} (${describeSpins(t)})`);o.value=t.id;select.append(o);});
 function chosen(){return TIERS.find(t=>t.id===select.value)||TIERS[0];}
 function poolFor(t){const ranks=INCLUDE_LOWER_TIERS?TIERS.slice(TIERS.indexOf(t)):[t];return ranks.flatMap(rank=>rank.weapons.map(weapon=>({weapon,tier:rank})));}
 function randomIndex(n){if(n<=0)return -1;const limit=Math.floor(0x100000000/n)*n;const values=new Uint32Array(1);do{crypto.getRandomValues(values);}while(values[0]>=limit);return values[0]%n;}
 function sample(pool){return pool[randomIndex(pool.length)];}
 function makeReelCard(entry){const {weapon,tier}=entry;const item=el('div','reel-card');item.style.setProperty('--tier',tier.color);const art=el('div','reel-art');picture(art,weapon[0],weapon[1],false);const name=el('div','reel-name',weapon[1]);item.append(art,name,el('span','reel-tier',tier.name));return item;}
 function rebuildReel(pool,length,winner=null,index=-1){const fragment=document.createDocumentFragment();for(let i=0;i<length;i++){const entry=i===index?winner:sample(pool);fragment.append(makeReelCard(entry));}track.replaceChildren(fragment);}
 function reelPosition(index){const card=track.children[index];if(!card||!viewport.clientWidth)return 0;return viewport.clientWidth/2-card.offsetLeft-card.offsetWidth/2;}
 function centerReel(){track.style.transform=`translateX(${reelPosition(activeReelIndex)}px)`;}
 function previewReel(){const t=chosen(),pool=poolFor(t);$('#reelDisabled').hidden=t.spins>0;viewport.hidden=t.spins===0;if(!t.spins||!pool.length){track.replaceChildren();return;}rebuildReel(pool,19);activeReelIndex=6;centerReel();}
 function renderRolls(){const t=chosen();const completed=state.rolls.length;$('#availableSpins').textContent=Math.max(0,t.spins-completed);$('#rollCount').textContent=`${completed} / ${t.spins}`;$('#spinProgress').style.width=t.spins?`${completed/t.spins*100}%`:'0%';const results=$('#results');results.replaceChildren();if(completed){state.rolls.forEach(entry=>{const c=card(entry.weapon,entry.tier);if(INCLUDE_LOWER_TIERS)c.querySelector('.card-info').append(el('span','result-tier',entry.tier.name));results.append(c);});}else{const empty=el('div','empty-result');empty.append(el('strong','',t.spins?'No weapons rolled yet.':'Probation receives no spins.'),el('p','',t.spins?'Select your faction tier and roll the full drop.':'Select another faction tier to simulate a drop.'));results.append(empty);}$('#spinButton').disabled=state.rolling||t.spins===0;$('#spinButton').textContent=state.rolling?'Spinning...':!t.spins?'No spins':completed===t.spins?'Spin again':`Spin ${t.spins} ${t.spins===1?'drop':'drops'}`;select.disabled=state.rolling;$('#resetSpins').disabled=state.rolling;$('#spinStatus').textContent=!t.spins?'No spins for this rank':state.rolling?`Spinning ${Math.min(completed+1,t.spins)} of ${t.spins}`:completed===t.spins?'Drop complete':`${t.name} ready to spin`;}
 function resetDrops(){state.rolls=[];previewReel();renderRolls();}
 select.addEventListener('change',resetDrops);$('#resetSpins').addEventListener('click',resetDrops);
 function pause(ms){return new Promise(resolve=>setTimeout(resolve,ms));}
 async function animateSpin(pool,winner){
   const landingIndex=29+randomIndex(5);
   rebuildReel(pool,landingIndex+9,winner,landingIndex);
   const start=6;activeReelIndex=start;centerReel();
   const from=reelPosition(start),to=reelPosition(landingIndex);
   const duration=reduced.matches?0:2300;
   const finish=()=>{activeReelIndex=landingIndex;centerReel();track.children[landingIndex]?.classList.add('is-winner');};
   if(!duration||!viewport.clientWidth||typeof track.animate!=='function'){finish();return;}
   const anim=track.animate([{transform:`translateX(${from}px)`},{transform:`translateX(${to}px)`}],{duration,easing:'cubic-bezier(.08,.68,.12,1)',fill:'forwards'});
   try{await anim.finished;}catch{}finally{anim.cancel();finish();}
 }
 $('#spinButton').addEventListener('click',async()=>{
   const t=chosen(),pool=poolFor(t);if(state.rolling||!t.spins||pool.length<t.spins)return;
   state.rolls=[];state.rolling=true;renderRolls();
   try{for(let i=0;i<t.spins;i++){const remaining=pool.filter(entry=>!state.rolls.some(r=>r.weapon[0]===entry.weapon[0]));const winner=sample(remaining);await animateSpin(pool,winner);state.rolls.push(winner);renderRolls();if(i<t.spins-1)await pause(reduced.matches?0:400);}}
   finally{state.rolling=false;renderRolls();}
 });
 if(typeof ResizeObserver!=='undefined'){new ResizeObserver(()=>{if(!state.rolling)centerReel();}).observe(viewport);}else window.addEventListener('resize',()=>{if(!state.rolling)centerReel();});
 const theme=$('#themeToggle');function applyTheme(light){document.body.classList.toggle('light',light);theme.querySelector('span').textContent=light?'☀':'☾';theme.setAttribute('aria-label',light?'Switch dark theme':'Switch light theme');try{localStorage.setItem('htown-theme',light?'light':'dark');}catch{}}let light=false;try{light=localStorage.getItem('htown-theme')==='light';}catch{}applyTheme(light);theme.addEventListener('click',()=>applyTheme(!document.body.classList.contains('light')));
 renderTabs();renderCatalog();resetDrops();setPage(location.hash.slice(1)||'catalog',false);
})();


