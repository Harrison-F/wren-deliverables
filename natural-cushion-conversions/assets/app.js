"use strict";
const content = document.querySelector('#content');
const dialog = document.querySelector('dialog');
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeURL = value => {const u=new URL(value,location.href); if (!['https:','http:'].includes(u.protocol)) throw Error('Invalid source URL'); return esc(u.href);};
const imageURL = value => {if (!/^assets\/images\/[a-z0-9-]+\.(webp|png|jpg)$/.test(value)) throw Error('Invalid local image'); return esc(value);};
async function load(path) {const response=await fetch(path); if(!response.ok) throw Error(`Could not load research (HTTP ${response.status}).`); return response.json();}
const intro = (title,summary,updated='',compact=false) => `<header class="intro"><h1>${esc(title)}</h1>${compact && !summary?.trim() ? '' : `<p>${esc(summary)}</p>`}${updated ? `<p class="research-updated">Sources checked ${esc(updated)}</p>`:''}</header>`;
const search = label => `<label class="search-field research-search"><span class="sr-only">${esc(label)}</span><input type="search" placeholder="${esc(label)}" aria-label="${esc(label)}"></label>`;
function collectionTabs(topic) {
 if(!Array.isArray(topic?.collectionTabs)||!topic.collectionTabs.length)return [];
 return [{id:'all',label:'All research'},...topic.collectionTabs.filter(t=>t.id!=='all')];
}
function attachSearch(topic) {
 const tabs=collectionTabs(topic),requested=new URLSearchParams(location.search).get('collection');
 let collection=tabs.some(t=>t.id===requested)?requested:tabs.some(t=>t.id===topic?.defaultCollection)?topic.defaultCollection:'all';
 let category='All';const input=document.querySelector('input[type=search]');
 const inCollection=card=>collection==='all'||(topic?.products[Number(card.dataset.productIndex)]?.collectionIds||[]).includes(collection);
 const collectionButtons=document.querySelectorAll('[data-collection-filter]');
 function markCollection(){collectionButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.collectionFilter===collection)));}
 collectionButtons.forEach(b=>b.addEventListener('click',()=>{
  collection=b.dataset.collectionFilter;
  // Preserve category unless the new collection has no products in it. Search
  // and removal state must never determine collection membership.
  if(category!=='All'&&![...document.querySelectorAll('[data-product-index]')].some(card=>inCollection(card)&&card.dataset.category===category)){
   category='All';document.querySelectorAll('[data-category-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.categoryFilter==='All')));
  }
  markCollection();apply();
 }));markCollection();
 function apply(){const term=input.value.trim().toLowerCase();let shown=0;
 document.querySelectorAll('[data-search]').forEach(card=>{card.hidden=!inCollection(card)||!card.dataset.search.includes(term)||(category!=='All'&&card.dataset.category!==category)||(card.dataset.catalogState!==undefined&&card.dataset.catalogState!==(card.parentElement.dataset.catalogView||'active'));if(!card.hidden)shown++;});
 document.querySelector('#no-results').hidden=shown>0;
 const count=document.querySelector('#catalog-count');if(count)count.textContent=`${shown}${['selected','removed'].includes(document.querySelector('.display-template')?.dataset.catalogView)?' '+document.querySelector('.display-template').dataset.catalogView:''} item${shown===1?'':'s'}`;
 }
 input.addEventListener('input',apply);
 document.querySelectorAll('[data-category-filter]').forEach(b=>b.addEventListener('click',()=>{category=b.dataset.categoryFilter;document.querySelectorAll('[data-category-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));apply();}));apply();return apply;
}
const formatUSD = value => value==null?'Price unknown':new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2}).format(value);
const productVariants = p => p.variants?.length ? p.variants : [p];
function catalogColor(p){
 const variants=productVariants(p);
 const options=variants.length>1
  ? `<span class="catalog-color-options" role="group" aria-label="Available colors">${variants.map((v,index)=>`<button type="button" class="catalog-color-option" data-color-variant="${esc(v.id)}" aria-label="Show ${esc(v.color)} color" aria-pressed="${index===0}" title="${esc(v.color)}"><span class="color-swatch" data-color-key="${esc(v.colorKey||'not-stated')}" aria-hidden="true"></span></button>`).join('')}</span>`
  : `<span class="catalog-color-single"><span class="color-swatch" data-color-key="${esc(p.colorKey||'not-stated')}" aria-hidden="true"></span></span>`;
 return `<p class="catalog-color" data-field="color">${options}<span><strong>Color</strong> · <span class="catalog-color-name">${esc(p.color||'Not stated')}</span></span></p>`;
}
function catalogMeta(p){
 const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n);
 const costMath=c=>c.shipping_note.includes('final sale')?'includes shipping':'unspecified sale terms';
 const component=c=>`<section class="build-component" data-component="${esc(c.name)}"><div class="component-content"><div class="component-copy"><p class="component-role">${esc(c.role)}</p><h3><a href="${safeURL(c.url)}" target="_blank" rel="noopener noreferrer">${esc(c.name)}</a></h3><p class="component-material">${esc(c.material)}</p></div>${c.image_record?`<a class="component-photo" href="${safeURL(c.url)}" target="_blank" rel="noopener noreferrer" aria-label="View ${esc(c.name)} at retailer"><img src="${safeURL(c.image_record.local)}" alt="${esc(c.image_record.alt)}" width="240" height="160" loading="eager"><span>${esc(c.image_record.kind)}</span></a>`:''}</div><p class="component-cost">${c.qty>1?`${esc(c.qty)} × ${money(c.unit)} each`:`${money(c.unit)} each`} · ${c.shipping===null?'freight unverified':c.shipping===0?'quoted $0 shipping':`+${money(c.shipping)} shipping`}</p><p class="component-subtotal">${money(c.subtotal_usd)} as itemized before any unresolved freight</p><details class="component-details"><summary>Price and material evidence</summary><p>${esc(c.shipping_note)}</p>${c.image_record?`<p>${esc(c.photo_label)}</p><p>Merchant media validated as a product reference. Material composition comes from the linked product listing, not a visual fiber identification.</p>`:''}<p>${esc(costMath(c))}. No tax or unstated fees have been invented for this quote.</p></details></section>`;
 return `<div class="card-head"><div class="identity"><h2><a class="product-title-link" href="${safeURL(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.name)}</a></h2></div></div><p class="catalog-store">${esc(p.store)}</p><p class="build-price">${esc(p.priceLabel)}</p><p class="build-price-caption">${p.complete_project?'Selected components and observed shipping; see exclusions':'Incomplete project · no back cushions or their covers'}</p><p class="build-badge">${esc(p.verdict)}</p><p class="build-color">${esc(p.color)}</p><p class="build-fit">${esc(p.fit)}</p><div class="build-components" aria-label="Parts to order">${p.components.map(component).join('')}</div><details class="cost-exclusions"><summary>${p.complete_project?'What this known cost excludes':'What stays outside this incomplete subtotal'}</summary><p>${esc(p.price_basis)}</p><p>These items ship separately. Review all current variants, shipping and return terms before placing any order.</p></details>`;
}
function openImage(product) {document.querySelector('#image-title').textContent=product.name;dialog.querySelector('img').src=product.image;dialog.querySelector('img').alt=product.imageAlt;document.querySelector('#image-caption').textContent=product.imageNote;dialog.showModal();}
dialog.querySelector('button').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
const photos = p => p.images?.length ? p.images : [{src:p.image,alt:p.imageAlt}];
const productURL = (p,topic) => safeURL(p.url || topic.sources.find(s=>s.id===p.sources[0]).url);
function gallery(p,topic) {
 if(p.images && !p.images.length && !p.image) return `<section class="product-gallery" aria-label="${esc(p.name)} image unavailable"><a class="portrait-wrap product-photo-link" href="${productURL(p,topic)}" target="_blank" rel="noopener noreferrer"><span class="catalog-material missing-product-image">Retailer image unavailable<br>Open selected listing →</span></a><div class="gallery-controls"><span class="gallery-count">Gallery unavailable</span></div></section>`;
 const images=photos(p);
 return `<section class="product-gallery" data-gallery="${esc(p.id)}" aria-label="${esc(p.name)} photos" aria-roledescription="carousel"><a class="portrait-wrap product-photo-link" href="${productURL(p,topic)}" target="_blank" rel="noopener noreferrer" aria-label="Shop ${esc(p.name)}"><img class="portrait" src="${imageURL(images[0].src)}" alt="${esc(images[0].alt)}"></a><div class="gallery-controls">${images.length>1?`<button class="gallery-arrow" data-step="-1" aria-label="Previous photo of ${esc(p.name)}">←</button><span class="gallery-count" aria-live="polite">1 / ${images.length}</span><button class="gallery-arrow" data-step="1" aria-label="Next photo of ${esc(p.name)}">→</button>`:'<span class="gallery-count">1 photo</span>'}<button class="gallery-expand" data-image="${esc(p.id)}" aria-label="Expand ${esc(p.name)} image">Expand</button></div></section>`;
}
function attachGalleries(topic) {
 document.querySelectorAll('[data-gallery]').forEach(el=>{
  const p=topic.products.find(p=>p.id===el.dataset.gallery);let variant=productVariants(p)[0],images=photos(variant),index=0,start=null,suppressClick=false;
  const card=el.closest('.display-card');
  function renderImage(){const im=el.querySelector('img');im.src=images[index].src;im.alt=images[index].alt;const count=el.querySelector('.gallery-count');count.textContent=images.length>1?`${index+1} / ${images.length}`:'1 photo';}
  function move(step){index=(index+step+images.length)%images.length;renderImage();}
  function showVariant(id){
   variant=productVariants(p).find(v=>v.id===id)||productVariants(p)[0];images=photos(variant);index=0;renderImage();
   card.querySelectorAll('.product-title-link,.product-photo-link').forEach(link=>link.href=safeURL(variant.url));
   card.querySelector('.catalog-price').textContent=formatUSD(variant.unitPriceUSD);
   card.querySelector('.catalog-color-name').textContent=variant.color||'Not stated';
   const lining=variant.materialCaveat||(variant.category==='Jacket'?variant.summary:'Trims not fully specified.');
   card.querySelector('.catalog-material').textContent=variant.facts.Fabric+(lining?` · ${lining}`:'');
   const deal=card.querySelector('.catalog-deal');if(deal)deal.textContent=variant.deal||'';
   card.querySelectorAll('[data-color-variant]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.colorVariant===variant.id)));
  }
  card.querySelectorAll('[data-color-variant]').forEach(button=>button.addEventListener('click',()=>showVariant(button.dataset.colorVariant)));
  el.querySelectorAll('[data-step]').forEach(b=>b.addEventListener('click',()=>move(Number(b.dataset.step))));
  el.addEventListener('keydown',e=>{if(images.length>1&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(e.key==='ArrowRight'?1:-1);}});
  const link=el.querySelector('.product-photo-link');
  link.addEventListener('touchstart',e=>{start={x:e.touches[0].clientX,y:e.touches[0].clientY};suppressClick=false;},{passive:true});
  link.addEventListener('touchend',e=>{if(!start||images.length<2)return;const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)){if(e.cancelable)e.preventDefault();suppressClick=true;move(dx<0?1:-1);}start=null;},{passive:false});
  link.addEventListener('click',e=>{if(suppressClick){e.preventDefault();suppressClick=false;}});
  el.querySelector('[data-image]').addEventListener('click',()=>openImage({...variant,image:images[index].src,imageAlt:images[index].alt}));
 });
}
function attachNaturalSort(topic) {
 const grid=content.querySelector('.display-template');
 const cards=new Map([...grid.children].map(card=>[topic.products[Number(card.dataset.productIndex)],card]));
 const buttons=content.querySelectorAll('[data-sort]');let ordering=null;
 function apply(mode) {
  ordering?.clearPressed();
  // Move existing nodes so search, gallery position and disclosures survive.
  (mode==='curated' ? CatalogOrder.reconcile(topic.defaultOrderProductIds,topic.products.map(p=>p.id)).map(id=>topic.products.find(p=>p.id===id)) : mode==='merchant' ? topic.products : sortNaturalProducts(topic.products,mode)).forEach(p=>grid.append(cards.get(p)));
  buttons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.sort===mode)));
 }
 buttons.forEach(button=>button.addEventListener('click',()=>apply(button.dataset.sort)));
 apply(['merchant','curated'].includes(topic.defaultSort) ? topic.defaultSort : 'price');
 if(false) ordering=CatalogOrder.attach(topic,grid,apply);
}
async function render() {
 const library=await load('data/library.json'); const id=new URLSearchParams(location.search).get('topic')||'natural-cushion-conversions';
 if(!id) {document.title='Research library';content.innerHTML=intro('Research library','Decisions, comparisons and the evidence behind them.')+search('Search topics')+`<section class="display-template" aria-label="Research topics">${library.topics.map(t=>`<article class="display-card" data-search="${esc((t.title+' '+t.summary).toLowerCase())}"><a class="portrait-wrap" href="?topic=${encodeURIComponent(t.id)}" aria-label="Open ${esc(t.title)}"><img class="portrait" src="${imageURL(t.image)}" alt="${esc(t.imageAlt)}"></a><div class="card-body"><div class="card-head"><div class="identity"><h2>${esc(t.title)}</h2></div></div><p class="bio">${esc(t.summary)}</p><div class="card-foot"><a class="secondary-button" href="?topic=${encodeURIComponent(t.id)}">View research →</a></div></div></article>`).join('')}</section><p id="no-results" class="empty" hidden>No matching topics.</p>`;attachSearch();return;}
 if(!library.topics.some(t=>t.id===id)||! /^[a-z0-9-]+$/.test(id)) throw Error('Topic not found. Choose a topic from the library.');
 const topic=await load(`data/topics/${id}.json`);document.title=topic.id==='harrison-clothes-contenders'?"Harrison's Clothes Contenders":topic.title+' · Research library';document.querySelector('#home-link').hidden=true;
 const compact=topic.layout==='natural-basics';
 document.body.classList.toggle('clinical-catalog',topic.clinicalCatalog===true);
 content.classList.toggle('natural-basics',compact);
 const catalog=topic.id==='mens-natural-wardrobe'||topic.catalog===true;document.body.classList.toggle('clothing-catalog',catalog);
 const recommendation=topic.recommendation || {};
 const showRecommendation=!compact || Object.values(recommendation).some(v=>typeof v==='string' && v.trim());
 content.innerHTML=intro(topic.title,catalog?'':topic.summary,catalog?'':topic.updated,compact)+(showRecommendation ? `<section class="research-recommendation"><h2>${esc(recommendation.title || "")}</h2><p>${esc(recommendation.text || "")}</p><p>${esc(recommendation.test || "")}</p></section>` : '')+(collectionTabs(topic).length?`<div class="catalog-categories collection-tabs" role="group" aria-label="Research collections">${collectionTabs(topic).map(t=>`<button type="button" data-collection-filter="${esc(t.id)}" aria-pressed="false">${esc(t.label)}</button>`).join('')}</div>`:'')+(catalog?`<div class="catalog-categories" role="group" aria-label="Build type">${[['All','All'],...([...new Set(topic.products.map(p=>p.category).filter(Boolean))].sort().map(c=>[c,({Shirt:'Shirts',Sweater:'Sweaters',Jacket:'Jackets'})[c]||c]))].map(([value,label])=>`<button type="button" data-category-filter="${value}" aria-pressed="${value==='All'}">${label}</button>`).join('')}<span id="catalog-count"></span></div>`:'')+search('Search products and criteria')+(compact ? `<div class="research-sort" role="group" aria-label="Sort products">${topic.defaultSort==='curated'?'<button type="button" data-sort="curated" aria-pressed="true" title="Shared Checkpoint 1 baseline; not continuous sync">Default order</button>':''}${['merchant','curated'].includes(topic.defaultSort)?'<button type="button" data-sort="merchant" aria-pressed="true">Merchant order</button>':''}<button type="button" data-sort="price" aria-pressed="${topic.defaultSort!=='merchant'}">Price</button><span>Known component costs · unresolved freight excluded</span></div>` : '')+`<section class="display-template" aria-label="Product comparison">${topic.products.map((p,index)=>`<article class="display-card" data-product-index="${index}" data-category="${esc(p.category||'')}" data-search="${esc([p.name,p.verdict,p.summary,...Object.values(p.facts),...productVariants(p).flatMap(v=>[v.color,v.verdict,v.summary,...Object.values(v.facts)])].join(' ').toLowerCase())}">${gallery(p,topic)}<div class="card-body">${catalog?catalogMeta(p):`<div class="card-head"><div class="identity"><h2><a class="product-title-link" href="${productURL(p,topic)}" target="_blank" rel="noopener noreferrer">${esc(p.name)}</a></h2></div></div><p class="research-verdict">${esc(p.verdict)}</p>${compact && !p.summary?.trim() ? "" : `<p class="bio">${esc(p.summary)}</p>`}<dl class="research-facts">${Object.entries(p.facts).map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`}<details class="research-details"><summary>Sources & evidence</summary>${topic.id==='usb-c-earbuds'?Object.entries(p.facts).filter(([k])=>k!=='Fabric').map(([k,v])=>`<p><strong>${esc(k)}</strong> · ${esc(v)}</p>`).join(''):catalog?`<p>${esc(p.facts.Fit)} · ${esc(p.facts.Status)}</p><p>${esc(p.attribution||'Outside-network comparator; first-party product verification, not influencer endorsement.')}</p>`:''}${p.sources.map(id=>{const s=topic.sources.find(s=>s.id===id);return `<a href="${safeURL(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)} ↗</a>${topic.id==='usb-c-earbuds'?'':`<p>${esc(s.type)} · ${esc(s.note)}</p>`}`;}).join('')}<p>Image: ${esc(p.imageNote)}</p></details></div></article>`).join('')}</section><p id="no-results" class="empty" hidden>No matching products.</p>${topic.showCollectionNotes===false?'':`<section class="research-notes"><h2>What the evidence does—and doesn’t—say</h2><p>${esc(topic.evidenceNote)}</p><p>${esc(topic.caveat)}</p>${catalog?`<details class="research-details"><summary>Research coverage & source classification</summary><p>${esc(topic.summary)}</p><p>Sources checked ${esc(topic.updated)}</p>${topic.sources.filter(s=>s.id.startsWith('expansion-')).map(s=>`<a href="${safeURL(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a><p>${esc(s.type)} · ${esc(s.note)}</p>`).join('')}</details>`:''}</section>`}` + (topic.products.length ? "" : `<details class="research-details"><summary>Screened products & exclusion reasons</summary>${topic.sources.map(s=>`<a href="${safeURL(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)} ↗</a><p>${esc(s.type)} · ${esc(s.note)}</p>`).join("")}</details>`);
 const applySearch=attachSearch(topic);attachGalleries(topic);
 if(compact) attachNaturalSort(topic);
 
 if(topic.id==='minoxidil-beard'){document.querySelector('.catalog-categories').setAttribute('aria-label','Candidate status');document.querySelector('[data-sort="integrity"]').remove();document.querySelector('.research-sort span').textContent='USD ascending · unconverted CAD and unknown last · before shipping';document.querySelector('.research-notes h2').textContent='Coverage & limits';if(topic.id==='minoxidil-beard' && topic.defaultSort==='curated'){const top=document.querySelector('[data-sort="curated"]');top.textContent='Top recommendation';top.title='Conditional lead priority, not a clinical safety ranking';document.querySelector('[data-sort="merchant"]')?.remove();document.querySelector('.research-sort span').textContent=topic.rankingRationale;}}
}
render().catch(error=>{content.innerHTML=`<section class="research-error"><h1>Research unavailable</h1><p>${esc(error.message)}</p><a class="secondary-button" href="./">Back to library</a></section>`;});
