const $=s=>document.querySelector(s), tabs=[...document.querySelectorAll('.study-tab')];
const faq=$('.faq'), bar=$('.review'), pricing=$('.stage-pricing'), mode=$('#mode');
function jump(el){window.scrollBy({top:el.getBoundingClientRect().top-bar.offsetHeight-20,behavior:'instant'})}
function select(tab){
 const pin=faq.getBoundingClientRect().top < innerHeight*.52 ? faq : pricing;
 const y=pin.getBoundingClientRect().top;
 document.body.dataset.v=tab.dataset.n;
 tabs.forEach(t=>{t.setAttribute('aria-selected',String(t===tab));t.tabIndex=t===tab?0:-1});
 $('#study').setAttribute('aria-labelledby',tab.id);
 if(y<innerHeight)window.scrollBy({top:pin.getBoundingClientRect().top-y,behavior:'instant'});
}
function link(){history.replaceState(null,'','#'+document.body.dataset.v+(mode.getAttribute('aria-pressed')==='true'?'-join':''))}
tabs.forEach((t,i)=>{
 t.onclick=()=>{select(t);link()};
 t.onkeydown=e=>{const j={ArrowLeft:(i+4)%5,ArrowRight:(i+1)%5,Home:0,End:4}[e.key];if(j!==undefined){e.preventDefault();tabs[j].focus({preventScroll:true});tabs[j].click()}};
});
function page(join){mode.setAttribute('aria-pressed',String(join));document.querySelectorAll('.tier-cta').forEach(btn=>{const tier=btn.parentElement.querySelector('.tier-name').textContent;btn.textContent=join?'Join':'Apply';btn.setAttribute('aria-label',(join?'Join ':'Apply for ')+tier);btn.onclick=()=>$('dialog').showModal()});}
mode.onclick=()=>{page(mode.getAttribute('aria-pressed')!=='true');link()};
$('#toPrice').onclick=()=>jump(pricing);$('#toFaq').onclick=()=>jump(faq);
const hash=location.hash.slice(1);page(hash.endsWith('-join'));select(tabs.find(t=>t.dataset.n===hash[0])||tabs[0]);
const rows=[...document.querySelectorAll('.faq details')];
rows.forEach(row=>{row.addEventListener('toggle',()=>{if(!row.open)return;rows.forEach(o=>{if(o!==row)o.open=false});if(row.getBoundingClientRect().top<bar.offsetHeight)jump(row)})});
if(!location.hash || /^#[1-5]/.test(location.hash))window.addEventListener('load',()=>jump(faq),{once:true});
