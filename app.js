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
 const select=$('#spinTier');TIERS.forEach(t=>{const o=el('option','',`${t.name} (${describeSpins(t)})`);o.value=t.id;select.append(o);});
 function chosen(){return TIERS.find(t=>t.id===select.value)||TIERS[0];}
 function renderRolls(){const t=chosen();$('#availableSpins').textContent=Math.max(0,t.spins-state.rolls.length);$('#rollCount').textContent=`${state.rolls.length} / ${t.spins}`;const results=$('#results');results.replaceChildren();if(state.rolls.length){state.rolls.forEach(w=>results.append(card(w,t)));}else{const empty=el('div','empty-result');empty.append(el('strong','',t.spins?'No weapons rolled yet.':'Probation receives no spins.'),el('p','',t.spins?'Choose a faction tier and spin to see your drop.':'Select another faction tier to simulate a drop.'));results.append(empty);}$('#spinButton').disabled=state.rolling||t.spins===0||state.rolls.length>=t.spins;$('#spinButton').textContent=state.rolling?'Rolling…':state.rolls.length>=t.spins&&t.spins>0?'All spins used':'Spin weapon';select.disabled=state.rolling;$('#resetSpins').disabled=state.rolling;}
 select.addEventListener('change',()=>{state.rolls=[];renderRolls();});$('#resetSpins').addEventListener('click',()=>{state.rolls=[];renderRolls();});
 function randomIndex(n){if(n<=0)return -1;const limit=Math.floor(0x100000000/n)*n;const values=new Uint32Array(1);do{crypto.getRandomValues(values);}while(values[0]>=limit);return values[0]%n;}
 $('#spinButton').addEventListener('click',()=>{const t=chosen();if(state.rolling||state.rolls.length>=t.spins)return;const remaining=t.weapons.filter(w=>!state.rolls.some(r=>r[0]===w[0]));if(!remaining.length)return;state.rolling=true;renderRolls();const delay=window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:430;setTimeout(()=>{state.rolls.push(remaining[randomIndex(remaining.length)]);state.rolling=false;renderRolls();},delay);});
 const theme=$('#themeToggle');function applyTheme(light){document.body.classList.toggle('light',light);theme.querySelector('span').textContent=light?'☀':'☾';theme.setAttribute('aria-label',light?'Switch dark theme':'Switch light theme');try{localStorage.setItem('htown-theme',light?'light':'dark');}catch{}}let light=false;try{light=localStorage.getItem('htown-theme')==='light';}catch{}applyTheme(light);theme.addEventListener('click',()=>applyTheme(!document.body.classList.contains('light')));
 renderTabs();renderCatalog();renderRolls();setPage(location.hash.slice(1)||'catalog',false);
})();
