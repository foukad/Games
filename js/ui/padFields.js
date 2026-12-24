/* Champs à la manette : ✕ sur une liste, un texte ou une couleur ouvre un panneau de boutons (choix ou clavier), ○ le ferme. */
import { $ } from '../core/utils.js';

const FIELDS='select,input:not([type=checkbox]):not([type=hidden])';
const COLS=['#ffffff','#c9ced6','#6b7280','#111111','#d4252c','#7a1022','#ff7a00','#ffd23f','#2fa35b','#0b4a2a','#3ad0ff','#1d6fd6','#0b2a6b','#7d3cff','#ff6bb5','#7a4a20'];
let F=null,maj=true;
const pickOpen=()=>!!F&&!$('#pick').classList.contains('hidden');
const isField=e=>!!e&&e.matches&&e.matches(FIELDS);
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const label=f=>{const l=f.closest('label');return(l&&l.firstChild&&l.firstChild.nodeType===3?l.firstChild.textContent.trim():'')||f.getAttribute('aria-label')||f.placeholder||'Choisis'};
function el(){let p=$('#pick');if(!p){p=document.createElement('div');p.id='pick';p.className='hidden';document.body.appendChild(p);p.addEventListener('click',onClick)}return p}
function focusIn(b){if(b){b.focus({preventScroll:true});b.scrollIntoView({block:'nearest'})}}
function pickField(f){F=f;const p=el();maj=!f.value;
  if(f.tagName==='SELECT')p.innerHTML=`<div class="pk"><h2>${esc(label(f))}</h2><div class="pkl">${[...f.options].map((o,i)=>`<button data-o="${i}" class="${i===f.selectedIndex?'pri':''}">${esc(o.textContent)}</button>`).join('')}</div><p>✕ : choisir · ○ : annuler</p></div>`;
  else if(f.type==='color')p.innerHTML=`<div class="pk"><h2>${esc(label(f))}</h2><div class="pkc">${COLS.map(c=>`<button data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div><p>✕ : choisir · ○ : annuler</p></div>`;
  else p.innerHTML=`<div class="pk"><h2>${esc(label(f))}</h2><div class="pkv"></div><div class="pks"></div><div class="pkk"></div><p>✕ : taper · ○ : fermer</p></div>`;
  p.classList.remove('hidden');if(p.querySelector('.pkk')){keys();text()}focusIn(p.querySelector('.pkl .pri')||p.querySelector('.pkk button')||p.querySelector('button'))}
function keys(){const up=c=>maj?c.toUpperCase():c;$('#pick .pkk').innerHTML=['azertyuiop','qsdfghjklm',"wxcvbn'-éè",'0123456789'].map(r=>'<div>'+[...r].map(c=>`<button data-k="${esc(up(c))}">${esc(up(c))}</button>`).join('')+'</div>').join('')
  +`<div><button data-a="maj">Maj</button><button data-a="sp" class="lg">Espace</button><button data-a="del">Effacer</button><button data-a="ok" class="pri lg">OK</button></div>`}
/* texte en cours et, pour les postes de « Mon équipe », les joueurs de la liste qui correspondent */
function text(){$('#pick .pkv').textContent=F.value||' ';const L=F.list?[...F.list.options].map(o=>o.value):[],q=F.value.toLowerCase();
  $('#pick .pks').innerHTML=L.filter(v=>v.toLowerCase().includes(q)&&v!==F.value).slice(0,6).map(v=>`<button data-s="${esc(v)}">${esc(v)}</button>`).join('')}
function send(t){F.dispatchEvent(new Event(t,{bubbles:true}))}
function put(v){F.value=F.maxLength>0?v.slice(0,F.maxLength):v;send('input');text()}
function pickClose(){if(!F)return;const f=F,id=f.id;if(f.tagName!=='SELECT'&&f.type!=='color')send('change');F=null;$('#pick').classList.add('hidden');
  // l'écran a pu être reconstruit par le changement : on retrouve le champ par son id
  focusIn(f.isConnected?f:id&&document.getElementById(id))}
function onClick(e){const b=e.target.closest('button');if(!b||!F)return;const d=b.dataset;
  if(d.o!=null){F.selectedIndex=+d.o;send('input');send('change');pickClose()}
  else if(d.c){F.value=d.c;send('input');send('change');pickClose()}
  else if(d.s!=null){put(d.s);pickClose()}
  else if(d.k!=null){put(F.value+d.k);if(maj&&/\p{L}/u.test(d.k)){maj=false;relabel()}}
  else if(d.a==='maj'){maj=!maj;relabel()}
  else if(d.a==='sp'){put(F.value+' ');maj=true;relabel()}
  else if(d.a==='del'){put(F.value.slice(0,-1));if(!F.value){maj=true;relabel()}}
  else if(d.a==='ok')pickClose()}
/* majuscules ou minuscules sans recréer les touches : le focus reste en place */
function relabel(){for(const b of document.querySelectorAll('#pick [data-k]'))b.dataset.k=b.textContent=maj?b.dataset.k.toUpperCase():b.dataset.k.toLowerCase()}

export { FIELDS, isField, pickOpen, pickField, pickClose };
