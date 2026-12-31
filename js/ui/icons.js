/* Icônes des menus : dessins SVG originaux (24 x 24, trait = couleur du texte) et drapeaux du jeu, posés sur les tuiles, carrousels, réglages et boutons. */
import { $ } from '../core/utils.js';
import { flag } from '../data/teams.js';

const I={
  ball:'<circle cx="12" cy="12" r="9"/><path d="M12 8l3.8 2.8-1.5 4.4H9.7l-1.5-4.4zM12 8V3.2M15.8 10.8l4.6-1.5M14.3 15.2l2.9 3.9M9.7 15.2l-2.9 3.9M8.2 10.8L3.6 9.3"/>',
  pad:'<path d="M7.5 7h9a5 5 0 0 1 4.9 4l1 4.6a2.6 2.6 0 0 1-4.6 2.1L15.6 15H8.4l-2.2 2.7a2.6 2.6 0 0 1-4.6-2.1l1-4.6a5 5 0 0 1 4.9-4zM8 9.5v3M6.5 11h3"/><circle cx="15" cy="12" r=".6"/><circle cx="17.2" cy="10" r=".6"/>',
  duo:'<circle cx="8" cy="7.5" r="3"/><circle cx="16.5" cy="7.5" r="3"/><path d="M2.5 20v-2a5.5 5.5 0 0 1 9.6-3.6M11 20v-1.500a5.3 5.3 0 0 1 10.6 0V20z"/>',
  cpu:'<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 8V4M9.5 16h5M2.5 12v4M21.5 12v4"/><circle cx="12" cy="3.2" r="1"/><circle cx="9.3" cy="12.3" r=".8"/><circle cx="14.7" cy="12.3" r=".8"/>',
  whistle:'<circle cx="9" cy="14" r="5.5"/><circle cx="9" cy="14" r="1.7"/><path d="M9 8.500h12v3.800h-6.900M13 5.500V3M9.5 5.800L8.3 3.700M16.5 5.800l1.2-2.1"/>',
  lflag:'<path d="M6 21.500V3M6 4h13v9H6M12.5 4v9M6 8.500h13"/>',
  tv:'<rect x="2.5" y="5" width="19" height="12.5" rx="2"/><path d="M8 21h8M10.2 8.500v5.500l4.5-2.750z"/>',
  cup:'<path d="M7 3.500h10v6a5 5 0 0 1-10 0zM7 5H3.500v1.500A3.5 3.5 0 0 0 7 10M17 5h3.500v1.500A3.5 3.5 0 0 1 17 10M12 14.500V18M8 20.500h8M9.5 20.500c0-1.6 1-2.5 2.5-2.500s2.5.9 2.5 2.5"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5.3 5.3 5.3 12.7 0 18M12 3c-5.3 5.3-5.3 12.7 0 18"/>',
  star:'<path d="M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.200L12 17l-5.6 3 1.2-6.200L3 9.500l6.3-.8z"/>',
  board:'<rect x="4.5" y="4.5" width="15" height="17" rx="2"/><path d="M9 4.500V3h6v1.500M8 9.500l2.5 2.500M10.5 9.500L8 12M12.5 17.500c3.5 0 3.5-3 3.5-6M14.3 13l1.7-1.8 1.7 1.8"/><circle cx="9.5" cy="17" r="1.4"/>',
  shirt:'<path d="M8.5 3.500L3 6.500l1.7 4.7 2.3-.7v10h10v-10l2.3.7L21 6.500l-5.5-3a3.6 3.6 0 0 1-7 0zM12 11v5.5"/>',
  shield:'<path d="M12 3l8 2.500v6c0 4.8-3.3 8-8 9.8-4.7-1.8-8-5-8-9.800v-6zM12 8v7M8.5 11.500h7"/>',
  list:'<circle cx="5.5" cy="6.5" r="2"/><circle cx="5.5" cy="16.5" r="2"/><path d="M10.5 5h10M10.5 8h6M10.5 15h10M10.5 18h6"/>',
  save:'<path d="M20 12a8 8 0 1 1-2.5-5.800M20 3v4.500h-4.500M10 9v6l5-3z"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2.500v3M12 18.500v3M2.5 12h3M18.5 12h3M5.3 5.300l2.1 2.100M16.6 16.600l2.1 2.100M18.7 5.300l-2.1 2.100M7.4 16.600l-2.1 2.1"/><circle cx="12" cy="12" r="6.5"/>',
  clock:'<circle cx="12" cy="13" r="8"/><path d="M12 8.500V13l3 2M9.5 2.500h5"/>',
  bars:'<path d="M5 20v-5M12 20V10M19 20V4" stroke-width="3.5"/>',
  hand:'<path d="M8 12V5.500a1.5 1.5 0 0 1 3 0V11V4a1.5 1.5 0 0 1 3 0v7V5.500a1.5 1.5 0 0 1 3 0V15a6.5 6.5 0 0 1-11.9 3.600L3 14.800a1.5 1.5 0 0 1 2.5-1.600L8 15.5"/>',
  swap:'<path d="M4 8.500h15M15 4.500l4 4-4 4M20 16H5M9 12l-4 4 4 4"/>',
  cloud:'<path d="M7 16a4 4 0 0 1 .3-8 5.5 5.5 0 0 1 10.5 1.500A3.3 3.3 0 0 1 17.5 16zM8.5 19l-1 2M12.5 19l-1 2M16.5 19l-1 2"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2.500M12 19v2.500M2.5 12H5M19 12h2.500M5.3 5.300L7 7M17 17l1.7 1.700M18.7 5.300L17 7M7 17l-1.7 1.7"/>',
  cam:'<rect x="2.5" y="7" width="13" height="10.5" rx="2"/><path d="M15.5 11l6-3.500v9.500l-6-3.5"/>',
  spark:'<path d="M10 4l1.7 4.800L16.5 10.500l-4.8 1.700L10 17l-1.7-4.800L3.5 10.500l4.8-1.700zM18 14.500l.9 2.6 2.6.9-2.6.9L18 21.500l-.9-2.6-2.6-.9 2.6-.9z"/>',
  radar:'<rect x="2.5" y="5" width="19" height="14" rx="1.5"/><path d="M12 5v14"/><circle cx="12" cy="12" r="2.5"/><circle cx="6.5" cy="9.5" r=".7"/><circle cx="17.5" cy="14.5" r=".7"/>',
  sound:'<path d="M4 9.500v5h3.500L12 18.500v-13L7.5 9.500zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.500a7.8 7.8 0 0 1 0 11"/>',
  mic:'<rect x="9" y="2.5" width="6" height="11.5" rx="3"/><path d="M5.5 11.500a6.5 6.5 0 0 0 13 0M12 18v3.500M8.5 21.500h7"/>',
  film:'<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M7.5 4.500v15M16.5 4.500v15M3 9.500h4.500M3 14.500h4.500M16.5 9.500H21M16.5 14.500H21"/>',
  play:'<path d="M7 4.500v15l12-7.500z"/>',ff:'<path d="M4 5.500v13l8-6.500zM12.5 5.500v13l8-6.500z"/>',
  redo:'<path d="M20 12a8 8 0 1 1-2.5-5.800M20 3v4.500h-4.5"/>',
  exit:'<path d="M13 4H5v16h8M10 12h11M17.5 8.500L21 12l-3.5 3.5"/>',
  home:'<path d="M3.5 11.500L12 4l8.5 7.500M6 10v10h12V10M10 20v-5.500h4V20"/>',
  pen:'<path d="M4 20l1-4.500L16 4.500l3.5 3.500L8.5 19zM13.5 7l3.5 3.5"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',check:'<path d="M4.5 12.500l5 5 10-11"/>',cross:'<path d="M6 6l12 12M18 6L6 18"/>',
  heart:'<path d="M12 20S3.5 15 3.5 9A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.5 2c0 6-8.5 11-8.5 11z"/>',
  coin:'<circle cx="12" cy="12" r="9"/><path d="M15.5 8.500a4.3 4.3 0 1 0 0 7M6.5 11h6M6.5 13.500h6"/>'
};
const svg=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;

/* compétitions : [icône, pays du drapeau] */
const COMPI={wc:['cup'],nat:['globe'],euro:['cup'],can:['cup'],copa:['cup'],ldc:['star'],uel:['cup'],my:['shield'],
  l1:['ball','FRA'],liga:['ball','ESP'],sa:['ball','ITA'],pl:['ball','ENG'],bl:['ball','GER'],
  cdf:['cup','FRA'],cdr:['cup','ESP'],cit:['cup','ITA'],fac:['cup','ENG'],dfb:['cup','GER']};
const HOMEI={quick:'ball',resume:'save',pvp:'duo',ref:'whistle',car:'board',pc:'shirt',my:'shield',tro:'cup',db:'list'};
const SETI={dur:'clock',diff:'bars',asv:'hand',tacv:'board',d2v:'shield',subv:'swap',wxv:'cloud',todv:'sun',camv:'cam',dispv:'tv',gfxv:'spark',radv:'radar',sndv:'sound',voxv:'mic',introv:'film'};
const BTNI={'a:resume':'play','a:pback':'play','a:restart':'redo','a:teams':'shirt','a:menu':'exit','a:subx':'cross','a:subm':'swap','a:quitq':'exit','a:contq':'exit',
  'c:play':'ball','c:sim':'ff','c:end':'check','c:menu':'home','k:play':'ball','k:next':'ball','k:sim':'ff','k:menu':'home','k:reset':'redo',
  'x:mysave':'save','x:pcplay':'ball','x:pcsim':'ff','x:pcreset':'redo','x:pcstay':'heart','x:pcmove':'pen','x:myauto':'spark','x:mydel':'cross','x:myedit':'pen','x:mynew':'plus','x:myplay':'ball'};
const RHI=[[/^Match/,'ball'],[/^Ambiance/,'sun'],[/^Son /,'sound'],[/^Commandes/,'pad'],[/^Crédits/,'heart'],[/buteurs|^Derniers|^Résultats/,'ball'],[/^Ligue des/,'star'],[/^Palmarès|^Compétition/,'cup'],[/^Mercato/,'coin'],[/^Effectif|intéressés/,'shirt'],[/^Historique/,'clock'],[/^Mes équipes/,'shield'],[/^Statistiques/,'bars'],[/roupe/,'list'],[/^Carrière/,'board']];

function art(b,n,c){if(!n||b.querySelector(':scope>.art'))return;const s=document.createElement('span');s.className='art';s.setAttribute('aria-hidden','true');s.innerHTML=(c?`<span class="afl">${flag({c})}</span>`:'')+svg(n);b.appendChild(s);b.classList.add('hasart')}
function lead(el,n){if(!n||el.querySelector(':scope>.bi'))return;const s=document.createElement('span');s.className='bi';s.innerHTML=svg(n);el.prepend(s)}
/* titres et boutons reconstruits par les écrans : icône devant le texte, une seule fois */
function icons(root){
  for(const b of root.querySelectorAll('button'))for(const k of['a','c','k','x'])if(b.dataset[k]){lead(b,BTNI[k+':'+b.dataset[k]]);break}
  for(const h of root.querySelectorAll('h2.rh')){const m=RHI.find(([r])=>r.test(h.textContent));m&&lead(h,m[1])}
}
for(const b of document.querySelectorAll('#home .tile')){const h=b.dataset.h||'',c=COMPI[h.slice(5)];h.startsWith('comp:')&&c?art(b,c[0],c[1]):art(b,HOMEI[h])}
for(const b of document.querySelectorAll('#comp button')){const c=COMPI[b.dataset.v];c&&art(b,c[0],c[1])}
art($('#mCpu'),'cpu');art($('#mPvp'),'duo');art($('#mCoop'),'duo');
for(const[k,n]of[['main','whistle'],['line','lflag'],['var','tv']])art($(`#refRow [data-rr="${k}"]`),n);
for(const id in SETI){const s=$('#'+id);s&&lead(s.closest('.opt'),SETI[id])}
icons(document.querySelector('#set'));
for(const id of['cupc','carc','myc','pcc','troc','box']){const el=$('#'+id);if(!el)continue;new MutationObserver(()=>icons(el)).observe(el,{childList:true,subtree:true});icons(el)}

export { icons };
