import { $, clamp, dist, rnd } from './core/utils.js';
import { GAMEKEYS, GY0, GY1, KACT, KB, KDEF, PBN, PDEF, PH, PW, mkMap } from './config/constants.js';
import { E, G, K, KF, MM, SETFROM, U, any, cfg, edge, padSeen, raf, rel, save, setG, setKF, setMM, setPadSeen, setRaf, setSETFROM } from './core/state.js';
import { COMPS, FORM, HAIR, NAMES, NATS, POSN, REGN, REGS, STATN, TEAMS, benchName, cd, flag, hx, myTeamObj, natIdx, ovr, pool, shirt, tnat, treg } from './data/teams.js';

/* plan : quel appareil pour chaque joueur, selon ce qui est branché et le choix (cfg.inA / cfg.inB) */
function ctlPlan(){const np=Math.min(2,padList().length),pv=cfg.mode!=='cpu',want=s=>{const v=cfg['in'+s.toUpperCase()];return v?v==='pad':np>0&&(s==='a'||np>1)};
  const R={a:{dev:'kb'},b:pv?{dev:'kb'}:null,np};let nx=0;
  for(const sd of pv?['a','b']:['a']){if(np>nx&&(want(sd)||!KBOK)){R[sd]={dev:'pad',pad:nx++}}}
  if(pv&&R.a.dev==='kb'&&R.b.dev==='kb'){R.a.keys='L';R.b.keys='R'}else{if(R.a.dev==='kb')R.a.keys='A';if(R.b&&R.b.dev==='kb')R.b.keys='A'}
  return R}
function ctlMaps(A,B){const P=ctlPlan(),used=[P.a,P.b].filter(r=>r&&r.dev==='pad').map(r=>r.pad),free=[0,1].filter(i=>!used.includes(i));
  /* un joueur au clavier reçoit aussi une manette libre (même branchée ou détectée après le coup d'envoi) */
  const mk=(r,sd)=>r.dev==='pad'?mkMap(null,r.pad,sd==='a'&&TOUCH):mkMap(r.keys,free.length?free.shift():null,sd==='a'&&TOUCH);const ctl=[[A,mk(P.a,'a')]];if(P.b)ctl.push([B,mk(P.b,'b')]);const pt={};for(const[tm,m]of ctl)if(m.pad!=null)pt[m.pad]=tm;return{ctl,pt}}
const TOUCH=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;if(TOUCH)document.documentElement.classList.add('touch');
const TVUA=/smart-?tv|tizen|web0s|webos|netcast|bravia|hbbtv|viera|aquos|philipstv|crkey|googletv|android tv|aft[a-z]|vidaa|roku/i.test(navigator.userAgent);
function tvOn(){const d=cfg.disp||'auto';if(d==='tv')return true;if(d==='std')return false;return TVUA||(!TOUCH&&padSeen&&innerWidth>=1500)}
function tvApply(){const on=tvOn(),D=document.documentElement;D.classList.toggle('tv',on);if(on){D.style.setProperty('--tvz',Math.max(innerWidth<1200?1.1:1.25,Math.min(2,innerHeight/720)).toFixed(2));D.style.setProperty('--tvm',Math.max(1,Math.min(1.5,innerWidth/1320)).toFixed(2))}}
addEventListener('resize',()=>{try{tvApply()}catch(e){}});
const KBOK=!TOUCH||matchMedia('(hover:hover)').matches;
const TJ={on:false,x:0,y:0,id:null,ox:0,oy:0};
const MAC=/Mac/i.test(navigator.platform||navigator.userAgent)&&!TOUCH;
let KLM=null;const AZ={KeyW:'Z',KeyA:'Q',KeyQ:'A',KeyZ:'W',KeySemicolon:'M'};
const AZERTY0=/^fr/i.test(navigator.language||'')&&!/^fr-CH/i.test(navigator.language||'');
function KL(c){if(KLM&&KLM.get(c))return KLM.get(c).toUpperCase();return(AZERTY0&&AZ[c])||c.replace('Key','')}
try{navigator.keyboard&&navigator.keyboard.getLayoutMap&&navigator.keyboard.getLayoutMap().then(m=>{KLM=m}).catch(()=>{})}catch(e){}
function PADN(){try{return[...(navigator.getGamepads?navigator.getGamepads():[])].filter(Boolean).length}catch(e){return 0}}
const pname=(code,i)=>{if(PCV&&PCV.c===code&&PCV.i===i)return PCV.n;if(CARV&&cfg.car&&TEAMS[cfg.car.club].c===code&&cfg.car.squad[i])return cfg.car.squad[i];const c=cfg.names&&cfg.names[code];return(c&&c[i]&&c[i].trim())||(NAMES[code]||[])[i]||('n°'+FORM[i][3])};
/* teint de peau par joueur (1 très clair … 6 très foncé), modifiable dans « Modifier les joueurs » */
const SKT=['#f3d1b5','#e6b48a','#c99064','#a46a42','#7a4a2a','#4e2e1a'];
const PSK={"FRA|Maignan":4,"FRA|T. Hernández":1,"FRA|Upamecano":5,"FRA|Saliba":4,"FRA|Koundé":4,"FRA|Rabiot":1,"FRA|Tchouaméni":5,"FRA|Olise":4,"FRA|Doué":5,"FRA|Mbappé":4,"FRA|Dembélé":5,"BRA|Alisson":1,"BRA|Alex Sandro":3,"BRA|Marquinhos":2,"BRA|Gabriel":3,"BRA|Wesley":4,"BRA|Bruno Guimarães":2,"BRA|Casemiro":3,"BRA|Paquetá":2,"BRA|Vinícius Jr.":5,"BRA|Matheus Cunha":2,"BRA|Raphinha":2,"ARG|E. Martínez":2,"ARG|Tagliafico":1,"ARG|Romero":2,"ARG|Otamendi":2,"ARG|Molina":2,"ARG|Mac Allister":1,"ARG|E. Fernández":2,"ARG|De Paul":2,"ARG|J. Álvarez":1,"ARG|Lautaro":2,"ARG|Messi":1,"ENG|Pickford":1,"ENG|Burn":1,"ENG|Guéhi":5,"ENG|Stones":1,"ENG|R. James":4,"ENG|Rice":1,"ENG|Anderson":1,"ENG|Bellingham":3,"ENG|Gordon":1,"ENG|Kane":1,"ENG|Saka":5,"ESP|Unai Simón":1,"ESP|Cucurella":1,"ESP|Laporte":1,"ESP|Huijsen":1,"ESP|Porro":1,"ESP|Fabián Ruiz":2,"ESP|Rodri":1,"ESP|Pedri":1,"ESP|Nico Williams":5,"ESP|Oyarzabal":1,"ESP|Lamine Yamal":4,"GER|Baumann":1,"GER|Raum":1,"GER|Rüdiger":5,"GER|Tah":4,"GER|Kimmich":1,"GER|Goretzka":1,"GER|Pavlović":1,"GER|Wirtz":1,"GER|Musiala":3,"GER|Havertz":1,"GER|Gnabry":3,"POR|Diogo Costa":1,"POR|Nuno Mendes":4,"POR|Rúben Dias":1,"POR|Inácio":1,"POR|Cancelo":2,"POR|João Neves":1,"POR|Vitinha":1,"POR|Bruno Fernandes":1,"POR|Rafael Leão":4,"POR|Ronaldo":2,"POR|Bernardo Silva":1,"NED|Verbruggen":1,"NED|Van de Ven":1,"NED|Van Dijk":4,"NED|Van Hecke":1,"NED|Dumfries":4,"NED|Reijnders":2,"NED|De Jong":1,"NED|Gravenberch":5,"NED|Gakpo":4,"NED|Depay":4,"NED|Malen":4,"BEL|Courtois":1,"BEL|Theate":1,"BEL|Debast":1,"BEL|Faes":1,"BEL|Castagne":1,"BEL|Tielemans":2,"BEL|Onana":5,"BEL|De Bruyne":1,"BEL|Doku":5,"BEL|Lukaku":5,"BEL|Trossard":1,"MAR|Bounou":2,"MAR|Mazraoui":2,"MAR|Aguerd":3,"MAR|El Yamiq":2,"MAR|Hakimi":3,"MAR|Ounahi":3,"MAR|Amrabat":2,"MAR|El Khannouss":2,"MAR|Ez Abde":3,"MAR|En-Nesyri":3,"MAR|Brahim Díaz":2,"SEN|É. Mendy":6,"SEN|Jakobs":4,"SEN|Koulibaly":6,"SEN|Niakhaté":5,"SEN|Diatta":6,"SEN|P. M. Sarr":5,"SEN|I. Gueye":6,"SEN|L. Camara":6,"SEN|Mané":6,"SEN|N. Jackson":5,"SEN|I. Ndiaye":5,"ALG|Mandréa":2,"ALG|Aït-Nouri":2,"ALG|Mandi":2,"ALG|Bensebaini":2,"ALG|Atal":2,"ALG|Zerrouki":2,"ALG|Bennacer":2,"ALG|Aouar":2,"ALG|Gouiri":3,"ALG|Amoura":2,"ALG|Mahrez":3,"CIV|Y. Fofana":6,"CIV|G. Konan":5,"CIV|Ndicka":5,"CIV|Kossounou":5,"CIV|Singo":5,"CIV|S. Fofana":5,"CIV|Kessié":6,"CIV|Sangaré":5,"CIV|Adingra":5,"CIV|Haller":4,"CIV|A. Diallo":5,"NGA|Nwabali":6,"NGA|Sanusi":6,"NGA|Troost-Ekong":5,"NGA|Bassey":5,"NGA|Osayi-Samuel":5,"NGA|Iwobi":5,"NGA|Ndidi":6,"NGA|Onyedika":6,"NGA|Lookman":5,"NGA|Osimhen":6,"NGA|Chukwueze":6,"CMR|Onana":6,"CMR|Tolo":5,"CMR|Castelletto":4,"CMR|Ngadeu":6,"CMR|Fai":6,"CMR|Gouet":5,"CMR|Anguissa":6,"CMR|Baleba":6,"CMR|Toko Ekambi":5,"CMR|Aboubakar":6,"CMR|Mbeumo":5,"USA|Turner":1,"USA|Robinson":1,"USA|Richards":4,"USA|Ream":1,"USA|Dest":4,"USA|McKennie":4,"USA|Adams":4,"USA|Reyna":2,"USA|Pulisic":1,"USA|Balogun":4,"USA|Weah":5,"MEX|Malagón":3,"MEX|Gallardo":3,"MEX|Montes":3,"MEX|Vásquez":3,"MEX|J. Sánchez":3,"MEX|L. Chávez":3,"MEX|E. Álvarez":3,"MEX|Romo":3,"MEX|A. Vega":3,"MEX|R. Jiménez":3,"MEX|Quiñones":5,"COL|C. Vargas":3,"COL|Mojica":4,"COL|D. Sánchez":5,"COL|Lucumí":5,"COL|D. Muñoz":4,"COL|Lerma":5,"COL|R. Ríos":3,"COL|James Rodríguez":2,"COL|Luis Díaz":3,"COL|Durán":4,"COL|J. Arias":5,"SUI|Kobel":1,"SUI|R. Rodríguez":2,"SUI|Akanji":4,"SUI|Elvedi":1,"SUI|Widmer":1,"SUI|Freuler":1,"SUI|Xhaka":1,"SUI|Zakaria":4,"SUI|R. Vargas":4,"SUI|Embolo":5,"SUI|Ndoye":4,"PAR|Chevalier":1,"PAR|N. Mendes":4,"PAR|Pacho":5,"PAR|Marquinhos":2,"PAR|Hakimi":3,"PAR|Vitinha":1,"PAR|J. Neves":1,"PAR|Zaïre-Emery":4,"PAR|Kvaratskhelia":1,"PAR|Dembélé":5,"PAR|Doué":5,"MRS|Rulli":1,"MRS|Emerson":3,"MRS|Aguerd":3,"MRS|Balerdi":1,"MRS|Murillo":4,"MRS|Højbjerg":1,"MRS|Kondogbia":5,"MRS|O'Riley":1,"MRS|Paixão":3,"MRS|Aubameyang":4,"MRS|Greenwood":4,"LYO|Greif":1,"LYO|Abner":4,"LYO|Niakhaté":5,"LYO|Mata":1,"LYO|Maitland-Niles":4,"LYO|Tolisso":3,"LYO|Morton":1,"LYO|Šulc":1,"LYO|M. Fofana":5,"LYO|Satriano":1,"LYO|Moreira":4,"MON|Köhn":1,"MON|Henrique":3,"MON|Salisu":5,"MON|Kehrer":1,"MON|Vanderson":4,"MON|Camara":5,"MON|Zakaria":4,"MON|Golovin":1,"MON|Akliouche":2,"MON|Balogun":4,"MON|Minamino":2,"LIL|Özer":2,"LIL|Perraud":1,"LIL|Mandi":2,"LIL|Ngoy":5,"LIL|Meunier":1,"LIL|Mukau":5,"LIL|André":3,"LIL|Haraldsson":1,"LIL|Fernandez-Pardo":1,"LIL|Giroud":1,"LIL|Sahraoui":2,"LEN|Risser":1,"LEN|Udol":4,"LEN|Sarr":5,"LEN|Gradit":1,"LEN|Aguilar":1,"LEN|Thomasson":1,"LEN|Sangaré":5,"LEN|Thauvin":1,"LEN|Saïd":4,"LEN|Édouard":4,"LEN|Machado":3,"NIC|Diouf":5,"NIC|Bard":4,"NIC|Dante":4,"NIC|Abdelmonem":3,"NIC|Clauss":1,"NIC|Boudaoui":2,"NIC|Rosario":4,"NIC|Sanson":1,"NIC|Boga":4,"NIC|Moffi":5,"NIC|Diop":5,"REN|Samba":5,"REN|Merlin":1,"REN|Jacquet":1,"REN|Seidu":5,"REN|Frankowski":1,"REN|Camara":5,"REN|S. Fofana":5,"REN|Blas":1,"REN|Al Tamari":3,"REN|Embolo":5,"REN|Lepaul":4,"MAD|Courtois":1,"MAD|Carreras":1,"MAD|Huijsen":1,"MAD|Rüdiger":5,"MAD|Alexander-Arnold":2,"MAD|Valverde":2,"MAD|Tchouaméni":5,"MAD|Bellingham":3,"MAD|Vinícius Jr.":5,"MAD|Mbappé":4,"MAD|Güler":1,"BAR|Joan García":1,"BAR|Balde":4,"BAR|Cubarsí":1,"BAR|E. García":1,"BAR|Koundé":4,"BAR|Pedri":1,"BAR|F. de Jong":1,"BAR|Fermín":1,"BAR|Raphinha":2,"BAR|Lewandowski":1,"BAR|Yamal":4,"MAT|Oblak":1,"MAT|Hancko":1,"MAT|Le Normand":1,"MAT|Giménez":2,"MAT|Llorente":1,"MAT|Gallagher":1,"MAT|Koke":1,"MAT|Baena":1,"MAT|Giuliano":1,"MAT|J. Álvarez":1,"MAT|Almada":2,"BIL|Unai Simón":1,"BIL|Yuri":1,"BIL|Vivian":1,"BIL|Paredes":1,"BIL|Gorosabel":1,"BIL|Ruiz de Galarreta":1,"BIL|Jauregizar":1,"BIL|Sancet":1,"BIL|N. Williams":5,"BIL|Guruzeta":1,"BIL|I. Williams":5,"VIL|L. Júnior":3,"VIL|Cardona":1,"VIL|Marín":1,"VIL|Veiga":1,"VIL|Mouriño":1,"VIL|Parejo":1,"VIL|Comesaña":1,"VIL|Gueye":6,"VIL|Moleiro":1,"VIL|Mikautadze":1,"VIL|Pépé":4,"SEV|Vieites":1,"SEV|R. Rodríguez":2,"SEV|Bartra":1,"SEV|Natan":3,"SEV|Bellerín":1,"SEV|Fornals":1,"SEV|Amrabat":2,"SEV|Isco":1,"SEV|Ez Abde":3,"SEV|Bakambu":5,"SEV|Antony":3,"SSE|Remiro":1,"SSE|Aihen":1,"SSE|Zubeldia":1,"SSE|Caleta-Car":1,"SSE|Aramburu":3,"SSE|Turrientes":1,"SSE|Gorrotxategi":1,"SSE|Brais Méndez":1,"SSE|Barrenetxea":1,"SSE|Oyarzabal":1,"SSE|Kubo":2,"NER|Sommer":1,"NER|Dimarco":1,"NER|Bastoni":1,"NER|Akanji":4,"NER|Dumfries":4,"NER|Barella":1,"NER|Çalhanoğlu":1,"NER|Mkhitaryan":1,"NER|M. Thuram":4,"NER|Lautaro":2,"NER|Esposito":1,"ROS|Maignan":4,"ROS|Estupiñán":4,"ROS|Tomori":4,"ROS|Gabbia":1,"ROS|Saelemaekers":1,"ROS|Loftus-Cheek":5,"ROS|Modrić":1,"ROS|Fofana":5,"ROS|Leão":4,"ROS|S. Giménez":2,"ROS|Pulisic":1,"TUR|Di Gregorio":1,"TUR|Cambiaso":1,"TUR|Bremer":4,"TUR|Gatti":1,"TUR|Kalulu":4,"TUR|Locatelli":1,"TUR|K. Thuram":4,"TUR|Koopmeiners":1,"TUR|Yıldız":1,"TUR|Vlahović":1,"TUR|Conceição":1,"NAP|Milinković-Savić":1,"NAP|Olivera":1,"NAP|Buongiorno":1,"NAP|Rrahmani":1,"NAP|Di Lorenzo":1,"NAP|McTominay":1,"NAP|Lobotka":1,"NAP|De Bruyne":1,"NAP|Neres":3,"NAP|Højlund":1,"NAP|Politano":1,"ROM|Svilar":1,"ROM|Angeliño":1,"ROM|Mancini":1,"ROM|Ndicka":5,"ROM|Çelik":1,"ROM|Koné":5,"ROM|Cristante":1,"ROM|Pellegrini":1,"ROM|Soulé":1,"ROM|Dovbyk":1,"ROM|Dybala":1,"BER|Carnesecchi":1,"BER|Zappacosta":1,"BER|Hien":5,"BER|Djimsiti":1,"BER|Bellanova":1,"BER|De Roon":1,"BER|Ederson":3,"BER|De Ketelaere":1,"BER|Lookman":5,"BER|Scamacca":1,"BER|Sulemana":5,"AIG|Provedel":1,"AIG|Tavares":4,"AIG|Romagnoli":1,"AIG|Gila":1,"AIG|Marušić":1,"AIG|Guendouzi":3,"AIG|Rovella":1,"AIG|Dele-Bashiru":5,"AIG|Zaccagni":1,"AIG|Castellanos":1,"AIG|Cancellieri":1,"FLO|De Gea":1,"FLO|Gosens":1,"FLO|Pongračić":1,"FLO|Ranieri":1,"FLO|Dodô":4,"FLO|Fagioli":1,"FLO|Mandragora":1,"FLO|Gudmundsson":1,"FLO|Fazzini":1,"FLO|Kean":5,"FLO|Piccoli":1,"MCH|Donnarumma":1,"MCH|O'Reilly":1,"MCH|Gvardiol":1,"MCH|Dias":1,"MCH|Nunes":2,"MCH|Reijnders":2,"MCH|Rodri":1,"MCH|Foden":1,"MCH|Doku":5,"MCH|Haaland":1,"MCH|Cherki":2,"LIV|Alisson":1,"LIV|Kerkez":1,"LIV|Van Dijk":4,"LIV|Konaté":5,"LIV|Frimpong":4,"LIV|Mac Allister":1,"LIV|Gravenberch":5,"LIV|Wirtz":1,"LIV|Gakpo":4,"LIV|Isak":4,"LIV|Salah":3,"LGU|Raya":1,"LGU|Calafiori":1,"LGU|Gabriel":3,"LGU|Saliba":4,"LGU|Timber":4,"LGU|Rice":1,"LGU|Zubimendi":1,"LGU|Ødegaard":1,"LGU|Eze":4,"LGU|Gyökeres":1,"LGU|Saka":5,"LBL|Sánchez":1,"LBL|Cucurella":1,"LBL|Colwill":1,"LBL|Chalobah":4,"LBL|James":4,"LBL|Enzo Fernández":2,"LBL|Caicedo":4,"LBL|Palmer":1,"LBL|Garnacho":2,"LBL|João Pedro":3,"LBL|Estêvão":3,"MUC|Neuer":1,"MUC|Davies":6,"MUC|Upamecano":5,"MUC|Tah":4,"MUC|Laimer":1,"MUC|Kimmich":1,"MUC|Pavlović":1,"MUC|Musiala":3,"MUC|L. Díaz":3,"MUC|Kane":1,"MUC|Olise":4,"DOR|Kobel":1,"DOR|Svensson":1,"DOR|Schlotterbeck":1,"DOR|Anton":1,"DOR|Ryerson":1,"DOR|Sabitzer":1,"DOR|Nmecha":4,"DOR|Brandt":1,"DOR|Adeyemi":4,"DOR|Guirassy":5,"DOR|Beier":1};
const pskin=(code,i)=>{if(PCV&&PCV.c===code&&PCV.i===i)return PCV.sk||3;const c=cfg.skins&&cfg.skins[code];if(c&&c[i])return c[i];const n=pname(code,i);return PSK[code+'|'+n]||(CARV&&cfg.car?Object.entries(PSK).find(([k])=>k.endsWith('|'+n))?.[1]:0)||Object.entries(PSK).find(([k])=>k.endsWith('|'+n))?.[1]||(code==='JPN'?2:2)};
function editor(s){
  const box=$('#ed'+s);if(!box||box.classList.contains('hidden'))return;const code=TEAMS[cfg[s]].c;box.innerHTML='';
  POSN.forEach((lab,i)=>{const l=document.createElement('label');l.textContent=`${lab} (n°${FORM[i][3]})`;const inp=document.createElement('input');inp.value=pname(code,i);inp.maxLength=22;
    inp.addEventListener('input',()=>{cfg.names=cfg.names||{};cfg.names[code]=cfg.names[code]||[];cfg.names[code][i]=inp.value;save();upSel()});l.appendChild(inp);
    const sel=document.createElement('select');sel.className='skin';sel.setAttribute('aria-label','Teint de peau');['Très clair','Clair','Mat','Brun','Foncé','Très foncé'].forEach((t,k)=>{const op=document.createElement('option');op.value=k+1;op.textContent='● '+t;op.style.color=SKT[k];sel.appendChild(op)});
    const upSel=()=>{sel.value=pskin(code,i);sel.style.color=SKT[sel.value-1]};upSel();sel.addEventListener('change',()=>{cfg.skins=cfg.skins||{};cfg.skins[code]=cfg.skins[code]||[];cfg.skins[code][i]=+sel.value;save();sel.style.color=SKT[sel.value-1]});l.appendChild(sel);box.appendChild(l)});
  const r=document.createElement('button');r.className='edit';r.textContent='Rétablir les noms et teints';r.addEventListener('click',e=>{e.stopPropagation();if(cfg.names)delete cfg.names[code];if(cfg.skins)delete cfg.skins[code];save();editor(s)});box.appendChild(r);
}
function panel(s){
  const cpu=cfg.mode==='cpu', lab=REFON?(s==='a'?'Équipe 1':'Équipe 2'):s==='a'?'Joueur 1':(cpu?'Ordinateur':'Joueur 2'), col=s==='a'?'var(--p1)':(cpu?'#c9d6cd':'var(--p2)');
  $('#tp'+s).innerHTML=`<h2>Équipe ${s==='a'?1:2}<i style="background:${col}">${lab}</i></h2>
  <div class="cur"><button class="arr" data-s="${s}" data-d="-1" aria-label="Équipe précédente">◀</button><div class="idn" id="id${s}"></div><button class="arr" data-s="${s}" data-d="1" aria-label="Équipe suivante">▶</button></div>
  <div class="inrow" id="in${s}"></div>
  <div class="bars" id="bars${s}"></div>
  <button class="edit" data-ed="${s}">Modifier les joueurs</button><div class="ed hidden" id="ed${s}"></div>
  <div class="grid">${pool().map(i=>[TEAMS[i],i]).map(([t,i])=>`<button class="ch" data-s="${s}" data-i="${i}" aria-pressed="false" title="${t.n}">${flag(t)}<span>${t.c}</span></button>`).join('')}</div>`;
  upd(s);updIn();
}
const SELR={a:false,b:false};
function updIn(){const P=ctlPlan(),pv=cfg.mode!=='cpu';for(const sd of ['a','b']){const el=$('#in'+sd);if(!el)continue;const r=P[sd];
  if(!r||(!pv&&sd==='b')){el.innerHTML='';continue}
  const lab=r.dev==='pad'?`🎮 Manette ${r.pad+1}`:TOUCH&&!KBOK?'👆 Tactile':r.keys==='L'?'⌨ Clavier (gauche : ZQSD)':r.keys==='R'?'⌨ Clavier (droite : flèches)':'⌨ Clavier';
  const choice=P.np>0&&KBOK;
  el.innerHTML=`<span class="inl">Commandes</span>`+(choice?`<span class="seg inseg"><button data-in="kb" data-s="${sd}" aria-pressed="${r.dev==='kb'}">⌨ Clavier</button><button data-in="pad" data-s="${sd}" aria-pressed="${r.dev==='pad'}">🎮 Manette</button></span>`:'')+`<b class="indev">${lab}</b>`+(pv?`<b class="rdy${SELR[sd]?' on':''}">${SELR[sd]?'Prêt ✓':'Choisis ton équipe'}</b>`:'')}}
function upd(s){
  const t=TEAMS[cfg[s]];
  $('#id'+s).innerHTML=`${flag(t)}<div><div class="nm">${t.n}</div><div class="kit">${shirt(t.k)}Domicile ${shirt(t.a)}Extérieur</div></div><div class="ovr"><b>${ovr(t)}</b><small>Note</small></div>`;
  $('#bars'+s).innerHTML=t.s.map((v,i)=>`<div class="bar"><span>${STATN[i]}</span><div><i style="width:${(v-60)/35*100}%"></i></div><span>${v}</span></div>`).join('');
  document.querySelectorAll(`#tp${s} .ch`).forEach(b=>b.setAttribute('aria-pressed',+b.dataset.i===cfg[s]));
  editor(s);
}
const K1=`<kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd>`, K2=`<kbd>↑</kbd><kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd>`;
function help(){
  try{tvApply()}catch(e){}
  const cpu=cfg.mode==='cpu';
  $('#tpb').querySelector('h2 i').textContent=cpu?'Ordinateur':'Joueur 2';
  $('#diffRow').classList.toggle('hidden',!cpu);
  $('#mCpu').setAttribute('aria-pressed',cpu);$('#mPvp').setAttribute('aria-pressed',!cpu);
  const tch=TOUCH?`<div><b>Sur téléphone</b>Tiens le téléphone en paysage. Glisse le pouce à gauche de l'écran pour courir. Les boutons à droite changent selon l'action : avec le ballon, Passe (à terre), Lob (passe lobée), Tir (maintenir pour doser) et Geste (geste technique). En défense, ils deviennent Tacle, Presser (maintenir), Glissé et Changer. Sprint reste toujours là.${cpu?'':' En mode 2 joueurs, le joueur 2 a besoin d’un clavier.'}</div>`:'';
  const pd=`<div><b>Manette PS4${padSeen?' (connectée)':''}</b>Stick gauche ou croix directionnelle courir · <b style="display:inline">Avec le ballon</b> : ✕ passe · ○ tir · □ lob · △ passe en profondeur · R1 geste technique · <b style="display:inline">En défense</b> : ✕ presser · ○ tacle · □ tacle glissé · △ ou L1 changer de joueur · R2 sprint · Options pause. Dans les menus : croix ou stick pour choisir, ✕ pour valider, Options pour lancer le match. En 2 joueurs, la manette 2 contrôle le joueur 2.</div>`;
  const tip=tch+pd+`<div><b>Conseils</b>Maintiens le tir pour le doser : la jauge au-dessus du joueur passe au rouge quand la frappe risque de partir au-dessus. Les passes longues sont lobées. Presse le tir juste avant de recevoir le ballon pour une frappe en une touche.</div>`;
  const sk=`<div><b>Gestes techniques</b><kbd>F</kbd> (ou <kbd>U</kbd>) avec le ballon. Sans direction : roulette. Direction sur le côté : crochet. Vers l'avant : passement de jambes, ou petit pont si un défenseur est collé. Vers l'arrière : râteau.</div><div><b>Passes et tirs</b><kbd>C</kbd> passe à terre · <kbd>V</kbd> passe lobée · <kbd>Maj</kbd> + <kbd>C</kbd> passe en profondeur. Un tir placé (jauge courte) est enroulé, une frappe forte part plus droit.</div>`;
  $('#help').innerHTML=cpu?`<div><b>En attaque</b>${K1} ou ${K2} courir · <kbd>C</kbd>/<kbd>K</kbd> passe à terre · <kbd>V</kbd>/<kbd>O</kbd> passe lobée · <kbd>Espace</kbd>/<kbd>L</kbd> tir · <kbd>F</kbd>/<kbd>U</kbd> geste technique · <kbd>Maj</kbd>/<kbd>J</kbd> sprint</div><div><b>En défense</b><kbd>C</kbd>/<kbd>K</kbd> tacle · <kbd>V</kbd>/<kbd>O</kbd> presser (maintenir) · <kbd>Espace</kbd>/<kbd>L</kbd> tacle glissé · <kbd>E</kbd>/<kbd>I</kbd> ou <kbd>F</kbd>/<kbd>U</kbd> changer de joueur · <kbd>Échap</kbd> pause</div>${sk}${tip}`
  :`<div><b>Joueur 1 (gauche du clavier)</b>${K1} courir · <kbd>C</kbd> passe ou tacle · <kbd>V</kbd> lob ou presser · <kbd>Espace</kbd> tir ou tacle glissé · <kbd>F</kbd> geste · <kbd>Maj gauche</kbd> sprint · <kbd>E</kbd> changer</div><div><b>Joueur 2 (droite du clavier)</b>${K2} courir · <kbd>K</kbd> passe ou tacle · <kbd>O</kbd> lob ou presser · <kbd>L</kbd> tir ou tacle glissé · <kbd>U</kbd> geste · <kbd>J</kbd> sprint · <kbd>I</kbd> changer</div>${sk}${tip}`;
  document.querySelectorAll('#dur button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===cfg.dur));
  document.querySelectorAll('#diff button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===cfg.diff));
  document.querySelectorAll('#comp button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===cfg.comp));
  document.querySelectorAll('#radv button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.v==='1')===(cfg.radar!==false)));
  document.querySelectorAll('#dispv button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===(cfg.disp||'auto')));
  document.querySelectorAll('#gfxv button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===(cfg.gfx==='eco'?'eco':'auto')));setTimeout(mcarRender,0);
  document.querySelectorAll('#subv button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===cfg.subs));
  document.querySelectorAll('#asv button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===cfg.assist));
  document.querySelectorAll('#wxv button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===cfg.wx));
  document.querySelectorAll('#todv button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===cfg.tod));
  document.querySelectorAll('#tacv button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===(cfg.tac||'eq')));
  document.querySelectorAll('#d2v button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===(cfg.d2||'auto')));
  document.querySelectorAll('#camv button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===cfg.cam));
  const gc=$('#goC');gc.textContent='Lancer : '+COMPS[cfg.comp].run;gc.classList.toggle('hidden',MM!=='comp');$('#go').classList.toggle('hidden',MM==='comp');$('#goR').classList.add('hidden');
  $('#modesRow').classList.toggle('hidden',MM==='comp');$('#compRow').classList.toggle('hidden',MM==='comp');
  try{document.querySelectorAll('#sndv button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.v==='1')===snd));document.querySelectorAll('#voxv button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.v==='1')===voiceOn));document.querySelectorAll('#voxt button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.v==='ia')===(cfg.vox!==false)));document.querySelectorAll('#introv button').forEach(b=>b.dataset.v!=='play'&&b.setAttribute('aria-pressed',(b.dataset.v==='1')===(cfg.intro!==false)))}catch(e){}
}
panel('a');panel('b');help();
/* carrousels de la page match (mode, équipes) */
const mcarItems=R=>[...R.querySelectorAll('.rtrack>button')].filter(b=>!b.classList.contains('hidden'));
function mcarRender(){document.querySelectorAll('#menu .mrub').forEach(R=>{const T=mcarItems(R);if(!T.length)return;let i=T.findIndex(b=>b.getAttribute('aria-pressed')==='true');if(i<0)i=0;
  const rt=R.querySelector('.rtile'),tr=R.querySelector('.rtrack');if(rt&&tr&&rt.clientWidth){const W=rt.clientWidth,cw=T[i].offsetWidth,tot=T.length*(cw+12)-12;tr.style.transform=`translateX(${tot<=W?0:clamp((W-cw)/2-i*(cw+12),W-tot,0)}px)`}
  R.querySelector('.rdots').innerHTML=T.length>8?'':T.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join('');const nx=T[(i+1)%T.length];R.querySelector('.rsub').textContent=`${i+1} / ${T.length} · suivant : ${nx.querySelector('b').textContent}`})}
function mcarStep(R,d){const T=mcarItems(R);if(!T.length)return;let i=T.findIndex(b=>b.getAttribute('aria-pressed')==='true');i=((i<0?0:i)+d+T.length)%T.length;T[i].click()}
document.querySelectorAll('#menu .mrub .rtile').forEach(rt=>{let x0=null,y0=0;rt.addEventListener('touchstart',e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});rt.addEventListener('touchend',e=>{if(x0===null)return;const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;x0=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)){mcarStep(rt.closest('.mrub'),dx<0?1:-1)}},{passive:true})});
addEventListener('resize',()=>{try{mcarRender()}catch(e){}});
const menuClick=e=>{
  const b=e.target.closest('button');if(!b)return;if(b.dataset.mc){mcarStep(b.closest('.mrub'),+b.dataset.mc);return}
  if(b.dataset.in){const sd=b.dataset.s,o=sd==='a'?'b':'a';cfg['in'+sd.toUpperCase()]=b.dataset.in;if(b.dataset.in==='pad'&&cfg.mode!=='cpu'&&padList().length<2)cfg['in'+o.toUpperCase()]='kb';save();updIn();return}
  if(b.id==='mCpu'||b.id==='mPvp'){cfg.mode=b.id==='mCpu'?'cpu':'pvp';SELR.a=SELR.b=false;help();updIn()}
  else if(b.dataset.d){const s=b.dataset.s,P=pool();let k=P.indexOf(cfg[s]);k=(k+ +b.dataset.d+P.length)%P.length;cfg[s]=P[k];upd(s)}
  else if(b.closest('#comp')){cfg.comp=b.dataset.v;const P=pool();if(!P.includes(cfg.a))cfg.a=P[0];if(!P.includes(cfg.b)||cfg.b===cfg.a)cfg.b=P.find(i=>i!==cfg.a);panel('a');panel('b');help()}
  else if(b.closest('#camv')){cfg.cam=b.dataset.v;help()}
  else if(b.closest('#radv')){cfg.radar=b.dataset.v==='1';help()}
  else if(b.closest('#dispv')){cfg.disp=b.dataset.v;help()}
  else if(b.closest('#gfxv')){cfg.gfx=b.dataset.v;cfg.gfxA=null;help()}
  else if(b.closest('#tacv')){cfg.tac=b.dataset.v;help()}
  else if(b.closest('#d2v')){cfg.d2=b.dataset.v;help()}
  else if(b.closest('#subv')){cfg.subs=b.dataset.v;help()}
  else if(b.closest('#asv')){cfg.assist=+b.dataset.v;help()}
  else if(b.closest('#wxv')){cfg.wx=b.dataset.v;help()}
  else if(b.closest('#todv')){cfg.tod=b.dataset.v;help()}
  else if(b.id==='goC'){save();startRun();return}
  else if(b.id==='goR'){showCup();return}
  else if(b.id==='goK'){save();showCareer();return}
  else if(b.dataset.i){cfg[b.dataset.s]=+b.dataset.i;upd(b.dataset.s)}
  else if(b.dataset.ed){const e=$('#ed'+b.dataset.ed);e.classList.toggle('hidden');b.textContent=e.classList.contains('hidden')?'Modifier les joueurs':'Fermer la liste';editor(b.dataset.ed)}
  else if(b.closest('#dur')){cfg.dur=+b.dataset.v;help()}
  else if(b.closest('#diff')){cfg.diff=+b.dataset.v;help()}
  else if(b.id==='go'){save();RUNM=false;RUNO=null;startGame()}
  else if(b.closest('#sndv')){snd=b.dataset.v==='1';cfg.snd=snd;help()}
  else if(b.closest('#introv')){if(b.dataset.v==='play'){introStart(true);introPlay()}else{cfg.intro=b.dataset.v==='1';save();help()}}
  else if(b.closest('#voxt')){cfg.vox=b.dataset.v==='ia';if(cfg.vox)try{voxLoad()}catch(e){}else voxStop();help()}   else if(b.closest('#voxv')){voiceOn=b.dataset.v==='1';cfg.voice=voiceOn;if(!voiceOn)hush();help()}
  else if(b.dataset.h==='home'){showHome();return}
  else if(b.dataset.h==='set'){showSet();return}
  save();
};
$('#menu').addEventListener('click',menuClick);$('#refRow').addEventListener('click',e=>{const b=e.target.closest('[data-rr]');if(!b)return;e.stopPropagation();cfg.refRole=b.dataset.rr;document.querySelectorAll('#refRow [data-rr]').forEach(x=>x.setAttribute('aria-pressed',x===b));save()});$('#set').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b.dataset.h==='back'){goBack();return}menuClick(e)});

/* ---------- audio ---------- */
let AC=null,snd=true,crowd=null,NB=null;
function audio(){try{if(AC&&!SB.st)loadSB();if(!AC){AC=new (window.AudioContext||window.webkitAudioContext)();NB=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rnd()*2-1}if(AC.state==='suspended')AC.resume()}catch(e){AC=null}}
let REV=null;function bus(){if(!AC)return null;if(!REV){try{const L=AC.sampleRate*2.6|0,ir=AC.createBuffer(2,L,AC.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<L;i++)d[i]=(rnd()*2-1)*Math.pow(1-i/L,3.2)*(i<AC.sampleRate*.02?0:1)}
  const cv=AC.createConvolver();cv.buffer=ir;const wet=AC.createGain();wet.gain.value=.55;const inp=AC.createGain();const dry=AC.createGain();dry.gain.value=.8;inp.connect(dry);dry.connect(AC.destination);inp.connect(cv);cv.connect(wet);wet.connect(AC.destination);REV=inp}catch(e){REV=AC.destination}}return REV}
function noise(t0,dur,freq,q,g0,type,dst){if(!AC||!snd)return null;const s=AC.createBufferSource();s.buffer=NB;s.loop=true;s.loopStart=rnd();const f=AC.createBiquadFilter();f.type=type||'bandpass';f.frequency.value=freq;f.Q.value=q;const g=AC.createGain();g.gain.value=0;s.connect(f);f.connect(g);g.connect(dst||bus()||AC.destination);s.start(t0,rnd()*1.5);if(dur)s.stop(t0+dur);return g}
/* voix de foule : choeur à formants (chants originaux, synthétisés) */
const VOW={a:[800,1150,2900],o:[450,800,2830],e:[400,2000,2550],i:[300,2300,3000],u:[330,700,2500],é:[480,1800,2600]};
function choir(seq,t0,vol,nv){if(!AC||!snd)return;const out=AC.createGain();out.gain.value=vol*.8;out.connect(bus());const lp=AC.createBiquadFilter();lp.type="lowpass";lp.frequency.value=2500;lp.connect(out);
  const fm=[0,1,2].map(i=>{const f=AC.createBiquadFilter();f.type='bandpass';f.Q.value=[6,8,9][i];const g=AC.createGain();g.gain.value=[1,.55,.2][i];f.connect(g);g.connect(lp);return f});
  let t=t0;for(const[fr,d,v]of seq){if(fr&&v){const F=VOW[v]||VOW.a;fm.forEach((f,i)=>f.frequency.setTargetAtTime(F[i],t,.03));
      for(let k=0;k<(nv||12);k++){const o=AC.createOscillator(),g=AC.createGain(),vb=AC.createOscillator(),vg=AC.createGain();o.type='sawtooth';const oct=k%4===0?.5:1;o.frequency.value=fr*oct*Math.pow(2,(rnd()-.5)*.09);vb.frequency.value=4.5+rnd()*2;vg.gain.value=fr*.012;vb.connect(vg);vg.connect(o.frequency);
        const st=t+rnd()*.07,en=t+d*(.82+rnd()*.12);g.gain.setValueAtTime(0,st);g.gain.linearRampToValueAtTime(.09,st+.06);g.gain.setValueAtTime(.09,Math.max(st+.07,en-.08));g.gain.linearRampToValueAtTime(0,en);o.connect(g);g.connect(fm[0]);g.connect(fm[1]);g.connect(fm[2]);o.start(st);vb.start(st);o.stop(en+.05);vb.stop(en+.05)}
      const n=noise(t,d,F[0],1.2,0,'bandpass');if(n){n.gain.linearRampToValueAtTime(.05*vol*14,t+.05);n.gain.setValueAtTime(.05*vol*14,t+d*.8);n.gain.linearRampToValueAtTime(0,t+d*.95)}}
    t+=d}return t}
function clapAt(t,v){const g=noise(t,.09,1900,.6,0,'bandpass');if(g){g.gain.setValueAtTime(.3*v,t);g.gain.exponentialRampToValueAtTime(.001,t+.08)}}
function shout(){if(!AC||!snd)return;const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain(),pn=AC.createStereoPanner?AC.createStereoPanner():null,F=VOW[pick(['a','o','e','é'])],fr=150+rnd()*170;o.type='sawtooth';o.frequency.setValueAtTime(fr,t);o.frequency.linearRampToValueAtTime(fr*(rnd()<.5?1.25:.8),t+.4);
  const f1=AC.createBiquadFilter(),f2=AC.createBiquadFilter();f1.type=f2.type='bandpass';f1.frequency.value=F[0];f2.frequency.value=F[1];f1.Q.value=f2.Q.value=7;const d=.25+rnd()*.5;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.025,t+.04);g.gain.setValueAtTime(.025,t+d);g.gain.linearRampToValueAtTime(0,t+d+.1);
  o.connect(f1);o.connect(f2);f1.connect(g);f2.connect(g);let last=g;if(pn){pn.pan.value=rnd()*1.6-.8;g.connect(pn);last=pn}last.connect(bus());o.start(t);o.stop(t+d+.15)}
function sfxKick(p){if(!AC||!snd)return;const id=p>.68?'k3':p>.34?'k1':'k2';if(SB[id]){sbPlay(id,.18+.55*p,{rate:.92+rnd()*.16,dry:1});return}const t=AC.currentTime,g=noise(t,.12,700,.8,0,'lowpass');g.gain.setValueAtTime(.5*p,t);g.gain.exponentialRampToValueAtTime(.001,t+.1)}
function sfxPost(){if(!AC||!snd)return;const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.frequency.value=1250;g.gain.setValueAtTime(.25,t);g.gain.exponentialRampToValueAtTime(.001,t+.5);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+.5)}
function whistle(n=1,len=.32){if(!AC||!snd)return;let t=AC.currentTime;for(let i=0;i<n;i++){const o=AC.createOscillator(),l=AC.createOscillator(),lg=AC.createGain(),g=AC.createGain();o.frequency.value=2900;l.frequency.value=38;lg.gain.value=140;l.connect(lg);lg.connect(o.frequency);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12,t+.02);g.gain.setValueAtTime(.12,t+len);g.gain.linearRampToValueAtTime(0,t+len+.05);o.connect(g);g.connect(AC.destination);o.start(t);l.start(t);o.stop(t+len+.1);l.stop(t+len+.1);t+=len+.18}}
function cheer(big){if(!AC||!snd)return;const t=AC.currentTime,L=big?6:3.2;for(const[fq,q,v]of[[350,.6,.3],[900,.6,.35],[2200,.9,.14]]){const g=noise(t,L,fq,q);if(g){g.gain.linearRampToValueAtTime(v,t+.3);g.gain.setValueAtTime(v*.85,t+L*.45);g.gain.exponentialRampToValueAtTime(.001,t+L)}}
  if(big){for(let i=0;i<14;i++)setTimeout(shout,rnd()*3500);const tt=t+.15;choir([[330,1.6,'a'],[0,.1],[294,1.3,'o']],tt,.035,16)}}
function crowdOn(on){if(crowd){try{crowd.s.stop();crowd.s2&&crowd.s2.stop();crowd.l&&crowd.l.stop();crowd.r&&crowd.r.stop()}catch(e){}crowd=null}if(!on||!AC||!snd)return;
  const g=AC.createGain();g.gain.value=.05;g.connect(bus());const mk=(fq,q,v)=>{const s=AC.createBufferSource();s.buffer=NB;s.loop=true;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=fq;f.Q.value=q;const gg=AC.createGain();gg.gain.value=v;s.connect(f);f.connect(gg);gg.connect(g);s.start(0,rnd()*1.5);return[s,gg]};
  const[s,]=mk(320,.7,.9),[s2,g2]=mk(850,.9,.6);const l=AC.createOscillator(),lg=AC.createGain();l.frequency.value=.13;lg.gain.value=.25;l.connect(lg);lg.connect(g2.gain);l.start();crowd={s,s2,l,g};
  if(G&&G.wx&&G.wx.w==='pluie'){const r=AC.createBufferSource();r.buffer=NB;r.loop=true;const hf=AC.createBiquadFilter();hf.type='highpass';hf.frequency.value=2500;const rg=AC.createGain();rg.gain.value=.045;r.connect(hf);hf.connect(rg);rg.connect(AC.destination);r.start();crowd.r=r}}

/* sons réels (Mixkit, licence libre) décodés depuis la page + couches synthétisées */
const SB={st:0};
function loadSB(){if(!AC||SB.st)return;SB.st=1;const ids=['amb','yell','joy','cheer','k1','k2','k3'];let n=0;
  for(const id of ids){const el=document.getElementById('snd-'+id);if(!el){n++;continue}try{const s=atob(el.textContent.trim()),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);
    AC.decodeAudioData(u.buffer,b=>{SB[id]=b;if(++n===ids.length)sbReady()},()=>{if(++n===ids.length)sbReady()})}catch(e){if(++n===ids.length)sbReady()}}}
function sbReady(){SB.st=2;if(G&&snd&&crowd&&crowd.synth&&SB.amb)crowdOn(true)}
function sbPlay(id,vol,o={}){if(!AC||!snd||!SB[id])return null;const s=AC.createBufferSource();s.buffer=SB[id];s.playbackRate.value=o.rate||1;const g=AC.createGain();g.gain.value=vol;let last=g;s.connect(g);
  if(o.pan!=null&&AC.createStereoPanner){const p=AC.createStereoPanner();p.pan.value=o.pan;g.connect(p);last=p}last.connect(o.dry?AC.destination:(o.wet?bus():AC.destination));s.start(AC.currentTime+(o.delay||0),o.off||0);if(o.dur)s.stop(AC.currentTime+(o.delay||0)+o.dur);return{s,g}}
const crowdOnSynth=crowdOn;
crowdOn=function(on){if(crowd){if(!crowd.stop){crowdOnSynth(false)}else{try{crowd.stop()}catch(e){}crowd=null}}if(!on||!AC||!snd)return;loadSB();
  if(!SB.amb){crowdOnSynth(true);if(crowd)crowd.synth=1;return}
  const out=AC.createGain();out.gain.value=0;out.connect(AC.destination);out.gain.setTargetAtTime(1,AC.currentTime,.8);
  const loop=(b,v,o)=>{const s=AC.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=.06;s.loopEnd=b.duration-.06;const g=AC.createGain();g.gain.value=v;let last=g;s.connect(g);if(o&&o.pan!=null&&AC.createStereoPanner){const p=AC.createStereoPanner();p.pan.value=o.pan;g.connect(p);last=p}last.connect(out);s.start(0,(o&&o.off)||rnd()*b.duration*.8);if(o&&o.rate)s.playbackRate.value=o.rate;return{s,g}};
  const bed=loop(SB.amb,.55),bed2=loop(SB.amb,.22,{rate:.94,off:20,pan:.3});
  const ten=SB.yell?loop(SB.yell,0,{rate:.97}):null;
  const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=900;const fz=SB.yell?(()=>{const s=AC.createBufferSource();s.buffer=SB.yell;s.loop=true;s.playbackRate.value=.8;const g=AC.createGain();g.gain.value=.0;s.connect(lp);lp.connect(g);g.connect(out);s.start(0,2);return{s,g}})():null;
  let rain=null;if(G&&G.wx&&G.wx.w==='pluie'){const r=AC.createBufferSource();r.buffer=NB;r.loop=true;const hf=AC.createBiquadFilter();hf.type='highpass';hf.frequency.value=2500;const rg=AC.createGain();rg.gain.value=.045;r.connect(hf);hf.connect(rg);rg.connect(AC.destination);r.start();rain=r}
  crowd={out,g:out,stop:()=>{for(const x of[bed,bed2,ten,fz])x&&x.s.stop();rain&&rain.stop()},
    upd:ex=>{const t=AC.currentTime;bed.g.gain.setTargetAtTime(.5+.25*ex,t,.4);if(ten)ten.g.gain.setTargetAtTime(Math.max(0,ex-.25)*.55,t,.35);if(fz)fz.g.gain.setTargetAtTime(.12+ex*.15,t,.5)}}};
/* réveil du son après une pause, un changement d'appli ou une coupure (iPhone : contexte audio « interrompu ») */
function audioWake(full){try{audio();if(!AC)return;const go=()=>{if(!G||!snd)return;if(!crowd)crowdOn(true);else if(crowd.out)crowd.out.gain.setTargetAtTime(G.paused?.25:1,AC.currentTime,.3)};
  if(AC.state!=='running'){AC.resume().then(()=>{if(full&&crowd&&crowd.out&&G&&!G.paused){crowdOn(true)}go()}).catch(()=>{})}else go()}catch(e){}}
function crowdUpd(){if(!crowd||!AC||!G)return;try{if(crowd.upd)crowd.upd(G.ex||0);else crowd.g.gain.setTargetAtTime(.035+.15*G.ex,AC.currentTime,.25)}catch(e){}}

/* ---------- commentaires et public ---------- */
let voiceOn=true,frVoice=null,frVoice2=null;
function pickVoice(){try{const vs=speechSynthesis.getVoices().filter(v=>/^fr/i.test(v.lang));if(!vs.length)return;
  const sc=v=>(/premium|enhanced|natural|neural|améliorée|amelioree/i.test(v.name)?6:0)+(/^fr[-_]FR/i.test(v.lang)?3:0)+(/google|thomas|amélie|amelie|audrey|aurélie|aurelie|denise|henri|paul|daniel|jacques|marie|virginie/i.test(v.name)?2:0)+(v.localService?1:0);
  const s=vs.slice().sort((a,b)=>sc(b)-sc(a));frVoice=s[0];
  const male=/thomas|henri|paul|daniel|jacques|nicolas|guillaume|claude|antoine/i,fem=/amélie|amelie|audrey|aurélie|aurelie|denise|marie|virginie|julie|céline|celine|hortense/i;
  frVoice2=s.find(v=>v!==frVoice&&((male.test(frVoice.name)&&fem.test(v.name))||(fem.test(frVoice.name)&&male.test(v.name))))||s.find(v=>v!==frVoice&&/^fr[-_]FR/i.test(v.lang))||s.find(v=>v!==frVoice)||null}catch(e){}}
if(window.speechSynthesis){pickVoice();try{speechSynthesis.onvoiceschanged=pickVoice}catch(e){}}
const pick=a=>a[(rnd()*a.length)|0];
function hush(){try{window.speechSynthesis&&speechSynthesis.cancel()}catch(e){}try{VOX.tok=(VOX.tok||0)+1;voxStop()}catch(e){}}
// who : 1 = commentateur (actions), 2 = consultant (analyse). prio : 0 remplissage, 2 important, 3 cri (but)

/* voix réalistes pré-enregistrées (Piper, modèle UPMC : Pierre = commentateur, Jessica = consultante), assemblées par morceaux ; voix du navigateur en secours */
const VOX={P:null,J:null,ld:0,cache:new Map(),src:[],until:0,pend:0};
function voxLoad(){if(VOX.ld)return;VOX.ld=1;[['P','pierre'],['J','jessica']].forEach(([k,f])=>{const sc=document.createElement('script');sc.src='voix/'+f+'.js';sc.async=true;sc.onload=()=>{try{const D=window.VOXD&&VOXD[k];if(!D)return;const bin=atob(D.d),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);const B={};for(const key in D.i){const c=key[0];(B[c]||(B[c]=[])).push(key)}for(const c in B)B[c].sort((a,b)=>b.length-a.length);VOX[k]={i:D.i,u,B};D.d=null}catch(e){}};sc.onerror=()=>{};document.head.appendChild(sc)})}
const VXP={'.':.2,'!':.22,'?':.2,',':.09,';':.12,':':.12,'…':.18};
function voxSeg(txt,k){const V=VOX[k];if(!V)return null;const t=txt.replace(/\s+/g,' ').trim(),out=[];let i=0;const isW=c=>/[0-9A-Za-zÀ-ÿ']/.test(c||'');
  while(i<t.length){const c=t[i];if(c===' '){i++;continue}let hit=null;const L=V.B[c];if(L)for(const key of L){if(t.startsWith(key,i)&&!(isW(key[key.length-1])&&isW(t[i+key.length]))){hit=key;break}}
    if(hit){out.push(hit);i+=hit.length;continue}if(VXP[c]!=null){out.push(VXP[c]);i++;continue}if(c==='"'||c==='«'||c==='»'||c==='-'){i++;continue}return null}
  return out.length?out:null}
function voxBuf(k,key){const id=k+key;if(VOX.cache.has(id))return VOX.cache.get(id);const V=VOX[k],[o,l]=V.i[key];const pr=AC.decodeAudioData(V.u.slice(o,o+l).buffer).catch(()=>null);VOX.cache.set(id,pr);if(VOX.cache.size>400){const f=VOX.cache.keys().next().value;VOX.cache.delete(f)}return pr}
function voxStop(){for(const s of VOX.src){try{s.stop()}catch(e){}}VOX.src=[];VOX.until=0;VOX.pend=0}
function voxBusy(){return VOX.pend>performance.now()||(AC&&VOX.until>AC.currentTime)}
function comBusy(){return voxBusy()||!!(window.speechSynthesis&&(speechSynthesis.speaking||speechSynthesis.pending))}
function voxSay(txt,prio,who){if(!AC||cfg.vox===false)return false;const k=who===2?'J':'P',seq=voxSeg(txt,k);if(!seq)return false;const tok=(VOX.tok=(VOX.tok||0)+1);VOX.pend=performance.now()+600;
  Promise.all(seq.map(x=>typeof x==='number'?x:voxBuf(k,x))).then(bs=>{if(tok!==VOX.tok||!G||G.paused||!voiceOn||!snd)return;VOX.pend=0;let t=AC.currentTime+.03;const rate=who===2?1:prio>=3?1.07:1+(G.ex||0)*.04,g=AC.createGain();g.gain.value=prio>=3?1.15:1;g.connect(AC.destination);VOX.src=[];
    for(const b of bs){if(typeof b==='number'){t+=b;continue}if(!b)continue;const s=AC.createBufferSource();s.buffer=b;s.playbackRate.value=rate;s.connect(g);s.start(t);VOX.src.push(s);t+=b.duration/rate-.02}VOX.until=t});
  return true}
function say(txt,prio,who){
  G.lastCom=G.time;
  if(!voiceOn||!snd)return;
  if(cfg.vox!==false&&(VOX.P||VOX.J)){if(comBusy()){if(prio>=2||(prio>=1&&who!==2&&G&&G.time-(G.cmT||-9)>1.2)){voxStop();VOX.tok=(VOX.tok||0)+1;try{window.speechSynthesis&&speechSynthesis.cancel()}catch(e){}}else return}if(voxSay(txt,prio,who)){if(G)G.cmT=G.time;return}}
  if(!window.speechSynthesis)return;
  try{const busy=speechSynthesis.speaking||speechSynthesis.pending;
    if(busy){if(prio>=2||(prio>=1&&who!==2&&G&&G.time-(G.cmT||-9)>1.2))speechSynthesis.cancel();else return}if(G)G.cmT=G.time;
    const u=new SpeechSynthesisUtterance(txt);u.lang='fr-FR';const v2=who===2;u.voice=(v2?frVoice2:frVoice)||frVoice||null;
    const ex=G?G.ex||0:0;u.rate=v2?.98+rnd()*.05:prio>=3?1.2:1.04+ex*.12+rnd()*.05;u.pitch=v2?(frVoice2?1:.82):prio>=3?1.18:.98+ex*.12;u.volume=1;speechSynthesis.speak(u)}catch(e){}
}
const COMLAST={};
function pickN(ev,a){if(a.length<2)return a[0];let i;do{i=(rnd()*a.length)|0}while(i===COMLAST[ev]&&a.length>1);COMLAST[ev]=i;return a[i]}
const NUMW=['zéro','un','deux','trois','quatre','cinq','six','sept','huit','neuf','dix'];
function scoreLine(){const A=G.A,B=G.B,a=A.score,b=B.score,n=x=>NUMW[x]||x;if(a===b)return a?`${n(a)} partout`:'toujours zéro à zéro';const L=a>b?A:B,W=a>b?B:A;return `${L.T.n} mène ${n(Math.max(a,b))} à ${n(Math.min(a,b))}`}
function minute(){const m=Math.min(90,Math.floor(G.t/G.dur*90));return m<1?'tout début de match':m+'e minute'}
function consult(ev,o,d){if(!G)return;const T=o.tm?o.tm.T.n:'',n=o.p?o.p.name:'';const st=G.lastShotK||'';
  const L={
    goal:{place:[`Quelle finition ! Il ne frappe pas fort, il place, le gardien est battu.`,`C'est tout en justesse, en plaçant le ballon, il prend le gardien à contre-pied.`],
      power:[`Une frappe lourde, le gardien ne peut rien faire.`,`Il a mis toute sa puissance, une frappe sèche, imparable.`],
      chip:[`Le piqué ! Quel sang-froid face au gardien.`,`Il a vu le gardien avancé et il l'a lobé, superbe.`],
      low:[`Frappe rasante, au ras du poteau, c'est parfait.`,`Ras de terre, croisé, le gardien est trop court.`],
      head:[`Un très bon centre et une tête parfaite, rien à dire.`,`Le jeu de tête est impeccable, il attaque le ballon au premier poteau.`],
      volley:[`Une reprise de volée ! Le geste technique est magnifique.`,`En pleine course, de volée, c'est un but exceptionnel.`],
      rebound:[`Il a bien suivi, le renard des surfaces, il était au bon endroit.`,`Le gardien repousse mal et il est là pour pousser au fond.`],
      long:[`De loin ! Une frappe de plus de vingt-cinq mètres, quel but !`,`Il a tenté de loin et c'est récompensé, magnifique.`],
      one:[`Il se retrouve seul face au gardien et il ne tremble pas.`,`Un face à face parfaitement négocié.`],
      pen:[`Le tireur est resté calme, le gardien partait du mauvais côté.`],
      '':[`Belle action collective, ça mérite ce but.`,`Ils l'ont bien construit, ce but.`]},
    save:[`Le gardien a parfaitement lu la trajectoire.`,`Très bon placement du gardien, c'est ça qui fait la différence.`,`Il fallait mieux cadrer, mais il faut saluer la parade.`],
    miss:[`Il doit faire mieux, il avait le temps de cadrer.`,`C'était la bonne idée, mais l'exécution n'est pas là.`,`Il manque de précision, dommage, l'action était belle.`],
    foul:[`Il arrive en retard, l'arbitre a raison de siffler.`,`C'est une faute d'anticipation, il ne pouvait pas faire autrement.`,`Il y a contact, c'est logique.`],
    yellow:[`Le carton est mérité, c'est un geste dangereux.`,`Attention, il devra jouer avec le frein à main maintenant.`],
    red:[`C'est un tournant du match, ils vont devoir finir à dix.`],
    ctx:[`On joue la ${minute()}, et ${scoreLine()}.`,`${scoreLine()}, à la ${minute()}. Le match est ouvert.`,`On est à la ${minute()}. ${T} a la possession en ce moment.`],
    post:[`Le poteau ! À quelques centimètres près, c'était le but de l'année.`,`Ça tient à rien, le montant sauve le gardien.`]};
  let a=L[ev];if(!a)return;if(!Array.isArray(a))a=a[st]||a[''];const txt=pick(a),e0=G.evT;setTimeout(()=>{if(!G||G.paused)return;if(ev!=='goal'&&G.evT!==e0)return;if(ev==='goal'&&G.phase!=='goal'&&G.phase!=='walk')return;say(txt,1,2)},(d||1.8)*(ev==='goal'?.75:.6)*1000)}
function com(ev,o={}){
  if(!G)return;if(ev!=='idle'&&ev!=='ctx')G.evT=G.time;const T=o.tm?o.tm.T.n:'',n=o.p?o.p.name:'',A=G.A,B=G.B;
  const gls=o.p&&ev==='goal'?(G.goals||[]).filter(g=>g.p===n).length:0;
  const L={
    start:[`Bonsoir à tous, et bienvenue pour ce ${A.T.n} contre ${B.T.n}. L'arbitre siffle... c'est parti !`,`Une ambiance électrique pour ce ${A.T.n}, ${B.T.n}. Coup d'envoi !`,`Les deux équipes sont prêtes. ${A.T.n} face à ${B.T.n}, place au jeu !`],
    kick:[`${T} remet en jeu.`,`On repart. Engagement pour ${T}.`,`${T} relance la machine.`],
    second:[`Et c'est reparti pour la deuxième période !`,`Deuxième mi-temps, on reprend, ${scoreLine()}.`],
    goal:gls>=3?[`BUT ! Et c'est le triplé de ${n} ! Incroyable !`]:gls===2?[`BUT ! ${n}, encore lui ! C'est un doublé !`]:gctx(T,n)||[`BUT ! BUT ! ${n} ! ${T} fait trembler les filets !`,`Ouiii ! ${n} ! C'est au fond ! ${scoreLine()} !`,`Il l'a fait ! ${n} ! Quel but pour ${T} !`,`Et c'est le but ! ${n} ne laisse aucune chance au gardien !`],
    og:[`Oh non ! Contre son camp ! Quelle malchance, ${T} en profite !`],
    shot:[`${n}... frappe !`,`${n} arme !`,`Tentative de ${n} !`,`${n}, la frappe !`,`Il tente sa chance, ${n} !`],
    save:[`Arrêt ! Le gardien de ${T} s'interpose !`,`Oh, quelle parade !`,`Superbe arrêt, le portier de ${T} sauve les siens !`,`Il s'envole, il la sort !`],
    catch:[`Le gardien de ${T} capte sans trembler.`,`Bien sorti, le gardien de ${T}.`,`Le gardien bloque, c'est propre.`],
    post:[`Poteau ! Oh là là !`,`Sur le montant ! Quelle occasion !`],
    high:[`Au-dessus ! Trop d'élan dans cette frappe.`,`Ça passe au-dessus de la barre.`,`Non, c'est trop haut.`],
    wide:[`À côté ! Pas loin du cadre.`,`Ça frôle le poteau, mais c'est à côté.`,`Non, c'est à côté.`],
    corner:[`Corner pour ${T}.`,`${T} va tirer un corner.`,`Ce sera un corner.`],
    tackle:[`Beau tacle de ${n} !`,`Récupération de ${n}.`,`Bien vu, ${T} récupère le ballon.`],
    half:[`C'est la mi-temps. ${scoreLine()}.`],
    end:[`Coup de sifflet final ! ${A.T.n} ${A.score}, ${B.T.n} ${B.score}. Quel match !`],
    idle:[`${T} fait circuler.`,`Le bloc adverse est bien en place, ${T} doit être patient.`,`${n} demande le ballon, il veut accélérer le jeu.`,`On sent ${T} plus entreprenant depuis quelques minutes.`,`Écoutez ce public, ça pousse fort dans les tribunes !`,`${T} cherche la faille.`,`Le public pousse derrière ${T} !`,`${n} temporise.`,`${n}, il lève la tête...`,`${T} patiente, ça tourne autour de la surface.`],
    box:[`${n} entre dans la surface... attention !`,`Ça chauffe devant le but !`,`${n} se présente, il a de l'espace...`,`Danger ! ${T} arrive aux abords de la surface !`,`${n}, il accélère !`],
    foul:[`Faute de ${n}. Coup franc pour ${T}.`,`L'arbitre siffle. Coup franc pour ${T}.`,`Coup de sifflet, ${n} est en retard.`],
    pen:[`Penalty ! L'arbitre désigne le point de penalty pour ${T} !`,`Faute dans la surface... penalty pour ${T} !`],
    yellow:[`Carton jaune pour ${n}${o.ft?', de '+o.ft.T.n:''}.`,`L'arbitre sort le jaune. ${n} est averti.`],
    red:[`Carton rouge ! ${n}${o.ft?', de '+o.ft.T.n:''}, est expulsé !`,`Expulsion ! ${o.ft?o.ft.T.n:''} va finir à dix !`],
    off:[`Hors-jeu. Le drapeau se lève, ${n} était trop avancé.`,`${n} est signalé hors-jeu.`],
    adv:[`L'arbitre laisse l'avantage !`,`Avantage, on continue !`],
    sub:[`Changement pour ${T}.`,`${T} procède à un remplacement.`],
    slide:[`Tacle glissé de ${n} !`,`Il se jette !`],
    skill:[`Quel geste de ${n} !`,`${n} efface son adversaire !`,`Oh, la technique de ${n} !`]
  };
  const PR={goal:3,og:3,start:3,half:3,end:3,second:3,pen:3,red:3,yellow:2,foul:2,off:2,save:2,post:2,high:2,wide:2,shot:2}[ev]||0;
  say(pickN(ev,L[ev]),PR,1);
  const cs={goal:'goal',save:'save',high:'miss',wide:'miss',foul:'foul',yellow:'yellow',red:'red',post:'post'}[ev];
  if(cs&&rnd()<(ev==='goal'?1:ev==='foul'?.35:.55))consult(cs,o,ev==='goal'?4.2:1.6);
  if(ev==='idle'&&rnd()<.25&&G.time-(G.ctxT||-99)>40){G.ctxT=G.time;consult('ctx',o,2.2)}
}
function gctx(T,n){const A=G.A,B=G.B,d=Math.abs(A.score-B.score),m=G.t/G.dur;const sc=G.cel?G.cel.score:0,os=G.cel?other(G.cel).score:0;
  if(m>.88)return d===0?[`BUT ! ${n} ! À la dernière minute ! ${T} égalise, c'est la folie !`,`Égalisation au bout du temps ! ${n} ! Incroyable scénario !`]:[`BUT ! ${n} ! Dans les dernières minutes ! ${T} arrache tout !`,`C'est fou ! ${n}, en fin de match ! Le stade explose !`];
  if(sc===os)return[`BUT ! ${n} égalise ! ${T} recolle au score, ${scoreLine()} !`,`Et c'est l'égalisation ! ${n} ! Tout est à refaire !`];
  if(sc===os+1&&sc>1)return[`BUT ! ${n} ! ${T} reprend l'avantage !`,`${n} ! ${T} repasse devant ! ${scoreLine()} !`];
  if(sc===1&&os===0)return[`BUT ! ${n} ouvre le score pour ${T} !`,`Ouverture du score ! ${n} ! ${T} prend les devants !`];
  if(sc>=os+2)return[`BUT ! ${n} ! ${T} fait le break !`,`${n} ! ${T} se met à l'abri, ${scoreLine()} !`];
  return null}
function statLine(){const A=G.A,B=G.B,po=A.st.po+B.st.po||1,pa=Math.round(A.st.po/po*100),pb=100-pa,dom=pa>=pb?A:B,dp=Math.max(pa,pb);
  return pick([`${dom.T.n} a ${dp} pour cent de possession pour l'instant.`,`Côté statistiques : ${A.st.sh} tirs pour ${A.T.n}, ${B.st.sh} pour ${B.T.n}.`,dp>58?`${dom.T.n} confisque le ballon, mais il faut se montrer plus tranchant.`:`C'est très équilibré dans la possession, on se rend coup pour coup.`,A.st.fo+B.st.fo>4?`Beaucoup de fautes dans ce match, l'arbitre a du travail.`:`Un match plutôt propre jusqu'ici.`])}
function comNarr(a,b,type){if(!G||G.phase!=='play')return false;const tm=a.team,bx=G.ball.x,by=G.ball.y,fa=tm.dir>0?bx:PW-bx,fb=tm.dir>0?b.x:PW-b.x;
  const turn=G.lpTm&&G.lpTm!==tm&&G.time-(G.lpT||0)<5;G.lpTm=tm;G.lpT=G.time;if(G.time-G.lastCom<1.6)return false;
  if(comBusy())return false;let txt=null,who=1;
  if(turn&&fb-fa>15&&fa<62&&rnd()<.7)txt=pickN('ctr',[`Contre-attaque de ${tm.T.n} ! ${b.name} est lancé !`,`Ils partent en contre ! Attention, il y a de l'espace !`,`Récupération et projection immédiate, ${b.name} !`]);
  else if((type==='through'||type==='lobt')&&rnd()<.7)txt=pickN('thr',[`Le ballon en profondeur pour ${b.name} !`,`Superbe passe dans le dos de la défense, ${b.name} !`,`${a.name} trouve ${b.name} dans la course !`,`Quelle ouverture de ${a.name} !`]);
  else if(fb>80&&(by<16||by>52)&&Math.abs(b.y-34)<14&&rnd()<.75)txt=pickN('crs',[`${a.name} centre... ${b.name} est là !`,`Le centre de ${a.name} !`,`Centre dans la surface... ${b.name} au rendez-vous ?`]);
  else if(Math.abs(b.y-by)>28&&rnd()<.6)txt=pickN('swc',[`Changement d'aile, ${a.name} renverse le jeu vers ${b.name}.`,`Belle transversale de ${a.name}.`,`Le jeu est renversé, ${b.name} a de l'air sur ce côté.`]);
  else if(G.time-(G.statT||-99)>55&&G.t>G.dur*.2&&rnd()<.08){G.statT=G.time;txt=statLine();who=2}
  if(!txt)return false;say(txt,who===2?0:1,who);return true}
function comPass(a,b){if(!G||G.time-G.lastCom<2.2||rnd()<.45)return;if(comBusy())return;
  const r=rnd();say(r<.45?`${b.name}.`:r<.8?`${a.name}... pour ${b.name}.`:`${b.name}, ${pick(['il contrôle','il se retourne','bien trouvé','en appui'])}.`,0,1)}
function ooh(){if(!AC||!snd)return;if(SB.yell){const r=sbPlay('yell',0,{rate:.8+rnd()*.06,off:.5+rnd()*2,dur:3.2}),t=AC.currentTime;if(r){r.g.gain.setValueAtTime(0,t);r.g.gain.linearRampToValueAtTime(.55,t+.35);r.g.gain.exponentialRampToValueAtTime(.001,t+3.1)}}const t=AC.currentTime,s=AC.createBufferSource();s.buffer=NB;s.loop=true;const f=AC.createBiquadFilter();f.type='bandpass';f.Q.value=1.2;f.frequency.setValueAtTime(380,t);f.frequency.linearRampToValueAtTime(680,t+.5);f.frequency.linearRampToValueAtTime(420,t+1.6);const g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.32,t+.3);g.gain.exponentialRampToValueAtTime(.001,t+1.8);s.connect(f);f.connect(g);g.connect(AC.destination);s.start(t);s.stop(t+1.9)}
function drum(t,v){if(!AC||!snd)return;const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(48,t+.16);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.5*v,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+.32);const n=noise(t,.06,180,.8,0,'lowpass');if(n){n.gain.setValueAtTime(.25*v,t);n.gain.exponentialRampToValueAtTime(.001,t+.06)}}
function drums(){if(!AC||!snd)return;const t0=AC.currentTime+.05;for(let k=0;k<4;k++)[0,.5,.75,1].forEach(d=>drum(t0+k*1.5+d,d===0?1:.7))}
const CHANTS={
  allez:()=>{let t=AC.currentTime+.05;for(let r=0;r<3;r++){t=choir([[392,.28,'a'],[523,.55,'é'],[0,.15]],t,.03);}for(let r=0;r<2;r++){t=choir([[392,.28,'a'],[523,.5,'é']],t,.03);[0,.3,.6].forEach(d=>clapAt(t+d,1));drum(t,1);drum(t+.3,.8);drum(t+.6,.8);t+=.95}},
  oho:()=>{let t=AC.currentTime+.05;const m=[[330,.45,'o'],[392,.25,'o'],[440,.5,'o'],[392,.45,'o'],[330,.8,'o'],[0,.2],[294,.45,'o'],[330,.25,'o'],[392,.5,'o'],[330,.45,'o'],[294,.9,'o']];for(let r=0;r<2;r++){const t0=t;t=choir(m,t,.028);for(let k=t0;k<t;k+=.6)drum(k,.8)}},
  rythme:()=>{let t=AC.currentTime+.05;for(let r=0;r<4;r++){t=choir([[349,.3,'a'],[440,.45,'o']],t,.03);[0,.28,.56].forEach(d=>{clapAt(t+d,1);drum(t+d,.9)});t+=.9}},
  echarpe:()=>{let t=AC.currentTime+.05;t=choir([[262,.9,'a'],[330,.9,'a'],[392,1.3,'o'],[349,.6,'a'],[330,.6,'a'],[294,1.4,'o'],[0,.2],[262,.9,'a'],[330,.9,'a'],[392,.9,'o'],[440,.6,'a'],[392,.6,'é'],[330,1.6,'o']],t,.026,14)},
  tapes:()=>{const t0=AC.currentTime+.1;for(let i=0;i<7;i++){const t=t0+i*(2.2-i*.22);clapAt(t,1.2);drum(t,1);const n=noise(t+.05,.5,600,1.2);if(n){n.gain.linearRampToValueAtTime(.18,t+.1);n.gain.exponentialRampToValueAtTime(.001,t+.5)}}}};
function chant(k){if(!AC||!snd)return;try{(CHANTS[k]||CHANTS[pick(['allez','oho','rythme','echarpe','tapes','allez'])])()}catch(e){}}
function chantOld(){if(!AC||!snd)return;const t0=AC.currentTime+.05,mel=[[392,.35],[330,.35],[392,.35],[330,.7],[392,.35],[330,.35],[440,.35],[392,.7]],out=AC.createGain();out.gain.value=.05;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=900;f.Q.value=.7;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2400;f.connect(lp);lp.connect(out);out.connect(AC.destination);
  for(let r=0;r<2;r++){let t=t0+r*3.3;for(const[fr,d]of mel){for(let v=0;v<7;v++){const o=AC.createOscillator(),g=AC.createGain();o.type='sawtooth';o.frequency.value=fr*(v%3===0?.5:1)*Math.pow(2,(rnd()-.5)*.06);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.2,t+.05+rnd()*.04);g.gain.setValueAtTime(.2,t+d*.75);g.gain.linearRampToValueAtTime(0,t+d*.98);o.connect(g);g.connect(f);o.start(t);o.stop(t+d)}drum(t,.8);t+=d}}
  const n=noise(t0,6.6,700,.5,0);if(n){n.gain.linearRampToValueAtTime(.06,t0+.3);n.gain.setValueAtTime(.06,t0+6.2);n.gain.linearRampToValueAtTime(.001,t0+6.6)}}
function horn(){if(!AC||!snd)return;const t=AC.currentTime;for(const fr of[233,293]){const o=AC.createOscillator(),g=AC.createGain();o.type='sawtooth';o.frequency.value=fr;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.04,t+.05);g.gain.setValueAtTime(.04,t+1.1);g.gain.linearRampToValueAtTime(0,t+1.3);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+1.35)}}
function boo(){if(!AC||!snd)return;const t=AC.currentTime;for(let i=0;i<5;i++){const o=AC.createOscillator(),g=AC.createGain(),l=AC.createOscillator(),lg=AC.createGain();o.frequency.value=2200+rnd()*1400;l.frequency.value=5+rnd()*5;lg.gain.value=120;l.connect(lg);lg.connect(o.frequency);const st=t+rnd()*.4;g.gain.setValueAtTime(0,st);g.gain.linearRampToValueAtTime(.012,st+.1);g.gain.linearRampToValueAtTime(0,st+1.2+rnd()*.6);o.connect(g);g.connect(AC.destination);o.start(st);l.start(st);o.stop(st+2);l.stop(st+2)}}
// public : la pression monte quand son équipe approche du but adverse
function attackSwell(dt){const b=G.ball,o=b.owner||(b.lastTeam&&!b.shot&&b.target&&b.target.team===b.lastTeam?b.target:null);if(!o||G.phase!=='play')return;
  const tm=o.team,ax=tm.dir>0?o.x:PW-o.x,home=tm===G.A||(tm.human&&!G.A.human);if(ax<55)return;
  const k=clamp((ax-55)/45,0,1),cen=1-clamp(Math.abs(o.y-34)/34,0,1)*.4;G.ex=Math.max(G.ex,(.18+k*k*.7*cen)*(home?1:.78));
  const c=G.cm&&G.cm[tm===G.A?'A':'B'];if(c&&c.m===0&&ax>66)crowdMood(tm,1);
  if(ax>80&&G.time-(G.swT||-9)>6){G.swT=G.time;swell(home?1:.65,tm===G.A?-.25:.3)}}
function swell(v,pan){if(!AC||!snd)return;const t=AC.currentTime;if(SB.yell){const r=sbPlay('yell',0,{rate:.9+rnd()*.08,off:rnd()*2,dur:3.4,pan});if(r){r.g.gain.setValueAtTime(0,t);r.g.gain.linearRampToValueAtTime(.18*v,t+.6);r.g.gain.linearRampToValueAtTime(.42*v,t+1.8);r.g.gain.exponentialRampToValueAtTime(.001,t+3.3)}}
  for(let i=0;i<Math.round(4*v);i++)setTimeout(shout,300+rnd()*1600)}
// public : réaction aux gestes techniques (olé pour son équipe, sifflets en face)
function skillReact(p,ok){if(!G||G.paused||G.phase!=='play'||!AC||!snd)return;const tm=p.team,home=tm===G.A||(tm.human&&!G.A.human),t=AC.currentTime;
  if(ok){crowdMood(tm,2);G.ex=Math.max(G.ex,.6);if(SB.cheer){const r=sbPlay('cheer',0,{rate:1.05+rnd()*.1,off:.4+rnd(),dur:2,pan:tm===G.A?-.25:.3});if(r){r.g.gain.setValueAtTime(0,t);r.g.gain.linearRampToValueAtTime(home?.4:.22,t+.15);r.g.gain.exponentialRampToValueAtTime(.001,t+1.9)}}
    for(let i=0;i<(home?5:3);i++)setTimeout(shout,rnd()*700);if(rnd()<.5)setTimeout(()=>G&&G.phase==='play'&&boo(),500);if(G.skTxt&&G.skTxt.p===p)G.skTxt.txt+=home?' · Olé !':' · Olé';}
  else{crowdMood(other(tm),2);if(rnd()<.6)claps()}}
function claps(){if(!AC||!snd)return;const t0=AC.currentTime;[0,.45,.9,1.12,1.34,2.2,2.65,3.1,3.32,3.54].forEach(d=>{const g=noise(t0+d,.08,2200,.7,0,'highpass');if(g){g.gain.setValueAtTime(.22,t0+d);g.gain.exponentialRampToValueAtTime(.001,t0+d+.07)}});
  [1.6,3.8].forEach(d=>{const g=noise(t0+d,.35,320,1.5);if(g){g.gain.setValueAtTime(0,t0+d);g.gain.linearRampToValueAtTime(.25,t0+d+.05);g.gain.exponentialRampToValueAtTime(.001,t0+d+.32)}})}
/* ---------- joueurs Mixamo (Y Bot) : modèle skinné + animations, recoloré par équipe ---------- */
const MX={ok:false,st:'none'};
function loadMX(){if(MX.st!=='none'||!window.THREE||!THREE.GLTFLoader||!THREE.SkeletonUtils)return;MX.st='loading';
  new Promise(r=>document.readyState==='loading'?document.addEventListener('DOMContentLoaded',r):r()).then(()=>{const el=document.getElementById('ybot');if(!el)throw new Error('no model');const s=atob(el.textContent.trim()),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer}).then(buf=>new THREE.GLTFLoader().parse(buf,'',g=>{try{prepMX(g);MX.ok=true;MX.st='ok'}catch(e){MX.err=e.message;MX.st='fail'}},e=>{MX.err=''+(e&&e.message||e);MX.st='fail'})).catch(e=>{MX.err=''+(e&&e.message||e);MX.st='fail'})}
function prepMX(g){const T=THREE,sc=g.scene;sc.updateMatrixWorld(true);const B={};sc.traverse(o=>{if(/^mixamorig/.test(o.name))B[o.name.replace('mixamorig','')]=o});
  const wp=n=>B[n].getWorldPosition(new T.Vector3());const head=wp('Head'),top=wp('HeadTop_End'),hips=wp('Hips');MX.H=top.y;
  const seg=(a,b,v)=>{const A=wp(a),Bv=wp(b),d=Bv.clone().sub(A),l=d.lengthSq()||1;return v.clone().sub(A).dot(d)/l};
  let mi=0,backZ=0,frontZ=0;const v=new T.Vector3();
  sc.traverse(o=>{if(!o.isSkinnedMesh)return;o.userData.mi=mi;const ge=o.geometry,P=ge.attributes.position,SI=ge.attributes.skinIndex,SW=ge.attributes.skinWeight,bones=o.skeleton.bones,n=P.count,R=new Uint8Array(n);
    for(let i=0;i<n;i++){let j=0,w=-1;for(let k=0;k<4;k++){const ww=SW.getComponent?SW.array[i*4+k]:0;if(ww>w){w=ww;j=SI.array[i*4+k]}}
      const nm=bones[j].name.replace('mixamorig','');v.set(P.getX(i),P.getY(i),P.getZ(i)).applyMatrix4(o.matrixWorld);let r=0;
      if(/^(Head|Neck|HeadTop_End|LeftEye|RightEye)$/.test(nm))r=nm!=='Neck'&&v.y>head.y+(top.y-head.y)*.42&&v.z<head.z+6?5:3;
      else if(/Hand/.test(nm))r=6;else if(/ForeArm/.test(nm))r=7;
      else if(/^(Left|Right)Arm$/.test(nm))r=seg(nm,nm.replace('Arm','ForeArm'),v)<.5?0:7;
      else if(/Spine|Shoulder/.test(nm)){r=0;if(/Spine[12]/.test(nm)){backZ=Math.min(backZ,v.z);frontZ=Math.max(frontZ,v.z)}}
      else if(nm==='Hips')r=v.y>hips.y+4?0:1;
      else if(/UpLeg/.test(nm))r=seg(nm,nm.replace('UpLeg','Leg'),v)<.52?1:3;
      else if(/^(Left|Right)Leg$/.test(nm))r=seg(nm,nm.replace('Leg','Foot'),v)<.16?3:2;
      else if(/Foot|Toe/.test(nm))r=4;R[i]=r}
    (MX.reg=MX.reg||[])[mi]=R;mi++});
  MX.backZ=backZ;MX.frontZ=frontZ;MX.chestY=wp('Spine2').y;MX.tpl=sc;MX.clips={};for(const c of g.animations)MX.clips[c.name]=c;
  MX.mat=new T.MeshLambertMaterial({vertexColors:true,skinning:true});}
const MXV1=window.THREE?new THREE.Vector3():null,MXV2=window.THREE?new THREE.Vector3():null,MXQ1=window.THREE?new THREE.Quaternion():null,MXQ2=window.THREE?new THREE.Quaternion():null,MXQ3=window.THREE?new THREE.Quaternion():null;
// gardien : tient le ballon contre la poitrine, à deux mains, quand il marche avec
function gkHold(p,m){if(p.role!=='GK'||!p.hand||G.ball.owner!==p||!m.B||!m.B.LeftArm)return;if(m.one)return;
  const B=m.B,fx=p.fx,fy=p.fy,Lx=fy,Lz=-fx;m.g.updateMatrixWorld(true);
  for(const s of[1,-1]){const A=s>0?'Left':'Right';mxAim(B[A+'Arm'],B[A+'ForeArm'],fx*.5+Lx*s*.12,-.85,fy*.5+Lz*s*.12);mxAim(B[A+'ForeArm'],B[A+'Hand'],fx*.75-Lx*s*.55,.25,fy*.75-Lz*s*.55)}}
// touche : ballon tenu à deux mains au-dessus de la tête, avant le lancer
function thrHold(p,m){if(!p.locked||G.spType!=='throw'||G.ball.owner!==p||p.role==='GK'||!m.B||!m.B.LeftArm||m.one)return;
  const B=m.B,fx=p.fx,fy=p.fy,Lx=fy,Lz=-fx;m.g.updateMatrixWorld(true);
  for(const s of[1,-1]){const A=s>0?'Left':'Right';mxAim(B[A+'Arm'],B[A+'ForeArm'],Lx*s*.35+fx*.1,.9,Lz*s*.35+fy*.1);mxAim(B[A+'ForeArm'],B[A+'Hand'],-fx*.55-Lx*s*.35,.6,-fy*.55-Lz*s*.35)}}
function mxAim(bone,child,x,y,z){bone.updateWorldMatrix(true,false);child.updateWorldMatrix(false,false);const bp=bone.getWorldPosition(MXV1),cur=child.getWorldPosition(MXV2).sub(bp).normalize();const d=MXV1.set(x,y,z).normalize();
  const q=MXQ1.setFromUnitVectors(cur,d),wq=bone.getWorldQuaternion(MXQ2);q.multiply(wq);const pq=bone.parent.getWorldQuaternion(MXQ3).invert();bone.quaternion.copy(pq.multiply(q));bone.updateMatrixWorld(true)}
/* ---------- joueurs humains (personnage Mixamo « Ch38 » + 47 animations) ---------- */
const HM={ok:false,st:'none'};
const HMC={strike:[['strike',.04],['strike2',.03],['strikeO',.33],['powerK',.8]],pass:[['pass',.3],['sideK',.32]],throwIn:[['throwIn',1.15]],receive:[['receive',.55]],head:[['head',1.28],['head2',.08]],tackle:[['tackle',0],['defLA',.25],['defLB',.3]],tackleS:[['tackleS',.18],['tackle2',.45],['slideR',.12]],clap:[['clap',0]],stumble:[['stumble',0]],fallen:[['fallen',0]],
  gkcatch:[['gkcatchO',.55],['gkscoop',1.05]],gkcatchH:[['gkcatch',1.0,1.8],['gkHigh',.35]],gkscoop:[['gkscoop',1.05],['gkLow',.5]],gksmother:[['gkLow',.75],['gkscoop',.9]],gkhigh:[['gkHigh',.35]],gkblock:[['diveL',1.0]],gkbody:[['gkblock',.25]],gkmiss:[['gkmiss',.1]],gkplace:[['gkplace',0]],gkthrow:[['gkthrow',1.5]],gkdrop:[['gkdrop',1.8]],gkthrowW:[['gkthrow',1.08]],gkkick:[['powerK',.8],['strikeO',.33]],gkdropW:[['gkdrop',1.3]],pen:[['pen',.55],['penA',1.0],['penB',.73]],scissor:[['scissor',.55]],spin:[['spin',0]],skill:[['skill',.9],['dribA',0],['dribB',.5],['dribC',.3]],headc:[['head2',.05]],chestc:[['receive2',.2]],thighc:[['knee',.2]]};
function b64buf(id){const el=document.getElementById(id);if(!el)return null;const s=atob(el.textContent.trim()),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer}

/* tête en l'air : certaines animations (course, réception) relèvent la tête. On corrige image par image le cou et la tête pour garder le regard vers le jeu */
const HMLO={};
function hmHeadFix(){const T=THREE,root=T.SkeletonUtils.clone(HM.tpl),B={};root.traverse(o=>{if(o.isBone||/^mixamorig/.test(o.name))B[o.name.replace(/^mixamorig\d*:?/,'')]=o});if(!B.Head)return;
  const mx=new T.AnimationMixer(root),q=new T.Quaternion(),v=new T.Vector3(),ax=new T.Vector3(1,0,0),r=new T.Quaternion(),t=new T.Quaternion();
  const LIM={runStd:-14,run0:-14,run2:-14,runB:-14,sprint:-16,strafeRL:-10,strafeRR:-10,stop:-8,cut:-12,run:-13,receive:-10,transition:-12,def:-6,dribble:-14,walk:-4,jog:-12,jogFL:-12,jogFR:-12,receive2:-10,stall:-12,head2:99,victory:99};
  for(const n of ['run','receive','transition','def','walk','jogFL','jogFR','receive2','stall',...HM2RUN]){const c=HM.clips[n];if(!c)continue;const L=LIM[n];
    const tr=c.tracks.filter(k=>/(Neck|Head)\.quaternion$/.test(k.name));if(!tr.length)continue;const act=mx.clipAction(c);act.reset().play();
    const times=tr[0].times,fixA=[];for(let i=0;i<times.length;i++){mx.setTime(times[i]);root.updateMatrixWorld(true);B.Head.getWorldQuaternion(q);v.set(0,0,1).applyQuaternion(q);const p=Math.asin(Math.max(-1,Math.min(1,v.y)))*57.3;const lo=HMLO[n];fixA.push(p>L?(p-L)/114:lo!=null&&p<lo?(p-lo)/114:0)}
    act.stop();mx.uncacheAction(c);
    for(const k of tr){if(k.times.length!==times.length)continue;const vv=k.values;for(let i=0;i<times.length;i++){if(!fixA[i])continue;r.setFromAxisAngle(ax,fixA[i]);t.fromArray(vv,i*4).multiply(r).toArray(vv,i*4)}}}}
function loadHM(){if(HM.st!=='none'||!window.THREE||!THREE.GLTFLoader||!THREE.SkeletonUtils)return;HM.st='loading';
  new Promise(r=>document.readyState==='loading'?document.addEventListener('DOMContentLoaded',r):r()).then(()=>{const buf=b64buf('ch38');if(!buf)throw new Error('no model');
    const tex=id=>{const el=document.getElementById(id);const t=new THREE.TextureLoader().load('data:image/'+(id.endsWith('hair')?'jpeg':'jpeg')+';base64,'+el.textContent.trim());t.flipY=true;t.encoding=id.endsWith('hair')?THREE.LinearEncoding:THREE.sRGBEncoding;t.anisotropy=4;return t};
    HM.tBody=tex('ch38-body');HM.tHair=tex('ch38-hair');
    new THREE.GLTFLoader().parse(buf,'',g=>{try{prepHM(g)}catch(e){HM.err=e.message;HM.st='fail';return}
      const fin=()=>{try{hmHeadFix()}catch(e){console.warn('headfix',e)}try{for(const n of HMKM)if(HM.clips[n]&&!HM.clips[n+'M'])HM.clips[n+'M']=hmMirror(HM.clips[n],n+'M')}catch(e){console.warn('mirror',e)}try{hmCalib()}catch(e){console.warn('calib',e)}HM.ok=true;HM.st='ok'};
      const more=(ids)=>{if(!ids.length)return fin();const b2=b64buf(ids[0]);if(!b2)return more(ids.slice(1));
      new THREE.GLTFLoader().parse(b2,'',g2=>{try{const FG=/Hand(Thumb|Index|Middle|Ring|Pinky)/;for(const c of g2.animations){c.tracks=c.tracks.filter(t=>!FG.test(t.name));if(!HM.clips[c.name])HM.clips[c.name]=c}}catch(e){console.warn('anim',e)}more(ids.slice(1))},()=>more(ids.slice(1)))};more(['ch38-anim2','ch38-anim3'])},e=>{HM.err=''+(e&&e.message||e);HM.st='fail'})}).catch(e=>{HM.err=''+(e&&e.message||e);HM.st='fail'})}
function prepHM(g){const T=THREE,sc=g.scene;sc.updateMatrixWorld(true);const B={};sc.traverse(o=>{if(/^mixamorig/.test(o.name))B[o.name.replace('mixamorig','')]=o});
  const wp=n=>B[n].getWorldPosition(new T.Vector3());HM.H=wp('HeadTop_End').y;HM.chestY=wp('Spine2').y;
  const ms=[];sc.traverse(o=>{if(o.isSkinnedMesh)ms.push(o)});
  // identifier chaque pièce par sa boîte englobante (position de repos)
  const v=new T.Vector3();let backZ=0,frontZ=0;
  for(const o of ms){const P=o.geometry.attributes.position;let y0=1e9,y1=-1e9,x0=1e9,x1=-1e9;for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y);x0=Math.min(x0,v.x);x1=Math.max(x1,v.x)}
    const H=HM.H,hair=o.material&&o.material.name==='hair';let k=ms.length===7?['shorts','shirt','socks','body','shoes','lash','hair'][ms.indexOf(o)]:null;if(!k)
    if(hair)k=y1-y0<H*.03?'lash':'hair';else if(y1<H*.1)k='shoes';else if(y1<H*.25)k='socks';else if(y0>H*.27&&y1<H*.6)k='shorts';else if(y0>H*.45&&y1<H*.9)k='shirt';else k='body';
    o.userData.part=k;if(k==='shirt'){for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);if(Math.abs(v.y-HM.chestY)<H*.05&&Math.abs(v.x)<H*.06){backZ=Math.min(backZ,v.z);frontZ=Math.max(frontZ,v.z)}}}
    if(k==='body'){const SI=o.geometry.attributes.skinIndex,SW=o.geometry.attributes.skinWeight,R=new Uint8Array(P.count);for(let i=0;i<P.count;i++){let j=0,w=-1;for(let q=0;q<4;q++){const ww=SW.array[i*4+q];if(ww>w){w=ww;j=SI.array[i*4+q]}}const bn=o.skeleton.bones[j].name;R[i]=/Hand/.test(bn)?1:/(Fore)?Arm$/.test(bn)?2:0}HM.R=R}}
  HM.backZ=backZ;HM.frontZ=frontZ;HM.tpl=sc;HM.clips={};const FG=/Hand(Thumb|Index|Middle|Ring|Pinky)/;
  {const id=g.animations.find(c=>c.name==='idle');if(id)for(const t of id.tracks){const nm=t.name.split('.')[0];if(FG.test(nm)&&t.name.endsWith('quaternion')){const o=sc.getObjectByName(nm);if(o)o.quaternion.fromArray(t.values,0)}}}
  for(const c of g.animations){c.tracks=c.tracks.filter(t=>!FG.test(t.name));HM.clips[c.name]=c}HM.parts=ms.map(o=>o.userData.part).join(',');for(const o of ms){const ge=o.geometry;ge.boundingSphere=new T.Sphere(new T.Vector3(0,HM.H*.5,0).applyMatrix4(o.matrixWorld.clone().invert()),HM.H*.9/Math.max(.0001,o.matrixWorld.getMaxScaleOnAxis()))}
  const T0=new T.Color('#b59079');HM.base=T0;HM.mats={};
  HM.mBody=new T.MeshLambertMaterial({map:HM.tBody,vertexColors:true,skinning:true});
  HM.kit=c=>{const k='k'+c;if(HM.mats[k])return HM.mats[k];const m=new T.MeshLambertMaterial({map:HM.tBody,color:new T.Color(c),skinning:true});
    m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','vec4 tx=texture2D(map,vUv);float lu=dot(tx.rgb,vec3(.299,.587,.114));diffuseColor.rgb*=clamp(lu/.78,0.,1.3);')};return HM.mats[k]=m};
  HM.shirtN=(c,nt)=>{const m=new T.MeshLambertMaterial({map:HM.tBody,color:new T.Color(c),skinning:true});m.userData.nt=nt;
    m.onBeforeCompile=s=>{s.uniforms.numMap={value:m.userData.nt};s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D numMap;').replace('#include <map_fragment>','vec4 tx=texture2D(map,vUv);float lu=dot(tx.rgb,vec3(.299,.587,.114));diffuseColor.rgb*=clamp(lu/.78,0.,1.3);vec2 nq=(vUv-vec2(.497,.16))/vec2(.112,.162);if(nq.x>0.&&nq.x<1.&&nq.y>0.&&nq.y<1.){vec4 nn=texture2D(numMap,nq);diffuseColor.rgb=mix(diffuseColor.rgb,nn.rgb*clamp(lu/.78,.6,1.1),nn.a);}')};
    m.customProgramCacheKey=()=>'hmShirtN';return m};
  HM.hairM=c=>{const k='h'+c;if(HM.mats[k])return HM.mats[k];return HM.mats[k]=new T.MeshLambertMaterial({color:new T.Color(c||'#2a1c12'),alphaMap:HM.tHair,alphaTest:.42,side:T.DoubleSide,skinning:true})}}
function hmBuild(T,sc,pal,num,name,ctex,GEO,cd){if(!HM.numT&&ctex)HM.numT=(pal,num,name)=>{const sh=pal[0],cc=new T.Color(sh),ink=(cc.r*.3+cc.g*.59+cc.b*.11)>.62?'#14213d':'#ffffff';return ctex(128,186,c=>{c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';
    if(name){let fs=22;const up=name.toUpperCase();c.font=`800 ${fs}px "Saira Condensed",Impact,sans-serif`;while(c.measureText(up).width>112&&fs>11){fs--;c.font=`800 ${fs}px "Saira Condensed",Impact,sans-serif`}c.fillText(up,64,40)}
    c.font='800 96px "Saira Condensed",Impact,sans-serif';c.fillText(num,64,116)})};const root=T.SkeletonUtils.clone(HM.tpl),s=1.8/HM.H*(.95+rnd()*.1);root.scale.setScalar(s);
  const lin=c=>new T.Color(c).convertSRGBToLinear(),bl=lin('#b59079'),sk=lin(pal[3]),gl=lin(pal[6]||pal[3]),rs=[sk.r/bl.r,sk.g/bl.g,sk.b/bl.b],rg=[gl.r/bl.r,gl.g/bl.g,gl.b/bl.b];
  root.traverse(o=>{if(!o.isSkinnedMesh)return;const k=o.userData.part;o.castShadow=k==='body'||k==='shirt'||k==='shorts';o.frustumCulled=true;
    if(k==='body'){const R=HM.R,src=o.geometry,ge=new T.BufferGeometry();for(const a in src.attributes)ge.setAttribute(a,src.attributes[a]);ge.setIndex(src.index);ge.boundingSphere=src.boundingSphere;
      const ls=pal[8],sl=lin(pal[0]),rl=[sl.r/bl.r*.85,sl.g/bl.g*.85,sl.b/bl.b*.85],ca=new Float32Array(R.length*3);for(let i=0;i<R.length;i++){const r=R[i]===1?rg:R[i]===2&&ls?rl:rs;ca[i*3]=r[0];ca[i*3+1]=r[1];ca[i*3+2]=r[2]}ge.setAttribute('color',new T.BufferAttribute(ca,3));o.geometry=ge;o.material=HM.mBody}
    else if(k==='shirt')o.material=num!=null&&HM.numT?HM.shirtN(pal[0],HM.numT(pal,num,name)):HM.kit(pal[0]);else if(k==='shorts')o.material=HM.kit(pal[1]);else if(k==='socks')o.material=HM.kit(pal[2]);else if(k==='shoes')o.material=HM.kit(pal[4]);
    else{o.material=HM.hairM(k==='lash'?'#1a120c':pal[5]);if(k==='hair'&&pal[5]==='none')o.visible=false}});
  const g=new T.Group();g.rotation.order='YXZ';g.add(root);sc.add(g);const mixer=new T.AnimationMixer(root),act={};for(const n in HM.clips)act[n]=mixer.clipAction(HM.clips[n]);
  for(const n of LOCO){if(!act[n])continue;act[n].play();act[n].setEffectiveWeight(0)}act.idle.setEffectiveWeight(1);
  const B={};root.traverse(o=>{if(/^mixamorig/.test(o.name))B[o.name.replace('mixamorig','')]=o});g.updateMatrixWorld(true);
  if(false){const sh=pal[0],so=pal[1],ink=cd(sh,'#ffffff')<200?'#14213d':'#ffffff';
    const t=ctex(128,128,c=>{c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';if(name){let fs=24;c.font=`800 ${fs}px "Saira Condensed",Impact,sans-serif`;const up=name.toUpperCase();while(c.measureText(up).width>118&&fs>12){fs--;c.font=`800 ${fs}px "Saira Condensed",Impact,sans-serif`}c.fillText(up,64,20)}c.font='800 86px "Saira Condensed",Impact,sans-serif';c.fillText(num,64,82)});
    const n=new T.Mesh(GEO.back,new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));n.scale.set(.72,.72,1);n.position.set(0,HM.chestY*s-.02,HM.backZ*s-.02);n.rotation.y=Math.PI;sc.add(n);B.Spine2.attach(n)}
  return{mx:true,hm:true,g,root,mixer,act,B,ph:0}}
const LOCO=['idle','walk','run','jog','jogB','jogFL','jogFR','jogBL','jogBR','strafeL','strafeR','dribble','gkidle','stance','def','runStd','run0','run2','runB','sprint','strafeRL','strafeRR','injH','gkRdy','jockB'];
// nouvelles courses Mixamo : chaque joueur a sa foulée, sprint à pleine vitesse, pas chassés rapides
const HM2RUN=['runStd','run0','run2','runB','sprint','strafeRL','strafeRR','stop','cut','jockB','gkRdy'],RUNV=['runStd','run2','run0','runB'],RUNNOM={runStd:5.2,run2:5.2,run0:4.6,runB:4.8,run:5.5};
/* ---------- calibration de la locomotion (anti-patinage) ----------
   Chaque clip de déplacement est « sur place » : le pied d'appui recule dans le clip à une vitesse propre au clip.
   Pour que le pied reste planté, il faut lire le clip à timeScale = vitesse du joueur / vitesse naturelle du clip.
   hmCalib() mesure cette vitesse naturelle au chargement (pied d'appui = orteil à moins de 2,5 cm de son point bas). */
const LOCOCAL=['walk','jog','jogB','jogFL','jogFR','jogBL','jogBR','strafeL','strafeR','strafeRL','strafeRR','run','runStd','run2','run0','runB','sprint','dribble'];
let HMTS0=.5,HMTS1=1.7,HMRUNMIN=3,HMDRP=.12;
/* miroir d'un clip (gauche <-> droite) : pistes Left/Right échangées, rotations symétrisées par le plan sagittal.
   Sert à frapper du pied gauche avec les clips enregistrés du pied droit, et inversement. */
const HMKM=['pass','sideK','strike','strike2','strikeO','powerK'];
function hmMirror(c,name){const sw=s=>s.replace(/Left|Right/g,w=>w==='Left'?'Right':'Left');
  return new THREE.AnimationClip(name,c.duration,c.tracks.map(t=>{const u=t.clone();u.name=sw(t.name);const v=u.values;if(/\.quaternion$/.test(t.name))for(let i=0;i<v.length;i+=4){v[i+1]=-v[i+1];v[i+2]=-v[i+2]}else if(/\.position$/.test(t.name))for(let i=0;i<v.length;i+=3)v[i]=-v[i];return u}))}
function hmCalib(){const T=THREE,root=T.SkeletonUtils.clone(HM.tpl),s0=1.8/HM.H;root.scale.setScalar(s0);const B={};root.traverse(o=>{if(/^mixamorig/.test(o.name))B[o.name.replace(/^mixamorig\d*:?/,'')]=o});if(!B.LeftToeBase||!B.RightToeBase)return;
  const mx=new T.AnimationMixer(root),V=new T.Vector3(),nat={},cyc={},cdir={},dt=1/120,t0=performance.now();
  for(const n of LOCOCAL){const c=HM.clips[n];if(!c)continue;const a=mx.clipAction(c);a.reset().play();a.setEffectiveWeight(1);const N=Math.ceil(c.duration/dt),S={L:[],R:[]},pv={};
    for(let i=0;i<=N;i++){mx.update(i?dt:0);root.updateMatrixWorld(true);for(const f of['L','R']){B[f==='L'?'LeftToeBase':'RightToeBase'].getWorldPosition(V);const q=pv[f];if(q){const sp=Math.hypot(V.x-q[0],V.z-q[2])/dt;if(sp<15)S[f].push([V.y,sp,i*dt,V.x-q[0],V.z-q[2]])}pv[f]=[V.x,V.y,V.z]}}
    a.stop();mx.uncacheAction(c);const vs=[];
    for(const f of['L','R']){const R=S[f];if(!R.length)continue;const mn=Math.min(...R.map(e=>e[0]));const C=R.filter(e=>e[0]<mn+.025).map(e=>e[1]).sort((x,y)=>x-y);if(C.length)vs.push(C[C.length>>1])}
    if(vs.length){const v=vs.reduce((x,y)=>x+y,0)/vs.length;if(v>.3&&v<12)nat[n]=v}
    // sens réel du déplacement (pieds posés, en sens inverse) : un clip dont les appuis partent dans tous les sens a une vitesse nette faible
    {let sx=0,sz=0,k=0;for(const f of['L','R']){const R=S[f];if(!R.length)continue;const mn=Math.min(...R.map(e=>e[0]));for(const e of R)if(e[0]<mn+.025){sx+=e[3];sz+=e[4];k++}}if(k)cdir[n]={v:Math.hypot(sx,sz)/k/dt,deg:Math.round(Math.atan2(-sx,-sz)*180/Math.PI)}}
    // phase du cycle : instants où l'orteil gauche se pose (début de contact) -> nombre de foulées dans le clip et décalage
    {const R=S.L;if(R.length>8){const mn=Math.min(...R.map(e=>e[0])),on=R.map(e=>e[0]<mn+.025),L=on.length,ent=[];for(let i=0;i<L;i++){let g=0;while(g<4&&!on[(i-1-g+L)%L])g++;let h=0;while(h<3&&on[(i+h)%L])h++;if(on[i]&&g>=4&&h>=3)ent.push(R[i][2])}const k=Math.max(1,Math.min(3,ent.length));if(ent.length)cyc[n]={c:k,t0:ent[0],d:c.duration,P:c.duration/k}}}}
  HM.nat=nat;HM.cyc=cyc;HM.cdir=cdir;
  // instant de contact des clips de frappe : pied le plus rapide sous 35 cm, dans les 0,6 s après le départ utilisé par HMC
  {const kc={},kf={},seen=new Set(),KL=[];for(const q of ['pass','strike','pen'])for(const e of HMC[q]||[]){KL.push(e);if(HM.clips[e[0]+'M'])KL.push([e[0]+'M',e[1]])}for(const e of KL){const n=e[0],c=HM.clips[n];if(!c||seen.has(n))continue;seen.add(n);const a=mx.clipAction(c);a.reset().play();a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true;const st=e[1]||0;let pv=null,best=-1,bt=null,bf=null,bp=null,sp0=null;mx.update(0);a.time=st;
    for(let i=0;i<=72;i++){if(i)mx.update(dt);else mx.update(0);root.updateMatrixWorld(true);const P=['LeftFoot','RightFoot'].map(f=>{B[f].getWorldPosition(V);return[V.x,V.y,V.z]});if(pv)for(let j=0;j<2;j++){const sp=Math.hypot(P[j][0]-pv[j][0],P[j][1]-pv[j][1],P[j][2]-pv[j][2])/dt;const fw=(P[j][2]-pv[j][2])/dt;if(P[j][1]<.35&&sp<25&&fw>.3*sp&&sp>best){best=sp;bt=st+i*dt;bf=j;bp=P[j].slice();sp0=P[1-j].slice();B[j?'RightToeBase':'LeftToeBase'].getWorldPosition(V);bp.push(V.x,V.y,V.z)}}pv=P}
    a.stop();mx.uncacheAction(c);if(bt!=null&&best>2){kc[n]=bt;kf[n]={f:bf?'R':'L',x:bp[0],y:bp[1],z:bp[2],tx:bp[3],ty:bp[4],tz:bp[5],sx:sp0[0],sz:sp0[2],v:best}}}HM.kc=kc;HM.kf=kf}HM.calMs=Math.round(performance.now()-t0);
  // une course trop lente pour courir vite patinerait : on ne la donne pas aux joueurs
  const ok=RUNV.filter(n=>nat[n]==null||nat[n]>=HMRUNMIN);if(ok.length)HM.runv=ok}
/* vitesse de lecture d'un clip de locomotion calibré (null = pas de calibration : ancien réglage) */
function hmTS(m,n,v){const N=HM.nat;if(!N||N[n]==null)return null;const sk=m.sk||(m.sk=Math.abs(m.root.scale.y)/(1.8/HM.H)||1);return clamp(v/(N[n]*sk),HMTS0,HMTS1)}

/* ---------- outil de debug d'animation ----------
   Activer : touche F8, ou ?anim=1 dans l'adresse. Affiche pour le joueur suivi : vitesse, clips actifs (poids, vitesse de lecture),
   clip ponctuel, et le contact des pieds (anneau vert = pied planté sans glisser, rouge = pied planté qui glisse).
   En bas : glissement moyen de tous les joueurs qui courent (m/s), la mesure à faire baisser.
   window.__anim.selfTest() rejoue un joueur seul à vitesse imposée et renvoie un rapport chiffré (utilisé par les tests). */
const ADBG={on:/[?&]anim=1/.test(location.search),el:null,mk:null,prev:new WeakMap(),acc:{n:0,s:0,bad:0},t:0,V:null,kev:[],tev:[],ks:{n:0,d:0,lag:0},ts:{n:0,d:0},
  // distance du pied le plus proche au ballon (m), pose de l'image courante
  fb(p,x,y,z,sd){const m=p.m3;if(!m||!m.B)return null;let d=9;for(const f of(sd==='L'?['LeftFoot','LeftToeBase']:sd==='R'?['RightFoot','RightToeBase']:['LeftFoot','RightFoot','LeftToeBase','RightToeBase'])){const q=this.foot(m,f);if(q)d=Math.min(d,Math.hypot(q[0]-(x-52.5),q[1]-(z+.115),q[2]-(y-34)))}return d},
  tgt(){if(!G)return null;const c=G.A&&G.A.human&&G.A.ctrl;return c||G.ball.owner||G.teams.flatMap(t=>t.pl).reduce((a,p)=>!a||dist(p,G.ball)<dist(a,G.ball)?p:a,null)},
  toggle(){this.on=!this.on;if(this.el)this.el.style.display=this.on?'block':'none';if(this.mk)for(const k of this.mk)k.visible=false;this.acc={n:0,s:0,bad:0};this.prev=new WeakMap();this.kev=[];this.tev=[];this.ks={n:0,d:0,lag:0};this.ts={n:0,d:0}},
  foot(m,f){const b=m.B&&m.B[f];if(!b)return null;b.getWorldPosition(this.V||(this.V=new THREE.Vector3()));return[this.V.x,this.V.y,this.V.z]},
  tick(dt){if(!this.on||!G||!R3.ok||!HM.ok||!(dt>0))return;const T=THREE;if(!this.V)this.V=new T.Vector3();
    if(!this.el){const e=document.createElement('pre');e.id='animdbg';e.style.cssText='position:fixed;right:8px;top:64px;z-index:60;margin:0;padding:8px 10px;background:#000c;color:#cfe;font:11px/1.35 ui-monospace,Menlo,monospace;border-radius:8px;pointer-events:none;max-width:46vw;white-space:pre';document.body.appendChild(e);this.el=e}
    if(!this.mk&&R3.sc){const g=new T.RingGeometry(.07,.11,20);g.rotateX(-Math.PI/2);this.mk=[0,1].map(()=>{const k=new T.Mesh(g,new T.MeshBasicMaterial({color:0x33ff77,depthTest:false,transparent:true}));k.renderOrder=999;R3.sc.add(k);return k})}
    // frappes : distance pied-ballon à l'instant où le ballon part ; touches de dribble : idem à chaque touche
    // image affichée la plus proche du départ : celle d'avant ou celle d'après
    for(const e of this.kev.splice(0)){const d1=this.fb(e.p,e.x,e.y,e.z),d=d1!=null&&e.d0!=null?Math.min(d1,e.d0):d1;if(d!=null&&d<3){this.ks.n++;this.ks.d+=d;this.ks.lag+=e.lag;this.lastK=d;if(e.f){const k1=this.fb(e.p,e.x,e.y,e.z,e.f),dk=e.k0!=null?Math.min(k1,e.k0):k1;this.ks.nk=(this.ks.nk||0)+1;this.ks.dk=(this.ks.dk||0)+dk}}}
    for(const e of this.tev.splice(0)){const b=G.ball;const d=this.fb(e.p,b.x,b.y,b.z);if(d!=null&&d<3){this.ts.n++;this.ts.d+=d}}
    // glissement de tous les joueurs qui courent : vitesse horizontale de l'orteil quand il est au sol
    let fs=null;const sel=this.tgt();
    for(const tm of G.teams)for(const p of tm.pl){const m=p.m3;if(!m||!m.hm||p.role==='GK')continue;const sp=Math.hypot(p.vx,p.vy);
      for(const f of['LeftToeBase','RightToeBase']){const q=this.foot(m,f);if(!q)continue;let pm=this.prev.get(p);if(!pm)this.prev.set(p,pm={});const o=pm[f],mk='m'+f;pm[mk]=Math.min((pm[mk]??q[1])+dt*.05,q[1]);pm[f]=q;if(!o||G.phase!=='play')continue;
        const pl=q[1]<pm[mk]+.025&&o[1]<pm[mk]+.025,s=Math.hypot(q[0]-o[0],q[2]-o[2])/dt;if(p===sel){(fs||(fs={}))[f]={pl,s,q}}if(pl&&sp>2.5&&s<15){this.acc.n++;this.acc.s+=s;if(s>.4)this.acc.bad++}}}
    if(this.mk)['LeftToeBase','RightToeBase'].forEach((f,i)=>{const k=this.mk[i],e=fs&&fs[f];k.visible=!!(e&&e.pl);if(e){k.position.set(e.q[0],.02,e.q[2]);k.material.color.set(e.s>.4?0xff4040:0x33ff77)}});
    if((this.t+=dt)<.12)return;this.t=0;if(!sel||!sel.m3||!sel.m3.act)return;const m=sel.m3,A=m.act,v=Math.hypot(sel.vx,sel.vy),L=[];
    const act=a=>m.mixer._isActiveAction?m.mixer._isActiveAction(a):a.isRunning();for(const n in A){const a=A[n];if(!act(a))continue;const w=a.getEffectiveWeight();if(w>.02)L.push([n,w,a.timeScale||(m.lts&&m.lts[n])||0])}L.sort((a,b)=>b[1]-a[1]);
    const ft=f=>{const e=fs&&fs[f];return !e?'-':e.pl?`au sol ${e.s.toFixed(2)} m/s${e.s>.4?' GLISSE':''}`:'en l\'air'};
    this.el.textContent=`ANIMATION  ${sel.name||''} (${sel.role})\nvitesse ${v.toFixed(2)} m/s  lissée ${(m.ss||0).toFixed(2)}  course ${m.rv||'-'}\ncadence ${(m.lf||0).toFixed(2)} foulées/s\nétat ${L.length?L[0][0]:'-'}  ponctuel ${m.one?m.one.n+' '+(m.owv||0).toFixed(2):'-'}\nIK pieds ${HMIK&&m.ik?m.ik.map(L=>(L.s==='Left'?'G ':'D ')+(L.lk?'verrouillé ':'libre ')+(Math.hypot(L.ox,L.oz)*100).toFixed(0)+' cm').join(', '):'-'}\nancrage ${HMANC?(m.fo?(Math.hypot(m.fo.x,m.fo.z)*100).toFixed(0)+' cm, pied '+(['gauche','droit'][m.fo.f]||'en l\'air'):'-'):'coupé'}\n`+
      L.slice(0,8).map(([n,w,t])=>`  ${n.padEnd(9)} poids ${w.toFixed(2)}  x${t.toFixed(2)}${HM.nat&&HM.nat[n]?'  nat '+HM.nat[n].toFixed(2):''}`).join('\n')+
      `\npied G ${ft('LeftToeBase')}\npied D ${ft('RightToeBase')}\n— tous les joueurs (> 2,5 m/s) —\nglissement moyen ${(this.acc.n?this.acc.s/this.acc.n:0).toFixed(2)} m/s  pieds qui glissent ${(this.acc.n?this.acc.bad/this.acc.n*100:0).toFixed(0)} %\nfrappes : pied-ballon au départ ${this.ks.n?(this.ks.d/this.ks.n).toFixed(2):'-'} m, élan ${this.ks.n?(this.ks.lag/this.ks.n*1000).toFixed(0):'-'} ms (${this.ks.n})\ndribble : pied-ballon à la touche ${this.ts.n?(this.ts.d/this.ts.n).toFixed(2):'-'} m (${this.ts.n})\ncalibration ${HM.nat?Object.keys(HM.nat).length+' clips en '+HM.calMs+' ms':'absente'}`},
  // banc d'essai : un joueur seul, vitesse imposée en ligne droite, mesure glissement / clip dominant / sauts de poids
  selfTest(opt={}){if(!HM.ok)return{err:'modèle non chargé'};const T=THREE,G0=G,sc=new T.Scene();let rep;
    try{if(!G)setG({ball:{x:0,y:0,owner:null},time:0,phase:'test',A:null,teams:[]});const t00=G.time,ph0=G.phase;G.phase='test';
      const m=hmBuild(T,sc,['#c0392b','#ffffff','#c0392b','#c68642','#111111','#2a1c12'],null,null,null,null,null),team={dir:1,pl:[]};m.root.scale.setScalar(1.8/HM.H);m.sk=1;
      const p={x:0,y:0,vx:0,vy:0,fx:1,fy:0,role:'MF',team,num:opt.num??7,name:opt.name||'Test',uid:-1};m.rv=opt.rv||null;const dt=1/120,V=new T.Vector3();
      let X=0,Z=0;const ca=Math.cos(opt.ang||0),sa=Math.sin(opt.ang||0);m.yw=Math.PI/2;p.x=R3.tgt?R3.tgt.x+52.5:52.5;const run=(v,sec)=>{let n=0,s=0,bad=0;const pv={},dom={},smp=[];for(let i=0;i<Math.round(sec/dt);i++){p.vx=v*ca;p.vy=v*sa;X+=v*ca*dt;Z+=v*sa*dt;G.time+=dt;mxUpdate(p,m,v,dt,0);m.g.position.set(X,0,Z);m.g.rotation.y=Math.PI/2;m.g.updateMatrixWorld(true);if(opt.ik)hmIK(p,m,dt);
          if(i>sec/dt*.5){for(const f of['LeftToeBase','RightToeBase']){m.B[f].getWorldPosition(V);const q=pv[f];if(q){const sp=Math.hypot(V.x-q[0],V.z-q[2])/dt;if(sp<15)smp.push([f,V.y,sp])}pv[f]=[V.x,V.y,V.z]}
            let bn=null,bw=0;for(const k in m.act){const a=m.act[k];if(!m.mixer._isActiveAction(a))continue;const w=a.getEffectiveWeight();if(w>bw){bw=w;bn=k}}dom[bn]=(dom[bn]||0)+1}}
        for(const f of['LeftToeBase','RightToeBase']){const F=smp.filter(e=>e[0]===f);if(!F.length)continue;const mn=Math.min(...F.map(e=>e[1]));for(const e of F)if(e[1]<mn+.025&&mn<.08){n++;s+=e[2];if(e[2]>.4)bad++}}
        const d=Object.entries(dom).sort((a,b)=>b[1]-a[1])[0];return{v,glissement:+(n?s/n:0).toFixed(3),pctGlisse:+(n?bad/n*100:0).toFixed(1),dominant:d?d[0]:null}};
      const speeds=opt.speeds||[0,1.2,2,3,4,5,6,7,8];rep={rv:null,vitesses:speeds.map(v=>run(v,1.6))};rep.rv=m.rv;
      // rampe 0 -> 8 -> 0 m/s : plus grand saut de poids d'une image à l'autre (une transition franche se voit comme un « pop »)
      let pop=0,last=null;const rampT=4;for(let i=0;i<rampT/dt;i++){const u=i*dt/rampT,v=8*(u<.5?u*2:(1-u)*2);p.vx=v*ca;p.vy=v*sa;G.time+=dt;mxUpdate(p,m,v,dt,0);const w={};for(const k in m.act){const a=m.act[k];w[k]=m.mixer._isActiveAction(a)?a.getEffectiveWeight():0}if(last)for(const k in w)pop=Math.max(pop,Math.abs(w[k]-(last[k]||0)));last=w}
      rep.sautMaxPoids=+pop.toFixed(3);rep.cycles=HM.cyc?Object.fromEntries(Object.entries(HM.cyc).map(([k,c])=>[k,c.c])):null;rep.calibration=HM.nat?Object.fromEntries(Object.entries(HM.nat).map(([k,v])=>[k,+v.toFixed(2)])):null;
      if(G0){G.time=t00;G.phase=ph0}m.mixer.stopAllAction();sc.remove(m.g)}catch(e){rep={err:''+(e&&e.stack||e)}}finally{setG(G0)}return rep}};
/* debug du ballon (F9, ou ?ball=1 dans l'adresse) : traînée jaune (2 dernières secondes), trajectoire prévue en pointillés bleus
   (ballon libre, 2 s simulées avec ballStep), flèche de vitesse (1 m pour 10 m/s), points de contact colorés (vert touche, cyan
   virage, orange touche sous pression, rouge ballon perdu, blanc contrôle/réception, magenta frappe), panneau : vitesse, hauteur,
   effet, état, dernier contact. */
const BDBG={on:/[?&]ball=1/.test(location.search),el:null,tr:null,pr:null,ar:null,mk:null,ev:[],last:null,t:0,
  COL:{'touche':0x33ff77,'virage':0x33ddff,'touche sous pression':0xffa030,'ballon perdu':0xff3030,'contrôle':0xffffff,'réception':0xffffff,'frappe':0xff40ff},
  contact(b,k){this.last={k,t:G?G.time:0};if(this.on)this.ev.push({x:b.x,y:b.y,z:b.z,k,t:this.last.t})},
  toggle(){this.on=!this.on;if(this.el)this.el.style.display=this.on?'block':'none';for(const o of [this.tr,this.pr,this.ar,...(this.mk||[])])if(o)o.visible=false;this.ev=[]},
  tick(dt){if(!this.on||!G||!R3.ok||!R3.sc)return;const T=THREE,b=G.ball,H=.115;
    if(!this.el){const e=document.createElement('pre');e.id='balldbg';e.style.cssText='position:fixed;left:8px;bottom:8px;z-index:60;margin:0;padding:8px 10px;background:#000c;color:#ffe9a8;font:11px/1.35 ui-monospace,Menlo,monospace;border-radius:8px;pointer-events:none;white-space:pre';document.body.appendChild(e);this.el=e}
    if(!this.tr){const mkL=(n,c,dash)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setDrawRange(0,0);const m=dash?new T.LineDashedMaterial({color:c,dashSize:.3,gapSize:.2,depthTest:false,transparent:true}):new T.LineBasicMaterial({color:c,depthTest:false,transparent:true});const l=new T.Line(g,m);l.renderOrder=998;l.frustumCulled=false;R3.sc.add(l);return l};
      this.tr=mkL(120,0xffe040);this.pr=mkL(80,0x40a0ff,true);this.ar=new T.ArrowHelper(new T.Vector3(1,0,0),new T.Vector3(),1,0xff5050,.25,.15);this.ar.renderOrder=999;this.ar.line.material.depthTest=false;this.ar.cone.material.depthTest=false;R3.sc.add(this.ar);
      const rg=new T.RingGeometry(.12,.2,20);rg.rotateX(-Math.PI/2);this.mk=Array.from({length:14},()=>{const k=new T.Mesh(rg,new T.MeshBasicMaterial({color:0xffffff,depthTest:false,transparent:true}));k.renderOrder=999;k.visible=false;R3.sc.add(k);return k});this.mi=0}
    // traînée : décalage d'un point à chaque image (~60 i/s, 2 s)
    {const P=this.tr.geometry.attributes.position,a=P.array,n=Math.min(119,this.tr.geometry.drawRange.count);a.copyWithin(3,0,n*3);a[0]=b.x-52.5;a[1]=b.z+H;a[2]=b.y-34;this.tr.geometry.setDrawRange(0,n+1);P.needsUpdate=true;this.tr.visible=true}
    // trajectoire prévue (ballon libre seulement)
    if(!b.owner&&!G.kq&&Math.hypot(b.vx,b.vy,b.vz||0)>.5){const q={x:b.x,y:b.y,z:b.z,vx:b.vx,vy:b.vy,vz:b.vz||0,spin:b.spin||0},a=this.pr.geometry.attributes.position.array;let n=0;for(let i=0;i<240&&n<80;i++){ballStep(q,1/120);if(i%3===0){a[n*3]=q.x-52.5;a[n*3+1]=q.z+H;a[n*3+2]=q.y-34;n++}}this.pr.geometry.setDrawRange(0,n);this.pr.geometry.attributes.position.needsUpdate=true;this.pr.computeLineDistances();this.pr.visible=true}else this.pr.visible=false;
    // flèche de vitesse
    {const v=Math.hypot(b.vx,b.vy,b.vz||0);this.ar.visible=v>.3;if(v>.3){this.ar.position.set(b.x-52.5,b.z+H,b.y-34);this.ar.setDirection(new T.Vector3(b.vx/v,(b.vz||0)/v,b.vy/v));this.ar.setLength(Math.max(.4,v*.1),.25,.15)}}
    // points de contact
    for(const e of this.ev.splice(0)){const k=this.mk[this.mi++%this.mk.length];k.position.set(e.x-52.5,.03+Math.max(0,e.z),e.y-34);k.material.color.set(this.COL[e.k]||0xffffff);k.userData.t=e.t;k.visible=true}
    for(const k of this.mk)if(k.visible){const a=G.time-k.userData.t;if(a>2.5||a<0)k.visible=false;else k.material.opacity=1-a/2.5}
    if((this.t+=dt)<.1)return;this.t=0;const o=b.owner,hs=Math.hypot(b.vx,b.vy),L=this.last;
    this.el.textContent=`BALLON  ${o?'conduit par '+(o.name||'?')+(b.dtO===o?' (libre entre les touches)':' (tenu au pied)'):G.kq?'élan de frappe':'libre'}\nvitesse ${Math.hypot(hs,b.vz||0).toFixed(1)} m/s  (sol ${hs.toFixed(1)}, vertical ${(b.vz||0).toFixed(1)})\nhauteur ${b.z.toFixed(2)} m\neffet ${(b.spin||0).toFixed(2)} ${b.spin>.02?'(courbe vers la droite du tireur)':b.spin<-.02?'(courbe vers la gauche du tireur)':''}\n`+(o?`écart au joueur ${dist(o,b).toFixed(2)} m\n`:'')+`dernier contact ${L?L.k+(L.f?(L.f==='L'?' du gauche':' du droit'):'')+' il y a '+(G.time-L.t).toFixed(1)+' s':'-'}\nF9 : fermer`}};
addEventListener('keydown',e=>{if(e.code==='F9'&&!e.repeat){e.preventDefault();BDBG.toggle()}});
export const BALL_API={passTo,possess,feet:()=>G?G.teams.flatMap(t=>t.pl.map(pFoot)).join(''):'',get KFS(){return KFS},shotFoot,pFoot,BDBG,get DRS(){return DRS},get KST(){return KST},set lead(v){DRLEAD=v},set drp(v){HMDRP=v},step:(b,dt)=>ballStep(b,dt),set free(v){if(G)G.bfOff=!v},
  // simulation pure d'un ballon (pas 1/120 s) : renvoie position finale, hauteur max, rebonds, durée de vol, distance d'arrêt
  sim(o={}){const b={x:0,y:0,z:o.z||0,vx:o.vx||0,vy:o.vy||0,vz:o.vz||0,spin:o.spin||0},kf0=KF;if(o.kf)setKF(o.kf);let zmax=b.z,reb=0,land=null,stop=null,lvz=b.vz,pk=[];const dt=1/120;
    try{for(let i=1;i<=(o.sec||10)/dt;i++){ballStep(b,dt);zmax=Math.max(zmax,b.z);if(lvz<0&&b.vz>0){reb++;pk.push(0)}if(reb&&b.vz>0)pk[pk.length-1]=Math.max(pk[pk.length-1],b.z);if(land==null&&b.z<=0&&i>1&&(o.vz||0)>0)land=i*dt;if(b.vz>0||b.z>0)pk.length&&(pk[pk.length-1]=Math.max(pk[pk.length-1],b.z));lvz=b.vz;if(stop==null&&!b.vx&&!b.vy&&!b.vz&&b.z<=0)stop=i*dt}}finally{setKF(kf0)}
    return{x:b.x,y:b.y,z:b.z,dist:Math.hypot(b.x,b.y),zmax,rebonds:reb,pics:pk,vol:land,arret:stop,spin:b.spin}}};
addEventListener('keydown',e=>{if(e.code==='F8'&&!e.repeat){e.preventDefault();ADBG.toggle()}});
export const ANIM_API={get HM(){return HM},setAnchor:v=>{HMANC=v?1:0},setIK:v=>{HMIK=v?1:0},setDrp:v=>{HMDRP=v},set noGL(v){R3.noGL=!!v},ADBG,stats:()=>({kick:ADBG.ks.n?{n:ADBG.ks.n,pied:ADBG.ks.d/ADBG.ks.n,piedFrappe:ADBG.ks.nk?ADBG.ks.dk/ADBG.ks.nk:null,elanMs:ADBG.ks.lag/ADBG.ks.n*1000}:null,KFS:{...KFS},touche:ADBG.ts.n?{n:ADBG.ts.n,pied:ADBG.ts.d/ADBG.ts.n}:null,glisse:ADBG.acc.n?ADBG.acc.s/ADBG.acc.n:null}),
  // fait tourner le match image par image (rAF arrêté) : sec secondes à fps images/s, pour mesurer sans dépendre de la machine
  run(sec,fps=60){if(!G)return null;cancelAnimationFrame(raf);const dt=1/fps;for(let i=0;i<sec*fps&&G&&G.phase!=='end';i++){if(G.rpS)endReplay();if(G.lu)endLineups();if(!G.paused){G.acc+=dt;let first=true;while(G.acc>=1/120){step(1/120,first);first=false;G.acc-=1/120;if(!G||G.phase==='end')break}}for(const k in E)delete E[k];draw(dt)}return G&&G.phase},selfTest:o=>ADBG.selfTest(o),calibrate:()=>{hmCalib();return HM.nat}};

// locomotion 8 directions synchronisée + postures (gardien, défenseur au marquage, porteur du ballon)
function hmLoco(p,m,v,dt,ow){const A=m.act,k=1-ow,b=G.ball,own=b.owner===p,gk=p.role==='GK';
  // direction de course mesurée par rapport au corps tel qu'il est affiché (m.yw, qui tourne à vitesse limitée), pas par rapport
  // à l'orientation visée p.fx/p.fy : sinon, pendant un virage, le mélange 8 directions joue un clip qui ne va pas dans le bon sens
  const bfx=m.yw!=null?Math.sin(m.yw):p.fx,bfy=m.yw!=null?Math.cos(m.yw):p.fy;let lon=1,lat=0;if(v>.3){lon=(p.vx*bfx+p.vy*bfy)/v;lat=(p.vx*bfy-p.vy*bfx)/v}
  const opp=b.owner&&b.owner.team!==p.team,near=opp&&dist(p,b.owner)<5.5,mark=!gk&&near&&v<3.2;
  const W={};for(const n of LOCO)W[n]=0;
  if(!m.rv){const RV=HM.runv||RUNV,h=((p.num||7)*13+(p.team===G.A?3:0)+(p.name||'').length*5)%RV.length;m.rv=A[RV[h]]?RV[h]:'run'}const rv=m.rv,NT=HM.nat,vs0=NT&&NT[rv]?Math.min(6.1,NT[rv]*(m.sk||1)*HMTS1*.85):6.1,wSp=A.sprint&&!own?clamp((v-vs0)/.9,0,1):0;
  const wI=clamp(1-v/1.0,0,1);W[gk&&dist(p,b)<35?(A.gkRdy&&dist(p,b)<24?'gkRdy':'gkidle'):p.inj&&A.injH?'injH':mark?'stance':'idle']+=wI;let rest=1-wI;
  if(rest>0){const a=Math.atan2(lat,lon),wR=lon>.85?clamp((v-4.3)/1.6,0,1):0,wWk=clamp((2.1-v)/1.1,0,1)*clamp((lon-.8)/.15,0,1);
    if(!own){W[rv]+=rest*wR*(1-wSp);W.sprint+=rest*wR*wSp}else if(A[rv]){W[rv]+=rest*wR*.65;W.dribble-=rest*wR*.65}if(own)W.dribble+=rest*wR;rest*=1-wR;W.walk+=rest*wWk;rest*=1-wWk;
    const S=['jog','jogFL','strafeL','jogBL','jogB','jogBR','strafeR','jogFR'],f=((a/(Math.PI/4))%8+8)%8,i0=Math.floor(f),i1=(i0+1)%8,t=f-i0;
    let n0=S[i0],n1=S[i1];if(own){if(n0==='jog')n0='dribble';if(n1==='jog')n1='dribble'}const wDf=mark?clamp((1.5-v)/.9,0,1):0;if(wDf&&(n0==='strafeL'||n0==='strafeR')){W.def+=rest*(1-t)*wDf;W[n0]+=rest*(1-t)*(1-wDf)}else W[n0]+=rest*(1-t);W[n1]+=rest*t;
    // clip arrière-droit trop lent (≈0,9 m/s mesuré) : remplacé par arrière + côté droit, qui ont la bonne vitesse
    if(HM.cdir&&HM.cdir.jogBR&&HM.cdir.jogBR.v<1.5&&W.jogBR){W.jogB+=W.jogBR*.5;W.strafeR+=W.jogBR*.5;W.jogBR=0}
    if(A.jockB&&(mark||p.jock)&&!own&&v<2){const jk=.85*clamp((2-v)/1,0,1);for(const n of['jogB','jogBL','jogBR']){W.jockB+=W[n]*jk;W[n]*=1-jk}}
    const wS=A.strafeRL&&!mark?clamp((v-3.6)/1.1,0,1):0;if(wS){W.strafeRL+=W.strafeL*wS;W.strafeL*=1-wS;W.strafeRR+=W.strafeR*wS;W.strafeR*=1-wS}}
  // cadence commune : un cycle de course ≈ 0,78 s à 2,4 m/s
  const cyc=clamp(.78*2.4/Math.max(v,1.4),.42,1.1);
  const WS=m.WS||(m.WS={}),wr=Math.min(1,dt*9);let wsum=0;for(const n of LOCO){if(!A[n])continue;WS[n]=(WS[n]??W[n])+(Math.max(0,W[n])-(WS[n]??W[n]))*wr;wsum+=WS[n]}const wn=wsum>.001?1/wsum:1;
  for(const n of LOCO){const a=A[n];if(!a)continue;a.setEffectiveWeight(WS[n]*wn*k);const d=a.getClip().duration;
    if(/^jog|strafe|dribble/.test(n))a.timeScale=d/cyc;}
  A.walk.timeScale=clamp(v/1.4,.5,1.6);A.run.timeScale=clamp(v/3.7,.8,1.9);if(A[rv]&&rv!=='run')A[rv].timeScale=clamp(v/RUNNOM[rv],.85,1.35);if(A.sprint)A.sprint.timeScale=clamp(v/7,.85,1.2);for(const n of ['strafeRL','strafeRR'])if(A[n])A[n].timeScale=clamp(v/5,.8,1.3);
  // freinage net et demi-tour en pleine course : animations dédiées
  if(!m.one&&!gk&&G.phase==='play'&&(!p.anim||G.time-p.anim.t>1.2)&&!p.slide&&!p.stun&&G.time>(m.osT||0)){const pv=m.vm||0;
    if(A.stop&&pv>4.6&&v<2.3&&!own){mxPlay(m,'stop',.12,1.25);m.osT=G.time+2}
    else if(A.cut&&v>3.2&&m.vdx!=null&&(p.vx*m.vdx+p.vy*m.vdy)/v<-.25){mxPlay(m,'cut',.5,1.7);m.osT=G.time+2.2}}
  m.vm=Math.max(v,(m.vm||0)-dt*2.5);if((m.vt=(m.vt||0)+dt)>.3){m.vt=0;if(v>2){m.vdx=p.vx/v;m.vdy=p.vy/v}else m.vdx=null}if(A.dribble)A.dribble.timeScale=(A.dribble.getClip().duration/2)/cyc;
  if(A.def)A.def.timeScale=clamp(v/1.6,.6,1.4);if(A.jockB)A.jockB.timeScale=clamp(v/1.2,.7,1.6);
  // foulées synchronisées : tous les clips de locomotion partagent la même phase (pied gauche posé au même instant),
  // la cadence commune est la moyenne pondérée des cadences qui annulent le glissement de chaque clip
  // cadence sur la vitesse réelle du corps (pas la vitesse lissée des poids) : sinon le pied glisse pendant chaque accélération
  if(NT){const CY=HM.cyc||{},LT=m.lts||(m.lts={}),vr=m.vr??v;let f=0,ws=0;for(const n of LOCOCAL){const a=A[n];if(!a)continue;const ts=hmTS(m,n,vr);if(ts==null)continue;LT[n]=ts;const C=CY[n],w=WS[n]||0;if(!C){a.timeScale=ts;continue}if(w>.001){f+=w*ts/C.P;ws+=w}}
    if(ws>.001){m.lph=((m.lph||0)+f/ws*dt)%6;m.lf=f/ws}
    for(const n of LOCOCAL){const a=A[n],C=CY[n];if(!a||!C)continue;a.timeScale=0;a.time=(C.t0+((m.lph||0)%C.c)*C.P)%C.d}}}

function mxPlay(m,n,start,speed,hold,stop){const a=m.act[n];if(!a)return;const c=a.getClip();a.reset();a.time=start||0;a.timeScale=speed||1;a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;a.enabled=true;a.setEffectiveWeight(0);a.play();
  if(m.one&&m.one.a!==a){if(m.prv&&m.prv.a!==a)m.prv.a.stop();m.prv={a:m.one.a,w:m.owv||m.one.a.getEffectiveWeight(),t0:G.time}}m.one={a,n,t0:G.time,end:G.time+((stop||c.duration)-(start||0))/(speed||1),hold}}
/* correction de posture : les clips de course penchent le buste en arrière, tête en l'air -> buste en avant, regard devant */
const HLQ={q:null,a:null,w:null,pq:null};
function hmBend(m,name,ang){const b=m.B[name];if(!b||!b.parent)return;const T=THREE;if(!HLQ.q){HLQ.q=new T.Quaternion();HLQ.a=new T.Vector3();HLQ.pq=new T.Quaternion();HLQ.rq=new T.Quaternion()}
  m.root.getWorldQuaternion(HLQ.rq);HLQ.a.set(1,0,0).applyQuaternion(HLQ.rq);b.parent.getWorldQuaternion(HLQ.pq);HLQ.a.applyQuaternion(HLQ.pq.invert());HLQ.q.setFromAxisAngle(HLQ.a.normalize(),ang);b.quaternion.premultiply(HLQ.q)}
function hmPosture(p,m){const A=m.act;if(!A)return;{const dw=(A.dribble?A.dribble.getEffectiveWeight():0)*(1-(m.owv||0));if(dw>.02){hmBend(m,'Spine',.16*dw);hmBend(m,'Spine1',.12*dw);hmBend(m,'Neck',.06*dw);hmBend(m,'Head',.14*dw)}}const v=m.ss||0,ow=1-(m.owv||0),rw=((A.run?A.run.getEffectiveWeight():0)+(A.dribble?A.dribble.getEffectiveWeight():0))*ow,w=clamp((v-1.2)/3.6,0,1)*ow;if(w<.02&&rw<.02)return;
  let nw=0;for(const n of HM2RUN)if(A[n])nw+=A[n].getEffectiveWeight();const k=(HMLEAN*w+HMRUN*Math.min(1,rw))*(1-Math.min(1,nw*ow));hmBend(m,'Spine',k*.45);hmBend(m,'Spine1',k*.35);hmBend(m,'Spine2',k*.2);hmBend(m,'Neck',-k*.08);hmBend(m,'Head',k*.05)}
let HMLEAN=.22,HMRUN=.08;
/* verrouillage des pieds par IK (deux os : cuisse, jambe) : quand un pied se pose, sa position au sol est retenue ; tant qu'il reste
   posé, la jambe est pliée ou tendue pour que le pied reste à cet endroit, tant que l'écart avec l'animation reste sous HMIKR.
   Au-delà, ou quand le pied se lève, l'écart est relâché en douceur (0,06 s), le pied en l'air ne se voit pas glisser.
   L'orientation du pied reste celle de l'animation. */
let HMIK=1,HMIKR=.26,HMIKR1=.4;const IKV={};
function ikInit(){const T=THREE;for(const k of['h','k','a','t','u','v','w','n'])IKV[k]=new T.Vector3();for(const k of['q','q1','pq','fq'])IKV[k]=new T.Quaternion()}
function ikRot(b,q){/* applique la rotation monde q à l'os b */const V=IKV;b.parent.getWorldQuaternion(V.pq);b.getWorldQuaternion(V.q1);V.q1.premultiply(q);b.quaternion.copy(V.pq.invert().multiply(V.q1))}
function ikLeg(up,lo,ft,ox,oz){const V=IKV;if(!V.h)ikInit();const H=up.getWorldPosition(V.h),Kn=lo.getWorldPosition(V.k),A=ft.getWorldPosition(V.a);ft.getWorldQuaternion(V.fq);
  const T=V.t.set(A.x+ox,A.y,A.z+oz),a=H.distanceTo(Kn),b=Kn.distanceTo(A),d0=H.distanceTo(A),c=clamp(H.distanceTo(T),Math.abs(a-b)+.01,a+b-.005);
  // 1) angle du genou pour que la distance hanche-cheville vaille c
  const th0=Math.acos(clamp((a*a+b*b-d0*d0)/(2*a*b),-1,1)),th=Math.acos(clamp((a*a+b*b-c*c)/(2*a*b),-1,1));
  V.u.subVectors(H,Kn);V.v.subVectors(A,Kn);V.n.crossVectors(V.u,V.v);if(V.n.lengthSq()<1e-8)return;V.n.normalize();
  if(Math.abs(th-th0)>1e-4){V.q.setFromAxisAngle(V.n,th-th0);ikRot(lo,V.q)}
  // 2) toute la jambe pivote à la hanche pour viser la cible
  lo.updateMatrixWorld(true);ft.getWorldPosition(V.a);V.u.subVectors(V.a,H).normalize();V.v.subVectors(T,H).normalize();V.q.setFromUnitVectors(V.u,V.v);ikRot(up,V.q);
  // 3) le pied garde son orientation animée
  up.updateMatrixWorld(true);lo.getWorldQuaternion(V.q1);ft.quaternion.copy(V.q1.invert().multiply(V.fq));ft.updateMatrixWorld(true)}
function hmIK(p,m,dt){if(!HMIK||!m.hm||!(dt>0)||!m.B||!m.B.LeftUpLeg)return;const g=m.g.position;
  const S=m.ik||(m.ik=[{s:'Left',lk:false,x:0,z:0,ox:0,oz:0,mn:9},{s:'Right',lk:false,x:0,z:0,ox:0,oz:0,mn:9}]);
  const off=p.dive>0||g.y>.01||p.slide||G.phase==='replay'||m.one&&m.one.n==='celA';if(!IKV.h)ikInit();
  // joueurs loin de la caméra : pas d'IK (économie de calcul, le glissement ne s'y voit pas)
  if(R3.tgt&&Math.abs(p.x-52.5-R3.tgt.x)>34&&G.phase!=='test'){for(const L of S){L.lk=false;L.ox=L.oz=0}return}
  for(const L of S){const B=m.B,toe=B[L.s+'ToeBase'];if(!toe)continue;const P=toe.getWorldPosition(IKV.w);L.mn=Math.min(L.mn+dt*.05,P.y);
    // posé = orteil au plus bas ET quasi immobile dans l'animation (le pied qui frappe rase le sol mais va vite : jamais verrouillé)
    const av=L.px==null?0:Math.hypot(P.x-L.px,P.z-L.pz)/dt;L.px=P.x;L.pz=P.z;const pl=!off&&P.y<L.mn+.025;
    if(pl&&!L.lk&&av<2.5){L.lk=true;L.x=P.x+L.ox;L.z=P.z+L.oz}else if(!pl)L.lk=false;
    if(L.lk){const ox=L.x-P.x,oz=L.z-P.z;const R=m.one?HMIKR1:HMIKR;if(ox*ox+oz*oz>R*R)L.lk=false;else{L.ox=ox;L.oz=oz}}
    if(!L.lk){const k=Math.exp(-dt/.06);L.ox*=k;L.oz*=k}
    if(Math.abs(L.ox)+Math.abs(L.oz)>.002)ikLeg(B[L.s+'UpLeg'],B[L.s+'Leg'],B[L.s+'Foot'],L.ox,L.oz)}}
/* ancrage du pied d'appui : quand un pied est posé, le corps entier est décalé (quelques cm, borné) pour que ce pied reste fixe au sol
   pendant les virages, les gestes ponctuels joués sur place et les images où l'animation est mise à jour à mi-cadence. Le décalage
   revient vers la position de jeu surtout pendant les phases de vol (aucun pied posé), là où il ne se voit pas.
   Actif aussi pendant la célébration (sauf la glissade à genoux, qui doit glisser). */
let HMANC=1,HMANCMAX=.18;const HAV={a:null,b:null};
function hmAnchor(p,m,dt){if(!HMANC||!m.hm||!(dt>0)||!m.B||!m.B.LeftToeBase)return;const F=m.fo||(m.fo={x:0,z:0,f:-1,lx:0,lz:0,m0:9,m1:9}),g=m.g.position;
  if(p.dive>0||g.y>.01||p.slide||G.phase==='replay'||m.one&&m.one.n==='celA'){F.x=F.z=0;F.f=-1;return}
  if(!HAV.a){HAV.a=new THREE.Vector3();HAV.b=new THREE.Vector3()}
  const k=Math.exp(-dt/(F.f>=0?.5:.09));F.x*=k;F.z*=k;const bx=g.x,bz=g.z;g.x=bx+F.x;g.z=bz+F.z;
  const L=m.B.LeftToeBase.getWorldPosition(HAV.a),R=m.B.RightToeBase.getWorldPosition(HAV.b);F.m0=Math.min(F.m0+dt*.05,L.y);F.m1=Math.min(F.m1+dt*.05,R.y);
  const pl=L.y<F.m0+.025,pr=R.y<F.m1+.025;let f=F.f===0&&pl?0:F.f===1&&pr?1:pl&&pr?(L.y<=R.y?0:1):pl?0:pr?1:-1;const T=f===0?L:f===1?R:null;
  if(T&&f===F.f){const dx=F.lx-T.x,dz=F.lz-T.z;if(dx*dx+dz*dz<.09){F.x+=dx;F.z+=dz}}
  const mxo=G.ball.owner===p?.05:HMANCMAX,d=Math.hypot(F.x,F.z);if(d>mxo){F.x*=mxo/d;F.z*=mxo/d}
  if(T){T.x+=bx+F.x-g.x;T.z+=bz+F.z-g.z;F.lx=T.x;F.lz=T.z}g.x=bx+F.x;g.z=bz+F.z;F.f=f}
/* pied de frappe : le pied fort du joueur (environ 1 sur 5 est gaucher), sauf si le ballon est nettement du côté
   de l'autre pied. Le clip est joué en miroir si son pied enregistré n'est pas le bon. Le point de contact du pied
   (mesuré dans le clip, HM.kf) dit à kickHold où amener le ballon pendant l'élan. */
function pFoot(p){if(p.pfoot)return p.pfoot;let h=7;for(const c of String(p.name||p.num||''))h=(h*31+c.charCodeAt(0))>>>0;return p.pfoot=h%100<22?'L':'R'}
const KFS={L:0,R:0,weak:0,mir:0,side:0};
function kickFoot(p){const b=G.ball,lf=(b.x-p.x)*p.fy-(b.y-p.y)*p.fx,pf=pFoot(p);if(Math.abs(lf)>.12&&(lf>0?'L':'R')!==pf&&rnd()<.75){KFS.side++;return lf>0?'L':'R'}return pf}
/* frappe enroulée : un droitier enroule de l'intérieur vers sa gauche (effet < 0), un gaucher vers sa droite.
   Si l'effet voulu n'est pas celui du pied fort, il frappe de l'extérieur du pied fort, avec moins d'effet. */
function shotFoot(p,spin,k){const pf=pFoot(p),sf=kickFoot(p);if(k==='head'||k==='pen')return{f:pf,spin};
  if(Math.abs(spin)>.15){const nf=spin<0?'R':'L';if(nf===pf||sf===nf)return{f:nf,spin};KFS.ext=(KFS.ext||0)+1;return{f:pf,spin:spin*.6}}return{f:sf,spin}}
function hmKickFoot(p,m,cn){const K=G.kq,own=K&&K.p===p&&K.t0===p.anim.t,f=own&&K.f?K.f:pFoot(p);
  if(HM.kf[cn].f!==f&&m.act[cn+'M']&&HM.kf[cn+'M']){cn+='M';KFS.mir++}
  const c=HM.kf[cn];KFS[c.f]++;if(c.f!==pFoot(p))KFS.weak++;
  if(own)K.cp={lat:c.tx*.9,fw:clamp(c.tz+.04,.22,.48)};return cn}
function mxUpdate(p,m,sp,dt,lat){
  if(m.hm&&p.anim&&p.anim.t!==m.lastA){m.lastA=p.anim.t;let q=p.anim.n;if(q==='gkcatch'&&(p.anim.z??G.ball.z)<.45&&rnd()<.6)q='gkscoop';if(q==='gkcatch'&&(p.anim.z??G.ball.z)>1.5&&!(p.dive>0))q='gkcatchH';const skipD=(q==='gkcatch'||q==='gkscoop'||q==='gkhigh'||q==='gkcatchH')&&p.dive>0&&m.one&&/^dive|gkDive/.test(m.one.n);const L0=skipD?null:HMC[q],L=L0&&L0.filter(e=>m.act[e[0]]);if(L&&L.length){let e=L[(rnd()*L.length)|0];let cn=e[0];if(q==='skill'&&p.anim.c&&m.act[p.anim.c[0]]){e=p.anim.c;cn=e[0]}if(q==='gkblock'){cn=p.anim.left?'diveL':'diveR';if(m.act.gkDiveJ&&p.dvh===1&&rnd()<.6){cn='gkDiveJ';e=[cn,.45]}}if((q==='pass'||q==='strike')&&HM.kf&&HM.kf[cn])cn=hmKickFoot(p,m,cn);const spd=q==='gkblock'?1+rnd()*.3:(e[3]||1.05);mxPlay(m,cn,e[1],spd,p.anim.hold,e[2]);
    {const K=G.kq;if(K&&K.p===p&&K.t0===p.anim.t&&!G.kwOff&&HM.kc&&HM.kc[cn]!=null)K.rel=Math.max(K.t0,G.time-.004)+clamp((HM.kc[cn]-(e[1]||0))/spd,.04,.22)}}}
  if(!m.hm&&p.anim&&p.anim.t!==m.lastA){m.lastA=p.anim.t;const n=p.anim.n,S={strike:[.36,1.1],pass:[.36,1.15],receive:[.25,1.3],spin:[0,1.25],head:[.25,1.1],tackle:[.35,1.25],fallen:[0,1],gkcatch:[.55,1.2],gkblock:[.75,1.5],gkplace:[0,1]}[n]||[0,1];
    if(n==='gkblock')m.root.scale.x=Math.abs(m.root.scale.x)*(p.anim.left?1:-1);mxPlay(m,n,S[0],S[1],p.anim.hold)}
  if(m.one&&!(m.one.n==='gkblock'&&p.dive>0)&&m.root.scale.x<0)m.root.scale.x*=-1;
  m.ss=(m.ss??0)+(sp-(m.ss??0))*Math.min(1,dt*7);const v=m.ss,A=m.act;
  if(G.phase!=='goal'){m.cel1=0;m.celQ=null}
  let ow=0;if(m.one){const o=m.one;if((o.n==='receive'||o.n==='receive2'||o.n==='knee'||o.n==='head2'&&!(p.anim&&p.anim.n==='head'))&&(v>2.6&&G.time-o.t0>.22||v>4.2&&G.time-o.t0>.1))o.end=Math.min(o.end,G.time+.12);
    // frappe terminée et joueur reparti en course : on rend la main à la course (sinon il glisse en pose de frappe, saccades au sprint)
    if((/^(pass|sideK|strike2?|strikeO|powerK)M?$/.test(o.n)&&G.time-o.t0>.3||/^gk(throw|drop)$/.test(o.n)&&!p.wu&&G.time-o.t0>.75)&&v>3)o.end=Math.min(o.end,G.time+.12);if(o.hold&&o.hold())o.end=Math.max(o.end,G.time+.15);{const tw=Math.max(0,Math.min(1,(G.time-o.t0)/.16,(o.end-G.time)/.22)),pw=m.owS??0;ow=tw<pw?Math.max(tw,pw-dt/.2):tw;if(G.time>o.end&&ow>.02&&!m.celQ){o.end=G.time+ow*.2}}if(m.celQ&&G.time>o.end-.2){const q=m.celQ;m.celQ=null;mxPlay(m,q,0,1,()=>G&&G.phase==='goal');ow=1}else if(G.time>o.end){o.a.stop();m.one=null;ow=0}else o.a.setEffectiveWeight(ow)}m.owS=ow;
  if(m.prv){const P=m.prv,w=P.w*(1-(G.time-P.t0)/.18);if(w<=0||P.a===(m.one&&m.one.a)){if(P.a!==(m.one&&m.one.a))P.a.stop();m.prv=null}else{P.a.setEffectiveWeight(w);ow=Math.min(1,ow+w*(1-ow))}}
  if(m.hm){m.owv=ow;m.vr=sp;hmLoco(p,m,v,dt,ow);const far=R3.tgt&&!m.one&&Math.abs(p.x-52.5-R3.tgt.x)>30;if(far){m.acc=(m.acc||0)+dt;if((m.fc=(m.fc||0)+1)%2)return;m.mixer.update(m.acc);m.acc=0}else{if(m.acc){dt+=m.acc;m.acc=0}m.mixer.update(dt)}hmPosture(p,m);gkHold(p,m);thrHold(p,m);return}
  const wI=clamp(1-v/1.1,0,1),wR=clamp((v-1.7)/1.7,0,1),wW=Math.max(0,1-wI-wR),ws=v>1&&v<5.5&&Math.abs(lat)>.55?Math.min(1,(Math.abs(lat)-.55)*3):0,k=(1-ow);
  A.idle.setEffectiveWeight(wI*k*(1-ws));A.walk.setEffectiveWeight(wW*k*(1-ws));A.run.setEffectiveWeight(wR*k*(1-ws));A.strafeL.setEffectiveWeight(lat>0?ws*k:0);A.strafeR.setEffectiveWeight(lat<0?ws*k:0);
  A.walk.timeScale=clamp(v/1.4,.5,1.6);A.run.timeScale=clamp(v/3.7,.7,1.9);A.strafeL.timeScale=A.strafeR.timeScale=clamp(v/3,.7,1.5);
  m.mixer.update(dt)}
addEventListener('keydown',e=>{if(!G)return;const ovOn=!$('#ov').classList.contains('hidden');if(ovOn){const c=e.code,D={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],KeyA:[-1,0],KeyD:[1,0],KeyW:[0,-1],KeyS:[0,1],KeyQ:[-1,0],KeyZ:[0,-1]}[c];
    if(D){e.preventDefault();padMove(D[0],D[1]);return}if(c==='Enter'||c==='Space'||c==='NumpadEnter'){e.preventDefault();const a=document.activeElement;if(a&&a.tagName==='BUTTON'&&padVisible(a))a.click();else padMove(0,1);return}if((c==='Escape'||c==='KeyP')&&G.paused&&!e.repeat){e.preventDefault();togglePause()}return}
  if((e.code==='KeyT'||e.code==='KeyH')&&!e.repeat){const ks=e.code==='KeyH'?'R':'L',hit=G.ctl.find(([,m])=>m.lob&&m.lob.some(c=>KB[ks].lob.includes(c))),tm=hit?hit[0]:G.A;if(tm.human)cycleTac(tm);return}if(GAMEKEYS.has(e.code)||e.code==='Escape'||e.code==='KeyP')e.preventDefault();if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat)togglePause();return}if(!K[e.code])E[e.code]=true;K[e.code]=true});
addEventListener('keyup',e=>{K[e.code]=false;U[e.code]=true});
addEventListener('blur',()=>{for(const k in K)K[k]=false;if(G&&!G.paused&&G.phase!=='end')togglePause()});
const other=tm=>G.teams[0]===tm?G.teams[1]:G.teams[0];

/* ---------- compétitions ---------- */
let RUNM=false;
const poisson=l=>{let L=Math.exp(-l),k=0,p=1;do{k++;p*=rnd()}while(p>L);return k-1};
function simMatch(a,b){const d=ovr(TEAMS[a])-ovr(TEAMS[b]);return[poisson(1.35*Math.exp(d*.07)),poisson(1.35*Math.exp(-d*.07))]}
function shootout(a,b){const pa=.74+(TEAMS[a].s[0]-TEAMS[b].s[4])*.006,pb=.74+(TEAMS[b].s[0]-TEAMS[a].s[4])*.006;let x=0,y=0;for(let i=0;i<5;i++){if(rnd()<pa)x++;if(rnd()<pb)y++}while(x===y){if(rnd()<pa)x++;if(rnd()<pb)y++}return[x,y]}
function startRun(){
  const c=cfg.comp,P=pool(c),u=cfg.a;let teams;
  if(COMPS[c].ko){const Q=P.filter(i=>i!==u).sort((i,j)=>ovr(TEAMS[j])+rnd()*6-ovr(TEAMS[i])-rnd()*6),N=Math.min(COMPS[c].max||32,P.length>=32?32:P.length>=16?16:Math.min(8,P.length)),off=COMPS[c].mid?Math.max(0,Math.min(8,Q.length-(N-1))):0,o=Q.slice(off,off+N-1);teams=[u,...o].sort(()=>rnd()-.5)}
  else teams=P.slice();
  const run={comp:c,ko:!!COMPS[c].ko,user:u,teams,round:0,res:[],done:false,out:false};
  if(run.ko&&COMPS[c].grp&&teams.length>=8&&teams.length%4===0){grpSetup(run);cfg.run=run;save();showCup();return}
  if(!run.ko){const n=teams.length,arr=teams.slice(),rounds=[];for(let r=0;r<n-1;r++){const pr=[];for(let i=0;i<n/2;i++){const x=arr[i],y=arr[n-1-i];pr.push(r%2?[y,x]:[x,y])}rounds.push(pr);arr.splice(1,0,arr.pop())}run.sched=rounds}
  else run.sched=[Array.from({length:teams.length>>1},(_,i)=>[teams[2*i],teams[2*i+1]])];
  cfg.run=run;save();showCup();
}
// phase de groupes : chapeaux par niveau, groupes de 4, 3 journées, les 2 premiers en phase finale
function grpSetup(run){const T=run.teams.slice().sort((a,b)=>ovr(TEAMS[b])-ovr(TEAMS[a])),n=T.length/4,gs=Array.from({length:n},()=>[]);
  for(let pot=0;pot<4;pot++){const P=T.slice(pot*n,pot*n+n).sort(()=>rnd()-.5);P.forEach((t,g)=>gs[g].push(t))}
  run.grp=gs;run.ks=3;run.ko=false;run.sched=[0,1,2].map(d=>gs.flatMap(g=>{const[a,b,c,e]=g;return d===0?[[a,b],[c,e]]:d===1?[[a,c],[e,b]]:[[e,a],[b,c]]}))}
function gtable(run,g){return table({teams:g,res:run.res.slice(0,run.ks||3).map(rd=>rd.filter(m=>g.includes(m.a)))})}
function grpToKO(run){const W=run.grp.map(g=>gtable(run,g)),n=W.length,pr=[];for(let i=0;i<n;i+=2){const j=(i+1)%n;pr.push([W[i][0].i,W[j][1].i]);if(n>1)pr.push([W[j][0].i,W[i][1].i])}
  run.ko=true;run.sched.push(pr);if(!pr.some(p=>p.includes(run.user))){run.out=true;simRest(run)}}
function simRest(run){while(!run.done){const rd2=[];for(const p of run.sched[run.round]){const s=simMatch(p[0],p[1]),m={a:p[0],b:p[1],ga:s[0],gb:s[1]};if(s[0]===s[1]){const t=shootout(p[0],p[1]);m.pa=t[0];m.pb=t[1]}rd2.push(m)}run.res.push(rd2);
  const w2=rd2.map(m=>m.ga>m.gb||(m.ga===m.gb&&m.pa>m.pb)?m.a:m.b);if(w2.length===1){run.done=true;run.champ=w2[0]}else{run.sched.push(Array.from({length:w2.length/2},(_,i)=>[w2[2*i],w2[2*i+1]]));run.round++}}}
function table(run){const T={};for(const i of run.teams)T[i]={i,j:0,g:0,n:0,p:0,bp:0,bc:0,pts:0};
  for(const rd of run.res)for(const m of rd){const A=T[m.a],B=T[m.b];A.j++;B.j++;A.bp+=m.ga;A.bc+=m.gb;B.bp+=m.gb;B.bc+=m.ga;if(m.ga>m.gb){A.g++;B.p++;A.pts+=3}else if(m.ga<m.gb){B.g++;A.p++;B.pts+=3}else{A.n++;B.n++;A.pts++;B.pts++}}
  return Object.values(T).sort((x,y)=>y.pts-x.pts||(y.bp-y.bc)-(x.bp-x.bc)||y.bp-x.bp)}
const KON=['Quarts de finale','Demi-finales','Finale'];
const koN=(run,r)=>({8:'Huitièmes de finale',4:'Quarts de finale',2:'Demi-finales',1:'Finale'})[((run&&run.sched&&run.sched[r])||[]).length]||KON[r]||'Match';
function userFix(run){if(run.done||run.out)return null;return(run.sched[run.round]||[]).find(p=>p.includes(run.user))||null}
function recordRound(run,ug){ // ug=[buts utilisateur, buts adversaire, tab?]
  const rd=[];for(const p of run.sched[run.round]){let m;
    if(p.includes(run.user)){const us=p[0]===run.user;m={a:p[0],b:p[1],ga:us?ug[0]:ug[1],gb:us?ug[1]:ug[0]};if(ug[2]){m.pa=us?ug[2][0]:ug[2][1];m.pb=us?ug[2][1]:ug[2][0]}}
    else{const s=simMatch(p[0],p[1]);m={a:p[0],b:p[1],ga:s[0],gb:s[1]};if(run.ko&&s[0]===s[1]){const t=shootout(p[0],p[1]);m.pa=t[0];m.pb=t[1]}}
    rd.push(m)}
  run.res.push(rd);
  if(run.ko){const w=rd.map(m=>m.ga>m.gb||(m.ga===m.gb&&m.pa>m.pb)?m.a:m.b);if(!w.includes(run.user))run.out=true;
    if(w.length===1){run.done=true;run.champ=w[0]}else{run.sched.push(Array.from({length:w.length/2},(_,i)=>[w[2*i],w[2*i+1]]));run.round++}
    if(run.out&&!run.done){while(!run.done){const rd2=[];for(const p of run.sched[run.round]){const s=simMatch(p[0],p[1]),m={a:p[0],b:p[1],ga:s[0],gb:s[1]};if(s[0]===s[1]){const t=shootout(p[0],p[1]);m.pa=t[0];m.pb=t[1]}rd2.push(m)}run.res.push(rd2);
      const w2=rd2.map(m=>m.ga>m.gb||(m.ga===m.gb&&m.pa>m.pb)?m.a:m.b);if(w2.length===1){run.done=true;run.champ=w2[0]}else{run.sched.push(Array.from({length:w2.length/2},(_,i)=>[w2[2*i],w2[2*i+1]]));run.round++}}}}
  else{run.round++;if(run.grp){if(run.round>=run.ks)grpToKO(run)}else if(run.round>=run.sched.length){run.done=true;run.champ=table(run)[0].i}}
  if(run===cfg.run&&run.done&&run.champ===run.user&&!run.tro){run.tro=1;(cfg.troph=cfg.troph||[]).push({c:COMPS[run.comp].run,team:TEAMS[run.user].n,d:new Date().toLocaleDateString('fr-FR')})}
  save();
}
const tn=i=>`<span class="tnm">${flag(TEAMS[i])}${TEAMS[i].n}</span>`;
// libellé de l'étape en cours d'une compétition sauvegardée
function runPh(r){if(r.done)return'terminée';if(r.grp&&!r.ko)return`groupes, journée ${r.round+1}/3`;if(r.ko)return koN(r,r.round);return`journée ${r.round+1}/${r.sched.length}`}
document.addEventListener('click',e=>{const b=e.target.closest('#box button[data-rs],#box button[data-rn],#box button[data-rx]');if(!b)return;e.stopPropagation();$('#ov').classList.add('hidden');
  if(b.dataset.rs){cfg.run=cfg.runs[b.dataset.rs];save();showCup()}
  else if(b.dataset.rn){const t=document.querySelector(`#home [data-h="comp:${b.dataset.rn}"]`);if(t){t.dataset.nw=1;t.click();delete t.dataset.nw}}},true);
function showCup(){
  const run=cfg.run;if(!run){toMenu();return}
  ['#menu','#match','#home','#set','#car'].forEach(s=>$(s).classList.add('hidden'));$('#cup').classList.remove('hidden');
  const C=COMPS[run.comp],u=run.user,fx=userFix(run);let h=`<h1>${C.run}</h1><p class="sub">Tu joues avec ${TEAMS[u].n}.</p>`;
  if(run.done){const won=run.champ===u;h+=`<div class="cupres ${won?'win':''}">${won?'🏆 Champion ! ':'Vainqueur : '}${tn(run.champ)}</div>`}
  else if(run.out)h+=`<div class="cupres">Éliminé. La compétition continue sans toi.</div>`;
  if(fx){const opp=fx[0]===u?fx[1]:fx[0];h+=`<div class="next"><small>${run.ko?koN(run,run.round)||'Match':run.grp?'Phase de groupes · journée '+(run.round+1)+' sur 3':'Journée '+(run.round+1)+' sur '+run.sched.length}</small><div>${tn(u)}<b>contre</b>${tn(opp)}</div>
    <div class="btns"><button class="pri" data-c="play">Jouer le match</button><button data-c="sim">Simuler le match</button><button data-c="menu">Menu</button></div></div>`}
  else h+=`<div class="btns"><button class="pri" data-c="end">Terminer la compétition</button><button data-c="menu">Menu</button></div>`;
  if(run.grp){const GL='ABCDEFGH';h+=`<h2 class="rh">Phase de groupes</h2><div class="grps">${run.grp.map((g,k)=>`<table class="lt"><thead><tr><th colspan="2">Groupe ${GL[k]}</th><th>J</th><th>Diff.</th><th>Pts</th></tr></thead><tbody>${gtable(run,g).map((r,q)=>`<tr class="${r.i===u?'me':''}${q<2?' qual':''}"><td>${q+1}</td><td>${tn(r.i)}</td><td>${r.j}</td><td>${r.bp-r.bc>0?'+':''}${r.bp-r.bc}</td><td><b>${r.pts}</b></td></tr>`).join('')}</tbody></table>`).join('')}</div>`;
    if(!run.ko&&run.res.length){h+=`<h2 class="rh">Ton groupe · journée ${run.res.length}</h2><ul class="rl">${run.res[run.res.length-1].filter(m=>run.grp.some(g=>g.includes(run.user)&&g.includes(m.a))).map(m=>`<li class="${m.a===u||m.b===u?'me':''}">${tn(m.a)}<b>${m.ga} - ${m.gb}</b>${tn(m.b)}</li>`).join('')}</ul>`}
    run.sched.forEach((rd,r)=>{if(r<run.ks)return;const res=run.res[r];h+=`<h2 class="rh">${koN(run,r)}</h2><ul class="rl">${rd.map((p,k)=>{const m=res&&res[k];return`<li class="${p.includes(u)?'me':''}">${tn(p[0])}<b>${m?`${m.ga} - ${m.gb}${m.pa!=null?` <small>(${m.pa}-${m.pb} t.a.b.)</small>`:''}`:'–'}</b>${tn(p[1])}</li>`}).join('')}</ul>`})}
  else if(!run.ko){h+=`<table class="lt"><thead><tr><th>#</th><th>Équipe</th><th>J</th><th>G</th><th>N</th><th>P</th><th>Diff.</th><th>Pts</th></tr></thead><tbody>${table(run).map((r,k)=>`<tr class="${r.i===u?'me':''}"><td>${k+1}</td><td>${tn(r.i)}</td><td>${r.j}</td><td>${r.g}</td><td>${r.n}</td><td>${r.p}</td><td>${r.bp-r.bc>0?'+':''}${r.bp-r.bc}</td><td><b>${r.pts}</b></td></tr>`).join('')}</tbody></table>`;
    if(run.res.length){h+=`<h2 class="rh">Résultats de la journée ${run.res.length}</h2><ul class="rl">${run.res[run.res.length-1].map(m=>`<li>${tn(m.a)}<b>${m.ga} - ${m.gb}</b>${tn(m.b)}</li>`).join('')}</ul>`}}
  else{run.sched.forEach((rd,r)=>{const res=run.res[r];h+=`<h2 class="rh">${koN(run,r)}</h2><ul class="rl">${rd.map((p,k)=>{const m=res&&res[k];return`<li class="${p.includes(u)?'me':''}">${tn(p[0])}<b>${m?`${m.ga} - ${m.gb}${m.pa!=null?` <small>(${m.pa}-${m.pb} t.a.b.)</small>`:''}`:'–'}</b>${tn(p[1])}</li>`}).join('')}</ul>`})}
  $('#cupc').innerHTML=h;window.scrollTo(0,0);
}
function playRun(){RUNO=null;const run=cfg.run,fx=userFix(run);if(!fx)return;const opp=fx[0]===run.user?fx[1]:fx[0];cfg.a=run.user;cfg.b=opp;cfg.mode='cpu';RUNM=true;$('#cup').classList.add('hidden');startGame()}
$('#cup').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.c,run=cfg.run;
  if(a==='play')playRun();
  else if(a==='sim'){const fx=userFix(run);const opp=fx[0]===run.user?fx[1]:fx[0];const s=simMatch(run.user,opp);let t=null;if(run.ko&&s[0]===s[1])t=shootout(run.user,opp);recordRound(run,[s[0],s[1],t]);showCup()}
  else if(a==='end'){if(run&&cfg.runs)delete cfg.runs[run.comp];cfg.run=null;save();$('#cup').classList.add('hidden');toMenu()}
  else if(a==='menu'){$('#cup').classList.add('hidden');toMenu()}});

/* ---------- mode carrière ---------- */
let RUNO=null,CARV=false;const STK=['att','mil','def','vit','gar'],ROLEST={GK:4,DF:2,MF:1,FW:0};
const carClubs=()=>TEAMS.map((t,i)=>i).filter(i=>['l1','liga','sa','pl','bl'].includes(TEAMS[i].g));
function carApply(on){const c=cfg.car;if(!c)return;const T=TEAMS[c.club];T.s=on?c.base.map((v,i)=>clamp(v+c.delta[i],55,99)):c.base.slice();CARV=on}
function carObjective(c){const L=pool(c.lg).slice().sort((a,b)=>ovr(TEAMS[b])-ovr(TEAMS[a])),r=L.indexOf(c.club)+1;return r<=1?1:r<=3?3:r<=5?5:7}
const OBJN=n=>n===1?'Remporter le championnat':n===3?'Finir dans le top 3':n===5?'Finir dans le top 5':'Éviter la dernière place';
function carSeason(c){
  const L=pool(c.lg),n=L.length,arr=L.slice().sort(()=>rnd()-.5),rounds=[];for(let r=0;r<n-1;r++){const pr=[];for(let i=0;i<n/2;i++){const x=arr[i],y=arr[n-1-i];pr.push(r%2?[y,x]:[x,y])}rounds.push(pr);arr.splice(1,0,arr.pop())}
  c.league={comp:c.lg,ko:false,user:c.club,teams:L,round:0,res:[],done:false,out:false,sched:rounds.concat(rounds.map(r=>r.map(([a,b])=>[b,a])))};
  c.cup=null;if(c.euro){const P=pool('ldc').filter(i=>i!==c.club).sort((a,b)=>ovr(TEAMS[b])+rnd()*5-ovr(TEAMS[a])-rnd()*5).slice(0,7),t=[c.club,...P].sort(()=>rnd()-.5);c.cup={comp:'ldc',ko:true,user:c.club,teams:t,round:0,res:[],done:false,out:false,sched:[[[t[0],t[1]],[t[2],t[3]],[t[4],t[5]],[t[6],t[7]]]]}}
  c.obj=carObjective(c);c.scorers={};c.phase='season';c.offers=null;
}
function carStart(club,coach){
  const T=TEAMS[club];cfg.car={club,coach:coach||'Coach',lg:T.g,base:T.s.slice(),delta:[0,0,0,0,0],season:1,year:2026,budget:Math.round((ovr(T)-68)*4+15),conf:60,trophies:[],hist:[],squad:FORM.map((f,i)=>pname(T.c,i)),scAll:{},euro:ovr(T)>=84,fired:false};
  carSeason(cfg.car);save();showCareer();
}
function carNext(c){if(c.phase!=='season')return null;const L=c.league,C=c.cup;
  if(C&&!C.done&&!C.out&&L.round>=[4,8,12][C.round]){const f=userFix(C);if(f)return{run:C,f,cup:true}}
  if(!L.done){const f=userFix(L);if(f)return{run:L,f,cup:false}}
  if(C&&!C.done&&!C.out){const f=userFix(C);if(f)return{run:C,f,cup:true}}return null}
function carScorers(c,n,sc){const sq=c.squad;for(let k=0;k<n;k++){let name;if(sc&&sc.length){name=sc.shift()}else{const w=FORM.map(f=>f[0]==='FW'?3:f[0]==='MF'?1.4:f[0]==='DF'?.35:0),tot=w.reduce((a,b)=>a+b,0);let r=rnd()*tot,i=0;while(r>w[i]){r-=w[i];i++}name=sq[i]}c.scorers[name]=(c.scorers[name]||0)+1;c.scAll[name]=(c.scAll[name]||0)+1}}
function careerResult(sc,run,names){
  const c=cfg.car;recordRound(run,sc);const gu=sc[0],go=sc[1];
  carScorers(c,gu,names||null);c.conf=clamp(c.conf+(gu>go?4:gu<go?-5:0)+(run.ko&&gu>go?2:0),0,100);
  if(run.ko&&run.done&&run.champ===c.club)c.trophies.push(`Ligue des champions ${c.year}-${String(c.year+1).slice(2)}`);
  const L=c.league,C=c.cup;if(L.done&&(!C||C.done||C.out))carEndSeason(c);save();showCareer();
}
function carEndSeason(c){
  const tab=table(c.league),pos=tab.findIndex(r=>r.i===c.club)+1,cupRes=c.cup?(c.cup.champ===c.club?'Vainqueur':c.cup.out?['Quarts','Demies','Finale'][c.cup.res.length-1]||'Quarts':'—'):'Non qualifié';
  if(pos===1)c.trophies.push(`${COMPS[c.lg].n} ${c.year}-${String(c.year+1).slice(2)}`);
  const ok=pos<=c.obj;c.conf=clamp(c.conf+(ok?15:-(pos-c.obj)*9),0,100);const prize=(9-pos)*3+(c.cup?(c.cup.champ===c.club?25:c.cup.res.length*5):0);c.budget+=prize;
  const top=Object.entries(c.scorers).sort((a,b)=>b[1]-a[1])[0];
  c.hist.push({s:`${c.year}-${String(c.year+1).slice(2)}`,pos,obj:c.obj,cup:cupRes,pts:tab.find(r=>r.i===c.club).pts,top:top?`${top[0]} (${top[1]})`:'—',prize});
  c.euro=pos<=2;c.phase='off';c.fired=c.conf<15;
  for(let i=0;i<5;i++)c.delta[i]=clamp(c.delta[i]+Math.round(rnd()*2-1.2),-8,25);
  c.offers=carOffers(c);
}
function carOffers(c){const me=TEAMS[c.club],out=[],cl=pool('ldc').filter(i=>i!==c.club);
  let tries=0;while(out.length<6&&tries++<80){const j=cl[(rnd()*cl.length)|0],T=TEAMS[j],i=rnd()<.12?0:1+((rnd()*10)|0),st=ROLEST[FORM[i][0]],name=pname(T.c,i);
    if(out.some(o=>o.name===name)||c.squad.includes(name))continue;
    const gain=clamp(Math.round((T.s[st]-me.s[st])/3)+1+((rnd()*2)|0),1,4),price=Math.max(4,Math.round((ovr(T)-70)*1.6+gain*4+rnd()*6));
    out.push({name,from:T.n,i,st,gain,price,done:false})}return out}
function carBuy(k){const c=cfg.car,o=c.offers[k];if(!o||o.done||c.budget<o.price)return;c.budget-=o.price;o.done=true;c.squad[o.i]=o.name;c.delta[o.st]=Math.min(25,c.delta[o.st]+o.gain);save();showCareer()}
function carNewSeason(){const c=cfg.car;c.season++;c.year++;carSeason(c);save();showCareer()}
function showCareerSetup(){
  ['#menu','#cup','#match','#home','#set'].forEach(s=>$(s).classList.add('hidden'));$('#car').classList.remove('hidden');
  const L=carClubs();let h=`<h1>Mode carrière</h1><p class="sub">Choisis ton club et deviens son entraîneur. Tu joues ou simules chaque match, la direction juge tes résultats, et tu recrutes entre les saisons.</p>
  <div class="opt" style="margin-bottom:12px">Ton nom <input id="carCoach" maxlength="22" value="${(cfg.coachName||'').replace(/"/g,'')}" placeholder="Entraîneur" style="background:#0a1c12;border:1px solid var(--line);border-radius:8px;color:var(--ink);padding:8px 10px;font:inherit;min-height:40px"></div>`;
  for(const g of['l1','liga','sa','pl','bl'])h+=`<h2 class="rh">${COMPS[g].n}</h2><div class="cgrid">${L.filter(i=>TEAMS[i].g===g).map(i=>`<button class="cclub" data-k="pick" data-i="${i}">${tn(i)}<small>Note ${ovr(TEAMS[i])} · objectif : ${OBJN(carObjective({lg:g,club:i})).toLowerCase()}</small></button>`).join('')}</div>`;
  h+=`<div class="btns" style="justify-content:flex-start"><button data-k="menu">Retour au menu</button></div>`;$('#carc').innerHTML=h;window.scrollTo(0,0);
}
function showCareer(){
  const c=cfg.car;if(!c){showCareerSetup();return}carApply(true);
  ['#menu','#cup','#match','#home','#set'].forEach(s=>$(s).classList.add('hidden'));$('#car').classList.remove('hidden');
  const T=TEAMS[c.club],nx=carNext(c);
  let h=`<h1>${tn(c.club)}</h1><p class="sub">Entraîneur : ${c.coach} · Saison ${c.year}-${String(c.year+1).slice(2)} · Budget ${c.budget} M€ · Note de l'équipe ${ovr(T)}</p>
  <div class="carbar"><div><small>Objectif</small><b>${OBJN(c.obj)}</b></div><div><small>Confiance de la direction</small><div class="conf"><i style="width:${c.conf}%;background:${c.conf<30?'#ff6b5a':c.conf<55?'#ffd23f':'#2fa35b'}"></i></div></div><div><small>Palmarès</small><b>${c.trophies.length?'🏆 '+c.trophies.length:'Aucun titre'}</b></div></div>`;
  if(c.fired){h+=`<div class="cupres">La direction t'a remercié. Ta carrière à ${T.n} s'arrête ici.</div><div class="btns" style="justify-content:flex-start"><button class="pri" data-k="reset">Nouvelle carrière</button><button data-k="menu">Menu</button></div>`}
  else if(c.phase==='season'&&nx){const opp=nx.f[0]===c.club?nx.f[1]:nx.f[0],home=nx.f[0]===c.club;
    h+=`<div class="next"><small>${nx.cup?'Ligue des champions · '+koN(nx.run,nx.run.round):COMPS[c.lg].n+' · Journée '+(nx.run.round+1)+' sur '+nx.run.sched.length} · ${home?'à domicile':'à l\'extérieur'}</small><div>${tn(c.club)}<b>contre</b>${tn(opp)}</div>
      <div class="btns"><button class="pri" data-k="play">Jouer le match</button><button data-k="sim">Simuler le match</button><button data-k="menu">Menu</button></div></div>`}
  else if(c.phase==='off'){const hs=c.hist[c.hist.length-1];
    h+=`<div class="cupres ${hs.pos===1?'win':''}">Fin de saison : ${hs.pos}${hs.pos===1?'er':'e'} du championnat${hs.pos<=hs.obj?', objectif atteint':', objectif manqué'} · Ligue des champions : ${hs.cup} · +${hs.prize} M€</div>
    <h2 class="rh">Mercato · budget ${c.budget} M€</h2><ul class="rl mk">${c.offers.map((o,k)=>`<li><span><b class="nm2">${o.name}</b><small>${POSN[o.i]} · ${o.from}</small></span><span class="gain">+${o.gain} ${STATN[o.st]}</span><span>${o.done?'<em>Signé</em>':`<button data-k="buy" data-i="${k}" ${c.budget<o.price?'disabled':''}>${o.price} M€</button>`}</span></li>`).join('')}</ul>
    <div class="btns" style="justify-content:flex-start"><button class="pri" data-k="next">Commencer la saison ${c.year+1}-${String(c.year+2).slice(2)}</button><button data-k="menu">Menu</button></div>`}
  if(c.phase==='season'){const tab=table(c.league);h+=`<h2 class="rh">${COMPS[c.lg].n}</h2><table class="lt"><thead><tr><th>#</th><th>Équipe</th><th>J</th><th>G</th><th>N</th><th>P</th><th>Diff.</th><th>Pts</th></tr></thead><tbody>${tab.map((r,k)=>`<tr class="${r.i===c.club?'me':''}"><td>${k+1}</td><td>${tn(r.i)}</td><td>${r.j}</td><td>${r.g}</td><td>${r.n}</td><td>${r.p}</td><td>${r.bp-r.bc>0?'+':''}${r.bp-r.bc}</td><td><b>${r.pts}</b></td></tr>`).join('')}</tbody></table>`;
    if(c.cup){h+=`<h2 class="rh">Ligue des champions</h2><ul class="rl">${c.cup.sched.map((rd,r)=>rd.map((p,k)=>{const m=c.cup.res[r]&&c.cup.res[r][k];return`<li class="${p.includes(c.club)?'me':''}">${tn(p[0])}<b>${m?`${m.ga} - ${m.gb}${m.pa!=null?` <small>(${m.pa}-${m.pb} t.a.b.)</small>`:''}`:koN(c.cup,r)}</b>${tn(p[1])}</li>`}).join('')).join('')}</ul>`}
    else h+=`<p class="note">Pas de Ligue des champions cette saison : finis dans les 2 premiers pour te qualifier.</p>`}
  const scs=Object.entries(c.scorers).sort((a,b)=>b[1]-a[1]).slice(0,5);if(scs.length)h+=`<h2 class="rh">Meilleurs buteurs de la saison</h2><ul class="rl">${scs.map(([n,g])=>`<li><span>${n}</span><b>${g}</b><span></span></li>`).join('')}</ul>`;
  h+=`<h2 class="rh">Effectif</h2><div class="sq">${c.squad.map((n,i)=>`<span><small>${FORM[i][3]} · ${POSN[i]}</small>${n}</span>`).join('')}</div>`;
  if(c.trophies.length)h+=`<h2 class="rh">Palmarès</h2><ul class="rl">${c.trophies.map(t=>`<li><span>🏆 ${t}</span><b></b><span></span></li>`).join('')}</ul>`;
  if(c.hist.length)h+=`<h2 class="rh">Historique</h2><table class="lt"><thead><tr><th>Saison</th><th>Classement</th><th>Pts</th><th>Europe</th><th>Buteur</th></tr></thead><tbody>${c.hist.map(x=>`<tr><td>${x.s}</td><td>${x.pos}${x.pos===1?'er':'e'}</td><td>${x.pts}</td><td>${x.cup}</td><td>${x.top}</td></tr>`).join('')}</tbody></table>`;
  h+=`<div class="btns" style="justify-content:flex-start;margin-top:24px"><button data-k="reset">Abandonner cette carrière</button></div>`;
  $('#carc').innerHTML=h;
}
function playCareer(){const c=cfg.car,nx=carNext(c);if(!nx)return;const opp=nx.f[0]===c.club?nx.f[1]:nx.f[0];cfg.a=c.club;cfg.b=opp;cfg.mode='cpu';RUNM='car';RUNO=nx.run;$('#car').classList.add('hidden');startGame()}
$('#car').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k,c=cfg.car;
  if(k==='pick'){const n=($('#carCoach')||{}).value||'';cfg.coachName=n;carStart(+b.dataset.i,n.trim()||'Coach')}
  else if(k==='play')playCareer();
  else if(k==='sim'){const nx=carNext(c);const opp=nx.f[0]===c.club?nx.f[1]:nx.f[0];const s=simMatch(c.club,opp);let t=null;if(nx.run.ko&&s[0]===s[1])t=shootout(c.club,opp);careerResult([s[0],s[1],t],nx.run)}
  else if(k==='buy')carBuy(+b.dataset.i);
  else if(k==='next')carNewSeason();
  else if(k==='reset'){if(b.dataset.sure){carApply(false);cfg.car=null;save();showCareerSetup()}else{b.dataset.sure=1;b.textContent='Confirmer : tout effacer'}}
  else if(k==='menu'){toMenu()}});

function mkTeam(idx,away,human,dir,gkc){
  const T=TEAMS[idx],kit=away?T.a:T.k;
  const tm={T,human,dir,sh:kit[0],so:kit[1],pat:kit[2]||'',pc:kit[3]||'#ffffff',gkc,score:0,st:{sh:0,on:0,pa:0,po:0,fo:0,yc:0,rc:0},pl:[],ctrl:null,line:PW};
  FORM.forEach((f,i)=>tm.pl.push({team:tm,i,name:pname(T.c,i),role:f[0],bx:f[1],by:f[2],num:f[3],x:0,y:0,vx:0,vy:0,dvx:0,dvy:0,fx:dir,fy:0,stun:0,cool:0,sta:1,dec:0,ddx:dir,ddy:0,sprAI:false,spr:false,locked:false,lockT:0,hold:0,charge:0,qs:0,qy:0,near:0,hair:HAIR[(idx*3+i)%HAIR.length],ph:rnd()*6}));
  tm.gk=tm.pl[0];tm.subs=0;tm.bench=[14,15,17,18,19,20,21];tm.lastSub=-99;return tm;
}
/* ---------- mode arbitre : principal, assistant (touche) ou arbitre vidéo ---------- */
var REFON=false;
const REFR={main:'Arbitre principal',line:'Arbitre assistant',var:'Arbitre vidéo (VAR)'};
const RCH={var:'VAR demandée',drop:'Balle à terre',resume:'Jeu repris',calm:'Pas de sanction',cyel:'Avertissement',cred:'Expulsion',none:'Pas de faute',adv:'Avantage',foul:'Faute',yellow:'Carton jaune',red:'Carton rouge',flag:'Drapeau levé (hors-jeu)',on:'Pas de hors-jeu',valid:'But accordé',annul:'But refusé',pen:'Penalty',nopen:'Pas de penalty',confirm:'Penalty confirmé',cancel:'Penalty annulé'};
const RKEY={var:'📺 Demander la VAR',drop:'Balle à terre',resume:'Reprendre le jeu',calm:'Le calmer, rien de plus',cyel:'🟨 Avertir',cred:'🟥 Expulser',none:'Laisser jouer',adv:'Avantage',foul:'Faute',yellow:'🟨 Jaune',red:'🟥 Rouge',flag:'🚩 Hors-jeu',on:'Laisser jouer',valid:'✔ But valable',annul:'✖ Refuser le but',pen:'Siffler penalty',nopen:'Rien à signaler',confirm:'✔ Confirmer',cancel:'✖ Annuler'};
function refInit(){G.ref={role:cfg.refRole||'main',q:null,buf:G.rb.buf,PL:G.rb.PL,recT:-9,n:0,pts:0,log:[],miss:[],pov:true,kk:null,lastPh:G.phase,pb:[],lastInc:-9,apply:null};G.ctl=[];refHud()}
function refHud(){const w=$('#wrap');let h=$('#refb');if(!G||!G.ref){if(h)h.remove();const q=$('#refq');if(q)q.remove();return}
  if(!h){h=document.createElement('div');h.id='refb';w.appendChild(h);h.addEventListener('click',e=>{if(!G||!G.ref)return;if(e.target.closest('#refPov')){G.ref.pov=!G.ref.pov;refHud()}else if(e.target.closest('#refWh'))refWhistle();else if(e.target.closest('#refBn'))refBench()})}
  const R=G.ref;h.innerHTML=`<b>${REFR[R.role]}</b><span>${R.n?`Décisions justes : ${R.log.filter(l=>l.ok===2).length}/${R.n}`:'Aucune décision pour l\'instant'}</span>${R.role!=='var'?`<button id="refPov" aria-pressed="${R.pov}">🎥<span class="lb"> ${R.pov?'Vue arbitre':'Vue TV'}</span></button>`:''}${R.role==='main'?'<button id="refWh">📣 Siffler</button><button id="refBn">🧑‍💼 Banc</button>':''}`}
// enregistrement continu des 20 dernières secondes pour les ralentis
function refRec(){const R=G.rb;if(G.time-R.recT<1/30)return;R.recT=G.time;const P=new Float32Array(R.PL.length*4);R.PL.forEach((p,i)=>{P[i*4]=p.x;P[i*4+1]=p.y;P[i*4+2]=p.fx;P[i*4+3]=p.fy});const b=G.ball;R.buf.push({t:G.time,P,b:[b.x,b.y,b.z]});R.ev=R.ev||[];R.PL.forEach((p,i)=>{if(p.anim&&p.anim!==p._ra){p._ra=p.anim;R.ev.push({t:p.anim.t??G.time,i,a:Object.assign({},p.anim)})}});while(R.ev.length&&G.time-R.ev[0].t>20)R.ev.shift();while(R.buf.length&&G.time-R.buf[0].t>20)R.buf.shift()}
function refAt(t){const B=G.rb.buf;if(!B.length)return null;let i=B.findIndex(f=>f.t>=t);if(i<0)return[B[B.length-1],B[B.length-1],0];if(i===0)return[B[0],B[0],0];const a=B[i-1],c=B[i];return[a,c,(t-a.t)/((c.t-a.t)||1)]}
function refPosAt(p,t){const r=refAt(t),i=G.rb.PL.indexOf(p);if(!r||i<0)return{x:p.x,y:p.y};const[a,c,k]=r;return{x:a.P[i*4]+(c.P[i*4]-a.P[i*4])*k,y:a.P[i*4+1]+(c.P[i*4+1]-a.P[i*4+1])*k}}
function refSave(){return{P:G.rb.PL.map(p=>[p.x,p.y,p.fx,p.fy,p.vx,p.vy]),b:[G.ball.x,G.ball.y,G.ball.z],offL:G.offL}}
function refRestore(s){G.rb.PL.forEach((p,i)=>{const v=s.P[i];p.x=v[0];p.y=v[1];p.fx=v[2];p.fy=v[3];p.vx=v[4];p.vy=v[5]});[G.ball.x,G.ball.y,G.ball.z]=s.b;G.offL=s.offL}
// rejoue les gestes (frappes, contrôles, plongeons) enregistrés entre deux instants du ralenti
function rpEv(t0,t1){const R=G.rb;if(!R||!R.ev||t1<=t0)return;for(const e of R.ev){if(e.t>t0&&e.t<=t1){const p=R.PL[e.i];if(!p)continue;rpEv.n=(rpEv.n||0)+1;p.anim=Object.assign({},e.a,{t:G.time+rpEv.n*1e-6,hold:null});if(p.m3)p.m3.lastA=null}}}
function refShow(t,dt){const r=refAt(t);if(!r)return;const[a,c,k]=r;G.rb.PL.forEach((p,i)=>{const j=i*4,x=a.P[j]+(c.P[j]-a.P[j])*k,y=a.P[j+1]+(c.P[j+1]-a.P[j+1])*k;p.vx=dt>0?(x-p.x)/dt:0;p.vy=dt>0?(y-p.y)/dt:0;if(Math.hypot(p.vx,p.vy)>12){p.vx=p.vy=0}p.x=x;p.y=y;const fx=a.P[j+2]+(c.P[j+2]-a.P[j+2])*k,fy=a.P[j+3]+(c.P[j+3]-a.P[j+3])*k,m=Math.hypot(fx,fy)||1;p.fx=fx/m;p.fy=fy/m});
  const b=G.ball;b.x=a.b[0]+(c.b[0]-a.b[0])*k;b.y=a.b[1]+(c.b[1]-a.b[1])*k;b.z=a.b[2]+(c.b[2]-a.b[2])*k}
// question posée au joueur : le jeu est figé, le ralenti tourne en boucle
function refAsk(q){const R=G.ref;if(R.q){(R.qq=R.qq||[]).push(q);return true}R.q=q;q.el=0;q.cam=q.cam||'tv';if(q.rp){q.save=refSave();q.rp.cur=q.rp.t0}hush();
  let el=$('#refq');if(!el){el=document.createElement('div');el.id='refq';$('#wrap').appendChild(el);el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!G||!G.ref||!G.ref.q)return;if(b.dataset.rc)refChoose(b.dataset.rc);else if(b.dataset.rcam){G.ref.q.cam=b.dataset.rcam;refQUI()}})}
  refQUI();$('#wrap').classList.add('rq');return true}
function refQUI(){const q=G.ref.q,el=$('#refq');if(!q||!el)return;const pad=PADN&&PADN()?['✕','○','□','△','R1','R2']:null;
  el.innerHTML=`<h3>${q.title}</h3>${q.cue?`<p>${q.cue}</p>`:''}<div class="rbt">${q.opts.map((k,i)=>`<button data-rc="${k}"><kbd>${pad?pad[i]:i+1}</kbd> ${RKEY[k]}</button>`).join('')}</div>${q.cams?`<div class="rcam">${q.cams.map(c=>`<button data-rcam="${c[0]}" aria-pressed="${q.cam===c[0]}">${c[1]}</button>`).join('')}${pad?'<small>L1 : changer de caméra</small>':''}</div>`:''}${q.tl?'<div class="rtim"><i></i></div>':''}`;el.classList.remove('hidden')}
function refChoose(k){const R=G.ref,q=R.q;if(!q)return;if(q.save)refRestore(q.save);R.q=null;
  if(k==='var'){$('#refq').classList.add('hidden');$('#wrap').classList.remove('rq');const v=Object.assign({},q,{opts:q.opts.filter(o=>o!=='var'),tl:0,el:0,save:null,title:'📺 VAR · '+q.title,cue:'Revois l\'action avec les caméras, sans limite de temps, puis décide.',cams:q.cams||[['tv','TV'],['top','Vue du dessus']].concat(q.line!=null?[['line','Ligne de hors-jeu']]:[]),cam:'tv',rp:q.rp?{t0:q.rp.t0-1,t1:q.rp.t1}:null,slow:.4});banner('Vérification VAR','L\'arbitre consulte la vidéo',1.6);refAsk(v);return}$('#refq').classList.add('hidden');$('#wrap').classList.remove('rq');if(G.offL&&q.line!=null)G.offL=null;
  if(q.noscore){$('#refq').classList.add('hidden');$('#wrap').classList.remove('rq');try{q.done(k)}catch(e){console.error(e)}return}
  const sc=q.score?q.score(k):(k===q.truth?2:0);R.n++;R.pts+=sc;R.log.push({t:clk(),txt:q.title.replace(/<[^>]+>/g,''),me:RCH[k],good:RCH[q.truth],ok:sc,why:q.why||''});
  refFb(sc,q,k);refHud();try{q.done(k)}catch(e){console.error(e)}if(!R.q&&R.qq&&R.qq.length)refAsk(R.qq.shift())}
function refFb(sc,q,k){let el=$('#reff');if(!el){el=document.createElement('div');el.id='reff';$('#wrap').appendChild(el)}
  el.className=sc===2?'ok':sc===1?'mid':'ko';el.innerHTML=sc===2?`✔ Bonne décision${q.why?`<small>${q.why}</small>`:''}`:sc===1?`≈ Presque : il fallait « ${RCH[q.truth]} »<small>${q.why||''}</small>`:`✖ Il fallait : « ${RCH[q.truth]} »<small>${q.why||''}</small>`;
  clearTimeout(refFb.t);refFb.t=setTimeout(()=>el.className='hidden',sc===2?2200:4200)}
function refTick(dt){const R=G.ref,q=R.q;if(!q&&!G.paused&&R.role==='main'){const gp=(navigator.getGamepads?[...navigator.getGamepads()]:[]).filter(Boolean)[0];if(gp){const x=gp.buttons[0]&&gp.buttons[0].pressed,t=gp.buttons[3]&&gp.buttons[3].pressed;if(x&&!R.pb[0])refWhistle();if(t&&!R.pb[3])refBench();R.pb[0]=x;R.pb[3]=t}}
  if(!q||G.paused)return;q.el+=dt;
  if(q.rp){const rp=q.rp,sp=q.slow||.45,c0=rp.cur;rp.cur+=dt*sp;rpEv(c0,Math.min(rp.cur,rp.t1));if(rp.cur>rp.t1+.9)rp.cur=rp.t0;refShow(Math.min(rp.cur,rp.t1),dt*sp);if(q.line!=null){const p=q.hl;const pp=p?refPosAt(p,q.lineT):null;G.offL=q.cam==='line'||R.role!=='var'?null:{x:q.line,px:pp?pp.x:q.line,py:pp?pp.y:34,t:G.time};if(R.role==='var'&&q.cam==='line'&&pp)G.offL={x:q.line,px:pp.x,py:pp.y,t:G.time}}}
  if(q.tl){const f=$('#refq .rtim i');if(f)f.style.width=Math.max(0,100-q.el/q.tl*100)+'%';if(q.el>q.tl){refChoose(q.def);return}}
  const gp=(navigator.getGamepads?[...navigator.getGamepads()]:[]).filter(Boolean)[0];if(gp){const map=[0,1,2,3,5,7];map.forEach((bi,i)=>{const on=gp.buttons[bi]&&gp.buttons[bi].pressed;if(on&&!R.pb[bi]&&q.el>.35&&q.opts[i])refChoose(q.opts[i]);R.pb[bi]=on});const l1=gp.buttons[4]&&gp.buttons[4].pressed;if(l1&&!R.pb[4]&&q.cams){const i=q.cams.findIndex(c=>c[0]===q.cam);q.cam=q.cams[(i+1)%q.cams.length][0];refQUI()}R.pb[4]=l1}}
document.addEventListener('keydown',e=>{if(!G||!G.ref)return;const q=G.ref.q;if(q&&!G.paused){const n=parseInt(e.key,10);if(n>=1&&n<=q.opts.length&&q.el>.3){refChoose(q.opts[n-1]);e.preventDefault()}else if(e.code==='KeyC'&&q.cams){const i=q.cams.findIndex(c=>c[0]===q.cam);q.cam=q.cams[(i+1)%q.cams.length][0];refQUI()}}else if(!q&&e.code==='KeyV'&&G.ref.role!=='var'){G.ref.pov=!G.ref.pov;refHud()}else if(!q&&!G.paused&&G.ref.role==='main'&&(e.code==='Space'||e.code==='KeyB')){e.preventDefault();e.code==='Space'?refWhistle():refBench()}});
// appelé à chaque pas de simulation
function refStep(){const R=G.ref;
  if(R.role==='var'){
    if(G.phase==='goal'&&R.pg&&G.time-G.goalT>1.3){const tm=R.pg;R.pg=null;refVarGoal(tm)}
    else if(R.lastPh==='play'&&G.phase!=='play'&&G.phase!=='goal'){const m=R.miss.find(x=>(x.type==='pen'||x.type==='nopen')&&G.time-x.t<40);R.miss=R.miss.filter(x=>x.type==='off'&&G.time-x.t<15);if(m)refVarPen2(m)}}
  if(R.role==='main'&&G.phase==='goal'&&R.pg&&G.time-G.goalT>1){const tm=R.pg;R.pg=null;refVarGoal(tm,true)}
  R.lastPh=G.phase}
// ----- arbitre principal -----
function refTruth(f,v,c){const tm=f.team,att=v.team,pen=inBox(tm,v.x,v.y),gx=att.dir>0?PW:0,dG=Math.hypot(gx-v.x,34-v.y),va=att.dir>0?v.x:PW-v.x;let between=0;for(const o of tm.pl){if(o===f||o.role==='GK')continue;if((att.dir>0?o.x:PW-o.x)>va)between++}
  let t,why;
  if(c.type==='gk'){t='foul';why='Charge sur le gardien qui va prendre le ballon : faute.'}
  else if(c.type==='slide'){if(c.ball&&!c.behind){t='none';why='Tacle glissé qui prend le ballon en premier, de face ou de côté : pas de faute.'}else if(c.ball){t='yellow';why='Ballon touché, mais tacle glissé par derrière : imprudent, carton jaune.'}else if(c.behind){t='red';why='Tacle glissé par derrière sans toucher le ballon : jeu dangereux, carton rouge.'}else{t='yellow';why='Tacle glissé qui manque le ballon et fauche le joueur : carton jaune.'}}
  else{if(c.ball&&!c.behind){t='none';why='Le défenseur joue le ballon, contact normal : pas de faute.'}else if(c.ball){t='foul';why='Il touche le ballon mais pousse par derrière : faute.'}else if(c.behind){t='yellow';why='Tacle par derrière sans jouer le ballon : carton jaune.'}else{t='foul';why='Le défenseur manque le ballon et accroche le joueur : faute.'}}
  const dogso=t!=='none'&&dG<30&&between===0&&va>60;
  if(dogso&&!pen&&t!=='red'){t='red';why+=' Mais c\'était le dernier défenseur devant une occasion nette : carton rouge.'}
  else if(dogso&&pen&&t==='foul'){t='yellow';why+=' Dernier défenseur dans la surface : penalty et carton jaune.'}
  if(pen&&t!=='none')why+=' Faute dans la surface : penalty.';
  const b=G.ball,mates=att.pl.filter(q=>q!==v&&dist(q,b)<4).length,adv=t!=='none'&&t!=='red'&&!pen&&va>52&&(b.owner?b.owner.team===att:mates>0);
  return{t,why,pen,adv,dogso}}
function refInc(f,v,c,force){const R=G.ref;if(!R||R.role!=='main'||R.apply||R.q||G.phase!=='play'||v.role==='GK'&&c.type!=='gk')return false;
  if(!force&&G.time-R.lastInc<7)return false;R.lastInc=G.time;
  const T=refTruth(f,v,c),cues=[c.type==='slide'?'Tacle glissé':c.type==='gk'?'Contact avec le gardien':'Tacle debout',c.behind?'par derrière':'de face ou de côté',c.type==='gk'?'':c.ball?'ballon touché':'ballon manqué'];if(T.pen)cues.push('dans la surface');if(T.dogso)cues.push('dernier défenseur');
  v.anim={n:'fallen',t:G.time,hold:()=>G&&G.ref&&G.ref.q};
  const opts=T.pen?['none','foul','yellow','red','var']:['none','adv','foul','yellow','red','var'];
  return refAsk({kind:'foul',title:`${f.name} sur ${v.name}`,cue:cues.filter(Boolean).join(' · '),opts,truth:T.t,def:'none',tl:8,why:T.why,rp:{t0:G.time-2.4,t1:G.time+.05},
    score:k=>{if(k===T.t)return 2;if(k==='adv')return T.adv?(T.t==='foul'?2:1):0;if(T.t==='none'||k==='none')return 0;if(k==='red'||T.t==='red')return 0;return 1},
    done:k=>{if(k==='none'){v.stun=Math.min(v.stun,.3);v.anim=null;return}
      if(k==='adv'){v.stun=0;v.anim=null;G.advT=G.time;whistle(1,.08);banner('Avantage',`Pour ${v.team.T.n}`,1.3);com('adv',{tm:v.team,p:f});return}
      R.apply={card:k==='foul'?null:k};try{foul(f,v,k==='red'?2:k==='yellow'?1:0)}finally{R.apply=null}}})}
// ----- arbitre assistant -----
function refKick(p){const R=G.ref;if(!R)return;const spT=p.locked?G.spType:null;if(spT==='throw'||spT==='corner'||spT==='gk'){R.kk=null;return}
  const tm=p.team,d=tm.dir,opp=other(tm),xs=opp.pl.map(o=>d>0?o.x:PW-o.x).sort((a,c)=>c-a),line=xs.length>1?xs[1]:0,bA=d>0?G.ball.x:PW-G.ball.x,mg=new Map();
  for(const m of tm.pl){if(m===p)continue;const a=d>0?m.x:PW-m.x;if(a>52.5)mg.set(m,a-Math.max(line,bA))}
  R.kk={t:G.time,tm,p,line:d>0?Math.max(line,bA):PW-Math.max(line,bA),mg}}
function refAskOff(p,isOff){const R=G.ref,kk=R.kk;if(!kk)return false;const t=kk.t,m=kk.mg.get(p)||0;R.kk=null;
  const why=isOff?`Au moment de la passe, ${p.name} était devant l'avant-dernier défenseur (${m.toFixed(1)} m) : hors-jeu.`:`Au moment de la passe, ${p.name} était ${m>0?'au niveau':'en retrait'} de l'avant-dernier défenseur : pas de hors-jeu.`;
  return refAsk({kind:'off',title:`Hors-jeu de ${p.name} ?`,cue:`Passe de ${kk.p.name}. Regarde le moment de la passe : l'attaquant est-il plus près du but que l'avant-dernier défenseur ?`,opts:['flag','on'],truth:isOff?'flag':'on',def:'on',tl:9,why,line:kk.line,lineT:t,hl:p,slow:.6,rp:{t0:t-1.4,t1:t},cam:'line',
    done:k=>{if(k==='flag'){R.apply=1;try{offside(p)}finally{R.apply=null}}else{G.ball.offs=null;possess(p)}}})}
// ----- arbitre vidéo -----
function refVarGoal(tm,main){const R=G.ref,m=R.miss.find(x=>x.type==='off'&&x.tm===tm&&G.time-x.t<16);R.miss=[];
  const why=m?`${m.p.name} était hors-jeu de ${m.mg.toFixed(1)} m au départ de l'action : le but doit être refusé.`:'Rien d\'irrégulier dans l\'action : le but est valable.';
  refAsk({kind:'goal',title:main?`But de ${tm.T.n} : tu l'accordes ?`:'Vérification VAR : but',cue:main?'Regarde l\'action : y avait-il hors-jeu au départ ? Tu peux aussi demander la VAR.':'Repasse l\'action (caméras ci-dessous) : hors-jeu au départ de l\'action ?',opts:main?['valid','annul','var']:['valid','annul'],tl:main?12:0,def:'valid',truth:m?'annul':'valid',why,line:m?m.line:null,lineT:m?m.t:null,hl:m?m.p:null,slow:.5,
    rp:m?{t0:m.t-2,t1:m.t+.4}:{t0:G.goalT-6,t1:G.goalT},cams:main?null:[['tv','TV'],['top','Vue du dessus'],['line','Ligne de hors-jeu']],
    done:k=>{if(k!=='annul')return;const op=other(tm);tm.score--;if(G.goals)G.goals.pop();G.cel=null;G.celP=null;G.ccp=null;G.phase='dead';G.phaseT=1.6;whistle(1,.3);crowdMood(op,3);crowdMood(tm,5);
      banner('But refusé',`${main?'Décision de l\'arbitre':'Décision VAR'} · ${m?'hors-jeu':'faute'}`,2.4);refReact(tm,3);const x=m?m.x:(tm.dir>0?PW-11:11),y=m?m.y:34;G.next=()=>setPiece(op,m?'ifree':'free',clamp(x,1,PW-1),clamp(y,1,PH-1))}})}
function refVarPen(tr,t0,att,def,x,y,nx,card,f){refAsk({kind:'pen',title:'Vérification VAR : penalty',cue:'L\'arbitre a sifflé penalty. Repasse l\'action : y a-t-il vraiment faute ?',opts:['confirm','cancel'],truth:tr,slow:.5,
    why:tr==='confirm'?'Le défenseur fauche l\'attaquant dans la surface : penalty.':'L\'attaquant se laisse tomber, le défenseur joue le ballon : pas de penalty.',rp:{t0:t0-2.4,t1:t0+.2},cams:[['tv','TV'],['top','Vue du dessus']],
    done:k=>{if(k==='confirm'){nx();return}if(card==='yellow'&&f.yc){f.yc--;def.st.yc--}G.cardShow=null;banner('Penalty annulé','Décision VAR',2);setPiece(def,'free',clamp(x,1,PW-1),clamp(y,1,PH-1))}})}
function refVarPen2(m){refAsk({kind:'pen2',title:'Vérification VAR : action dans la surface',cue:`Contact entre ${m.f.name} et ${m.v.name} dans la surface, l'arbitre n'a rien sifflé. Faut-il un penalty ?`,opts:['pen','nopen'],truth:m.type==='pen'?'pen':'nopen',slow:.5,
    why:m.type==='pen'?'Le défenseur ne touche pas le ballon et fauche l\'attaquant : penalty oublié.':'Le défenseur joue le ballon proprement : pas de penalty.',rp:{t0:m.t-2.4,t1:m.t+.3},cams:[['tv','TV'],['top','Vue du dessus']],
    done:k=>{if(k!=='pen')return;banner('Penalty !','Décision VAR',2);whistle(1,.4);G.phase='dead';G.phaseT=1.2;G.next=()=>setPiece(m.tm,'pen')}})}
function refCam(cam,dt){const R=G.ref,q=R.q,b=G.ball;if(!q&&(G.phase==='goal'||G.phase==='sub'||G.phase==='walk'))return;
  const W=(x,y,h)=>tmpV.set(x-52.5,h,y-34);let pos=null,look=null;
  if(q&&q.cam==='top'){pos=[b.x,b.y+7,32];look=[b.x,b.y,0]}
  else if(q&&q.cam==='line'&&q.line!=null){const pp=q.hl?refPosAt(q.hl,q.lineT):{y:34},cy=Math.max(-6,pp.y-16);pos=[q.line,cy,R.role==='var'?7:3.2];look=[q.line,pp.y+4,0]}
  else if(R.role==='main'&&R.pov){const r=R3.refs&&R3.refs[0];if(r){const dx=b.x-r.x,dy=b.y-r.y,d=Math.hypot(dx,dy)||1;pos=[r.x-dx/d*2.6,r.y-dy/d*2.6,2.1];look=[b.x,b.y,.5]}}
  else if(R.role==='line'&&R.pov){const nr=b.x<52.5,r=R3.refs&&R3.refs[nr?2:1];if(r){pos=[r.x,nr?PH+3.4:-3.4,1.9];look=[r.x*.5+b.x*.5,b.y*.75+34*.25,.4]}}
  if(!pos){R.cp=null;return}
  const P=new THREE.Vector3(pos[0]-52.5,pos[2],pos[1]-34),L=new THREE.Vector3(look[0]-52.5,look[2],look[1]-34);
  if(!R.cp||q&&q.snapC!==q.cam){R.cp=P.clone();R.cl=L.clone();if(q)q.snapC=q.cam}else{const k=Math.min(1,dt*(q?6:3.5));R.cp.lerp(P,k);R.cl.lerp(L,k)}
  cam.position.copy(R.cp);cam.lookAt(R.cl)}
function refSummary(){const R=G.ref;if(!R)return'';const note=R.n?Math.round(R.pts/(R.n*2)*100)/10:null;
  return`<h3 style="margin:.6em 0 .2em">${REFR[R.role]} · note ${note==null?'—':note+'/10'}</h3><p class="keys">${R.n?`${R.log.filter(l=>l.ok===2).length} bonnes décisions sur ${R.n}`:'Aucune décision à prendre pendant ce match.'}</p>${R.log.length?`<table class="st reflog">${R.log.slice(-12).map(l=>`<tr><td>${l.t}</td><td>${l.txt}<small>Toi : ${l.me}${l.ok===2?'':` · juste : ${l.good}`}</small></td><td>${l.ok===2?'✔':l.ok?'≈':'✖'}</td></tr>`).join('')}</table>`:''}`}

// coup de sifflet libre de l'arbitre principal
function refWhistle(){const R=G.ref;if(!R||R.q||G.phase!=='play'||G.paused)return;whistle(1,.3);const o=G.ball.owner;
  if(o){let best=null,bd=1.9;for(const q of other(o.team).pl){const d=dist(q,o);if(d<bd&&q.role!=='GK'){bd=d;best=q}}
    if(best){const bh=(o.fx*(best.x-o.x)+o.fy*(best.y-o.y))/(bd||1)<-.3;R.lastInc=-9;if(refInc(best,o,{type:best.slide>0?'slide':'stand',ball:!bh,behind:bh},true))return}}
  refAsk({kind:'stop',title:'Coup de sifflet',cue:'Aucun contact près du ballon. Tu arrêtes le jeu ou tu le laisses repartir ?',opts:['resume','drop'],truth:'resume',def:'resume',tl:8,noscore:1,
    done:k=>{if(k!=='drop')return;const tm=G.ball.owner?G.ball.owner.team:(G.ball.lastTeam||G.A),b=G.ball;b.owner=null;b.vx=b.vy=b.vz=0;G.phase='dead';G.phaseT=1.2;banner('Balle à terre',`Pour ${tm.T.n}`,1.4);G.next=()=>setPiece(tm,'ifree',clamp(b.x,2,PW-2),clamp(b.y,2,PH-2))}})}
// sélectionneurs : colère qui monte après les décisions contraires
function coachSt(tm){G.coach=G.coach||[{a:0,w:0,out:0},{a:0,w:0,out:0}];return G.coach[tm===G.A?0:1]}
function refBench(){const R=G.ref;if(!R||R.q||G.paused)return;const L=G.teams.map(t=>[t,coachSt(t)]).filter(x=>!x[1].out).sort((a,c)=>c[1].a-a[1].a);if(!L.length)return;const[tm,c]=L[0];
  const truth=c.a>.72&&c.w?'cred':c.a>.45?'cyel':'calm',why=truth==='cred'?'Il continue de protester alors qu\'il a déjà été averti : expulsion.':truth==='cyel'?'Il proteste de façon répétée contre tes décisions : avertissement.':'Il est calme, aucune raison de le sanctionner.';
  refAsk({kind:'bench',title:`Sélectionneur de ${tm.T.n}`,cue:c.a>.45?'Il gesticule au bord de sa zone technique et conteste tes décisions.':'Il suit le match depuis sa zone technique.',opts:c.w?['calm','cred']:['calm','cyel','cred'],truth,def:'calm',tl:8,why,
    done:k=>{if(k==='cyel'){c.w=1;c.a*=.4;G.cardShow={c:'#ffd400',t:G.time};banner('Avertissement',`Sélectionneur de ${tm.T.n}`,1.8)}else if(k==='cred'){c.out=1;c.a=0;G.cardShow={c:'#e0161b',t:G.time};banner('Sélectionneur expulsé',`${tm.T.n} · il part en tribune`,2.2);boo()}}})}
// réactions aux décisions : joueurs qui protestent, banc, public
function refReact(tm,lvl){if(!G||!tm)return;const c=coachSt(tm);if(!c.out){c.a=Math.min(1,c.a+[0,.12,.25,.4][lvl]);if(c.a>.45&&rnd()<.5)G.skTxt={p:tm.pl[0],txt:`Le banc de ${tm.T.n} proteste`,t:G.time}}
  if(tm===G.A||tm===G.B&&!G.A.human)try{if(lvl>=2||rnd()<.4)boo()}catch(e){}
  if(lvl>=2||rnd()<.35){const r=R3.refs&&R3.refs[0],rx=r?r.x:G.ball.x,ry=r?r.y:G.ball.y;const L=tm.pl.filter(p=>p.role!=='GK').sort((a,b)=>Math.hypot(a.x-rx,a.y-ry)-Math.hypot(b.x-rx,b.y-ry)).slice(0,lvl>=2?3:1);G.prot={S:new Set(L),until:G.time+(lvl>=2?2.6:1.6),rx,ry}}}
function protStep(p){const P=G.prot,dx=P.rx-p.x,dy=P.ry-p.y,d=Math.hypot(dx,dy)||1;if(d>1.7){const v=Math.min(3.2,(d-1.7)*2);p.dvx=dx/d*v;p.dvy=dy/d*v}p.fx=dx/d;p.fy=dy/d;if(d<2.4&&!p.protA){p.protA=1;p.anim={n:'clap',t:G.time}}}
function coachTick(dt){if(!G.coach)return;for(const[i,c]of G.coach.entries()){c.a=Math.max(0,c.a-dt*.025);if(!(G.ref&&G.ref.role==='main')&&!c.out&&c.a>.9){const tm=G.teams[i];if(!c.w){c.w=1;c.a=.4;banner('Avertissement',`Sélectionneur de ${tm.T.n}`,1.6)}else{c.out=1;banner('Sélectionneur expulsé',tm.T.n,2)}}}}

/* ---------- replay automatique après un but : deux angles au ralenti, passable ---------- */
function startReplay(nx){const gt=G.goalT,B=G.rb&&G.rb.buf;if(!B||B.length<30||!R3.ok){nx();return}
  const gx=G.rpGx;G.rpS={segs:[{t0:gt-2.4,t1:gt+.4,sp:.58,cam:'goal'},{t0:gt-3.6,t1:gt+.3,sp:.9,cam:'track'}],k:0,cur:gt-2.4,save:refSave(),nx,gx,el:0,cp:null,cl:null};
  G.phase='replay';G.phaseT=99;rpClr();$('#ban').classList.add('hidden');let el=$('#rpb');if(!el){el=document.createElement('div');el.id='rpb';$('#wrap').appendChild(el);el.addEventListener('click',e=>{e.stopPropagation();if(G&&!G.paused&&!document.body.classList.contains('modal'))endReplay()})}
  el.innerHTML='<b>⟲ REPLAY</b><span>'+(TOUCH?'Touche pour passer':'Une touche pour passer')+'</span>';el.classList.remove('hidden');G.rpS.pb=padPressed()}
function rpClr(){for(const tm of G.teams)for(const p of tm.pl){const m=p.m3;if(m&&m.one){try{m.one.a.stop()}catch(e){}m.one=null}if(m)m.celQ=null}}
function padPressed(){const gp=(navigator.getGamepads?[...navigator.getGamepads()]:[]).filter(Boolean);return gp.some(g=>g.buttons.some(b=>b&&b.pressed))}
function endReplay(){const S=G&&G.rpS;if(!S)return;G.rpS=null;refRestore(S.save);rpClr();const el=$('#rpb');if(el)el.classList.add('hidden');G.phase='goal';S.nx()}
function replayTick(dt){const S=G.rpS;if(!S||G.paused)return;S.el+=dt;const g=S.segs[S.k],c0=S.cur;S.cur+=dt*g.sp;rpEv(c0,Math.min(S.cur,g.t1));
  {const pp=padPressed();if(pp&&!S.pb&&S.el>.4){endReplay();return}S.pb=pp}
  if(S.cur>g.t1){S.k++;if(S.k>=S.segs.length){endReplay();return}S.cur=S.segs[S.k].t0;S.cp=null}
  refShow(Math.min(S.cur,S.segs[S.k].t1),dt*g.sp)}
function rpCam(cam,dt){const S=G.rpS,b=G.ball,g=S.segs[S.k],sg=S.gx>52.5?1:-1;let P,L;
  if(g.cam==='goal'){P=[S.gx+sg*7,34+(b.y-34)*.35,3.4];L=[b.x,b.y,.9]}
  else{const vx=b.x-(S.lx??b.x),vy=b.y-(S.ly??b.y);S.lx=b.x;S.ly=b.y;P=[b.x-sg*6.5,b.y+(b.y<34?-7:7),3.2];L=[b.x+sg*2,b.y,.8]}
  const Pv=new THREE.Vector3(P[0]-52.5,P[2],P[1]-34),Lv=new THREE.Vector3(L[0]-52.5,L[2],L[1]-34);
  if(!S.cp){S.cp=Pv.clone();S.cl=Lv.clone()}else{const k=Math.min(1,dt*(g.cam==='goal'?2.5:4));S.cp.lerp(Pv,k);S.cl.lerp(Lv,k)}
  cam.position.copy(S.cp);cam.lookAt(S.cl)}
document.addEventListener('keydown',e=>{if(G&&G.rpS&&!G.paused&&!document.body.classList.contains('modal')&&e.code!=='Escape'){e.preventDefault();endReplay()}},true);
{const subK=e=>{if(G&&G.phase==='sub'&&G.subS&&!G.paused&&!document.body.classList.contains('modal')&&G.time-G.subS.t0>1){if(e.type==='keydown'&&(e.code==='Escape'||e.code==='KeyP'))return;if(e.type==='pointerdown'&&!(e.target.closest&&e.target.closest('#wrap')))return;G.subSkip=1}};document.addEventListener('keydown',subK,true);document.addEventListener('pointerdown',subK)}
document.addEventListener('pointerdown',e=>{if(G&&G.rpS&&!G.paused&&!document.body.classList.contains('modal')&&!(e.target.closest&&e.target.closest('#ov'))&&e.target.closest&&e.target.closest('#wrap'))endReplay()});

/* ---------- habillage TV : bande défilante, rappel du score, compositions, homme du match ---------- */
const tkE=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function ticker(label,html,dur,col){if(!G)return;const el=$('#tick');if(!el)return;el.innerHTML=`<span class="tl" style="background:${col||'#ffd400'}">${label}</span><span class="tw"><span class="tt">${html}</span></span>`;el.classList.remove('hidden');el.style.animation='none';void el.offsetWidth;el.style.animation='';G.tk={until:G.time+dur};
  const tw=el.querySelector('.tw'),tt=el.querySelector('.tt');requestAnimationFrame(()=>{try{const W=tw.clientWidth,T=tt.scrollWidth,end=T>W?W-T-10:0,ms=Math.min(dur*.7,1.2+(W-end)/160)*1000;tt.animate([{transform:`translateX(${W}px)`},{transform:`translateX(${end}px)`}],{duration:ms,fill:'forwards',easing:'cubic-bezier(.2,.7,.3,1)'})}catch(e){}})}
function tkScore(){const A=G.A,B=G.B,gl=G.goals||[],sc=t=>gl.filter(g=>g.tm===t).map(g=>`${g.p?tkE(g.p):'c.s.c.'} ${g.m}`).join(', ');
  let h=`${flag(A.T)}<b>${tkE(A.T.n)} ${A.score} - ${B.score} ${tkE(B.T.n)}</b>${flag(B.T)}<span class="sep">|</span>${clk()}`;
  h+=gl.length?`<span class="sep">|</span>⚽ ${tkE(A.T.c||A.T.n)} : ${sc('A')||'—'}<span class="sep">·</span>${tkE(B.T.c||B.T.n)} : ${sc('B')||'—'}`:'<span class="sep">|</span>Pas encore de but';ticker('Score',h,6.5,'#ffd400')}
function tkSub(tm,outName,outN,inName,inN){ticker('Changement',`${flag(tm.T)}<b>${tkE(tm.T.n)}</b><span class="sep">|</span><span class="out">▼ ${tkE(outName)} (n°${outN})</span><span class="sep">·</span><span class="in">▲ ${tkE(inName)} (n°${inN})</span><span class="sep">|</span>${tm.subs}/5`,6.5,'#36d07a')}
function ambTick(){const el=$('#amb');if(!el||!G)return;const tg=clamp(.12+(G.ex||0)*.88,0,1);G.amb=(G.amb??.15)+(tg-(G.amb??.15))*.06;const a=G.amb;
  if(Math.abs(a-(G.ambS||0))>.01){G.ambS=a;el.querySelector('i').style.width=Math.round(a*100)+'%';const L=a<.3?'Calme':a<.55?'Animé':a<.8?'Bouillant':'En fusion';const v=el.querySelector('.av');if(v.textContent!==L)v.textContent=L;el.classList.toggle('hot',a>=.8)}}
function tkTick(){if(!G||G.phase==='end')return;if(G.tk&&G.time>G.tk.until){G.tk=null;$('#tick').classList.add('hidden')}
  if(G.phase!=='play'||G.tk||G.ban||G.rpS||G.lu)return;const gl=(G.goals||[]).length;if(G.tkG==null)G.tkG=0;
  if(gl!==G.tkG&&G.time-(G.goalT||0)>3){G.tkG=gl;tkScore();return}
  const m=G.t/G.dur*90;if(G.tkN==null)G.tkN=14;if(m>=G.tkN){G.tkN=m+13+rnd()*6;tkScore()}}
const REFF=['Julien','Marco','Daniel','Tomás','Henrik','Luca','Antoine','Pedro','Stefan','Karim','Nicolas','Bruno','Mathieu','Yann','Rui','Pablo','Anders','Félix'],REFL=['Morvan','Varga','Lindqvist','Ferrer','Castagnet','Dubreuil','Navarre','Kessler','Brandal','Ostrow','Lemarié','Rinaldo','Vasselin','Holmberg','Delacour','Mercadier','Pauwels','Ilic'];
function refNames(){if(G.refN)return G.refN;const u=new Set(),one=()=>{let n;do{n=pick(REFF)+' '+pick(REFL)}while(u.has(n));u.add(n);return n};return G.refN={main:one(),a1:one(),a2:one(),fo:one(),var:one()}}
function showLineups(){if(!G||G.ref&&G.ref.q)return;const el=document.createElement('div');el.id='lu';const RO={GK:'Gardien',DF:'Défenseur',MF:'Milieu',FW:'Attaquant'},R=refNames(),me=G.ref&&G.ref.role,you=' (vous)';
  const col=tm=>`<div class="lu-t" style="--c:${tm.sh};--c2:${cd(tm.sh,'#0b1020')<90?'#ffd400':tm.sh}"><div class="lu-h">${flag(tm.T)}<span>${tkE(tm.T.n)}</span><small>4-3-3</small></div>${tm.pl.map(p=>`<div class="lu-p"><b>${p.num}</b><span>${tkE(p.name)}</span><i>${RO[p.role]||''}</i></div>`).join('')}</div>`;
  el.innerHTML=`<div class="lu-b"><h2>Compositions officielles</h2><div class="lu-s">${typeof wxLabel==='function'?wxLabel():''}</div><div class="lu-c">${col(G.A)}${col(G.B)}</div>
  <div class="lu-r"><span><b>Arbitre :</b> ${tkE(R.main)}${me==='main'?you:''}</span><span><b>Assistants :</b> ${tkE(R.a1)}${me==='line'?you:''}, ${tkE(R.a2)}</span><span><b>4e arbitre :</b> ${tkE(R.fo)}</span><span><b>VAR :</b> ${tkE(R.var)}${me==='var'?you:''}</span></div>
  <div class="lu-g">${TOUCH?'Touchez pour commencer':'Une touche pour commencer'}</div></div>`;
  $('#wrap').appendChild(el);document.body.classList.add('luon');G.lu={t0:performance.now(),pb:padPressed(),el};el.addEventListener('pointerdown',e=>{e.stopPropagation();endLineups()})}
function endLineups(){if(!G||!G.lu)return;const el=G.lu.el;G.lu=null;if(el)el.remove();document.body.classList.remove('luon');G.last=performance.now()}
function luTick(){const L=G&&G.lu;if(!L)return;const pp=padPressed();if(pp&&!L.pb&&performance.now()-L.t0>400){endLineups();return}L.pb=pp;if(performance.now()-L.t0>12000)endLineups()}
document.addEventListener('keydown',e=>{if(G&&G.lu&&performance.now()-G.lu.t0>300){e.preventDefault();e.stopPropagation();endLineups()}},true);
function motm(){let best=null,br=-1;for(const tm of G.teams){const gf=tm.score,ga=other(tm).score;for(const p of tm.pl){const m=MS(p);let r=pcRating(m,gf,ga,p.role==='DF'?'DF':'X');if(p.role==='GK')r+=(p.sv||0)*.45+(ga===0?.9:0)-ga*.25;if(p.rc)r-=2;r+=rnd()*.05;if(r>br){br=r;best=p}}}
  if(!best)return '';const m=MS(best),r=Math.round(clamp(br,3,10)*10)/10,d=[];if(m.g)d.push(`${m.g} but${m.g>1?'s':''}`);if(m.a)d.push(`${m.a} passe${m.a>1?'s':''} déc.`);if(best.role==='GK'&&best.sv)d.push(`${best.sv} arrêt${best.sv>1?'s':''}`);if(m.tk)d.push(`${m.tk} tacle${m.tk>1?'s':''} réussi${m.tk>1?'s':''}`);if(!d.length&&m.pa)d.push(`${m.pa} passes`);
  return `<div id="end-motm">⭐ Homme du match : <b>${tkE(best.name)}</b> (${tkE(best.team.T.n)}, n°${best.num}) · note ${r}${d.length?' · '+d.join(' · '):''}</div>`}
function startGame(){
  if((MX.st==="loading"||HM.st==="loading")&&!startGame.w){startGame.w=1;audio();const t0=Date.now(),wt=()=>{if((MX.st!=="loading"&&HM.st!=="loading")||Date.now()-t0>8000){startGame.w=0;startGame()}else setTimeout(wt,80)};wt();return}
  audio();
  const TA=TEAMS[cfg.a],TB=TEAMS[cfg.b];
  const awayB=cfg.a===cfg.b||cd(TA.k[0],TB.k[0])<130;
  const shB=(awayB?TB.a:TB.k)[0];
  let gA=cd(TA.k[0],'#9be22d')<130?'#7d3cff':'#9be22d', gB=cd(shB,'#ff4fa3')<130?'#ff9e1b':'#ff4fa3';
  const A=mkTeam(cfg.a,false,REFON&&!RUNM?0:1,1,gA),B=mkTeam(cfg.b,awayB,cfg.mode==='pvp'?2:0,-1,gB);
  const wxw=cfg.wx==='rand'?pick(['beau','beau','pluie','chaud','froid']):cfg.wx,night=cfg.tod==='rand'?rnd()<.5:cfg.tod==='nuit';
  const temp={beau:[17,24],pluie:[9,15],chaud:[29,36],froid:[-3,5]}[wxw];const WX={w:wxw,night,temp:Math.round(temp[0]+rnd()*(temp[1]-temp[0]))};
  setKF({beau:.62,pluie:.5,chaud:.66,froid:.6}[wxw]);
  setG({stop:0,add1:null,add2:null,run:RUNM,runObj:RUNO,wx:WX,fat:wxw==='chaud'?1.35:1,teams:[A,B],A,B,ball:{x:52.5,y:34,z:0,vx:0,vy:0,vz:0,owner:null,kicker:null,kt:-9,target:null,shot:false,lastTeam:A,touch:null,roll:-1},
    time:0,t:0,dur:cfg.dur*120,half:1,phase:'play',phaseT:0,next:null,paused:false,diff:cfg.mode==='cpu'?cfg.diff:1,ban:null,first:A,acc:0,last:0,ex:0,lastCom:0,cm:{A:{m:0,pm:0,t0:-99,w:0},B:{m:0,pm:0,t0:-99,w:0}},tifoT:null,lastShot:-9,chantT:10,wave:null,cel:null,net:null,comUntil:0,hiMiss:false,flags:Array.from({length:14},(_,i)=>{const t=i%2?B:A;return{x:-8+i*9+rnd()*4,h:3+rnd()*5,c1:t.sh,c2:t.so}}),
    ctl:null});{const cm=ctlMaps(A,B);G.ctl=cm.ctl;G.padTeam=cm.pt}
  G.rb={buf:[],PL:G.teams.flatMap(t=>t.pl.slice()),recT:-9};
  if(REFON&&!RUNM){G.diff=1;refInit()}else refHud();
  if(RUNM==='pc'&&PCV){const p=A.pl[PCV.i];if(p){G.meP=p;p.me=1;A.ctrl=p}}
  $('#fA').innerHTML=flag(TA);$('#fB').innerHTML=flag(TB);$('#nA').textContent=TA.c;$('#nB').textContent=TB.c;
  {const L=KL,mv=L('KeyW')+L('KeyA')+L('KeyS')+L('KeyD'),sh=MAC?'⇧ Maj':'Maj';
  $('#keys').innerHTML=(cfg.mode==='cpu'?`${mv}/flèches courir · ${L('KeyC')} passe · ${L('KeyV')} lob · Espace tir · ${L('KeyF')} geste · ${sh} sprint · ${L('KeyE')} changer · défense : ${L('KeyC')} tacle, ${L('KeyV')} presser, Espace glissé · T tactique · Échap pause`
   :`<span style="color:var(--p1)">J1</span> ${mv} · ${L('KeyC')} passe · ${L('KeyV')} lob · Espace tir · ${L('KeyF')} geste · ${sh} sprint · ${L('KeyE')} changer &nbsp;|&nbsp; <span style="color:var(--p2)">J2</span> flèches · ${L('KeyK')} passe · ${L('KeyO')} lob · ${L('KeyL')} tir · ${L('KeyU')} geste · ${L('KeyJ')} sprint · ${L('KeyI')} changer`)+(PADN()?' · 🎮 manette connectée':'')}
  ['#menu','#home','#set','#cup','#car'].forEach(s=>$(s).classList.add('hidden'));syncSB();$('#match').classList.remove('hidden');$('#tc').classList.toggle('hidden',!TOUCH||!!(G&&G.ref));$('#rot').classList.toggle('show',TOUCH);TJ.on=false;TJ.x=TJ.y=0;tbMode='';$('#ov').classList.add('hidden');
  if(document.activeElement)document.activeElement.blur();
  A.tac=cfg.tac||'eq';B.tac=B.human?(cfg.tac2||'eq'):'eq';tacLbl();
  FX=[];hush();if(cfg.vox!==false)try{voxLoad()}catch(e){}if(R3.ok){R3.dispose();R3.ok=false}initR3();resize();kickoff(A);cam.x=52.5;cam.y=34;crowdOn(true);try{showLineups()}catch(e){}
  cancelAnimationFrame(raf);G.last=performance.now();setRaf(requestAnimationFrame(loop));
}
function toMenu(t){hush();setG(null);refHud();cancelAnimationFrame(raf);crowdOn(false);carApply(false);if(t==='menu')openMenu();else showHome()}
function banner(t,s,d){G.ban={t,s,until:G.time+d};const b=$('#ban');b.textContent=t;if(s){const m=document.createElement('small');m.textContent=s;b.appendChild(m)}b.classList.remove('hidden')}
function maxSpd(p){let s=(5.3+(p.team.T.s[3]-70)*.07)*(1-.14*(p.fat||0))*(p.inj?.82:1);if(p.me&&cfg.pc)s*=.95+(cfg.pc.ovr-60)*.004;if(p.role==='GK')s*=.92;if(G.ball.owner===p)s*=.95;if(!p.team.human)s*=[.9,1,1.06][G.diff];return s}
function nearestOut(tm,x,y,excl){let b=null,bd=1e9;for(const p of tm.pl){if(p.role==='GK'||p===excl)continue;const d=Math.hypot(p.x-x,p.y-y);if(d<bd){bd=d;b=p}}return b}
function switchCtrl(tm,manual){if(G.meP&&tm===G.meP.team&&tm.pl.includes(G.meP)){tm.ctrl=G.meP;return}const b=G.ball,x=b.x+b.vx*.4,y=b.y+b.vy*.4;const n=nearestOut(tm,x,y,manual?tm.ctrl:null);if(!n)return;if(manual||!tm.ctrl||dist(n,{x,y})<dist(tm.ctrl,{x,y})-2)tm.ctrl=n;tm.ctrl.charge=0}

function subCand(tm){
  if(!G||tm.subs>=5||!tm.bench||!tm.bench.length)return null;
  if(tm.subReq){const r=tm.subReq;if(tm.pl.includes(r)&&r!==G.ball.owner&&r.role!=='GK')return r;tm.subReq=null}
  if((tm.human&&cfg.subs==='off')||G.time-tm.lastSub<15)return null;const late=G.half===2||G.t>G.dur*.45;
  return tm.pl.filter(p=>p.role!=='GK'&&!p.me&&p!==G.ball.owner&&(p.inj>=2||p.inj&&late||(late&&(p.fat||0)>(tm.subTh??(tm.subTh=.36+rnd()*.16))))).sort((a,b)=>(b.inj?2*b.inj:0)+(b.fat||0)-(a.inj?2*a.inj:0)-(a.fat||0))[0]||null}
function subApply(tm,c){if(tm.subReq===c)tm.subReq=null;const num=tm.bench.shift(),old=c.name;Object.assign(c,{name:benchName(tm.T,num),num,ms:null,sv:0,fat:0,sta:1,inj:false,yc:0,hair:pick(HAIR),hairSet:0,anim:null,stun:0,slide:0,skill:null,dive:0,charge:0,near:0});tm.subs++;tm.lastSub=G.time;G.stop+=.3;
  if(R3.ok&&R3.rebuild)R3.rebuild(c);return{num,old}}
function autoSub(tm){const c=subCand(tm);if(!c)return;const on=c.num,r=subApply(tm,c);
  banner('Remplacement',`${r.old} sort, ${c.name} entre · ${tm.T.n} (${tm.subs}/5)`,1.8);try{tkSub(tm,r.old,on,c.name,r.num)}catch(_){}if(rnd()<.6)com('sub',{tm,p:c})}
/* séquence de remplacement : le 4e arbitre lève le panneau, le joueur sort vers son banc, le remplaçant entre */
function subHook(next){if(G.subNo)return false;if(R3.ok&&G.phase!=='end'){const L=[];
    if(G.time-(G.subSeqT??-99)<25&&!G.teams.some(t=>{const c=subCand(t);return c&&(c.inj||c===t.subReq)}))return false;
    {let best=null,bs=-1;for(const tm of G.teams){const c=subCand(tm);if(!c)continue;const sc=(c.inj?5:0)+(c===tm.subReq?3:0)+(c.fat||0)+rnd()*.05;if(sc>bs){bs=sc;best={tm,c}}}if(best)L.push({tm:best.tm,c:best.c,outN:best.c.num,outName:best.c.name,inN:best.tm.bench[0],st:0})}
    if(L.length){G.subSeqT=G.time;const b=G.ball;b.vx=b.vy=b.vz=0;L.forEach((e,k)=>{e.ex=52.5+(L.length>1?(k?1.6:-1.6):(e.tm===G.A?-1.4:1.4));e.ox=clamp(e.c.x,3,PW-3);e.oy=e.c.y<34?-.7:PH+.7;e.bx=e.tm===G.A?44:61;e.c.spr=false;e.c.slide=0;e.c.stun=0});
      G.subS={L,t0:G.time,k:0,kt:G.time};G.phase='sub';G.phaseT=16;
      G.next=()=>{G.subS=null;G.phase='play';G.subNo=true;try{next()}finally{G.subNo=false}const o=G.ball.owner;if(o&&o.locked){o.lockT=-1.8;G.skTxt={p:o,txt:'Reprise du jeu',t:G.time}}G.subRest=G.time+1.1;G.calmT=Math.max(G.calmT||0,G.time+2.5)};
      const e=L[0];banner('Remplacement',`${e.tm.T.n} · sort n°${e.outN} ${e.outName} · entre ${benchName(e.tm.T,e.inN)} (n°${e.inN})`+(L.length>1?` · ${L[1].tm.T.n} aussi`:''),3.2);
      try{claps()}catch(_){}com('sub',{tm:e.tm,p:e.c});return true}}
  for(const t of G.teams)autoSub(t);return false}
function subStep(dt){const S=G.subS;if(!S)return;let done=true;const el=G.time-S.t0;
  for(const e of S.L){const c=e.c;
    if(e.st===0){if(Math.hypot(e.ox-c.x,e.oy-c.y)<.9||el>7.5){e.st=1;e.t1=G.time;c.anim={n:'clap',t:G.time}}done=false}
    else if(e.st===1){if(G.time-e.t1>2.1||Math.hypot(e.bx-c.x,-3-c.y)<1){const r=subApply(e.tm,c);e.inName=c.name;try{tkSub(e.tm,e.outName,e.outN,c.name,r.num)}catch(_){}c.x=e.ex;c.y=-1.1;c.vx=c.vy=0;c.fx=0;c.fy=1;e.st=2;e.t2=G.time;
        G.skTxt={p:c,txt:`Entrée de ${c.name} (n°${c.num})`,t:G.time};try{claps()}catch(_){}}done=false}
    else if(e.st===2){if(G.time-e.t2<2.3)done=false;else e.st=3}}
  if(S.L.length>1&&G.time-S.kt>2.2){S.kt=G.time;S.k=(S.k+1)%S.L.length}
  if(done)G.phaseT=Math.min(G.phaseT,.25)}
function subPl(p){const S=G.subS;if(!S)return;const e=S.L.find(q=>q.c===p);if(!e){return}const c=p;
  if(e.st===0){if(G.time-S.t0>.7){const d=Math.hypot(e.ox-c.x,e.oy-c.y);steer(c,e.ox,e.oy,d>8?.8:d>2.5?.5:.32)}}
  else if(e.st===1){if(G.time-e.t1<1.3)steer(c,c.x,c.y,.05);else if(e.oy<0)steer(c,e.bx,-3,.3);else steer(c,c.x,PH+4,.3)}
  else if(e.st===2&&G.time-e.t2>.5){const h=homePos(c);steer(c,e.ex+(h[0]-e.ex)*.25,Math.min(9,Math.max(4,h[1]*.3)),.85)}}
// fin de période : l'arbitre ne siffle jamais en pleine action (corner, coup franc, penalty, attaque en cours)
function timeUp(){return G.half===1?G.add1!=null&&G.t>=G.dur/2+G.add1*G.dur/90:G.add2!=null&&G.t>=G.dur+G.add2*G.dur/90}
function canEnd(){const b=G.ball,o=b.owner,lim=G.half===1?G.dur/2+G.add1*G.dur/90:G.dur+G.add2*G.dur/90,over=G.t-lim;
  if(G.pen||(o&&o.locked))return false;if(over>G.dur*4/90)return true;
  if(G.time-(G.lastSP||-99)<7||G.time-(G.lastShot||-99)<2.5||b.z>1.2)return false;
  if(o&&o.role==='GK'&&o.hand)return true;const dG=Math.min(b.x,PW-b.x);if(dG<32)return false;
  if(o){const fa=o.team.dir>0?b.x:PW-b.x,sp=Math.hypot(o.vx,o.vy);if(fa>55&&sp>5)return false}
  return true}
function endPeriod(){const b=G.ball;b.owner=null;G.pen=null;G.waitSaid=0;
  if(G.half===1){G.t=G.dur/2;G.half=2;G.phase='half';G.phaseT=3;banner('Mi-temps',`${G.A.T.n} ${G.A.score} - ${G.B.score} ${G.B.T.n}`,2.8);whistle(2,.3);G.goalsAtHalf=G.A.score+G.B.score;com('half');
    G.next=()=>{for(const t of G.teams)t.dir*=-1;kickoff(other(G.first))}}
  else{G.phase='end';whistle(3,.35);com('end');G.ex=.8;showEnd()}}
function addT(){const n=clamp(Math.round(1+G.stop+rnd()*1.2),1,6);G.stop=0;banner('Temps additionnel',`+${n} min`,2);return n}
function clkS(){const m=G.t/G.dur*90,f=x=>{const s=Math.floor(x*60);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};if(G.half===1&&m>=45)return '45:00 +'+f(m-45).replace(/^0/,'');if(m>=90)return '90:00 +'+f(m-90).replace(/^0/,'');return f(m)}
function clk(){const m=G.t/G.dur*90;if(G.half===1&&m>=45)return "45'+"+(Math.floor(m-45)+1);if(m>=90)return "90'+"+(Math.floor(m-90)+1);return Math.floor(m)+"'"}
const wxLabel=()=>{const w=G.wx;return `${{beau:'Beau temps',pluie:'Pluie',chaud:'Forte chaleur',froid:'Froid, neige légère'}[w.w]} · ${w.night?'Nuit':'Jour'} · ${w.temp} °C`};
function koSpot(t,tm,p){const ax=p.role==='GK'?4:Math.min(p.bx*.8,49);let x=t.dir>0?ax:PW-ax,y=p.by;if(t!==tm&&p.role!=='GK'){const d=Math.hypot(x-52.5,y-34);if(d<9.6){const k=9.6/(d||1);x=52.5+(x-52.5)*k;y=34+(y-34)*k}}return{x,y}}
function walkBack(tm){const b=G.ball;G.phase='walk';G.phaseT=4.5;G.walkT=G.time;G.celP=null;Object.assign(b,{owner:null,x:52.5,y:34,z:0,vx:0,vy:0,vz:0,target:null,shot:false});
  const st=tm.pl.find(q=>q.num===9)||tm.pl[9],m=tm.pl.find(q=>q.num===10&&q!==st)||tm.pl[7];
  for(const t of G.teams)for(const p of t.pl){p.wk=koSpot(t,tm,p);p.wd=.1+rnd()*.6}st.wk={x:52.5-tm.dir*.7,y:34};m.wk={x:52.5-tm.dir*3,y:39};for(const t of G.teams)for(const p of t.pl){const d=Math.hypot(p.wk.x-p.x,p.wk.y-p.y);if(d>6){const k=Math.min(.7,(d-6)/d);p.x+=(p.wk.x-p.x)*k;p.y+=(p.wk.y-p.y)*k;p.vx=p.vy=0}}
  G.next=()=>kickoff(tm);consult('ctx',{tm},1.2)}
function walkStep(p){if(!p.wk||G.time-G.walkT<p.wd)return;const d=Math.hypot(p.wk.x-p.x,p.wk.y-p.y);if(d>.3)steer(p,p.wk.x,p.wk.y,d>10?.85:d>4?.6:.3)}
function kickoff(tm){G.koPass=null;G.spOn=null;if(subHook(()=>kickoff(tm)))return;
  const b=G.ball;
  for(const t of G.teams)for(const p of t.pl){
    const ax=p.role==='GK'?4:Math.min(p.bx*.8,49);let x=t.dir>0?ax:PW-ax,y=p.by;
    if(t!==tm&&p.role!=='GK'){const d=Math.hypot(x-52.5,y-34);if(d<9.6){const k=9.6/(d||1);x=52.5+(x-52.5)*k;y=34+(y-34)*k}}
    Object.assign(p,{x,y,vx:0,vy:0,dvx:0,dvy:0,fx:t.dir,fy:0,stun:0,locked:false,charge:0,hold:0,qs:0,sta:Math.max(p.sta,.85)});
  }
  const st=tm.pl.find(q=>q.num===9)||nearestOut(tm,52.5,34),m=tm.pl.find(q=>q.num===10&&q!==st)||nearestOut(tm,52.5,40,st);G.spType=null;clearPen();for(const t of G.teams)for(const q of t.pl){q.wall=null;q.slide=0}st.x=52.5-tm.dir*.7;st.y=34;m.x=52.5-tm.dir*3;m.y=39;
  Object.assign(b,{x:52.5,y:34,z:0,vx:0,vy:0,vz:0,target:null,shot:false,kicker:null,lastTeam:tm,touch:null,owner:st});
  st.locked=true;st.lockT=0;G.ko=tm;
  for(const t of G.teams)if(t.human)t.ctrl=t===tm?st:nearestOut(t,52.5,34);
  if(G.time<1||G.half===2&&!G.tifo2){G.tifoT=G.time-(G.time<1?0:0);if(G.half===2)G.tifo2=1}
  G.phase='play';banner("Coup d'envoi",G.time<1?`${tm.T.n} · ${wxLabel()}`:tm.T.n,G.time<1?2.4:1.4);whistle();G.cel=null;com(G.time<1?'start':G.half===2&&G.A.score+G.B.score===G.goalsAtHalf&&!G.saidSecond?(G.saidSecond=1,'second'):'kick',{tm});
}
function setPiece(tm,type,x,y){if(type!=='pen'&&subHook(()=>setPiece(tm,type,x,y)))return;G.injP=null;if(type!=='throw'&&type!=='gk')G.lastSP=G.time;
  const b=G.ball,opp=other(tm);let tk,fx,fy;clearPen();G.koPass=null;b.offs=null;G.spType=type;for(const t of G.teams)for(const q of t.pl){q.wall=null;q.slide=0;q.stun=0}
  const gx=tm.dir>0?PW:0;
  if(type==='gk'){tk=tm.gk;x=tm.dir>0?5.5:PW-5.5;y=34;fx=tm.dir;fy=0}
  else if(type==='pen'){x=tm.dir>0?PW-11:11;y=34;tk=tm.pl.filter(q=>q.role!=='GK').sort((a,c)=>(c.num===9)-(a.num===9))[0];fx=tm.dir;fy=0;G.pen={team:tm}}
  else{tk=type==='throw'&&G.thrW&&G.thrW.p.team===tm&&!G.thrW.p.off?G.thrW.p:nearestOut(tm,x,y);G.thrW=null;
    if(type==='throw'){fx=tm.dir*.5;fy=y<1?1:-1}else if(type==='corner'){fx=(tm.dir>0?PW-11:11)-x;fy=34-y}
    else if(Math.hypot(gx-x,34-y)<38){fx=gx-x;fy=34-y}else{fx=tm.dir;fy=0}
    const m=Math.hypot(fx,fy);fx/=m;fy/=m}
  Object.assign(tk,{x:x-fx*.7,y:y-fy*.7,vx:0,vy:0,fx,fy,locked:true,lockT:0,hold:0});
  Object.assign(b,{x,y,z:0,vx:0,vy:0,vz:0,owner:tk,target:null,shot:false,lastTeam:tm,touch:tk});
  G.spOn={tm,type,x,y,tk};if(type==='corner')for(const t of G.teams)for(const q of t.pl){if(q===tk||q.role==='GK'||q.off)continue;const h=homePos(q),r=3+rnd()*6,a=rnd()*6.283;q.x=clamp(h[0]-tm.dir*Math.abs(Math.cos(a))*r,1,PW-1);q.y=clamp(h[1]+Math.sin(a)*r,2,PH-2);q.vx=q.vy=0}
  const Rr=type==='throw'?2.2:9.15;
  for(const o of opp.pl){const d=Math.hypot(o.x-x,o.y-y);if(d<Rr){const k=Rr/(d||1);o.x=clamp(x+(o.x-x)*k,-2,PW+2);o.y=clamp(y+(o.y-y)*k,-2,PH+2)}}
  if(type==='pen'){for(const t of G.teams)for(const q of t.pl){if(q===tk||q===opp.gk)continue;if(inBox(opp,q.x,q.y)||Math.hypot(q.x-x,q.y-y)<9.5){const ax=18+rnd()*4;q.x=tm.dir>0?PW-ax:ax;q.y=clamp(q.y,14,54)}}
    Object.assign(opp.gk,{x:tm.dir>0?PW-.3:.3,y:34,vx:0,vy:0})}
  if(type==='free'&&Math.hypot(gx-x,34-y)<32){const wx=x+fx*9.15,wy=y+fy*9.15,n=Math.hypot(gx-x,34-y)<22?4:3;
    const ws=opp.pl.filter(q=>q.role!=='GK').sort((a,c)=>Math.hypot(a.x-wx,a.y-wy)-Math.hypot(c.x-wx,c.y-wy)).slice(0,n);
    ws.forEach((q,i)=>{const o=(i-(n-1)/2)*.75;q.wall={x:wx-fy*o,y:wy+fx*o};q.x=q.wall.x;q.y=q.wall.y;q.vx=q.vy=0})}
  if(tm.human&&tk.role!=='GK')tm.ctrl=tk;
  G.fkA=type==='free'&&tm.human&&Math.hypot(gx-x,34-y)<36?{tm,y:(y>34?-1:1)*2.3,c:0}:null;
  if(opp.human)switchCtrl(opp,false);
  G.phase='play';
}
function dead(type,tm,x,y){clearPen();G.ball.offs=null;if(type==='corner')com('corner',{tm});else if(type==='gk'&&G.time-G.lastShot<3){com(G.hiMiss?'high':'wide');ooh();crowdMood(other(tm),2)}G.phase='dead';G.phaseT=.9;G.thrW=null;if(type==='throw'){const tk=nearestOut(tm,x,y);if(tk){const sy=y<1?-.7:PH+.7,d=Math.hypot(tk.x-x,tk.y-sy);G.thrW={p:tk,x,y:sy};G.phaseT=clamp(.6+d/6.5,.9,2.6);for(const q of tm.pl){if(q===tk||q.role==='GK')continue;q.thrT=null}const mates=tm.pl.filter(q=>q!==tk&&q.role!=='GK').sort((a,c)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(c.x-x,c.y-y)).slice(0,3),inw=y<1?1:-1;mates.forEach((q,i)=>{const along=[tm.dir*(7+rnd()*4),-tm.dir*(5+rnd()*3),tm.dir*(15+rnd()*5)][i],dep=[3+rnd()*3,6+rnd()*4,8+rnd()*6][i];q.thrT={x:clamp(x+along,2,PW-2),y:clamp(y+inw*dep,2,PH-2),u:G.time+G.phaseT+3.5}})}}G.next=(type==='throw'||type==='gk')&&timeUp()?endPeriod:()=>setPiece(tm,type,x,y);banner({throw:'Touche',corner:'Corner',gk:'Six mètres'}[type],tm.T.n,1.2);if(type!=='throw')whistle(1,.18)}
function crowdMood(tm,m,force){if(!G||!G.cm||!tm)return;const c=G.cm[tm===G.A?'A':'B'];if(c.m===m&&!force)return;if(!force&&c.m>=2&&m<2&&G.time-c.t0<2.5)return;c.w=G.time-c.t0;c.pm=c.m;c.m=m;c.t0=G.time}
function crowdTick(){const b=G.ball,o=b.owner;for(const tm of G.teams){const c=G.cm[tm===G.A?'A':'B'],el=G.time-c.t0;
  if(c.m===2&&el>3.8||c.m===5&&el>3.5||c.m===4&&el>8&&G.phase!=='goal'||c.m===3&&el>9&&G.phase!=='goal')crowdMood(tm,0,1);
  const ax=o&&o.team===tm?(tm.dir>0?o.x:PW-o.x):0;if(c.m===0&&ax>74&&G.phase==='play')crowdMood(tm,1);else if(c.m===1&&(ax<60||G.phase!=='play')&&el>1.5)crowdMood(tm,0)}}
function goal(tm){
  if(G.phase!=='play'||G.time-(G.goalT??-9)<2)return;
  {const b=G.ball;if(b.ind&&b.touch===b.ind){b.ind=null;b.owner=null;b.vx=b.vy=b.vz=0;banner('But refusé','Coup franc indirect : personne n\'a touché le ballon',2.2);whistle(1,.3);com('wide');dead('gk',other(tm),0,0);return}}
  clearPen();tm.score++;if(G.ref&&(G.ref.role==='var'||G.ref.role==='main'))G.ref.pg=tm;{const t0=G.ball.touch,as=G.ball.ast;if(t0&&t0.team===tm){MS(t0).g++;if(as&&as.team===tm&&as!==t0)MS(as).a++}}(G.goals=G.goals||[]).push({tm:tm===G.A?'A':'B',m:clk(),p:G.ball.touch&&G.ball.touch.team===tm?G.ball.touch.name:null});G.stop+=.4;const tc=G.ball.touch;if(G.run==='car'&&tc&&tc.team===tm&&tm===G.A){(G.sc=G.sc||{})[tc.name]=(G.sc[tc.name]||0)+1}
  const who=tc?(tc.team===tm?`${tc.name} · ${tm.T.n}`:`${tm.T.n} · contre son camp`):tm.T.n;
  G.phase='goal';G.phaseT=5;G.goalT=G.time;G.rpGx=G.ball.x>52.5?PW:0;G.next=()=>startReplay(()=>walkBack(other(tm)));banner('BUT !',who,2.8);cheer(true);{const home=tm===G.A||G.B.human&&tm.human;sbPlay('cheer',home?.95:.5,{pan:tm===G.A?-.2:.3});sbPlay('joy',home?.65:.3,{delay:2.4})}horn();setTimeout(()=>G&&G.phase==='goal'&&chant('allez'),2600);G.cel=tm;G.ex=1;crowdMood(tm,3,1);crowdMood(other(tm),4,1);flares();flashes(40);com(tc&&tc.team!==tm?'og':'goal',{tm,p:tc});
  {const b=G.ball,cp=tc&&tc.team===tm&&tc.role!=='GK'?tc:nearestOut(tm,b.x,b.y),gx=tm.dir>0?PW:0;G.celP=cp;G.celK=celSig(cp);
   const side=cp.y<34?1:-1,toFlag=rnd()<.55;G.celTg=toFlag?{x:gx-tm.dir*1.5,y:cp.y<34?1.5:66.5}:{x:clamp(cp.x-tm.dir*10,10,95),y:cp.y<34?1.2:66.8};
   for(const p of tm.pl)p.celD=.9+rnd()*1.4;for(const p of cp?tm.pl:[])p.cs=0}
}

/* ---------- règles : fautes, cartons, penalties, hors-jeu, tacles glissés ---------- */
function inBox(tm,x,y){const ax=tm.dir>0?x:PW-x;return ax<16.5&&Math.abs(y-34)<20.16}
function updCards(){for(const[tm,id]of[[G.A,'#cA'],[G.B,'#cB']]){$(id).innerHTML='<i class="rc"></i>'.repeat(tm.st.rc)}}
function clearPen(){G.pen=null;G.penDive=null;G.penSel=null}
/* blessures : 1 = légère (le joueur boite), 2 = grave (il reste au sol, arrêt de jeu, changement obligatoire) */
function injure(p,lvl,why){if(!G||!p||p.role==='GK'&&lvl<2||(p.inj||0)>=lvl)return;p.inj=lvl;p.injT=G.time;p.injW=why||'';const tm=p.team;
  p.stun=Math.max(p.stun||0,lvl===2?3.5:1.6);p.anim={n:'fallen',t:G.time,hold:()=>G&&p.stun>.15};
  if(G.ball.owner===p){const b=G.ball;b.owner=null;b.vx=p.fx*2;b.vy=p.fy*2}
  if(lvl===2){tm.subReq=p;if(G.phase==='play')G.injP=p}
  G.skTxt={p,txt:lvl===2?'Blessé, il reste au sol':'Touché, il boite',t:G.time};
  try{setTimeout(()=>{if(G&&tm.pl.includes(p))banner(lvl===2?'Blessure':'Joueur touché',`${p.name} · ${tm.T.n}${lvl===2?' · doit sortir':''}`,2.2)},lvl===2?700:300);
    if(voiceOn&&snd&&!comBusy())setTimeout(()=>G&&say(pick(lvl===2?[`Oh, ${p.name} est au sol, ça a l'air sérieux.`,`${p.name} se tient la jambe, il va falloir sortir.`,`Mauvaise nouvelle pour ${tm.T.n}, ${p.name} est blessé.`]:[`${p.name} accuse le coup, il boite un peu.`,`${p.name} est touché, mais il continue.`]),1),900)}catch(e){}}
function injTick(dt){const p=G.injP,b=G.ball;if(!p)return;if(!p.team.pl.includes(p)||p.inj!==2){G.injP=null;return}
  if(G.phase==='play'&&G.time-p.injT>1.6&&!(b.owner&&b.owner.locked)){const tm=b.owner?b.owner.team:b.lastTeam||other(p.team),x=clamp(b.x,3,PW-3),y=clamp(b.y,3,PH-3);
    G.injP=null;whistle(1,.2);G.phase='dead';G.phaseT=3.2;G.thrW=null;clearPen();b.offs=null;Object.assign(b,{owner:null,vx:0,vy:0,vz:0,z:0,shot:false,target:null});
    banner('Arrêt de jeu',`Blessure de ${p.name} · ${p.team.T.n}`,2.6);G.next=()=>setPiece(tm,'ifree',x,y)}
  else if(G.phase!=='play'&&G.phase!=='dead')G.injP=null}
function foul(f,v,sev){
  if(G.phase!=='play')return;
  {const R=G.ref;if(R&&!R.apply){if(R.role==='main'){const dp=dist(f,v),bh=(v.fx*(f.x-v.x)+v.fy*(f.y-v.y))/(dp||1)<-.3;if(refInc(f,v,{type:v.role==='GK'?'gk':f.slide>0||f.slideHit?'slide':'stand',ball:false,behind:bh},true))return}
    else if(R.role==='var'&&!R.fake&&inBox(f.team,v.x,v.y)&&rnd()<.35){R.miss.push({type:'pen',t:G.time,tm:v.team,f,v});v.stun=.5;v.anim={n:'fallen',t:G.time};G.skTxt={p:v,txt:'L\'arbitre laisse jouer',t:G.time};return}}}
  const tm=f.team,att=v.team,x=clamp(v.x,.5,PW-.5),y=clamp(v.y,.5,PH-.5);tm.st.fo++;
  const pen=inBox(tm,x,y),gx=att.dir>0?PW:0,dG=Math.hypot(gx-x,34-y),va=att.dir>0?x:PW-x;
  let between=0;for(const o of tm.pl){if(o===f||o.role==='GK')continue;if((att.dir>0?o.x:PW-o.x)>va)between++}
  let card=null;const r=rnd();
  if(!pen&&dG<30&&between===0&&sev>=1&&rnd()<.5)card='red';else if(sev>=2&&r<.12)card='red';else if(r<[.04,.25,.5][sev])card='yellow';
  if(G.ref&&G.ref.apply)card=G.ref.apply.card;if(card==='red'&&(f.role==='GK'||tm.pl.length<=8))card='yellow';if(card==='yellow'){f.yc=(f.yc||0)+1;tm.st.yc++;if(f.yc>=2&&f.role!=='GK'&&tm.pl.length>8)card='red'}
  G.stop+=card?.45:.2;if(sev>=2&&rnd()<.22)injure(v,rnd()<.4?2:1,'faute');else if(sev>=1&&rnd()<.04)injure(v,1,'faute')
  {const b0=G.ball;if(!(G.ref&&(G.ref.apply||G.ref.role==='main'))&&!pen&&card!=='red'&&va>58&&sev<2&&!(b0.owner&&b0.owner.team===tm)&&rnd()<.65&&att.pl.some(q=>q!==v&&dist(q,v)<16)){
    v.stun=0;for(const q of[f,v])q.slide=0;G.advT=G.time;whistle(1,.08);if(card){G.cardShow={c:'#ffd400',t:G.time};banner('Avantage',`Carton jaune pour ${f.name} · ${tm.T.n}`,1.8)}else banner('Avantage',`Pour ${att.T.n}`,1.3);com('adv',{tm:att,p:f});return}}
  const b=G.ball;b.owner=null;b.vx=b.vy=b.vz=0;b.offs=null;clearPen();
  for(const p of [f,v])p.slide=0;
  whistle(1,.45);G.ex=Math.max(G.ex,.55);crowdMood(att,5);if(tm===G.B||card)boo();
  G.phase='dead';G.phaseT=card?2.6:1.5;
  G.cardShow=card?{c:card==='yellow'?'#ffd400':'#e0161b',t:G.time}:null;
  banner(pen?'Penalty !':card==='yellow'?'Carton jaune':card?'Carton rouge':'Faute',card?`${f.name} · ${tm.T.n}${f.yc>=2?' (2e jaune)':''}`:pen?`Pour ${att.T.n}`:`Coup franc pour ${att.T.n}`,card?2.4:1.4);
  com(card==='red'?'red':pen?'pen':card?'yellow':'foul',{tm:att,p:f,ft:tm});
  v.anim={n:'fallen',t:G.time,hold:()=>G.phase==='dead'};
  G.next=()=>{if(card==='red')sendOff(f);setPiece(att,pen?'pen':'free',x,y)};refReact(tm,card==='red'||pen?3:card?2:1);
  if(pen&&G.ref&&G.ref.role==='var'){const nx=G.next,tr=G.ref.fake?'cancel':'confirm',t0=G.time;G.next=()=>refVarPen(tr,t0,att,tm,x,y,nx,card,f)}
}
function sendOff(p){const tm=p.team;tm.pl=tm.pl.filter(q=>q!==p);tm.st.rc++;if(p.m3)p.m3.g.visible=false;if(G.ball.owner===p)G.ball.owner=null;if(tm.ctrl===p){tm.ctrl=null;switchCtrl(tm,false)}updCards()}
function offsideSet(p){const tm=p.team,opp=other(tm),d=tm.dir,b=G.ball,xs=opp.pl.map(o=>d>0?o.x:PW-o.x).sort((a,c)=>c-a),line=xs.length>1?xs[1]:0,bA=d>0?b.x:PW-b.x;
  return tm.pl.filter(m=>{if(m===p)return false;const a=d>0?m.x:PW-m.x;return a>52.5&&a>bA+.3&&a>line+.3})}
function offside(p){{const R=G.ref;if(R&&!R.apply){if(R.role==='line'&&R.kk&&refAskOff(p,true))return;if((R.role==='var'&&rnd()<.45||R.role==='main'&&rnd()<.3)&&R.kk){const m=R.kk.mg.get(p);if(m!=null&&m<1.6){R.miss.push({type:'off',t:R.kk.t,tm:p.team,p,mg:m,line:R.kk.line,x:p.x,y:p.y});R.kk=null;G.ball.offs=null;return'go'}}}}
  const b=G.ball,tm=other(p.team);{const o=tm,d=p.team.dir,xs=o.pl.map(q=>d>0?q.x:PW-q.x).sort((a,c)=>c-a),ax=xs.length>1?xs[1]:0;G.offL={x:d>0?ax:PW-ax,px:p.x,py:p.y,t:G.time}}b.owner=null;b.vx=b.vy=b.vz=0;b.offs=null;clearPen();G.flagT=G.time;whistle(1,.3);
  refReact(p.team,1);G.phase='dead';G.phaseT=1.5;banner('Hors-jeu',`${p.name} · ${p.team.T.n}`,1.4);com('off',{tm:p.team,p});G.next=()=>setPiece(tm,'ifree',clamp(p.x,1,PW-1),clamp(p.y,1,PH-1))}
function startSlide(p,dx,dy){
  if(G.koPass||p.slide>0||p.stun>0||p.cool>0||p.role==='GK')return;const m=Math.hypot(dx,dy)||1;dx/=m;dy/=m;
  const v=Math.max(Math.hypot(p.vx,p.vy)+1.5,7.5);p.slide=.6;p.slideHit=false;p.anim={n:'tackle',t:G.time};p.vx=dx*v;p.vy=dy*v;p.fx=dx;p.fy=dy;p.cool=1.4;p.charge=0;sfxKick(.25);
  if(rnd()<.3)com('slide',{tm:p.team,p});
}
function slideStep(p,dt){
  p.slide-=dt;const f=Math.exp(-2.4*dt);p.vx*=f;p.vy*=f;p.x=clamp(p.x+p.vx*dt,-3,PW+3);p.y=clamp(p.y+p.vy*dt,-3,PH+3);
  if(p.slide<=0){p.slide=0;p.stun=.45;return}
  if(p.slideHit||G.phase!=='play')return;
  const b=G.ball,c=b.owner;
  if(c&&c.team!==p.team&&!c.locked&&c.role!=='GK'){
    const db=dist(p,b),dp=dist(p,c),behind=(c.fx*(p.x-c.x)+c.fy*(p.y-c.y))/(dp||1)<-.3;
    if(db<1){p.slideHit=true;let ch=.55+(p.team.T.s[2]-c.team.T.s[1])*.02;if(!p.team.human)ch+=[-.12,0,.06][G.diff];
      if(rnd()<clamp(ch,.2,.85)){Object.assign(b,{owner:null,vx:p.vx*.9+(rnd()-.5)*3,vy:p.vy*.9+(rnd()-.5)*3,vz:0,z:0,kicker:p,kt:G.time,lastTeam:p.team,touch:p,target:null,offs:null});c.stun=.8;MS(p).tk++;c.anim={n:'fallen',t:G.time};p.anim={n:'tackleS',t:G.time};sfxKick(.6);
        if(G.ref&&G.ref.role==='main'&&refInc(p,c,{type:'slide',ball:true,behind})){}else if(rnd()<(behind?.4:.02))foul(p,c,behind?2:1);else if(rnd()<.4)com('tackle',{tm:p.team,p})}
      else if(rnd()<(behind?.55:.12))foul(p,c,behind?2:1)}
    else if(dp<.95){p.slideHit=true;if(rnd()<(behind?.6:.3))foul(p,c,behind?2:1)}
  }else if(!c&&b.z<.8&&dist(p,b)<1){p.slideHit=true;Object.assign(b,{vx:p.vx*1.2,vy:p.vy*1.2,kicker:p,kt:G.time,lastTeam:p.team,touch:p,target:null,offs:null,shot:false});sfxKick(.5)}
}
function kick(p,vx,vy,vz,spin){if(G.ref)refKick(p);if(p.locked||(p.role==='GK'&&p.hand))G.calmT=G.time+1.6;G.spOn=null;G.fkA=null;G.ball.bp=false;G.ball.spin=spin||0;if(G.ko&&p.team===G.ko){G.koPass=G.ko;G.koT=G.time}G.ko=null;const b=G.ball,spT=p.locked?G.spType:null;const offs=spT==='throw'||spT==='corner'||spT==='gk'?null:offsideSet(p);G.ball.sv=0;G.ball.ind=spT==='ifree'?p:null;G.spType=null;if((spT==='free'||spT==='ifree')&&vx*p.team.dir>0){const gd=Math.abs((p.team.dir>0?PW:0)-b.x);for(const t of G.teams)for(const q of t.pl)if(q.wall&&gd<36){const r=rnd();if(r<.72){q.wjP=G.time+.06+rnd()*.14;q.jmp=q.wjP}else q.wjP=0}}for(const t of G.teams)for(const q of t.pl)q.wall=null;if(spT){b.x=clamp(b.x,.15,PW-.15);b.y=clamp(b.y,.15,PH-.15)}Object.assign(b,{owner:null,vx,vy,vz:vz||0,z:vz?.1:0,kicker:p,kt:G.time,lastTeam:p.team,touch:p,target:null,shot:false,dtO:null});b.offs=offs;p.ka=.32;if(!p.wuF)p.anim={n:p.role==='GK'&&p.hand?(vz>2?'gkdrop':'gkthrow'):spT==='throw'?'throwIn':p.role==='GK'&&Math.hypot(vx,vy)>17?'gkkick':'pass',t:G.time};p.locked=false;p.hold=0;{const sv=clamp(Math.hypot(vx,vy)/25,.3,1);if(HM.ok&&HM.kc&&p.m3&&p.m3.hm){if(G.kq)KST.over++;const kf=G.kfo&&G.kfo.p===p?G.kfo.f:kickFoot(p);G.kq={p,t0:G.time,cap:0,rel:null,sv,f:kf,weak:kf!==pFoot(p)};KST.q++}else{G.kq=null;sfxKick(sv)}}G.kfo=null;
  const o=other(p.team);if(o.human)switchCtrl(o,false)}
function segD(o,a,b){const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy||1,t=clamp(((o.x-a.x)*dx+(o.y-a.y)*dy)/l,0,1);return Math.hypot(a.x+dx*t-o.x,a.y+dy*t-o.y)}
function pickPass(p,dx,dy,human,free){if(free){dx=p.team.dir;dy=0}
  let best=null,bs=-1e9;const opp=other(p.team),AS=human?(cfg.assist??1):0,offL=AS?offsideSet(p):[];
  const fromGK=G.time-(p.team.gkRelT||-99)<6&&p.role!=='GK';
  for(const m of p.team.pl){if(m===p||(fromGK&&!human&&(m.role==='GK'||(m.x-p.x)*p.team.dir<-2)))continue;
    const ox=m.x-p.x,oy=m.y-p.y,d=Math.hypot(ox,oy);if(d<3||d>55)continue;
    const ang=Math.acos(clamp((ox*dx+oy*dy)/d,-1,1));if(human&&!free&&ang>1.1+.25*(cfg.assist??1))continue;
    let open=8,blk=0;for(const o of opp.pl){open=Math.min(open,dist(o,m));if(segD(o,p,m)<1.5)blk++}
    if(d>26)blk*=.3;
    const prog=(m.x-p.x)*p.team.dir;
    const tight=open<1.8?2.2:0,gkP=m.role==='GK'?(free?8:human&&ang>.35?6:3):0;const s=free?-ang*.45-d*.012+Math.min(open,6)*.34-blk*1.6+prog*.06-(d>38?1.2:0)-gkP-tight-(offL.includes(m)?3:0):human?(AS?-ang*1.5-d*.012+Math.min(open,6)*.32-blk*1.5+prog*.045-(d>38?1.2:0)-gkP-tight-(offL.includes(m)?3:0):-ang*3-d*.02+open*.08-blk*.5-(m.role==='GK'&&ang>.35?3:0)):-ang*.5+prog*.08+open*.25-blk*1.6-Math.abs(d-18)*.03-(d>26?.9:0)-gkP-tight;
    if(s>bs){bs=s;best=m}}
  return best?{m:best,s:bs}:null;
}
/* passe en profondeur proposée : coéquipier en position de hors-jeu évitée, près de la ligne adverse, avec de l'espace devant lui */
function thruCand(c){const tm=c.team,opp=other(tm),dir=tm.dir,gx=dir>0?PW:0,offL=offsideSet(c),line=tm.line||60;let best=null,bs=-1e9;
  for(const m of tm.pl){if(m===c||m.role==='GK'||m.off||offL.includes(m))continue;const d=dist(c,m),prog=(m.x-c.x)*dir,mA=dir>0?m.x:PW-m.x;if(d<8||d>40||prog<4||mA<40||mA>92||line-mA>9)continue;
    let sp=12;for(const o of opp.pl){if(o.role==='GK')continue;const ah=(o.x-m.x)*dir;if(ah>-1&&Math.abs(o.y-m.y)<7)sp=Math.min(sp,Math.max(0,ah))}if(sp<5)continue;
    const L=Math.min(7,Math.abs(gx-m.x)-3);if(L<2)continue;const ax=gx-m.x,ay=(34-m.y)*.35,al=Math.hypot(ax,ay)||1,lp={x:m.x+ax/al*L,y:m.y+ay/al*L};
    let blk=0;for(const o of opp.pl)if(o.role!=='GK'&&segD(o,c,lp)<1.6)blk++;if(blk>1)continue;
    const sc=sp*1.2+prog*.15-blk*4-Math.abs(d-22)*.1+(m.role==='FW'?3:0);if(sc>bs){bs=sc;best={m,lp}}}return best}
function passType(p,m){const tm=p.team,opp=other(tm),dir=tm.dir,d=dist(p,m);let blk=0;for(const o of opp.pl)if(o.role!=='GK'&&segD(o,p,m)<1.4&&dist(o,p)>1.2)blk++;
  const mA=dir>0?m.x:PW-m.x,line=tm.line||60,prog=(m.x-p.x)*dir;let space=true;for(const o of opp.pl){if(o.role==='GK')continue;const ah=(o.x-m.x)*dir;if(ah>-.5&&ah<9&&Math.abs(o.y-m.y)<6){space=false;break}}
  if(prog>4&&mA>38&&mA<90&&line-mA<6&&space&&m.role!=='GK'&&!offsideSet(p).includes(m))return blk&&d>14?'lobt':'through';
  const lat=Math.abs(m.y-p.y)>Math.abs(m.x-p.x)*1.6&&d>20;
  if(blk&&d>10||d>30||lat&&d>26)return 'lob';
  return lat?'lat':'ground'}
const PTN={through:'Passe en profondeur',lobt:'Ballon par-dessus',lob:'Passe lobée',lat:'Transversale'};
/* passe dosée : appui court = passe assistée habituelle ; appui long = la jauge fixe la longueur et la force */
function powPass(c,dx,dy,pw,tap,free,spr,AS){const tm=c.team;
  if(tap&&spr&&tm.thru&&tm.thru.m!==c){passTo(c,tm.thru.m,'through');tm.thru=null;return}
  if(tap){let r=pickPass(c,dx,dy,true,free);if(r){passTo(c,r.m,spr?'through':AS?passType(c,r.m):'ground')}else kick(c,dx*15,dy*15,0);return}
  const dT=7+pw*36,dm=Math.hypot(dx,dy)||1;dx/=dm;dy/=dm;let best=null,bs=1e9;
  for(const q of tm.pl){if(q===c||q.off||q.role==='GK'&&pw>.3)continue;const vx=q.x-c.x,vy=q.y-c.y,d=Math.hypot(vx,vy)||1,a=Math.acos(clamp((vx*dx+vy*dy)/d,-1,1));if(a>.95)continue;
    const opp=other(tm).pl;let blk=0;for(const o of opp){const sd=segD(o,c,q);if(sd<1.4)blk+=1.4-sd}const sc=Math.abs(d-dT)*1.1+a*14+blk*6;if(sc<bs){bs=sc;best=q}}
  if(!best){kick(c,dx*(9+pw*16),dy*(9+pw*16),pw>.8?4:0);G.skTxt={p:c,txt:'Ballon dans l\'espace',t:G.time};return}
  const d=dist(c,best),k=clamp(.9+(pw-(d-7)/36)*.45,.82,1.22);G.pwK=k;try{passTo(c,best,spr?'through':pw>.8&&d>28?'lobt':'ground')}finally{G.pwK=null}
  G.skTxt={p:c,txt:pw<.33?'Passe courte':pw<.7?'Passe appuyée':'Passe longue',t:G.time}}
function pwBar(ctx,x,y,c){const w=84;ctx.fillStyle='#000000b0';ctx.fillRect(x-w/2-2,y-2,w+4,10);const cl=c<.33?'#7ee0ff':c<.7?'#3aa0ff':'#7a5cff';ctx.fillStyle=cl;ctx.fillRect(x-w/2,y,w*c,6);ctx.fillStyle='#ffffffcc';for(const t of [.33,.7])ctx.fillRect(x-w/2+w*t-1,y-2,2,10);ctx.font='bold 11px system-ui,sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#000a';const L=c<.33?'Passe courte':c<.7?'Passe appuyée':'Passe longue';ctx.strokeText(L,x,y-5);ctx.fillStyle=cl;ctx.fillText(L,x,y-5)}
function passTo(p,m,type){
  // gardien ballon en main : il arme d'abord son geste (lancer ou dégagement), le ballon part au bon moment du mouvement
  if(p.role==='GK'&&p.hand&&G.ball.owner===p&&!p.wuF&&HM.ok&&p.m3&&p.m3.hm&&G.phase==='play'){if(p.wu)return;const dr=type==='lob'||type==='lobt'||type==='through';p.wu={m,type,t:G.time+(dr?.5:.42)};p.anim={n:dr?'gkdropW':'gkthrowW',t:G.time};return}
  const b=G.ball,tm=p.team;let D=dist(p,m);const T0=D/16;if(PTN[type]&&(tm.human||rnd()<.5))G.skTxt={p,txt:PTN[type],t:G.time};if(type==='lat')type='ground';
  let tx=m.x+m.vx*T0*.7,ty=m.y+m.vy*T0*.7;if(type==='through'||type==='lobt'){const gx=tm.dir>0?PW:0,ax=gx-m.x,ay=(34-m.y)*.35,al=Math.hypot(ax,ay)||1,L=Math.min(7,Math.abs(gx-m.x)-3);if(L>1){tx=m.x+ax/al*L;ty=m.y+ay/al*L}}
  let dx=tx-b.x,dy=ty-b.y;D=Math.hypot(dx,dy)||1;dx/=D;dy/=D;
  let err=(.02+(95-tm.T.s[1])*.003)*(rnd()*2-1);if(!tm.human)err*=[1.5,1,.8][G.diff];else err*=[1,.6,.3][cfg.assist??1];
  const c=Math.cos(err),s=Math.sin(err),ex=dx*c-dy*s,ey=dx*s+dy*c;
  if(p.locked&&G.spType==='throw'){const Dt=Math.min(D,p.team.human?24:19),vz=clamp(1.6+Dt*.13,1.8,4.6),zt=Dt<11?.12+rnd()*.3:Math.min(.95,.3+Dt*.025+rnd()*.15),T=(vz+Math.sqrt(vz*vz+19.6*(2.05-zt)))/9.8,v=Dt/(T*.96);kick(p,ex*v,ey*v,vz,0);b.z=2.05;b.target=m;b.thrw=G.time;tm.st.pa++;try{comNarr(p,m,type)}catch(e){}if(tm.human&&m.role!=='GK')tm.ctrl=m;return}
  const lob=type==='lob'||type==='lobt'||(!type&&D>26);
  if(lob){const vz=clamp(D*.27,4,11),T=2*vz/9.8,v=D*.72/(T*(1-.1*T));kick(p,ex*v,ey*v,vz,(rnd()-.5)*.2)}
  else{const v=Math.min(26,((type==='through'?6:4.5)+KF*D*1.08)*(G.pwK||1));kick(p,ex*v,ey*v,0)}
  if(lob&&p.m3)p.ka=.32;
  {const ax=tm.dir>0?p.x:PW-p.x,prog=(m.x-p.x)*tm.dir;if(!lob&&p.role!=='GK'&&!p.locked&&D<22&&prog>-4&&ax>30&&ax<88&&rnd()<.55){const sd=Math.sign(p.y-m.y)||(m.y<34?1:-1),ry=clamp(m.y+sd*(4+rnd()*4),5,63);p.wgo={t:G.time+3,x:clamp(m.x+tm.dir*(7+rnd()*6),2,PW-2),y:ry};m.retP={p,t:G.time+3.4}}}
  b.target=m;tm.st.pa++;try{comNarr(p,m,type)}catch(e){}if(tm.human&&m.role!=='GK')tm.ctrl=m;
}
const SHK={place:'Frappe placée',power:'Frappe puissante',low:'Ras de terre',chip:'Piqué',long:'Frappe de loin',head:'Tête',volley:'Reprise de volée',rebound:'Reprise',one:'Face à face',free:'Coup franc',pen:'Penalty'};
const HBL=['Ras du sol','Mi-hauteur','Lucarne','Trop appuyé'];
function chBar(ctx,x,y,c,lb){const w=84;ctx.fillStyle='#000000b0';ctx.fillRect(x-w/2-2,y-2,w+4,10);const cl=c<.3?'#7ee081':c<.6?'#ffd23f':c<.88?'#ff9b3a':'#ff4b3a';ctx.fillStyle=cl;ctx.fillRect(x-w/2,y,w*c,6);ctx.fillStyle='#ffffffcc';for(const t of [.3,.6,.88])ctx.fillRect(x-w/2+w*t-1,y-2,2,10);ctx.font='bold 11px system-ui,sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#000a';if(!lb)return;const L=HBL[c<.3?0:c<.6?1:c<.88?2:3];ctx.strokeText(L,x,y-5);ctx.fillStyle=cl;ctx.fillText(L,x,y-5)}
const MS=p=>p.ms||(p.ms={g:0,a:0,sh:0,pa:0,tk:0});
/* coup franc direct du joueur : visée (côté du but), effet et puissance ; la même formule sert à la frappe et à l'aperçu de trajectoire */
function fkPw(ch,m,P,A){const pw=18+ch*12+P,H=.35+ch*2.1+Math.max(0,ch-.86)*7,t=m/pw*1.08;return{pw,vz:(H+4.9*t*t)/t,spin:A.c*.8,H}}
function fkSim(p,ch){const A=G.fkA,b=G.ball,tm=p.team,gx=tm.dir>0?PW:0,ty=34+A.y;let dx=gx-b.x,dy=ty-b.y;const m=Math.hypot(dx,dy);dx/=m;dy/=m;
  const att=p.me&&cfg.pc?40+cfg.pc.ovr*.6:tm.T.s[0],F=fkPw(ch,m,(att-75)*.12,A),t0=m/F.pw,er=-(.5*.24*F.spin*F.pw*t0*t0)/m,c=Math.cos(er),s=Math.sin(er);
  const q={x:b.x,y:b.y,z:.1,vx:(dx*c-dy*s)*F.pw,vy:(dx*s+dy*c)*F.pw,vz:F.vz,spin:F.spin},pts=[];let bn=0;
  for(let i=0;i<200;i++){const pz=q.z;ballStep(q,1/60);if(i%3===0)pts.push([q.x,q.y,q.z]);if((q.x-gx)*tm.dir>=0){pts.push([q.x,q.y,q.z]);break}if(pz>0&&q.z===0&&++bn>1)break}
  return{pts,F,ty,gx}}
function fkHud(){const A=G.fkA,c=A&&A.tm.ctrl,b=G.ball;if(!A||!R3.ok||!c||b.owner!==c||!c.locked||G.phase!=='play')return;
  const ch=c.charge>0?c.charge:.55,S=fkSim(c,ch);ctx.save();ctx.setTransform(DPR,0,0,DPR,0,0);
  const col=c.charge>.86?'#ff4b3a':c.charge>0?'#ffd23f':'#ffffffb0';ctx.fillStyle=col;ctx.shadowColor='#000c';ctx.shadowBlur=3;
  S.pts.forEach((p,i)=>{const[x,y,ok]=R3.proj(p[0],p[1],p[2]+.11);if(!ok)return;ctx.globalAlpha=Math.max(.25,1-i/S.pts.length*.7);ctx.beginPath();ctx.arc(x,y,c.charge>0?3.2:2.4,0,7);ctx.fill()});
  ctx.globalAlpha=1;{const[x,y,ok]=R3.proj(S.gx,S.ty,Math.min(2.3,S.F.H));if(ok){ctx.strokeStyle='#ffd23f';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(x,y,9,0,7);ctx.moveTo(x-14,y);ctx.lineTo(x+14,y);ctx.moveTo(x,y-14);ctx.lineTo(x,y+14);ctx.stroke()}}
  const w=Math.min(260,CW*.5),x0=CW/2-w/2,y0=CH-(TOUCH?62:58);ctx.shadowBlur=0;ctx.fillStyle='#000000b8';ctx.fillRect(x0-10,y0-18,w+20,64);
  ctx.font='800 13px "Saira Condensed",Impact,sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle='#ffd23f';ctx.fillText('COUP FRANC · PUISSANCE',x0,y0-8);
  ctx.textAlign='right';ctx.fillStyle='#fff';ctx.fillText(c.charge>0?(c.charge<.3?'Rasant':c.charge<.6?'Enroulé':c.charge<.86?'Lucarne':'Trop fort'):'Maintiens Tir',x0+w,y0-8);
  const g=ctx.createLinearGradient(x0,0,x0+w,0);g.addColorStop(0,'#7ee081');g.addColorStop(.6,'#ffd23f');g.addColorStop(.86,'#ff9b3a');g.addColorStop(.87,'#ff4b3a');ctx.fillStyle='#ffffff22';ctx.fillRect(x0,y0,w,9);ctx.fillStyle=g;ctx.fillRect(x0,y0,w*(c.charge||0),9);
  ctx.fillStyle='#fff';ctx.fillRect(x0+w*.86-1,y0-2,2,13);
  ctx.textAlign='left';ctx.fillStyle='#cfe';ctx.font='700 11px Barlow,sans-serif';ctx.fillText('EFFET',x0,y0+24);const ex=x0+48,ew=w-48;ctx.fillStyle='#ffffff22';ctx.fillRect(ex,y0+21,ew,6);ctx.fillStyle='#3ad0ff';ctx.fillRect(ex+ew/2+Math.min(0,A.c)*ew/2,y0+21,Math.abs(A.c)*ew/2,6);ctx.fillStyle='#fff';ctx.fillRect(ex+ew/2-1,y0+18,2,12);
  ctx.textAlign='center';ctx.fillStyle='#ffffffe0';ctx.font='600 11px Barlow,sans-serif';ctx.fillText(TOUCH?'Joystick : viser (haut/bas), effet (gauche/droite) · Tir maintenu : puissance':'Haut/bas : viser · gauche/droite : effet · Tir maintenu : puissance · Passe : jouer court (Changer : autre receveur)',CW/2,y0+37);
  ctx.restore()}
function shoot(p,ch,ty,manual){
  const tm=p.team,gx=tm.dir>0?PW:0,b=G.ball,opp=other(tm),gk=opp.gk;
  const isPen=G.pen&&G.pen.team===tm,isFree=p.locked&&G.spType==='free';
  const ft=p.ftIn&&G.time-p.ftIn.t<.3?p.ftIn:null;p.ftIn=null;
  const m0=Math.hypot(gx-b.x,34-b.y),gkOut=Math.abs(gx-gk.x),press=Math.min(...opp.pl.filter(q=>q!==gk&&!q.off).map(q=>dist(q,p)),99);
  const blockers=opp.pl.filter(q=>q!==gk&&segD(q,p,{x:gx,y:34})<1.6&&Math.abs(q.x-gx)<Math.abs(p.x-gx)).length;
  const reb=G.lastSave!=null&&G.time-G.lastSave<1.8;const auto=!tm.human||!manual;
  let k;
  if(isPen)k='pen';else if(isFree)k='free';
  else if(ft&&ft.bz>1.05)k='head';else if(ft&&ft.bz>.4)k='volley';
  else if(reb&&m0<13)k='rebound';
  else if(m0>24)k='long';
  else if(gkOut>5.5&&m0<24&&m0>8&&press>2.5&&(tm.human?ch<.32:rnd()<.6))k='chip';
  else if(!blockers&&m0<19&&press>2.5)k='one';
  else if(!tm.human){const r=rnd();k=m0<21?(r<.36?'place':r<.62?'low':'power'):(r<.55?'power':'low')}
  else if(ch>.8)k='power';
  else if(ch<.55&&m0<21)k='place';
  else k=rnd()<.5?'low':'power';
  // cible : côté opposé au gardien, parfois premier poteau
  const side=gk.y>34.3?-1:gk.y<33.7?1:(rnd()<.5?-1:1),near=rnd()<.25&&k!=='chip';
  if(auto&&!isPen&&!isFree&&k==='low'){const r=rnd();ty=r<.45?34+side*(2.4+rnd()*.9):r<.7?34-side*(2.2+rnd()*1):r<.9?gk.y+(rnd()<.5?-1:1)*(1+rnd()*.7):gk.y+(rnd()-.5)*.3}
  else if(auto&&!isPen&&!isFree){const off={place:2.6+rnd()*.7,low:2.4+rnd()*.9,one:2.3+rnd()*.9,power:1.2+rnd()*2.1,long:1.5+rnd()*1.8,head:1.6+rnd()*1.7,volley:.8+rnd()*2.5,rebound:1.8+rnd()*1.5,chip:rnd()*1.4}[k];ty=34+(near?-side:side)*off}
  const FKA=isFree&&tm.human&&G.fkA&&G.fkA.tm===tm?G.fkA:null;if(FKA)ty=34+FKA.y;
  let dx=gx-b.x,dy=ty-b.y;const m=Math.hypot(dx,dy);dx/=m;dy/=m;
  const att=p.me&&cfg.pc?40+cfg.pc.ovr*.6:tm.T.s[0],P=(att-75)*.12;MS(p).sh++;
  let pw,vz,spin=0,ek;
  switch(k){
    case 'place':pw=17+ch*6+P;vz=1+rnd()*1.6;spin=(.32+rnd()*.3)*(ty>34?-1:1)*tm.dir;ek=.75;break;
    case 'power':pw=27+ch*5+P;vz=1.6+rnd()*3.4+Math.max(0,ch-.9)*10;spin=(rnd()-.5)*.12;ek=1.25;break;
    case 'low':pw=20+ch*5+P;vz=.1+rnd()*.3;spin=rnd()<.35?(.25+rnd()*.25)*(ty>34?-1:1)*tm.dir:(rnd()-.5)*.1;ek=.85;break;
    case 'chip':pw=8.5+m*.32;vz=5.2+m*.17;ek=.9;break;
    case 'long':pw=27+ch*4+P;vz=3+rnd()*2.6;spin=(.2+rnd()*.35)*(ty>34?-1:1)*tm.dir;ek=1.45;break;
    case 'head':pw=12+rnd()*5+P*.5;vz=-1.5+rnd()*2.2;ek=1.15;break;
    case 'volley':pw=23+rnd()*7+P;vz=.4+rnd()*2.6;spin=(rnd()-.5)*.2;ek=1.6;break;
    case 'rebound':pw=17+rnd()*6;vz=.2+rnd()*1.2;ek=.7;break;
    case 'one':pw=18+rnd()*4+P;vz=.3+rnd()*.9;spin=(.15+rnd()*.2)*(ty>34?-1:1)*tm.dir;ek=.8;break;
    case 'pen':pw=13+ch*17+P;vz=1+Math.max(0,ch-.72)*26;ek=.8;break;
    default:pw=13+ch*17+P;vz=1+Math.max(0,ch-.72)*26+3.2;spin=(.45+rnd()*.2)*(ty>34?-1:1)*tm.dir;ek=1}
  let FKV=null;if(FKA){FKV=fkPw(ch,m,P,FKA);pw=FKV.pw;vz=FKV.vz;spin=FKV.spin;ek=.8}
  let hbl=null;if(tm.human&&!isPen&&!isFree&&/^(place|power|low|long)$/.test(k)){const bi=ch<.3?0:ch<.6?1:ch<.88?2:3;hbl=HBL[bi];
    if(bi===0){k='low';pw=19+ch*14+P;vz=.1}else{if(k!=='long')k=bi===1&&m0<21?'place':'power';pw=[0,22+ch*8,25+ch*6,29+ch*4][bi]+P;const H=Math.max(.3,[0,1.05,1.95,2.55+(ch-.88)*10][bi]+(rnd()-.5)*(bi===3?.6:.5)),t=m/pw*1.08;vz=(H+4.9*t*t)/t}}
  const asf=tm.human?[1,.65,.4][cfg.assist??1]:1;
  const body=Math.acos(clamp(p.fx*dx+p.fy*dy,-1,1));
  const sft=shotFoot(p,spin,k),wk=sft.f!==pFoot(p);spin=sft.spin;G.kfo={p,f:sft.f};if(wk)pw*=.95;if(FKV){spin=FKV.spin;pw=FKV.pw}
  let err=(wk?1.3:1)*(.045+(95-att)*.0035+Math.max(0,m-11)*.003)*ek*(press<1.4?1.45:press<2.5?1.15:1)*(body>1.1?1.35:1)+(tm.human?Math.max(0,ch-.85)*.25*asf:0);
  err*=rnd()*2-1;if(!tm.human)err*=[1.4,1,.8][G.diff];else err*=asf;if(FKV)err*=.6;
  {const t0=m/pw,disp=.5*.24*spin*pw*t0*t0;err-=disp/m}
  const c=Math.cos(err),s=Math.sin(err),vx=(dx*c-dy*s)*pw,vy=(dx*s+dy*c)*pw;
  kick(p,vx,vy,vz,spin);
  if(k==='head'||k==='volley'){b.z=Math.min(ft.bz,2.3);if(k==='head')p.anim={n:'head',t:G.time};else p.anim={n:b.z>1.2?'scissor':'strike',t:G.time}}else p.anim={n:k==='pen'?'pen':'strike',t:G.time};
  if(k==='low'||k==='rebound'||k==='one')b.z=Math.min(b.z,.05);
  G.lastShotK=k;G.shotK={k,t:G.time};if(k!=='pen'&&k!=='free'&&(tm.human||rnd()<.5))G.skTxt={p,txt:SHK[k]+(hbl?' · '+hbl:''),t:G.time};
  if(isPen){const ok=rnd()<.33+(opp.T.s[4]-75)*.012;G.pen={team:tm};const PS=opp.human&&G.penSel&&G.penSel.tm===opp?G.penSel:null;G.penDive={y:PS?(PS.y?clamp(34+PS.y*2.7,GY0+.6,GY1-.6):34):ok?clamp(ty,GY0+.6,GY1-.6):pick([GY0+.9,34,GY1-.9])};G.penSel=null}
  b.shot=true;tm.st.sh++;G.lastShot=G.time;G.ex=Math.max(G.ex,.6);flashes(12);com('shot',{tm,p});
  const t=(gx-b.x)/vx;if(t>0){const yc=b.y+vy*t,z=b.z+vz*t-4.9*t*t;if(yc>GY0&&yc<GY1&&z<2.44)tm.st.on++}
}
function predict(t){const b=G.ball,k=b.z>.05?.2:KF,f=(1-Math.exp(-k*t))/k;return{x:b.x+b.vx*f,y:b.y+b.vy*f}}
function intercept(p){const sp=maxSpd(p)*1.15;const b=G.ball;for(let t=.05;t<2.5;t+=.1){const q=predict(t);if(b.z+b.vz*t-4.9*t*t>(b.thrw&&b.kt===b.thrw&&G.time-b.kt<2.5?.5:1.3))continue;if(Math.hypot(q.x-p.x,q.y-p.y)<=sp*t+.6)return q}return predict(2.5)}
function tackle(p,c,human){
  if(G.koPass||p.cool>0||p.stun>0||c.locked||c.role==='GK')return;p.cool=human?.6:[1.6,1.2,.9][G.diff]*(p.team.human?1.4:1);
  const d=dist(p,c),ez=human&&!c.team.human?[.6,.25,0][G.diff]:0;if(d>(human?2+ez:1.95)){if(human)p.stun=.25;return}p.anim={n:'tackle',t:G.time};
  let ch=.42+(p.team.T.s[2]-c.team.T.s[1])*.02+(human?.04+.04*(cfg.assist??1):0)-(c.skill?.25:0);
  if(!p.team.human)ch+=[-.15,0,.08][G.diff];if(!c.team.human)ch+=[.1,0,-.06][G.diff];if(human&&!c.team.human)ch+=[.18,.06,0][G.diff];
  if((c.fx*(p.x-c.x)+c.fy*(p.y-c.y))/(d||1)<-.3)ch-=.15;
  {const b0=G.ball,lo=Math.hypot(b0.x-c.x,b0.y-c.y)>(b0.dtO===c?1.25:.85);if(lo)ch+=.15;if(d>1.6)ch-=.08}
  if(rnd()<clamp(ch,.15,.85)){const b=G.ball,ax=(c.x-p.x)/(d||1),ay=(c.y-p.y)/(d||1),r=rnd(),sd=rnd()<.5?-1:1;let vx,vy,vz=0,tx,st=.35;
    const rR=p.team.human?.7:.55;if(r<rR+ez*.3){vx=p.fx*1.6+p.vx*.55;vy=p.fy*1.6+p.vy*.55;b.x=p.x+p.fx*.55;b.y=p.y+p.fy*.55;tx='Ballon récupéré'}
    else if(r<.9){const s2=2+rnd()*1.6;vx=-ay*sd*s2+ax*1.2+c.vx*.3;vy=ax*sd*s2+ay*1.2+c.vy*.3;tx='Ballon poussé';st=.45}
    else{vx=(rnd()-.5)*5+(ax+c.vx*.1)*2;vy=(rnd()-.5)*5+(ay+c.vy*.1)*2;vz=1.6+rnd()*2.4;tx='Contré, ballon en l\'air';st=.55}
    Object.assign(b,{owner:null,vx,vy,vz,z:vz?.15:0,kicker:c,kt:G.time,lastTeam:p.team,touch:p,target:null});
    b.offs=null;c.stun=st;c.charge=0;if(tx==='Ballon récupéré'){possess(p);p.anim={n:'tackle',t:G.time}}if(r>=rR||rnd()<.35)c.anim={n:'stumble',t:G.time};G.skTxt={p,txt:tx,t:G.time};sfxKick(.5);if(G.ref&&!G.ref.q){const R=G.ref,bk=(c.fx*(p.x-c.x)+c.fy*(p.y-c.y))/(d||1)<-.3;if(R.role==='main'&&rnd()<.3){if(refInc(p,c,{type:'stand',ball:true,behind:bk}))return}else if(R.role==='var'&&inBox(p.team,c.x,c.y)){if(rnd()<.3){R.fake=1;try{foul(p,c,0)}finally{R.fake=0}return}if(rnd()<.45)R.miss.push({type:'nopen',t:G.time,tm:c.team,f:p,v:c})}}const bh=(c.fx*(p.x-c.x)+c.fy*(p.y-c.y))/(d||1)<-.3;if(bh&&rnd()<.08){foul(p,c,1);return}if(rnd()<.35)com('tackle',{tm:p.team,p})}
  else{p.stun=human&&!c.team.human?[.25,.4,.5][G.diff]:.5;const bh=(c.fx*(p.x-c.x)+c.fy*(p.y-c.y))/(d||1)<-.3;if(d<1.4&&rnd()<(bh?.25:.03))foul(p,c,bh?1:0)}
}
// contact : en facile/normal, coller le porteur adverse (IA) suffit parfois à lui prendre le ballon
function autoSteal(dt){const b=G.ball,c=b.owner;if(!c||c.team.human||c.role==='GK'||c.locked||G.koPass||G.phase!=='play')return;const rate=[1.1,.45,0][G.diff];if(!rate)return;
  for(const[tm]of G.ctl){const p=tm.ctrl;if(!p||p.team===c.team||p.stun>0||p.slide>0||p.cool>0)continue;const d=dist(p,b);if(d>1.05)continue;const fa=(p.fx*(b.x-p.x)+p.fy*(b.y-p.y))/(d||1);if(fa<.2)continue;
    if(rnd()<rate*dt*(c.skill?.3:1)){possess(p);p.anim={n:'tackle',t:G.time};c.stun=.4;c.anim={n:'stumble',t:G.time};p.cool=.5;G.skTxt={p,txt:'Ballon chipé',t:G.time};sfxKick(.4);return}}}
function sprM(p,k){return 1+(k-1)*Math.min(1,.4+p.sta*2)*(p.inj?.35:1)}
function steer(p,tx,ty,f){const dx=tx-p.x,dy=ty-p.y,d=Math.hypot(dx,dy);p.spr=f>1&&p.sta>.04;const ms=maxSpd(p)*(p.spr?sprM(p,1.3):Math.min(f,1)),s=d<.25?0:Math.min(ms,d*2.5);p.dvx=d?dx/d*s:0;p.dvy=d?dy/d*s:0}
function separate(p){for(const q of p.team.pl){if(q===p)continue;const dx=p.x-q.x,dy=p.y-q.y,d=Math.hypot(dx,dy);if(d<2&&d>.01){p.dvx+=dx/d*(2-d)*1.5;p.dvy+=dy/d*(2-d)*1.5}}}
const TACN={def:'Défensive',eq:'Équilibrée',off:'Offensive'};
function tacLbl(){const b=$('#tacBtn');if(b&&G)b.innerHTML=({def:'🛡<span class="lb"> Déf.</span>',eq:'⚖<span class="lb"> Équil.</span>',off:'⚔<span class="lb"> Off.</span>'})[G.A.tac||'eq']}
function cycleTac(tm){const o=['def','eq','off'];tm.tac=o[(o.indexOf(tm.tac||'eq')+1)%3];if(tm===G.A){cfg.tac=tm.tac}else cfg.tac2=tm.tac;try{save()}catch(e){}tacLbl();banner('Stratégie '+TACN[tm.tac],tm.T.n,1.3)}
function aiTac(tm){if(tm.human)return;const df=tm.score-other(tm).score,late=G.half===2&&G.t>G.dur*.72;tm.tac=df<0&&(late||df<-1)?'off':df>0&&late?'def':'eq'}
function homePos(p){
  const tm=p.team,b=G.ball,d=tm.dir,bA=d>0?b.x:PW-b.x,own=b.owner,poss=own?own.team===tm:b.lastTeam===tm,tc=tm.tac||'eq',push={off:5,eq:0,def:-6}[tc];
  let tx,ty;
  if(G.spOn&&G.spOn.type==='corner'&&p.role!=='GK'){const S=G.spOn,sd=S.y<34?-1:1,att=S.tm===tm,w=Math.sin(G.time*1.3+p.i*2.3)*.7;
    const L=tm.pl.filter(q=>q.role!=='GK'&&q!==S.tk&&!q.off).sort((a,c)=>({FW:0,MF:1,DF:2}[a.role]-{FW:0,MF:1,DF:2}[c.role])||(a.i-c.i)),k=L.indexOf(p);
    const SL=att?[[99,-4],[98,3],[94.5,0],[95,6.5],[93,-7],[88,1],[85,-13]]:[[5.5,-3],[5.5,3],[6.5,-7],[6.5,8],[10,0],[11,-5],[11,5],[16,-9],[17,3]];
    let ax,oy;if(k>=0&&k<SL.length){[ax,oy]=SL[k];ax+=w;oy+=w*1.4}else{ax=att?54:36;oy=(p.by-34)*.5}
    return[d>0?ax:PW-ax,clamp(34-oy*sd,3,65)]}
  if(poss){tx=p.bx+(bA-52.5)*.55+9+push*.6;ty=p.by+(b.y-34)*.32;if(tc==='off'&&p.role!=='DF')ty=34+(p.by-34)*1.12+(b.y-34)*.3}
  else{// bloc défensif : compact, coulisse côté ballon, ligne selon la stratégie
    const cmp={off:.92,eq:.86,def:.76}[tc],ln=clamp(Math.min(bA-4,{off:42,eq:37,def:29}[tc]+(bA-52.5)*.45),9,52);
    tx=p.bx+(bA-52.5)*.55-3+push;ty=34+(p.by-34)*cmp+(b.y-34)*.42;
    if(p.role==='DF')tx=ln+(p.bx-18.5)*.3;
    else if(p.role==='MF')tx=clamp(tx,ln+6,ln+{off:20,eq:16,def:12}[tc]);
    else if(p.role==='FW')tx=clamp(tx,ln+12,ln+{off:38,eq:30,def:22}[tc]);
  }
  if(poss&&own&&own.team===tm&&bA>60&&p.role!=='DF'){// soutien offensif : présence dans la surface et en appui
    const sd=b.y<34?-1:1,ln=Math.max(tm.line||70,bA)+(p.misT>G.time?1.6:-.6),w=Math.sin(G.time*.9+p.i*2.1);
    if(p.role==='FW'){const fws=tm.pl.filter(q=>q.role==='FW'&&q!==own).sort((a,c)=>(c.y-a.y)*sd),k=fws.indexOf(p),S=[[93,34+sd*4.5],[89,34+w*1.5],[92,34-sd*5.5]][Math.max(0,k)%3];
      return[d>0?Math.min(S[0]+w*.8,ln):PW-Math.min(S[0]+w*.8,ln),clamp(S[1],3,65)]}
    if(p.role==='MF'&&bA>66){const c=Math.abs(p.by-34)<6,S=c?[Math.min(bA-4,83),34+sd*-3+w*2]:(Math.sign(p.by-34)===sd?[bA-7,b.y-sd*8]:[Math.min(bA-2,86),34-sd*9+w*2]);
      const ax2=Math.min(S[0],ln);return[d>0?ax2:PW-ax2,clamp(S[1],3,65)]}}
  if(poss){if(p.role==='DF')tx=Math.max(Math.min(tx,60+push),8);
  if(p.role==='MF')tx=Math.min(tx,Math.max(tm.line,bA)-1);
  if(p.role==='FW'){if(!p.misN||G.time>p.misN){p.misN=G.time+10+rnd()*22;if(rnd()<.4)p.misT=G.time+1.8}const ov=p.misT>G.time?1.6:-.6;tx+=4*Math.sin(G.time*.6+p.i*1.7);ty+=3*Math.cos(G.time*.5+p.i);tx=Math.min(tx,Math.max(tm.line,bA)+ov)}}
  tx=clamp(tx,6,99);ty=clamp(ty,3,65);return[d>0?tx:PW-tx,ty];
}
/* célébration « signature » : chaque joueur a la sienne (tirée de son nom), parfois une autre */
const CELS=['avion','genoux','poing','ciel','salut','chut','oreille','coeur','bras','saut','calme','tourne','pointe'],CELPOSE={salut:1,chut:1,oreille:1,coeur:1,bras:1,calme:1,pointe:1,saut:1};
function celSig(p){if(!p)return pick(CELS);let h=7;for(const c of (p.name||'x'))h=(h*31+c.charCodeAt(0))%9973;const sig=CELS[h%CELS.length];let k=rnd()<.35?sig:pick(CELS);for(let i=0;i<5&&k===G.celLastK;i++)k=pick(CELS);G.celLastK=k;return k}
function celStep(p,tm,dt){const cp=G.celP;if(!cp)return;const since=G.time-G.goalT;
  if(tm===G.cel){if(p.role==='GK'){return}
    if(p===cp){const T=G.celTg,d=Math.hypot(T.x-p.x,T.y-p.y);if(G.celK==='genoux'&&d<7&&!p.cs){p.cs=1}if(p.cs){p.dvx=p.dvy=0;if(CELPOSE[G.celK]){const k=Math.min(1,dt*3);p.fx+=(0-p.fx)*k;p.fy+=(1-p.fy)*k;const n=Math.hypot(p.fx,p.fy)||1;p.fx/=n;p.fy/=n}return}if(d>1.2)steer(p,T.x,T.y,d>6?1.3:.7);else p.cs=2;return}
    if(since<p.celD)return;const a=p.i*1.9,r=1.35+(p.i%3)*.45,tx=cp.x+Math.cos(a)*r,ty=cp.y+Math.sin(a)*r;if(Math.hypot(tx-p.x,ty-p.y)>.6)steer(p,tx,ty,Math.hypot(tx-p.x,ty-p.y)>8?1.25:.8)}
  else{if(since<.8||p.role==='GK')return;const hx=tm.dir>0?Math.min(p.x,48):Math.max(p.x,57);steer(p,hx,p.y,.32)}}
/* relance du gardien : toujours vers un coéquipier (main courte ou dégagement au pied long) */
function gkLongT(p){const tm=p.team,opp=other(tm);let best=null,bs=-1e9;
  for(const m of tm.pl){if(m===p||m.off||m.stun>0)continue;const D=dist(p,m),prog=(m.x-p.x)*tm.dir;if(D<20||D>64||prog<12)continue;
    const op=Math.min(...opp.pl.map(o=>Math.hypot(o.x-m.x,o.y-m.y)),30),sc=Math.min(op,9)*1.3+prog*.06-Math.abs(D-42)*.04+(m.role==='FW'?.8:m.role==='MF'?.5:0)+(Math.abs(m.y-34)>18?.6:0)+rnd()*1.2;
    if(sc>bs){bs=sc;best=m}}return best}
function gkRelease(p,hand){if(p.wu)return;p.team.gkRelT=G.time;const tm=p.team,opp=other(tm);
  if(hand){const s=gkShortT(p,tm.dir,0,32),L=gkLongT(p),u=rnd();
    if(s&&(u<.65||!L)){passTo(p,s,dist(p,s)>20?'lob':undefined);G.skTxt={p,txt:'Relance à la main vers '+(s.name||'un coéquipier'),t:G.time};return}
    if(s&&u<.85){p.hand=false;passTo(p,s,dist(p,s)>30?'lob':'ground');G.skTxt={p,txt:'Relance au pied vers '+(s.name||'un coéquipier'),t:G.time};return}
    if(L){passTo(p,L,'lob');G.skTxt={p,txt:'Dégagement de volée vers '+(L.name||'un coéquipier'),t:G.time};return}}
  const r=pickPass(p,tm.dir,0,false);
  const shortOk=r&&dist(p,r.m)<(hand?34:28)&&r.m.role!=='FW'&&Math.min(...opp.pl.map(o=>dist(o,r.m)))>4;
  const L=gkLongT(p),long=!shortOk||(rnd()<(hand?.3:.45)&&L);
  if(long&&L){passTo(p,L,'lob');G.skTxt={p,txt:(hand?'Dégagement au pied vers ':'Long dégagement vers ')+(L.name||'un coéquipier'),t:G.time};return}
  if(r){passTo(p,r.m,hand&&dist(p,r.m)>20?'lob':undefined);if(hand)G.skTxt={p,txt:'Relance à la main vers '+(r.m.name||'un coéquipier'),t:G.time};return}
  const m=tm.pl.filter(q=>q!==p).sort((a,c)=>dist(p,a)-dist(p,c))[0];if(m)passTo(p,m,'lob')}
/* le gardien ne sort sur un ballon libre que s'il y arrive avant tout adversaire et peut le prendre à la main */
/* relance courte du gardien : coéquipier démarqué dans la direction visée, à portée de main (ou de passe au sol) */
function gkShortT(gk,dx,dy,maxD){const tm=gk.team,opp=other(tm);let best=null,bs=-1e9;for(const m of tm.pl){if(m===gk||m.off)continue;const vx=m.x-gk.x,vy=m.y-gk.y,d=Math.hypot(vx,vy);if(d<6||d>maxD)continue;const al=(vx*dx+vy*dy)/d;if(al<.2)continue;let fr=99;for(const o of opp.pl)fr=Math.min(fr,dist(o,m),segD(o,gk,m)*1.6);if(fr<1.8)continue;const sc=al*12+Math.min(fr,9)*2-Math.abs(d-18)*.25;if(sc>bs){bs=sc;best=m}}return best}
function gkHuman(tm,gk,map,first){if(gk.wu)return;let ix=(any(map.r)?1:0)-(any(map.l)?1:0),iy=(any(map.d)?1:0)-(any(map.u)?1:0);if(map.touch&&TJ.on&&(TJ.x||TJ.y)){ix=TJ.x;iy=TJ.y}if(map.pad!=null&&GP[map.pad]&&(GP[map.pad].x||GP[map.pad].y)){ix=GP[map.pad].x;iy=GP[map.pad].y}
  const im=Math.hypot(ix,iy);if(im){ix/=im;iy/=im;tm.gkAim=[ix,iy]}const A=tm.gkAim||[tm.dir,0],dx=A[0],dy=A[1];
  if(!tm.gkTip||G.time-tm.gkTip>40){tm.gkTip=G.time;G.skTxt={p:gk,txt:gk.hand?'Gardien : Passe = à la main · Geste = passe au pied · Tir ou Lob = dégagement':'Gardien : Passe = relance courte · Tir ou Lob = dégagement long',t:G.time}}
  if(G.time-(tm.hintT||0)>.12){tm.hintT=G.time;const r=pickPass(gk,dx,dy,false);tm.hint=r?r.m:null}
  if(!first||gk.stun>0||(gk.hold||0)<.45)return;
  const short=edge(map.pass),long=edge(map.lob)||edge(map.shoot)||edge(map.thru),foot=edge(map.skill);if(!short&&!long&&!foot)return;tm.gkRelT=G.time;
  if(foot){const r0=gkShortT(gk,dx,dy,36),r=r0?{m:r0}:pickPass(gk,dx,dy,false);gk.hand=false;if(r){passTo(gk,r.m,dist(gk,r.m)>30?'lob':'ground');G.skTxt={p:gk,txt:'Relance au pied vers '+(r.m.name||'un coéquipier'),t:G.time}}else kick(gk,dx*16,dy*16,0);return}
  if(short){const r0=gkShortT(gk,dx,dy,gk.hand?32:30),r=r0?{m:r0}:pickPass(gk,dx,dy,false);if(r){passTo(gk,r.m,gk.hand&&dist(gk,r.m)>20?'lob':undefined);G.skTxt={p:gk,txt:(gk.hand?'Relance à la main vers ':'Relance courte vers ')+(r.m.name||'un coéquipier'),t:G.time}}else kick(gk,dx*15,dy*15,gk.hand?1.5:0);return}
  let best=null,bs=-1e9;for(const m of tm.pl){if(m===gk)continue;const vx=m.x-gk.x,vy=m.y-gk.y,d=Math.hypot(vx,vy);if(d<18)continue;const al=(vx*dx+vy*dy)/d;if(al<.75)continue;let fr=99;for(const o of other(tm).pl)fr=Math.min(fr,dist(o,m));const sc=al*30+Math.min(fr,8)*2+Math.min(d,60)*.15;if(sc>bs){bs=sc;best=m}}
  if(best){passTo(gk,best,'lob');G.skTxt={p:gk,txt:'Dégagement long vers '+(best.name||'un coéquipier'),t:G.time}}else kick(gk,dx*24,dy*24,9)}
function protGK(){const b=G.ball;if(b.owner||b.z>2.4)return false;for(const tm of G.teams){const gk=tm.gk;if(!gk||gk.stun>0||G.time-(gk.claim||-9)>.9)continue;const bA=tm.dir>0?b.x:PW-b.x;if(bA>6.5||Math.abs(b.y-34)>10)continue;
  for(const o of other(tm).pl){if(o.stun>0||dist(o,b)>.95||dist(o,gk)>1.7||!(dist(gk,b)<1.9))continue;G.skTxt={p:gk,txt:'Faute sur le gardien',t:G.time};foul(o,gk,1);return true}}return false}
function gkClaim(p){const tm=p.team,b=G.ball,gx=tm.dir>0?0:PW,opp=other(tm),sg=maxSpd(p)*1.15;let tG=null,q=null;
  for(let t=.05;t<2.4;t+=.08){const z=b.z+b.vz*t-4.9*t*t,pp=predict(t),zz=b.z>.05||b.vz>0?Math.max(0,z):0;if(zz>2.5)continue;if(!inBox(tm,pp.x,pp.y))continue;if(Math.hypot(pp.x-p.x,pp.y-p.y)<=sg*t+.7){tG=t;q=pp;break}}
  if(tG==null)return null;let tO=9;
  for(const o of opp.pl){if(o.stun>0||o.role==='GK')continue;const so=maxSpd(o)*1.1;for(let t=.05;t<tO&&t<2.4;t+=.08){const z=b.z+b.vz*t-4.9*t*t;if(z>2.2)continue;const pp=predict(t);if(Math.hypot(pp.x-o.x,pp.y-o.y)<=so*t+.9){tO=t;break}}}
  const mate=tm.pl.some(m=>m!==p&&dist(m,b)<2.5&&dist(m,b)<dist(p,b));
  if(mate&&tO>1)return null;return tG<tO-.12||(Math.abs(q.x-gx)<5.5&&tG<tO+.05)?q:null}
function gkAI(p,dt){
  const tm=p.team,b=G.ball,gx=tm.dir>0?0:PW,S4=tm.T.s[4];p.faceB=0;
  if(b.owner===p){{const mo=p.m3&&p.m3.one;if(mo&&/^(dive[LR]|gkblock|gkDiveJ|gkLow|gkmiss)$/.test(mo.n)&&G.time<mo.end-.2){p.dvx=p.dvy=0;p.vx*=.7;p.vy*=.7;if(G.time-mo.t0>.9)mo.a.timeScale=Math.max(mo.a.timeScale,1.5);return}}p.hold+=dt;const h=p.hold;
    if(!p.hand){p.dvx=p.dvy=0;if(h>(tm.human&&!G.meP?6:1.1+(p.i%3)*.2))gkRelease(p,false);return}
    if(h<.15)p.gkRel=tm.human&&!G.meP?7:2.6+rnd()*1.4;const up=p.stun>0||h<.85;
    const fx=gx+tm.dir*(10.5+(p.i%3)),fy=clamp(34+(p.y-34)*.45,24,44),d=Math.hypot(fx-p.x,fy-p.y);
    if(up||d<.6){p.dvx*=.5;p.dvy*=.5;if(!up){p.fx+=(tm.dir-p.fx)*.1;p.fy*=.9}}else steer(p,fx,fy,d>3?.34:.22);
    if(h>p.gkRel||(d<.6&&h>(tm.human&&!G.meP?7:2.2)))gkRelease(p,true);
    return}
  const bA=tm.dir>0?b.x:PW-b.x,spd=1+(S4-75)*.012;
  if(G.pen&&G.pen.team!==tm){if(G.penDive&&G.time-G.lastShot>.12)steer(p,gx+(tm.dir>0?.4:-.4),G.penDive.y,2*spd);else{p.dvx=p.dvy=0;p.vx=p.vy=0;p.x=gx+(tm.dir>0?.3:-.3);p.y=34;p.ready=1;{const k=G.ball,dx=k.x-p.x,dy=k.y-p.y,d=Math.hypot(dx,dy)||1;p.fx=dx/d;p.fy=dy/d}}return}
  // au sol après un plongeon : il se relève d'abord (geste accéléré), sans courir pendant qu'il est encore par terre
  {const mo=p.m3&&p.m3.one;if(!(p.dive>0)&&mo&&/^(dive[LR]|gkblock|gkDiveJ|gkLow|gkmiss)$/.test(mo.n)&&G.time<mo.end-.2&&b.owner!==p){p.dvx=p.dvy=0;p.vx*=.7;p.vy*=.7;mo.a.timeScale=Math.max(mo.a.timeScale,1.6);return}}
  if(p.dive>0){p.dive-=dt;const q=1-Math.max(0,p.dive)/p.dvT,v=p.dvV*(q<.14?.55+q/.14*.45:Math.pow(Math.max(0,1-(q-.14)/.7),1.3));p.dvx=0;p.dvy=p.dvs*v;p.vy=p.dvy;p.vx*=.9;p.ready=0;if(p.dive<=0){p.dive=0;p.stun=(p.m3&&p.m3.hm?.85:.55)+rnd()*.25}return}
  p.ready=0;p.faceB=1;
  if(!b.owner&&b.vx*-tm.dir>3){const kk=b.z>.6||b.vz>2.5?.2:KF,rr=(p.x-b.x)*kk/b.vx,t=rr>0&&rr<.97?-Math.log(1-rr)/kk:-1,ff=t>0?(1-Math.exp(-kk*t))/kk:0;if(t>0&&t<1.6){const py=clamp(b.y+b.vy*ff,GY0-1.5,GY1+1.5),dy=py-p.y,za=b.z+b.vz*t-4.9*t*t;
    const rt=clamp(.22-(S4-75)*.006,.1,.28),react=G.time-G.lastShot>rt||!b.shot;
    if(!react){p.dvx=p.dvy=0;p.ready=1;return}
    const va=Math.abs(b.vx)*Math.exp(-kk*t);if(va>6.5&&(va>10||Math.abs(dy)>1.3)&&t<Math.min(.5,.3+Math.abs(dy)*.05)&&Math.abs(dy)>1&&Math.abs(dy)<5.2&&za<2.7){const dur=clamp(Math.max(t/.7,.45+Math.abs(dy)*.05),.5,.9);p.dive=p.dvT=dur;p.dvs=Math.sign(dy);p.dvV=clamp((Math.abs(dy)-.35)/(.413*dur),2.5,8.6)*Math.min(1.08,spd);p.dvh=za>1.55?1:za<.55?0:.5;p.diveT=G.time;
      p.anim={n:'gkblock',t:G.time,left:-p.dvs*p.fx>0};p.vy=p.dvs*p.dvV*.55;p.dvy=p.vy;p.dvx=0;return}
    steer(p,p.x,py,(t<.5?1.6:1.15)*spd);p.ready=1;return}}
  if(!b.owner&&bA<26&&Math.abs(b.y-34)<24){const c=gkClaim(p);if(c){p.faceB=0;p.claim=G.time;steer(p,c.x,c.y,1.25*spd);return}}
  if(b.owner&&b.owner.team!==tm&&bA<14&&Math.abs(b.y-34)<12&&dist(p,b)<9){const o=b.owner,d=dist(p,o);
    const heavy=dist(o,b)>.9,oa=(gx-o.x)*tm.dir;// sortie dans les pieds seulement si l'attaquant est seul et proche ou si sa touche est trop longue
    if(d<1.9&&G.time-(p.smT||-9)>1.4){p.smT=G.time;p.anim={n:'gksmother',t:G.time};if(rnd()<(heavy?.75:.5)+(S4-75)*.015){possess(p);p.hand=true;sfxKick(.3);return}else{p.stun=.45;return}}
    if(d<4.5||heavy){steer(p,heavy?b.x:o.x,heavy?b.y:o.y,(d<4?1.05:1.2)*spd);p.ready=1;return}
    {const gl=Math.hypot(o.x-gx,o.y-34)||1,k=Math.min(gl*.45,5.5),tx=gx+(o.x-gx)/gl*k,ty=34+(o.y-34)/gl*k;steer(p,tx,ty,1.05*spd);p.ready=1;return}}
  let dx=b.x-gx,dy=b.y-34;const m=Math.hypot(dx,dy)||1,thr=b.owner&&b.owner.team!==tm||(!b.owner&&b.lastTeam!==tm);
  let k=bA>60?clamp(6+(bA-60)*.25,6,14):bA>30?clamp(2+(bA-30)*.13,2,6):clamp(1.2+(bA-6)*.035,1,2);if(!thr&&bA>45)k=Math.min(k+4,18);
  const tx=gx+dx/m*k,ty=clamp(34+dy/m*k,k>4?20:GY0-.6,k>4?48:GY1+.6),dd=Math.hypot(tx-p.x,ty-p.y);
  // petits pas chassés quand le danger est proche, course quand il est loin
  if(dd<.25){p.dvx*=.6;p.dvy*=.6}else steer(p,tx,ty,thr&&bA<40?(dd>3?1.2:.72)*spd:.9);p.ready=thr&&bA<32?1:0;
}
function carrierAI(p,dt){
  const tm=p.team,d=tm.dir,gx=d>0?PW:0,opp=other(tm);
  if(p.locked){p.dvx=p.dvy=0;p.lockT+=dt;if(p.lockT>(G.spType==='pen'?(other(tm).human?3.4:2.2):G.spType==='free'?2.2:1.5)){const dG0=Math.hypot(gx-p.x,34-p.y),sd=rnd()<.5?-1:1;
    if(G.spType==='pen'){shoot(p,.68,34+sd*(1.8+rnd()*1.4));return}
    if(G.spType==='free'&&dG0<30&&rnd()<.75){shoot(p,.8,34+sd*(1.8+rnd()*1.3));return}
    if(p.role==='GK'){gkRelease(p,false);return}if(G.spType==='free'||G.spType==='ifree'||G.spType==='throw'){const L=spCands(tm,p);if(L[0]){passTo(p,L[0],dist(p,L[0])>24?'lob':'ground');return}}const r=pickPass(p,d,0,false);if(r)passTo(p,r.m);else kick(p,d*14,0,0)}return}
  if(p.skill){skillStep(p,dt);return}
  p.dec-=dt;const dG=Math.hypot(gx-p.x,34-p.y);
  if(p.dec<=0){
    p.dec=[.75,.55,.42][G.diff]+rnd()*.25;
    let press=99;for(const o of opp.pl)press=Math.min(press,dist(o,p));
    if(press<2.8&&rnd()<[.15,.23,.3][G.diff]*(tm.human?0:1)*((d>0?p.x:PW-p.x)>45?1.3:.6)){const r=rnd(),a=r<.35?[0,0]:r<.7?[-p.fy,p.fx]:r<.85?[p.fx,p.fy]:[-p.fx,-p.fy];skill(p,a[0],a[1]);if(p.skill)return}
    if(dG<30&&Math.abs(p.y-34)<22&&(dG<13?rnd()<.8:dG<19?rnd()<.55:dG<25?rnd()<.2:rnd()<.07)){const gk=opp.gk,sd=gk.y>34?-1:1;shoot(p,clamp(.45+dG/45+(rnd()-.5)*.15,.4,.92),34+sd*(1.6+rnd()*1.9));return}
    const ax=d>0?p.x:PW-p.x;
    if(ax>78&&Math.abs(p.y-34)>15&&rnd()<.55){const tg=tm.pl.filter(m=>m!==p&&m.role!=='GK'&&Math.abs((d>0?PW:0)-m.x)<16&&Math.abs(m.y-34)<12).sort((a,c)=>Math.abs(a.y-34)-Math.abs(c.y-34))[0];if(tg){passTo(p,tg,rnd()<.6?'lob':'ground');return}}
    if(p.retP&&G.time<p.retP.t){const q=p.retP.p,W=q.wgo&&G.time<q.wgo.t?q.wgo:null,ah=(q.x-p.x)*d,aw=W?(W.x-p.x)*d:ah;let cl=true;const T={x:W?q.x+(W.x-q.x)*.5:q.x,y:W?q.y+(W.y-q.y)*.5:q.y};for(const o of opp.pl)if(segD(o,p,T)<1.4){cl=false;break}if(ah>-4&&aw>3&&cl&&!q.off&&!offsideSet(p).includes(q)&&rnd()<.7){p.retP=null;passTo(p,q,'through');G.skTxt={p,txt:'Une-deux !',t:G.time};return}}
    const r=pickPass(p,d,0,false),hT=G.time-(G.ball.pT||G.time);
    if(r&&hT>1.8&&r.s>-.5&&rnd()<.5){passTo(p,r.m,passType(p,r.m));return}
    if(r){const ty=passType(p,r.m);if((ty==='through'||ty==='lobt')&&rnd()<.6){passTo(p,r.m,ty);return}
      if((press<2.6&&rnd()<(ax>52?.5:.7))||(r.s>1.2&&rnd()<.35)||(ax<35&&rnd()<.3)){passTo(p,r.m,ty);return}}
    let vx=gx-p.x,vy=(34-p.y)*.6,m=Math.hypot(vx,vy)||1;vx/=m;vy/=m;
    for(const o of opp.pl){const ox=p.x-o.x,oy=p.y-o.y,q=Math.hypot(ox,oy);if(q<5&&q>.01&&(o.x-p.x)*d>-1){const w=(5-q)/5;vx+=ox/q*w;vy+=oy/q*w}}
    if(p.y<5)vy+=.8;if(p.y>63)vy-=.8;
    m=Math.hypot(vx,vy)||1;p.ddx=vx/m;p.ddy=vy/m;p.sprAI=press>4;
  }
  p.spr=p.sprAI&&p.sta>.2;const ms=maxSpd(p)*(p.spr?sprM(p,1.25):.95);p.dvx=p.ddx*ms;p.dvy=p.ddy*ms;
}
function aiPlayer(p,dt){
  const tm=p.team,b=G.ball,own=b.owner;p.jock=false;
  if(p.role==='GK'){gkAI(p,dt);return}
  if(own===p){carrierAI(p,dt);return}
  if(p.wgo){if(G.time<p.wgo.t&&(!own||own.team===tm)&&G.phase==='play'){steer(p,p.wgo.x,p.wgo.y,1.15);p.spr=p.sta>.25;return}p.wgo=null}
  if(p.wall){if(own&&own.locked){steer(p,p.wall.x,p.wall.y,1);return}p.wall=null}
  if(G.pen&&own&&own.locked){const h=homePos(p);steer(p,clamp(h[0],18,PW-18),h[1],.8);return}
  let t,f=.8;
  if(p.thrT&&own&&own.locked&&own.team===tm&&G.spType==='throw'&&G.time<p.thrT.u){t=p.thrT;f=Math.hypot(p.x-t.x,p.y-t.y)>3?.9:.4}
  else if(!own&&(b.target===p||tm.chaser===p)){t=intercept(p);f=1.3}
  else if(own&&own.team!==tm&&tm.d2===p&&tm.presser!==p&&!own.hand){const gx=tm.dir>0?0:PW,dx=gx-own.x,dy=34-own.y,dd=Math.hypot(dx,dy)||1,sd=((p.x-own.x)*-dy+(p.y-own.y)*dx)>0?1:-1;t={x:own.x+dx/dd*.9+(-dy/dd)*sd*1.1,y:own.y+dy/dd*.9+(dx/dd)*sd*1.1};f=1.2;
    if(dist(p,own)<1.5&&G.live>2){p.near+=dt;if(p.near>[.8,.55,.4][G.diff]*(tm.human?1.3:1)){p.near=0;tackle(p,own,false)}}else p.near=0}
  else if(own&&own.team!==tm&&tm.presser===p&&tm.tac==='def'&&(tm.dir>0?own.x:PW-own.x)>58&&!own.hand){const gx=tm.dir>0?0:PW,dx=gx-own.x,dy=34-own.y,dd=Math.hypot(dx,dy)||1;t={x:own.x+dx/dd*4,y:own.y+dy/dd*4};f=.95}
  else if(own&&own.team!==tm&&tm.presser===p&&G.time>(G.calmT||0)&&!own.hand){const dd0=dist(p,own),gx=tm.dir>0?0:PW,gdx=gx-own.x,gdy=34-own.y,gd=Math.hypot(gdx,gdy)||1,lo=Math.hypot(b.x-own.x,b.y-own.y)>.85;
    const k=dd0>6||lo?.2:1.55;t={x:own.x+own.vx*.3+gdx/gd*k,y:own.y+own.vy*.3+gdy/gd*k};p.jock=dd0<5&&!lo;
    f=dd0>6?(tm.tac==='off'?1.3:1.2):lo?1.25:clamp(Math.hypot(own.vx,own.vy)/maxSpd(p)+.15,.45,1);if(lo&&dd0<2.6&&p.near<2)p.near+=dt*1.5;
    {const dd=dist(p,own);const fr=(own.fx*(p.x-own.x)+own.fy*(p.y-own.y))/(dd||1)>.2,oh=(tm.dir>0?own.x:PW-own.x)<55;if(G.live>10&&fr&&oh&&dd>1.6&&dd<3&&p.cool<=0&&!own.locked&&own.role!=='GK'&&rnd()<dt*(tm.human?.03:[.04,.07,.1][G.diff])){const q={x:own.x+own.vx*.3,y:own.y+own.vy*.3};startSlide(p,q.x-p.x,q.y-p.y);return}}
    if(dist(p,own)<1.9&&G.live>2){p.near+=dt;if(p.near>[.75,.5,.34][G.diff]*(tm.human?1.5:1)){p.near=0;tackle(p,own,false)}}else if(dist(p,own)>2.8)p.near=0}
  else if(own&&own.team!==tm&&tm.cover===p){const gx=tm.dir>0?0:PW,dx=gx-own.x,dy=34-own.y,d=Math.hypot(dx,dy)||1,k=Math.min(6,d*.5);t={x:own.x+dx/d*k,y:own.y+dy/d*k};f=1}
  else if(p.mark&&own&&own.team!==tm){const q=p.mark,gx=tm.dir>0?0:PW,dx=gx-q.x,dy=34-q.y,dd=Math.hypot(dx,dy)||1,k=Math.min(2.2,dd*.3),h=homePos(p),mx=q.x+dx/dd*k+(own.x-q.x)*.08,my=q.y+dy/dd*k+(own.y-q.y)*.08;t={x:mx*.45+h[0]*.55,y:my*.45+h[1]*.55};f=Math.hypot(t.x-p.x,t.y-p.y)>4?1.05:.85}
  else{const h=homePos(p);t={x:h[0],y:h[1]};f=Math.hypot(h[0]-p.x,h[1]-p.y)>9?1:.75}
  {const urg=b.target===p||tm.chaser===p||tm.presser===p||tm.d2===p,rk=urg?11:(p.rk||(p.rk=1.8+((p.i*37+tm.T.c.charCodeAt(0))%10)*.25));if(p.tsx==null||G.live<.2){p.tsx=t.x;p.tsy=t.y}const kk=Math.min(1,dt*rk);p.tsx+=(t.x-p.tsx)*kk;p.tsy+=(t.y-p.tsy)*kk}
  steer(p,p.tsx,p.tsy,f);separate(p);
}
function think(){
  const b=G.ball;
  for(const tm of G.teams){
    const opp=other(tm),xs=opp.pl.map(o=>tm.dir>0?o.x:PW-o.x).sort((a,c)=>c-a);tm.line=xs[1];
    tm.chaser=tm.presser=tm.cover=tm.d2=null;
    const out=tm.pl.filter(p=>p.role!=='GK');for(const p of out)p.mark=null;
    if(!b.owner){let bt=1e9;for(const p of out){const d=Math.hypot(p.x-b.x,p.y-b.y)/maxSpd(p);if(d<bt){bt=d;tm.chaser=p}}if(tm.human&&tm.chaser===tm.ctrl)tm.chaser=null}
    else if(b.owner.team!==tm){
      const o=b.owner,tc=tm.tac||'eq',bA=tm.dir>0?o.x:PW-o.x,s=out.filter(p=>!(tm.human&&p===tm.ctrl)).sort((a,c)=>dist(a,o)-dist(c,o));
      const near=tm.human&&tm.ctrl&&dist(tm.ctrl,o)<7;
      const want2=G.time>(G.calmT||0)&&!o.locked&&(tm.human?(tm.sec||(cfg.d2!=='man'&&bA<42&&near)):(bA<{off:40,eq:28,def:24}[tc]&&s[0]&&dist(s[0],o)<3.5));
      if(near){if(want2){tm.presser=tm.d2=s[0];tm.cover=s[1]}else tm.cover=s[0]}
      else{tm.presser=s[0];if(want2&&s[1]&&dist(s[1],o)<15){tm.d2=s[1];tm.cover=s[2]}else tm.cover=s[1]}
      // marquage individuel des attaquants dans notre moitié
      if(bA<30){const busy=new Set([tm.presser,tm.cover,tm.d2,tm.human?tm.ctrl:null]),th=other(tm).pl.filter(q=>q!==o&&q.role!=='GK'&&(tm.dir>0?q.x:PW-q.x)<Math.min(24,bA+6)).sort((a,c)=>Math.abs((tm.dir>0?0:PW)-a.x)-Math.abs((tm.dir>0?0:PW)-c.x));
        let n={off:1,eq:1,def:2}[tc];for(const q of th){if(n<=0)break;let bp=null,bd=14;for(const p of out){if(busy.has(p)||p.mark||p.role==='FW')continue;const dd=dist(p,q);if(dd<bd){bd=dd;bp=p}}if(bp){bp.mark=q;n--}}}
    }
  }
}
const SKN={roulette:'Roulette',crochet:'Crochet',passement:'Passement de jambes',pont:'Petit pont',demi:'Râteau'};
function skill(p,ix,iy){
  const b=G.ball;if(p.skill||b.owner!==p||p.locked||p.stun>0)return;const opp=other(p.team);let o=null,od=3.6;
  for(const q of opp.pl){const d=dist(p,q);if(d<od&&((q.x-p.x)*p.fx+(q.y-p.y)*p.fy)/(d||1)>-.2){od=d;o=q}}
  let type='roulette',sx=0,sy=0;
  if(ix||iy){const c=ix*p.fx+iy*p.fy;if(c>.6)type=o&&od<2.6?'pont':'passement';else if(c<-.6)type='demi';else{type='crochet';sx=ix;sy=iy}}
  const ok=rnd()<clamp(.62+(p.team.T.s[0]-opp.T.s[2])*.02+(p.team.human?.06*(cfg.assist??1):0),.3,.9);
  const side=o?Math.sign((o.x-p.x)*-p.fy+(o.y-p.y)*p.fx)||1:(rnd()<.5?-1:1);
  {const C={roulette:['dribA',.15,1.25,1.5],demi:['dribA',.3,1.1,1.6],passement:['dribC',.3,1.3,1.6],crochet:['dribB',.5,1.2,1.7],pont:['skill',.9,1.33,1.4]}[type];p.anim=type==='roulette'&&rnd()<.5?{n:'spin',t:G.time}:{n:'skill',t:G.time,c:C}}
  p.skill={type,t:0,dur:{roulette:.6,crochet:.32,passement:.5,pont:.25,demi:.4}[type],ok,o,sx,sy,side};
  if(type==='crochet'){const m=Math.hypot(sx,sy)||1;p.fx=sx/m;p.fy=sy/m}
  if(type==='demi'){p.fx=-p.fx;p.fy=-p.fy;p.vx*=.2;p.vy*=.2}
  if(type==='pont'){const v=9;b.owner=null;Object.assign(b,{vx:p.fx*v,vy:p.fy*v,vz:0,z:0,kicker:p,kt:G.time,lastTeam:p.team,touch:p,target:p,shot:false,spin:0});if(o&&ok)o.stun=.7}
  if(o&&ok&&type!=='pont')o.stun=Math.max(o.stun,{roulette:.45,crochet:.5,passement:.45,demi:.3}[type]);
  G.skTxt={p,txt:SKN[type],t:G.time};if(rnd()<.5)com('skill',{tm:p.team,p});sfxKick(.2);if(o&&od<3.2)setTimeout(()=>skillReact(p,ok),p.skill.dur*1000);
}
function skillStep(p,dt){const k=p.skill;k.t+=dt;const ms=maxSpd(p);
  if(k.type==='roulette'){const px=-p.fy*k.side*-1,py=p.fx*k.side*-1;p.dvx=(p.fx*.6+px*.8)*ms*.8;p.dvy=(p.fy*.6+py*.8)*ms*.8}
  else if(k.type==='crochet'){p.dvx=p.fx*ms*1.15;p.dvy=p.fy*ms*1.15}
  else if(k.type==='passement'){const q=k.t<k.dur*.6?.35:1.25;p.dvx=p.fx*ms*q;p.dvy=p.fy*ms*q}
  else if(k.type==='pont'){p.dvx=p.fx*ms*1.25;p.dvy=p.fy*ms*1.25;if(k.o&&k.t<.25){const ox=-p.fy*k.side,oy=p.fx*k.side;p.dvx+=ox*3;p.dvy+=oy*3}}
  else{p.dvx=p.fx*ms*.5;p.dvy=p.fy*ms*.5}
  if(k.t>=k.dur){p.skill=null;if(k.type==='passement'||k.type==='crochet')p.boost=.6}}
// coups de pied arrêtés : receveurs proposés (corner, coup franc, touche)
function spCands(tm,tk){const gx=tm.dir>0?PW:0,ty=G.spType;let L=tm.pl.filter(q=>q!==tk&&q.role!=='GK'&&!q.off);if(ty==='throw'){const N=L.filter(q=>dist(q,tk)<(tm.human?22:18));if(N.length>=2)L=N}
  const sc=q=>{const opp=other(tm).pl,open=Math.min(...opp.map(o=>dist(o,q)),20),dG=Math.hypot(gx-q.x,34-q.y),d=dist(q,tk);
    if(ty==='corner')return (dG<20?30:0)-dG*.8+open*2;if(ty==='throw')return -Math.abs(d-9)*2+open*2.5-(d>22?50:0);const fw=(q.x-tk.x)*tm.dir;return open*2.2-Math.abs(d-16)*.6-dG*.25-(d>38?50:0)+fw*.7-(fw<-2?30:0)};
  return L.map(q=>[q,sc(q)]).sort((a,b)=>b[1]-a[1]).slice(0,4).map(a=>a[0])}
function spRun(tm){const tk=G.ball.owner;if(!tk||!tk.locked||tk.team!==tm||!tm.human||!['corner','free','ifree','throw'].includes(G.spType)){if(G.spC&&G.spC.tm===tm)G.spC=null;return}
  if(!G.spC||G.spC.tk!==tk){const L=spCands(tm,tk);G.spC={tm,tk,L,sel:0,rT:G.time};G.skTxt={p:tk,txt:TOUCH?'Touche un joueur pour lui passer':'Choisis le receveur (direction) puis passe',t:G.time}}
  else if(G.time-G.spC.rT>.4){const C=G.spC;C.rT=G.time;const N=spCands(tm,tk),keep=C.L.filter(q=>N.includes(q)),add=N.filter(q=>!keep.includes(q)),s=C.L[C.sel];C.L=C.L.map(q=>keep.includes(q)?q:add.shift()).filter(Boolean);if(!C.L.length)C.L=N;C.sel=Math.max(0,C.L.indexOf(s))}}
function spGo(m,lob){const C=G.spC;if(!C)return;const tk=C.tk;G.spC=null;passTo(tk,m,lob||G.spType==='corner'||dist(tk,m)>24?'lob':'ground');tm_hintClear(tk.team)}
function tm_hintClear(tm){tm.hint=null}
addEventListener('pointerdown',e=>{if(!G||G.paused||!G.spC||!R3.pick)return;const w=R3.pick(e.clientX,e.clientY);if(!w)return;let best=null,bd=3.2;for(const q of G.spC.L){const d=Math.hypot(q.x-w.x,q.y-w.y);if(d<bd){bd=d;best=q}}
  if(best){e.preventDefault();e.stopPropagation();spGo(best,false)}},true);
function human(tm,map,dt,first){
  if(G.pen&&G.pen.team!==tm&&!G.penDive&&G.ball.owner&&G.ball.owner.locked){let iy=(any(map.d)?1:0)-(any(map.u)?1:0);if(map.touch&&TJ.on&&(TJ.x||TJ.y))iy=Math.abs(TJ.y)>.35?Math.sign(TJ.y):0;if(map.pad!=null&&GP[map.pad]&&Math.abs(GP[map.pad].y)>.35)iy=Math.sign(GP[map.pad].y);if(!G.penSel||G.penSel.tm!==tm)G.penSel={tm,y:0};if(iy)G.penSel.y=iy;else if(first&&(edge(map.pass)||edge(map.shoot)))G.penSel.y=0;return}
  if(G.subRest&&G.time<G.subRest){const c=tm.ctrl;if(c){c.charge=0;c.pch=null;c.dvx=c.dvy=0}return}
  if(G.meP&&tm===G.meP.team&&tm.pl.includes(G.meP))tm.ctrl=G.meP;
  // gardien en possession : le joueur choisit la direction et le type de dégagement
  {const b=G.ball,gk=tm.gk;if(gk&&b.owner===gk&&!G.meP&&!(G.spC&&G.spC.tm===tm)&&G.phase==='play'){gkHuman(tm,gk,map,first);return}}
  const c=tm.ctrl;if(!c||c.slide>0)return;const b=G.ball;
  let ix=(any(map.r)?1:0)-(any(map.l)?1:0),iy=(any(map.d)?1:0)-(any(map.u)?1:0),mg=1;if(map.touch&&TJ.on&&(TJ.x||TJ.y)){ix=TJ.x;iy=TJ.y;mg=Math.min(1,Math.hypot(ix,iy))}if(map.pad!=null&&GP[map.pad]&&(GP[map.pad].x||GP[map.pad].y)){ix=GP[map.pad].x;iy=GP[map.pad].y;mg=Math.min(1,Math.hypot(ix,iy))}const im=Math.hypot(ix,iy);if(im){ix/=im;iy/=im;if(tm.ctrl)tm.ctrl.stk=[ix,iy,G.time]}
  const own=b.owner===c,AS=cfg.assist??1;
  {const sec=!!(b.owner&&b.owner.team!==tm&&any(map.skill)&&tm.secT!=null&&G.time-tm.secT>.28);if(sec&&!tm.sec&&tm.d2!==undefined){G.skTxt={p:c,txt:'2e défenseur',t:G.time}}tm.sec=sec;if(!any(map.skill))tm.secT=null}
  if(AS&&!own&&!(b.owner&&b.owner.team===tm)){tm.asT=(tm.asT||0)-dt;if(tm.asT<=0){tm.asT=.35;if(!c.locked)switchCtrl(tm,false)}}
  if(first){
    const oppBall=b.owner&&b.owner.team!==tm;
    if(oppBall&&edge(map.skill)){tm.secT=G.time}
    if(oppBall&&rel(map.skill)&&tm.secT!=null&&G.time-tm.secT<.28){tm.secT=null;switchCtrl(tm,true);return}
    if((edge(map.sw)||(edge(map.skill)&&!own&&!oppBall))&&!own){switchCtrl(tm,true);return}
    if(own&&edge(map.skill)&&!c.locked){skill(c,im?ix:0,im?iy:0);return}
    spRun(tm);if(own&&G.spC&&G.spC.tm===tm){const C=G.spC,fkOn=G.fkA&&G.fkA.tm===tm;if(fkOn&&edge(map.sw)){C.sel=(C.sel+1)%C.L.length;C.selT=G.time}if(im&&!fkOn&&G.time-(C.selT||0)>.22){const a=Math.atan2(iy,ix);let bi=C.sel,bs=9;C.L.forEach((q,i)=>{let d=Math.abs(Math.atan2(q.y-c.y,q.x-c.x)-a);if(d>Math.PI)d=2*Math.PI-d;if(d<bs){bs=d;bi=i}});if(bi!==C.sel){C.sel=bi;C.selT=G.time}}
      if(edge(map.pass)||edge(map.lob)||edge(map.thru)||(G.spType!=='free'&&edge(map.shoot))){spGo(C.L[C.sel],edge(map.lob)||edge(map.shoot));return}tm.hint=null}
    else if(own){if(G.time-(tm.hintT||0)>.12){tm.thru=!c.locked&&!G.spC&&G.phase==='play'?thruCand(c):null;tm.hintT=G.time;const fr=!im&&!c.locked;let r=pickPass(c,im?ix:c.fx,im?iy:c.fy,true,fr);if(!r)r=pickPass(c,im?ix:c.fx,im?iy:c.fy,false);tm.hint=r?r.m:null}}else tm.hint=null;
    if(own&&!c.locked&&!G.spC){if(edge(map.pass))c.pch=G.time;if(c.pch!=null){const h=G.time-c.pch;if(!any(map.pass)||h>1.15){c.pch=null;powPass(c,im?ix:c.fx,im?iy:c.fy,clamp((h-.12)/.9,0,1),h<.15,!im,any(map.sprint),AS);return}}}else c.pch=null;
    if(own&&edge(map.thru)&&!c.locked&&tm.thru&&tm.thru.m!==c){passTo(c,tm.thru.m,'through');tm.thru=null;return}
    if((edge(map.pass)&&!(own&&!c.locked&&!G.spC))||(own&&(edge(map.lob)||edge(map.thru)))){if(own){const lob=edge(map.lob),dx=im?ix:c.fx,dy=im?iy:c.fy;let r=pickPass(c,dx,dy,true,!im&&!c.locked);if(!r&&c.locked)r=pickPass(c,dx,dy,false);
        if(r)passTo(c,r.m,lob?'lob':(any(map.sprint)||edge(map.thru))&&!c.locked?'through':AS&&!c.locked?passType(c,r.m):'ground');else if(lob)kick(c,dx*14,dy*14,7);else kick(c,dx*15,dy*15,0);return}
      else if(oppBall)tackle(c,b.owner,true);else if(G.meP===c&&b.owner&&b.owner.team===tm&&b.owner!==c&&!b.owner.locked){passTo(b.owner,c,'ground');G.skTxt={p:c,txt:'Ballon demandé',t:G.time}}}
    if(edge(map.shoot)&&!own){if(b.owner&&b.owner.team!==tm&&dist(c,b.owner)<4.5){const dx=im?ix:b.owner.x-c.x,dy=im?iy:b.owner.y-c.y;startSlide(c,dx,dy);return}c.qs=.45;c.qy=iy}
    if(rel(map.shoot)&&own&&c.charge>0&&(!c.locked||/free|pen/.test(G.spType||''))){shoot(c,c.charge,iy?34+iy*2.9:34+(rnd()-.5)*2.5,!!iy);c.charge=0;return}
  }
  if(own&&any(map.shoot)&&(!c.locked||/free|pen/.test(G.spType||'')))c.charge=Math.min(1,c.charge+dt/.9);else if(!any(map.shoot))c.charge=0;
  if(c.locked&&G.fkA&&G.fkA.tm===tm&&G.spType==='free'){c.dvx=c.dvy=0;const A=G.fkA;if(im){A.y=clamp(A.y+iy*dt*2.4,-3.3,3.3);A.c=clamp(A.c+ix*dt*1.3,-1,1)}c.lockT+=dt;if(c.lockT>20&&!c.charge){const r=pickPass(c,c.fx,c.fy,false);if(r)passTo(c,r.m)}return}
  if(c.locked){c.dvx=c.dvy=0;if(im){const bx=c.x+ix*.7,by=c.y+iy*.7;if(bx>=-.05&&bx<=PW+.05&&by>=-.05&&by<=PH+.05){c.fx=ix;c.fy=iy}}
    c.lockT+=dt;if(c.lockT>6){const r=pickPass(c,c.fx,c.fy,false);if(r)passTo(c,r.m)}return}
  if(c.skill){skillStep(c,dt);return}
  if(AS&&!b.owner&&b.target===c&&G.time-b.kt<3.5&&!b.shot&&!(im&&G.time-(c.ctlT||-9)<.9)){const q=intercept(c);steer(c,q.x,q.y,any(map.sprint)?1.2:1);return}
  c.spr=any(map.sprint)&&c.sta>.03&&im>0;
  if(any(map.lob)&&b.owner&&b.owner.team!==tm&&!im){c.spr=c.sta>.1;steer(c,b.owner.x+b.owner.vx*.2,b.owner.y+b.owner.vy*.2,1.2);return}
  // après un amorti orienté, sans stick : le joueur se retourne et part avec le ballon dans le sens du contrôle
  if(!im&&own&&c.ctlD&&c.ctlD.m==='o'&&G.time-c.ctlD.t<1.3){c.dvx=c.ctlD.x*3.2;c.dvy=c.ctlD.y*3.2;return}
  if(im){const ms=maxSpd(c)*(c.spr?sprM(c,1.3):1)*(mg<1?Math.max(.45,mg):1)*(c.boost>0?1.15:1);c.dvx=ix*ms;c.dvy=iy*ms}
  else if(!b.owner&&(b.target===c||(AS&&dist(c,b)<9))){const q=intercept(c);steer(c,q.x,q.y,1)}
  else if(AS>1&&b.owner&&b.owner.team!==tm&&dist(c,b.owner)<14){const o=b.owner,gx=tm.dir>0?0:PW,dx=gx-o.x,dy=34-o.y,d=Math.hypot(dx,dy)||1;steer(c,o.x+dx/d*1.6,o.y+dy/d*1.6,.9)}
  else{c.dvx=0;c.dvy=0}
}
function movePl(p,dt){
  if(p.wjP&&G.time>=p.wjP){p.wjP=0;p.anim={n:'head',t:G.time}}
  if(p.slide>0){if(p.cool>0)p.cool-=dt;slideStep(p,dt);return}
  if(p.stun>0){p.stun-=dt;p.dvx=p.dvy=0}
  if(p.cool>0)p.cool-=dt;if(p.qs>0)p.qs-=dt;if(p.boost>0)p.boost-=dt;if(p.skill&&G.ball.owner!==p&&p.skill.type!=='pont')p.skill=null;
  const sp0=Math.hypot(p.vx,p.vy);
  if(p.role!=='GK'&&!p.skill&&!p.locked&&sp0>=.6&&G.phase!=='walk'){const dsp=Math.hypot(p.dvx,p.dvy),own=G.ball.owner===p,hum=p.team.human&&p.team.ctrl===p;
    // course réaliste : le joueur tourne en arc, freine avant un demi-tour, accélère progressivement
    let h=Math.atan2(p.vy,p.vx);const ht=dsp>.2?Math.atan2(p.dvy,p.dvx):h;let dh=ht-h;dh-=Math.round(dh/(2*Math.PI))*2*Math.PI;
    const om=clamp(15/(1+sp0*.5),2.6,12)*(hum?1.3:1)*(own?.85:1);h+=clamp(dh,-om*dt,om*dt);
    const st=Math.abs(dh)>1.8&&sp0>2.5?0:dsp*Math.max(0,Math.cos(Math.min(Math.abs(dh),1.45)));const vm=maxSpd(p)*1.3;
    const up=(own?5.2:6.4)*(1-.55*Math.min(1,sp0/vm))+1.3,dn=(hum?9:7.6)*(Math.abs(dh)>1.8?1.25:1);let s2=sp0;if(st>s2)s2=Math.min(st,s2+up*dt);else s2=Math.max(st,s2-dn*dt);
    p.vx=Math.cos(h)*s2;p.vy=Math.sin(h)*s2}
  else{const turn=sp0>1&&(p.dvx*p.vx+p.dvy*p.vy)<0;const acc=(turn?(sp0>5?11:15):G.ball.owner===p?7:8.2)*(p.role==='GK'?1.4:1)*(G.phase==='walk'?.6:1)*dt;let ax=p.dvx-p.vx,ay=p.dvy-p.vy;const am=Math.hypot(ax,ay);if(am>acc){ax*=acc/am;ay*=acc/am}
  p.vx+=ax;p.vy+=ay}const sp=Math.hypot(p.vx,p.vy);
  p.fat=Math.min(1,(p.fat||0)+dt*(.3+sp/7)*.8/G.dur*G.fat);{const en=1-((p.team.T.s[3]||75)-75)*.012;if(p.spr&&sp>5&&G.phase==='play'&&!p.inj&&rnd()<dt*.00002*(1+4*(p.fat||0)))injure(p,rnd()<.3?2:1,'muscle');if(p.spr&&sp>1)p.sta=Math.max(0,p.sta-dt*.08*G.fat*en*(.55+.45*p.sta)*(1+.5*(p.fat||0)));else p.sta=Math.min(1,p.sta+dt*(sp<2.5?.16:sp<5?.1:.05)/G.fat*(1-.35*(p.fat||0)))}
  if(p.faceB&&!p.locked&&p.role==='GK'&&!p.dive){const dx=G.ball.x-p.x,dy=G.ball.y-p.y,d=Math.hypot(dx,dy)||1,t=Math.min(1,dt*8);p.fx+=(dx/d-p.fx)*t;p.fy+=(dy/d-p.fy)*t;const m=Math.hypot(p.fx,p.fy)||1;p.fx/=m;p.fy/=m}
  else if(!p.locked&&p.role!=='GK'&&G.phase==='play'&&G.ball.owner!==p&&!(p.team.human&&p.team.ctrl===p&&sp>1)&&(p.jock||sp<1.4||(sp<3.3&&!(G.ball.owner&&G.ball.owner.team===p.team)))){const b=G.ball,dx=b.x-p.x,dy=b.y-p.y,d=Math.hypot(dx,dy)||1;let wx=dx/d,wy=dy/d;
    if(sp>.4&&!p.jock){const c=(wx*p.vx+wy*p.vy)/sp;if(c<-.35){wx=wx*.5+p.vx/sp*.5;wy=wy*.5+p.vy/sp*.5}}const t=Math.min(1,dt*(p.jock?9:5));p.fx+=(wx-p.fx)*t;p.fy+=(wy-p.fy)*t;const m=Math.hypot(p.fx,p.fy)||1;p.fx/=m;p.fy/=m}
  else if(sp>.4&&!p.locked){const t=Math.min(1,dt*(G.ball.owner===p?7.5:9)*(sp>6?.75:1));p.fx+=(p.vx/sp-p.fx)*t;p.fy+=(p.vy/sp-p.fy)*t;const m=Math.hypot(p.fx,p.fy)||1;p.fx/=m;p.fy/=m}
  p.x=clamp(p.x+p.vx*dt,-3,PW+3);p.y=clamp(p.y+p.vy*dt,-3,PH+3);
}
function possess(p){p.hand=false;p.bpk=p.role==='GK'&&G.ball.bp;if(p.bpk){G.skTxt={p,txt:'Passe en retrait : pas de main',t:G.time}}G.ball.bp=false;if(G.koPass&&p.team===G.koPass)G.koPass=null;
  const b=G.ball,prev=b.lastTeam,pt=b.touch;
  {const R=G.ref,kk=R&&R.kk;if(R&&R.role==='line'&&!R.apply&&kk&&p.team===kk.tm&&G.time-kk.t<4&&b.touch&&b.touch.team===p.team&&!(b.offs&&b.offs.includes(p))){const m=kk.mg.get(p);if(m!=null&&m>-2.2&&m<=.3&&refAskOff(p,false))return}}
  if(b.offs&&b.offs.includes(p)&&b.touch&&(b.touch.team===p.team||b.sv)){if(offside(p)!=='go')return}
  b.offs=null;b.sv=0;if(b.ind&&b.ind!==p)b.ind=null;clearPen();
  const bz0=b.z,bs0=Math.hypot(b.vx,b.vy);
  {const ax=Math.abs((p.team.dir>0?PW:0)-p.x);if(p.role!=='GK'&&G.phase==='play'&&!p.locked&&bz0>.6&&bz0<2.4&&bs0>6&&!b.shot&&ax>14&&G.time-(p.ctlT||-9)>1.2&&!(p.qs>0)){p.ctlT=G.time;const k=bz0>1.55?0:bz0>1?1:2,q0=Math.min(1,clamp((p.team.T.s[1]||80)/100,.6,1)),e=(1-q0)*1.4;
    // contrôle orienté : le joueur amortit (tête, poitrine, cuisse) et pousse le ballon vers l'attaque, du côté opposé au défenseur ;
    // s'il a un défenseur collé dans le dos, il le garde dans ses pieds (protection). Joueur humain : vers où il pousse le stick.
    let oq=null,od=2;for(const q of other(p.team).pl){const dq=dist(q,p);if(dq<od){od=dq;oq=q}}
    const dir=p.team.dir,hs=p.team.human&&p.team.ctrl===p&&p.stk&&G.time-p.stk[2]<.15,gs=oq&&(oq.x-p.x)*dir>0,shield=!hs&&oq&&od<1.3&&gs;
    let gx,gy,v;if(hs){gx=p.stk[0];gy=p.stk[1];v=[.9,1.1,1.1][k]}else if(shield){gx=p.x-oq.x;gy=p.y-oq.y;v=[.4,.3,.35][k]}else{const sd=oq?Math.sign(p.y-oq.y)||1:Math.sign(34-p.y)||1,side=oq&&gs&&od<2.6;gx=side?dir*.25:dir;gy=sd*(side?1:oq?.55:.25);v=side?[.9,1,1][k]:[1.1,1.3,1.3][k]}
    const gn=Math.hypot(gx,gy)||1,fx=gx/gn,fy=gy/gn;p.ctlD={x:fx,y:fy,t:G.time,m:hs?'s':shield?'p':'o'};
    // le receveur garde le ballon : il redescend à son pied (6 m/s) dans la direction du contrôle orienté, sans ballon libre que l'adversaire pourrait prendre
    {const er=(rnd()-.5)*e*.4,ox=fx+er*fy,oy=fy-er*fx;Object.assign(b,{owner:p,target:null,shot:false,vx:p.vx,vy:p.vy,vz:0,z:Math.min(bz0,1.9),spin:0,kicker:p,kt:G.time-.02,touch:p,lastTeam:p.team,ctlP:null,dtO:null,pT:G.time,x:p.x+ox*.35,y:p.y+oy*.35});if(!hs){const a=Math.hypot(ox,oy)||1;p.fx=ox/a;p.fy=oy/a}p.hold=0;p.dec=.35}
    p.anim={n:['headc','chestc','thighc'][k],t:G.time};G.skTxt={p,txt:['Contrôle de la tête','Amorti de la poitrine','Contrôle de la cuisse'][k],t:G.time};sfxKick(.22);
    if(p.team.human)p.team.ctrl=p;if(pt&&pt!==p&&pt.team===p.team){MS(pt).pa++;comPass(pt,p)}return}}
  if(!(p.role!=='GK'&&G.time-(p.ctlT||-9)<1)){const bs=Math.hypot(b.vx,b.vy),bz=b.z;if(p.role==='GK'&&!p.bpk&&inBox(p.team,p.x,p.y)){if(!(p.anim&&G.time-p.anim.t<.05&&p.anim.n!=='gkcatch'))p.anim={n:bz>.45||bs>9?'gkcatch':'gkscoop',t:G.time,z:bz}}else if(p.role==='GK'&&(bs>9||bz>.5))p.anim={n:'gkcatch',t:G.time,z:bz};else if(bz>1.1)p.anim={n:'head',t:G.time};else if(bs>7&&rnd()<.7&&Math.hypot(p.vx,p.vy)<2.5)p.anim={n:'receive',t:G.time}}
  Object.assign(b,{owner:p,target:null,shot:false,z:p.role==='GK'?0:Math.min(Math.max(bz0,0),.9),vz:0,touch:p,lastTeam:p.team,dtO:null,pT:G.time});BDBG.contact(b,'réception');p.hold=0;p.dec=.12;p.charge=0;
  if(pt&&pt.role==='GK'&&pt.team===p.team&&p.role!=='GK'){const a=Math.hypot(p.team.dir,(34-p.y)*.15)||1;p.fx=p.team.dir/a;p.fy=(34-p.y)*.15/a;p.dec=.5}
  if(p.team.human&&p.role!=='GK')p.team.ctrl=p;
  if(pt&&pt!==p&&pt.team===p.team&&p.role!=='GK'&&G.phase==='play')comPass(pt,p);
  p.ftIn={bz:bz0,bs:bs0,t:G.time};if(pt&&pt!==p&&pt.team===p.team){MS(pt).pa++;b.ast=pt}else b.ast=null;
  if(p.role!=='GK'&&G.phase==='play'&&!p.locked&&!(p.team.human&&p===p.team.ctrl)&&pt&&pt.team===p.team&&pt!==p){const ax=Math.abs((p.team.dir>0?PW:0)-p.x);if(ax<16&&Math.abs(p.y-34)<14&&(bz0>.4?rnd()<.72:bs0>9&&ax<11&&rnd()<.3)){shoot(p,.55+rnd()*.3,34);return}}
  if(prev!==p.team&&other(p.team).human)switchCtrl(other(p.team),false);
  if(p.qs>0&&p.team.human&&p===p.team.ctrl&&Math.abs((p.team.dir>0?PW:0)-p.x)<32){p.qs=0;shoot(p,.62,34+p.qy*2.9,!!p.qy)}
}
/* élan de frappe : le ballon part quand le pied le touche (instant de contact mesuré dans le clip, HM.kc),
   pas quand la décision est prise. Le ballon reste devant le pied pendant l'élan (0,05 à 0,22 s). */
const KWN=new Set(['pass','strike','pen']);
function kickHold(dt){const q=G.kq,b=G.ball,p=q.p;
  if(!q.cap){q.cap=1;const n=p.anim&&p.anim.t===q.t0?p.anim.n:'';if(!KWN.has(n)||b.owner||b.z>.3||G.phase!=='play'){G.kq=null;KST.i++;sfxKick(q.sv);return false}q.n=n;
    q.S={vx:b.vx,vy:b.vy,vz:b.vz,z:b.z,spin:b.spin};b.vx=b.vy=b.vz=0;b.spin=0;if(G.kwOff)q.rel=q.t0}
  // départ au contact réel : l'orteil du pied de frappe (pose affichée) touche le ballon, ou passe au plus près ;
  // sinon à l'instant mesuré dans le clip (+70 ms au plus)
  let hit=false;const m3=p.m3;if(q.f&&q.rel!=null&&!G.kwOff&&m3&&m3.B&&m3.B.LeftToeBase&&G.time>q.t0+.05){const V=DRV||(DRV=new THREE.Vector3());m3.B[q.f==='L'?'LeftToeBase':'RightToeBase'].getWorldPosition(V);const P=[V.x+52.5,V.y,V.z+34],T=q.tp;if(!T||P[0]!==T[0]||P[2]!==T[2]){if(T&&G.time>T[3])q.tv=[0,1,2].map(i=>(P[i]-T[i])/(G.time-T[3]));q.tp=[...P,G.time]}
    // la pose affichée a jusqu'à une image de retard : on prolonge le mouvement de l'orteil jusqu'à maintenant
    const e=G.time-q.tp[3],W=q.tv?[0,1,2].map(i=>q.tp[i]+q.tv[i]*Math.min(e,.034)):P,d=Math.hypot(W[0]-b.x,W[1]-(b.z+.11),W[2]-b.y);if(d<.17||q.dm<.32&&d>q.dm+.03&&G.time>q.rel-.05)hit=true;q.dm=Math.min(q.dm??9,d);q.dl=d;if(window.__klog){const L=(X,Y)=>{const dx=X-p.x,dy=Y-p.y;return[+(dx*p.fx+dy*p.fy).toFixed(2),+(dx*p.fy-dy*p.fx).toFixed(2)]};q.lg=[m3.one&&m3.one.n,...L(V.x+52.5,V.z+34),+V.y.toFixed(2),...L(b.x,b.y),+d.toFixed(2)]}}
  if(b.owner||b.kicker!==p||G.phase!=='play'||hit||G.time>=(q.rel!=null?q.rel+(q.f&&!G.kwOff?.07:0):q.t0+.3)){const S=q.S;G.kq=null;if(!b.owner&&b.kicker===p){if(q.weak&&q.n==='pass'){const n=q.n==='strike'?.06:.035,an=(rnd()+rnd()+rnd()-1.5)*n*1.4,c=Math.cos(an),s=Math.sin(an),vx=S.vx;S.vx=(vx*c-S.vy*s)*.96;S.vy=(vx*s+S.vy*c)*.96;KFS.wk=(KFS.wk||0)+1}Object.assign(b,{vx:S.vx,vy:S.vy,vz:S.vz,z:S.z,spin:S.spin,kt:G.time})}sfxKick(q.sv);if(q.dl!=null){if(q.lg)window.__klog.push(q.lg);KST.fn++;KST.fd+=q.dl;if(q.dl>.3)KST.far++;if(hit)KST.hit++}kickRel(p,b,G.time-q.t0,q.f);return false}
  const c=q.cp,fw=c?c.fw:.42,lt=c?c.lat:0,k=Math.min(1,dt*14),tx=p.x+p.vx*dt+p.fx*fw+p.fy*lt,ty=p.y+p.vy*dt+p.fy*fw-p.fx*lt;b.x+=p.vx*dt+(tx-p.vx*dt-b.x)*k;b.y+=p.vy*dt+(ty-p.vy*dt-b.y)*k;return true}
function kickRel(p,b,lag,f){BDBG.contact(b,'frappe');if(f)BDBG.last.f=f;KST.r++;if(ADBG.on)ADBG.kev.push({p,t:G.time,x:b.x,y:b.y,z:b.z,lag,f,d0:ADBG.fb(p,b.x,b.y,b.z),k0:f?ADBG.fb(p,b.x,b.y,b.z,f):null})}
/* physique du ballon libre, pas fixe (1/120 s) : gravité, rebond (restitution verticale 0,35, perte horizontale 25 %),
   effet latéral (Magnus : la vitesse tourne de 0,24 x effet rad/s, l'effet s'amortit), frottement de l'air (en vol) ou de roulement
   (au sol, KF selon la météo), arrêt sous 0,35 m/s. Fonction pure sur b : utilisée par le jeu et par les tests (__ball.sim). */
function ballStep(b,dt){
  if(b.z>0||b.vz>0){b.vz-=9.8*dt;b.z+=b.vz*dt;if(b.z<=0){b.z=0;if(b.vz<-2){b.vz=-b.vz*.35;b.vx*=.75;b.vy*=.75}else b.vz=0}}
  if(b.spin){const k=.24*b.spin*dt,vx=b.vx;b.vx-=b.vy*k;b.vy+=vx*k;b.spin*=Math.exp(-(b.z>.05?.9:3.5)*dt);if(Math.abs(b.spin)<.01)b.spin=0}
  const f=Math.exp(-(b.z>.05?.2:KF)*dt);b.vx*=f;b.vy*=f;
  if(b.z<=.05&&Math.hypot(b.vx,b.vy)<.35){b.vx=b.vy=0}
  b.x+=b.vx*dt;b.y+=b.vy*dt}
/* conduite de balle physique : le ballon n'est plus collé au joueur. Il roule librement (frottement du gazon) entre deux touches ;
   chaque touche (au rythme des foulées, au moment où le pied passe au ballon) lui donne la vitesse exacte pour se retrouver
   devant le pied à la touche suivante. Une touche par foulée en conduite serrée, une toutes les deux foulées au-delà de 5,5 m/s
   (le ballon est poussé plus loin). Virage ou arrêt : touche de correction quand le pied est près du ballon. Sous la pression
   d'un adversaire, la touche est moins précise ; un ballon parti à plus de 2,6 m du joueur est perdu (touche trop longue). */
let DRN=7,DRLOSS=2.6,DRLEAD=.25,DRV=null;const DRS={c:0,f:0,v:0,p:0},KST={q:0,r:0,i:0,over:0,fn:0,fd:0,far:0,hit:0};
function dribFree(o,b,dt,sp,tch,m3){
  const ux=o.vx/sp,uy=o.vy/sp,cad=Math.max(.8,m3.lf||1.4),N=sp>DRN?2:1;
  const rx=b.x-o.x,ry=b.y-o.y,d=Math.hypot(rx,ry),bsp=Math.hypot(b.vx,b.vy),fwd=rx*ux+ry*uy,lat=Math.abs(-rx*uy+ry*ux),first=b.dtO!==o;
  // contact réel : la touche part quand un pied (orteil de la pose affichée) arrive au ballon ; sinon touche forcée si le ballon
  // n'a pas été touché depuis 1,4 période prévue (le pied ne l'a pas rejoint)
  tch=false;const since=G.time-(b.dtT||0);let fd=9;
  if(!first&&since>.16&&m3.B&&m3.B.LeftToeBase){const V=DRV||(DRV=new THREE.Vector3());for(const fn of['LeftToeBase','RightToeBase']){m3.B[fn].getWorldPosition(V);fd=Math.min(fd,Math.hypot(V.x+52.5-b.x,V.z+34-b.y))}if(fd<.26&&fwd>-.1)tch=true}
  const forced=!first&&!tch&&since>1.4*N/cad;if(forced)tch=true;
  const turn=!tch&&!first&&G.time-(b.dtT||0)>.12&&d<1.8&&(lat>.45||fwd<.05||(bsp>.6&&(b.vx*ux+b.vy*uy)/bsp<.8));
  // réception / récupération : le ballon garde sa course jusqu'à ce qu'un pied le touche vraiment
  // (orteil à moins de 0,28 m ou ballon contre le joueur), au plus 0,45 s après la prise de balle
  if(first){let f1=9;if(m3.B&&m3.B.LeftToeBase){const V=DRV||(DRV=new THREE.Vector3());for(const fn of['LeftToeBase','RightToeBase']){m3.B[fn].getWorldPosition(V);f1=Math.min(f1,Math.hypot(V.x+52.5-b.x,V.z+34-b.y))}}
    const app=-(rx*b.vx+ry*b.vy)/(d||1),past=fwd<-.25&&app<0;
    if(!(o.team.human&&o.team.ctrl===o)&&f1>.28&&d>.42&&d<1.2&&!past&&!(G.time-(b.pT??-9)>=.45&&app<-1)){const f=Math.exp(-KF*dt);b.vx*=f;b.vy*=f;b.x+=b.vx*dt;b.y+=b.vy*dt;
      if(G.time-(b.pT??-9)<.45){DRS.w=(DRS.w||0)+dt;return}
      // pas encore touché : le joueur l'a dans sa course, la conduite normale prend le relais (touche quand le pied arrive)
      b.dtO=o;b.dtT=G.time-.1;DRS.a=(DRS.a||0)+1;return}
    if(window.__fpl)window.__fpl.push([+f1.toFixed(2),+d.toFixed(2),+bsp.toFixed(1),+(G.time-(b.pT??0)).toFixed(2)])}
  // contrôle : au premier contact (réception, ballon récupéré, tacle gagné) le joueur amortit le ballon et le garde
  // dans son pied pendant 0,35 s (il suit le joueur), puis la conduite reprend avec des touches au contact du pied
  if(first){b.stl=o;b.stT=G.time;b.dtO=o;DRS.p++;BDBG.contact(b,'contrôle')}
  if(b.stl===o&&(G.time-b.stT<.35||(G.time-b.stT<.7&&d>.6))){const gx=sp>.6?ux:o.fx,gy=sp>.6?uy:o.fy,ex=o.x+gx*.45-b.x,ey=o.y+gy*.45-b.y,el=Math.hypot(ex,ey);
    // le ballon rejoint le pied en roulant (au plus 3,5 m/s plus vite que le joueur), sans glisser d'un coup quand la prise a eu lieu à distance
    let rv=el*10;if(rv>3.5)rv=3.5;const rx2=el>1e-3?ex/el*rv:0,ry2=el>1e-3?ey/el*rv:0;b.vx=o.vx+rx2;b.vy=o.vy+ry2;b.x+=b.vx*dt;b.y+=b.vy*dt;b.dtT=G.time;return}
  if(tch||first||turn){const T=N/cad*(turn||first?.6:1),tx=o.x+o.vx*T+ux*DRLEAD,ty=o.y+o.vy*T+uy*DRLEAD,k=KF/(1-Math.exp(-KF*T));let vx=(tx-b.x)*k,vy=(ty-b.y)*k;
    // pression : un adversaire à moins de 1,6 m rend la touche moins précise (direction et dosage)
    let pr=0;for(const q of other(o.team).pl)if(q.role!=='GK'){const e=dist(q,b);if(e<1.6)pr=Math.max(pr,1-e/1.6)}
    if(pr>0){const sk=clamp(((o.team.T.s[1]||75)-60)/35,0,1),er=pr*(.35-.25*sk)*(rnd()*2-1),c=Math.cos(er),s2=Math.sin(er),w=1+pr*(.3-.2*sk)*rnd();[vx,vy]=[(vx*c-vy*s2)*w,(vx*s2+vy*c)*w]}
    b.vx=vx;b.vy=vy;b.dtT=G.time;b.dtO=o;if(ADBG.on&&tch)ADBG.tev.push({p:o,t:G.time,forced});DRS[forced?'f':tch?'c':turn?'v':'p']++;BDBG.contact(b,first?'contrôle':turn?'virage':pr>.3?'touche sous pression':'touche')}
  // conduite serrée : si le ballon s'écarte à plus de 0,85 m (changement de direction, accélération), le joueur le ramène
  // progressivement vers son pied au lieu de le laisser filer
  if(!first&&d>.85&&d<DRLOSS){const T=.3,tx=o.x+o.vx*T+ux*DRLEAD,ty=o.y+o.vy*T+uy*DRLEAD,k=Math.min(1,dt*5);b.vx+=((tx-b.x)/T-b.vx)*k;b.vy+=((ty-b.y)/T-b.vy)*k}
  {const f=Math.exp(-KF*dt);b.vx*=f;b.vy*=f;b.x+=b.vx*dt;b.y+=b.vy*dt}
  if(d>DRLOSS){Object.assign(b,{owner:null,kicker:o,kt:G.time,touch:o,lastTeam:o.team,target:null,shot:false,lost:G.time});b.lk=null;b.dtO=null;G.skTxt={p:o,txt:'Touche trop longue',t:G.time};BDBG.contact(b,'ballon perdu')}}
function ballPhys(dt,live){
  const b=G.ball;{const o=b.owner;if(o&&o.wu){if(G.phase!=='play'||!o.hand)o.wu=null;else{o.vx*=.85;o.vy*=.85;if(G.time>=o.wu.t){const w=o.wu;o.wu=null;o.wuF=1;try{passTo(o,w.m,w.type)}finally{o.wuF=0}}}}}if(G.kq&&live&&kickHold(dt))return;
  if(b.owner){b.spin=0;const o=b.owner,sp=Math.hypot(o.vx,o.vy),m3=o.m3,syn=m3&&m3.hm&&m3.lph!=null&&HM.cyc&&sp>.6&&!o.locked&&!o.hand&&!G.drOff;const dr0=o.dr||0;if(syn){let f=m3.lph+HMDRP;o.dr=Math.floor(dr0)+(f-Math.floor(f));if(o.dr<dr0-.5)o.dr+=1}else o.dr=dr0+dt*(sp>.6?1.3+sp*.13:0);const tch=Math.floor(o.dr)>Math.floor(dr0)&&sp>.6;
    if(syn&&!G.bfOff){b.lk=o;dribFree(o,b,dt,sp,tch,m3)}
    else if(!G.bfOff&&!o.locked&&!o.hand&&!(o.team.human&&o.team.ctrl===o)&&G.time-(b.pT??-9)<.45&&Math.hypot(b.x-o.x,b.y-o.y)>.5&&-((b.x-o.x)*b.vx+(b.y-o.y)*b.vy)/Math.hypot(b.x-o.x,b.y-o.y)>1){const f=Math.exp(-KF*dt);b.vx*=f;b.vy*=f;b.x+=b.vx*dt;b.y+=b.vy*dt}
    else{if(ADBG.on&&tch)ADBG.tev.push({p:o,t:G.time});b.dtO=null;const ph=o.dr%1,off=o.locked||o.hand?.55:.5+(sp>.6?(1-ph)*Math.min(.75,sp*.1):.05),tx=o.x+o.fx*off,ty=o.y+o.fy*off,k=Math.min(1,dt*16);b.lk=o;let mx=(tx-b.x)*k,my=(ty-b.y)*k;{const ml=Math.hypot(mx,my),cap=(3.5+Math.hypot(o.vx,o.vy))*dt;if(ml>cap&&G.time-(b.pT??-9)<.8){mx*=cap/ml;my*=cap/ml}}b.x+=mx;b.y+=my;b.vx=o.vx;b.vy=o.vy}
    if(b.owner){if(o.locked&&G.spType==='throw'&&G.phase==='play'&&o.role!=='GK'){b.z=2.2;b.x=o.x-o.fx*.1;b.y=o.y-o.fy*.1}else b.z=b.z>0?Math.max(0,b.z-dt*6):0;b.vz=0}}
  else{b.lk=null;ballStep(b,dt);if(Math.hypot(b.vx,b.vy)<9)b.shot=false}
  if(!live){if(G.phase==='goal'&&(b.x<0||b.x>PW)){if(b.x<-1.9||b.x>PW+1.9){if(Math.abs(b.vx)>2&&G.net&&G.time<G.net.t+.05){G.net.t=G.time;G.net.y=b.y;G.net.z=b.z}b.x=clamp(b.x,-1.9,PW+1.9);b.vx=0}b.y=clamp(b.y,GY0+.3,GY1-.3);b.vy*=.9;if(b.z>2.2){b.z=2.2;b.vz=Math.min(b.vz,0)}}return}
  if(!b.owner){
    const sp=Math.hypot(b.vx,b.vy);
    for(const tm of G.teams){const gk=tm.gk,bA=tm.dir>0?b.x:PW-b.x;
      if((G.koPass&&tm!==G.koPass)||gk.stun>0||(b.kicker===gk&&G.time-b.kt<.3)||bA>16.5||Math.abs(b.y-34)>20.2||b.z>2.6)continue;
      if(dist(gk,b)<1.5+(tm.T.s[4]-75)*.02+(gk.dive>0?.9:0)){
        if(b.kicker&&b.kicker.team===tm&&b.kicker!==gk&&!b.shot&&b.touch&&b.touch.team===tm){b.bp=true;continue}
        if(sp<13){if(G.time-G.lastShot<2)com('catch',{tm});possess(gk);gk.hand=true;gk.locked=false;return}
        if(b.roll!==b.kt){b.roll=b.kt;const lat=Math.abs(b.y-gk.y),K=G.shotK&&G.time-G.shotK.t<2.5?G.shotK.k:'',rb=G.time-(tm.svT||-9)<4;
          let ps=.68+(tm.T.s[4]-75)*.022-(sp-20)*.022-Math.max(0,lat-.6)*.08-(b.z>1.75?.1:0)+(b.z<.5&&lat<1?.16:0)+({place:-.05,low:-.04,chip:-.22,head:.03,volley:-.03,rebound:-.1,one:-.06,long:.08}[K]||0)+(rb?.2:0);if(!tm.human)ps+=[-.07,0,.08][G.diff];
          if(rnd()<clamp(ps,.12,.92)){com('save',{tm});ooh();crowdMood(other(tm),2);G.ex=Math.max(G.ex,.8);flashes(15);G.lastSave=G.time;tm.svT=G.time;gk.sv=(gk.sv||0)+1;
            if(!rb&&b.z<1.6&&lat<.75&&sp>26&&gk.dive<=0&&rnd()<.15){gk.anim={n:'gkbody',t:G.time};Object.assign(b,{sv:1,vx:-b.vx*(.02+rnd()*.04),vy:(Math.sign(b.y-34)||1)*(8+rnd()*4),vz:.5+rnd(),z:.3,kicker:gk,kt:G.time-.1,lastTeam:tm,touch:gk,shot:false});G.skTxt={p:gk,txt:rnd()<.5?'Arrêt de la poitrine':'Repoussé devant lui',t:G.time};sfxKick(.5);return}
            if(b.z<1.6&&lat<(rb?1.3:.9)&&rnd()<(rb?.97:.88)){gk.anim={n:'gkcatch',t:G.time};possess(gk);gk.hand=true;com('catch',{tm});return}
            if(b.z<.5&&lat>=.9&&lat<1.7&&gk.dive<=0&&rnd()<(rb?.25:.6)){const ft=rnd()<.06;gk.anim=ft?{n:'gkblock',t:G.time,left:-Math.sign(b.y-gk.y)*gk.fx>0}:{n:'gkscoop',t:G.time,z:0};const sd2=Math.sign(b.y-34)||1;Object.assign(b,{sv:1,vx:-b.vx*(.02+rnd()*.05),vy:sd2*(9+rnd()*5),vz:.4+rnd()*1.2,z:.1,kicker:gk,kt:G.time,lastTeam:tm,touch:gk,shot:false});G.skTxt={p:gk,txt:ft?'Parade du pied':'Repoussé de la main',t:G.time};sfxKick(.55);return}
            if(b.z<.5&&lat>1.7&&rnd()<(rb?.8:.55)){const sd3=Math.sign(b.y-34)||1;Object.assign(b,{sv:1,vx:b.vx*(.05+rnd()*.04),vy:sd3*(7+rnd()*3),vz:.3+rnd()*.6,z:.1,kicker:gk,kt:G.time,lastTeam:tm,touch:gk,shot:false});G.skTxt={p:gk,txt:'Détourné en corner',t:G.time};sfxKick(.5);return}
            if(sp<25&&lat<(rb?1.9:1.5)&&b.z<2.4&&(gk.dive<=0||lat<(rb?1.3:.7))&&rnd()<.72+(rb?.2:0)+(tm.T.s[4]-75)*.02){gk.anim={n:'gkcatch',t:G.time};if(b.z>1.55&&gk.dive<=0){gk.jmp=G.time;G.skTxt={p:gk,txt:'Capté en l\'air',t:G.time}}possess(gk);gk.hand=true;return}
            const sd=Math.sign(b.y-34)||(rnd()<.5?-1:1),tip=b.z>1.6&&rnd()<.5||rnd()<.18;if(gk.dive<=0){if(lat>1.1)gk.anim={n:'gkblock',t:G.time,left:-Math.sign(b.y-gk.y)*gk.fx>0};else{gk.anim={n:'gkcatch',t:G.time};if(b.z>1.4)gk.jmp=G.time}}
            if(b.z>1.9&&rnd()<.6){Object.assign(b,{sv:1,vx:b.vx*.25,vy:b.vy*.3+sd*rnd()*2,vz:4+rnd()*2,z:Math.max(b.z,2),kicker:gk,kt:G.time,lastTeam:tm,touch:gk,shot:false});G.skTxt={p:gk,txt:'Claquée au-dessus !',t:G.time};sfxKick(.45);return}
            if(tip)Object.assign(b,{sv:1,vx:b.vx*.12,vy:sd*(4+rnd()*4),vz:3+rnd()*2,z:Math.max(b.z,.3),kicker:gk,kt:G.time,lastTeam:tm,touch:gk,shot:false});
            else Object.assign(b,{sv:1,vx:-b.vx*(rb?0:.02+rnd()*.06),vy:sd*((rb?12:9)+rnd()*6)+b.vy*.15,vz:1.5+rnd()*2.5,z:.2,kicker:gk,kt:G.time,lastTeam:tm,touch:gk,shot:false});sfxKick(.6);return}
          if(lat<.45&&b.z<.3&&rnd()<.25){G.skTxt={p:gk,txt:'Entre les jambes !',t:G.time}}else if(lat<2.6&&rnd()<.4){b.vx*=.82;b.vy=b.vy*.6+(rnd()-.5)*2;b.vz=Math.max(b.vz,.6+rnd());G.skTxt={p:gk,txt:'Effleuré par le gardien',t:G.time};sfxKick(.3)}if(gk.dive<=0&&lat<3.5)gk.anim={n:'gkmiss',t:G.time};gk.stun=.6}}}
    let best=null,bd=.95;
    {const pr=protGK();if(pr)return}
    for(const tm of G.teams)for(const p of tm.pl){const jh=p.jmp&&G.time>=p.jmp&&G.time-p.jmp<.7?.45*Math.sin((G.time-p.jmp)/.7*Math.PI):0;if(jh>.12&&b.z<jh-.05&&b.z<.4)continue;if(jh>.08&&b.z<1.3+jh+.5&&b.z>.4&&p.team!==b.lastTeam&&dist(p,b)<.8&&sp>8&&b.roll3!==b.kt&&(b.roll3=b.kt,rnd()<.5)){Object.assign(b,{vx:-b.vx*.2+(rnd()-.5)*5,vy:-b.vy*.2+(rnd()-.5)*5,vz:1.5+rnd()*2.5,kicker:p,kt:G.time,touch:p,lastTeam:p.team,shot:false,target:null,offs:null});G.skTxt={p,txt:'Contré par le mur !',t:G.time};sfxKick(.4);return}if((G.koPass&&tm!==G.koPass)||p.stun>0||p.slide>0||b.z>(p.team===b.lastTeam&&p.role!=='GK'&&Math.abs((p.team.dir>0?PW:0)-p.x)<17&&Math.abs(p.y-34)<20?2.5:b.target===p?1.8:1.3)||(p===b.kicker&&G.time-b.kt<.3)||(b.ctlP&&b.ctlKt===b.kt&&G.time-b.kt<1.2&&(p.team===b.ctlP.team?(p!==b.ctlP||b.z>.9||b.vz>0||G.time-b.kt<.18):b.z>.9)))continue;if(b.kicker&&p.team!==b.kicker.team&&G.time-b.kt<.4&&sp>5&&b.z<1){const ah=((p.x-b.x)*b.vx+(p.y-b.y)*b.vy)/sp,la=Math.abs((p.x-b.x)*b.vy-(p.y-b.y)*b.vx)/sp;if(ah<0||la>.6)continue}const d=dist(p,b)-(b.target===p?(p.team.human?.2+.25*(cfg.assist??1):.2):p.team.human&&p===p.team.ctrl&&sp<7&&b.z<.6?.3:0);if(d<bd){bd=d;best=p}}
    if(best&&b.target!==best&&best.role!=='GK'&&b.roll2!==b.kt&&sp>8){b.roll2=b.kt;const inc=-(b.vx*best.fx+b.vy*best.fy)/(sp||1);const mate=b.kicker&&b.kicker.team===best.team;let pd=clamp((sp-10)/18,0,.42)+(inc<.2?.1:0)+(bd>.7?.1:0);if(mate)pd=sp>12?pd*.15:0;
      if(rnd()<pd){const k=.25+rnd()*.3;Object.assign(b,{vx:-b.vx*k*.4+best.fx*sp*k*.5+(rnd()-.5)*4,vy:-b.vy*k*.4+best.fy*sp*k*.5+(rnd()-.5)*4,vz:rnd()<.35?1+rnd()*2:0,kicker:best,kt:G.time,touch:best,lastTeam:best.team,shot:false,target:null});if(best.team!==b.lastTeam)b.offs=null;
        best.anim={n:'receive',t:G.time};G.skTxt={p:best,txt:mate?'Contrôle manqué':G.time-b.kt<.3?'Passe contrée':'Contré !',t:G.time};sfxKick(.35);best=null}}
    if(best){if(sp>20&&b.target!==best&&rnd()<.45){if(best.team!==b.lastTeam)b.offs=null;Object.assign(b,{vx:-b.vx*.25+(rnd()-.5)*6,vy:-b.vy*.25+(rnd()-.5)*6,kicker:best,kt:G.time,touch:best,lastTeam:best.team,shot:false});sfxKick(.4)}else possess(best)}
  }
  if(b.owner&&b.owner.locked)return;
  if(b.x<0||b.x>PW){
    const left=b.x<0,def=G.teams.find(t=>(t.dir>0)===left),att=other(def);
    if(b.z<2.44&&(Math.abs(b.y-GY0)<.22||Math.abs(b.y-GY1)<.22)){b.owner=null;b.x=left?.05:PW-.05;b.vx*=-.55;b.vy+=(rnd()-.5)*3;sfxPost();G.net={s:left?1:-1,t:G.time+.04,y:clamp(b.y,GY0+.3,GY1-.3),z:b.z,a:.45};ooh();crowdMood(G.ball.lastTeam||G.A,2);G.ex=Math.max(G.ex,.8);com('post');return}
    if(b.y>GY0&&b.y<GY1&&b.z<2.44){b.owner=null;const bs=Math.hypot(b.vx,b.vy,b.vz||0);G.net={s:left?1:-1,t:G.time+1.9/Math.max(Math.abs(b.vx),3),y:b.y,z:b.z,a:clamp(bs/17,.55,1.35)};goal(att);return}
    b.owner=null;b.vx=b.vy=0;
    G.hiMiss=b.z>=2.44&&b.y>GY0-1.5&&b.y<GY1+1.5;if(b.lastTeam===def)dead('corner',att,left?.5:PW-.5,b.y<34?.5:PH-.5);else dead('gk',def,0,0);
  }else if(b.y<0||b.y>PH){b.owner=null;const tm=other(b.lastTeam),x=clamp(b.x,1,PW-1),y=b.y<0?0:PH;b.vx=b.vy=0;dead('throw',tm,x,y)}
}
function step(dt,first){
  G.time+=dt;const b=G.ball;if(G.rb&&(G.phase==='play'||G.phase==='goal'&&G.time-G.goalT<1.2))refRec();if(G.ref){refStep();if(G.ref.q)return}
  if(G.phase!=='play'){G.live=0;G.phaseT-=dt;if(G.phase==='sub')subStep(dt);coachTick(dt);if(G.prot&&G.time>G.prot.until){for(const q of G.prot.S)q.protA=0;G.prot=null}for(const tm of G.teams)for(const p of tm.pl){p.dvx=p.dvy=0;if(G.prot&&G.prot.S.has(p)&&G.phase==='dead')protStep(p);else if(G.phase==='goal')celStep(p,tm,dt);else if(G.phase==='walk')walkStep(p);else if(G.phase==='sub')subPl(p);else if(G.phase==='dead'&&G.thrW){if(p===G.thrW.p)steer(p,G.thrW.x,G.thrW.y,Math.hypot(p.x-G.thrW.x,p.y-G.thrW.y)>4?1.05:.5);else if(p.thrT)steer(p,p.thrT.x,p.thrT.y,.7)}movePl(p,dt)}ballPhys(dt,false);
    if(G.phase==='walk'&&G.time-G.walkT>1.5&&G.phaseT>.5&&G.teams.every(t=>t.pl.every(p=>!p.wk||Math.hypot(p.wk.x-p.x,p.wk.y-p.y)<3)))G.phaseT=.5;
    if(G.phase==='walk'&&first&&G.time-G.walkT>1&&G.ctl.some(([,m])=>edge(m.pass)||edge(m.shoot)))G.phaseT=Math.min(G.phaseT,.15);
    if(G.phase==='sub'&&first&&G.subS){const pp=padPressed();if(pp&&!G.subPb)G.subSkip=1;G.subPb=pp}
    if(G.phase==='sub'&&first&&G.subS&&G.time-G.subS.t0>1&&(G.subSkip||G.ctl.some(([,m])=>edge(m.pass)||edge(m.shoot)))){G.subSkip=0;for(const e of G.subS.L){if(e.st<2){const r=subApply(e.tm,e.c);e.c.x=e.ex;e.c.y=1;e.st=3}}G.phaseT=Math.min(G.phaseT,.1)}
    if(G.phase==='goal'&&first&&G.time-G.goalT>2.2&&G.ctl.some(([,m])=>edge(m.pass)||edge(m.shoot)))G.phaseT=Math.min(G.phaseT,.15);
    if(G.phaseT<=0&&G.next){const f=G.next;G.next=null;f()}return}
  G.t+=dt;G.live=(G.live||0)+dt;injTick(dt);if(G.ko&&!(b.owner&&b.owner.locked))G.ko=null;if(G.koPass&&G.time-G.koT>4)G.koPass=null;
  if(G.spOn&&!(b.owner&&b.owner.locked))G.spOn=null;
  if(G.spOn){const S=G.spOn,opp=other(S.tm);for(const o of opp.pl){if(o.role==='GK'&&S.type!=='gk')continue;
    if(S.type==='gk'){if(inBox(S.tm,o.x,o.y)){const lim=S.tm.dir>0?16.8:PW-16.8;if(Math.abs(o.y-34)<20.16&&(S.tm.dir>0?o.x<lim:o.x>lim)){o.x=lim;o.vx=0}}continue}
    const R0=S.type==='throw'?2:S.type==='pen'?0:9.15;if(!R0)continue;const dx=o.x-S.x,dy=o.y-S.y,d=Math.hypot(dx,dy);if(d<R0-.05){const k=R0/(d||1);o.x=clamp(S.x+dx*k,-2,PW+2);o.y=clamp(S.y+dy*k,-2,PH+2);o.vx*=.3;o.vy*=.3}}}
  {const go=b.owner;if(go&&go.role==='GK'&&go.hand)for(const o of other(go.team).pl){const dx=o.x-go.x,dy=o.y-go.y,d=Math.hypot(dx,dy);if(d<4){const k=4/(d||1);o.x=go.x+dx*k;o.y=go.y+dy*k;o.vx*=.3;o.vy*=.3}}}
  const KT=G.ko||G.koPass;if(KT)for(const t of G.teams)for(const p of t.pl){if(p.role==='GK'||p===b.owner)continue;const lim=t.dir>0?52.2:52.8;if(G.ko&&(t.dir>0?p.x>lim:p.x<lim)){p.x=lim;if(p.vx*t.dir>0)p.vx=0}
    if(t!==KT){const dx=p.x-52.5,dy=p.y-34,d=Math.hypot(dx,dy);if(d<9.15){const k=9.15/(d||1);p.x=52.5+(dx||-t.dir*.01)*k;p.y=34+dy*k;p.vx*=.3;p.vy*=.3}}}
if(b.owner)b.owner.team.st.po+=dt;
  if(G.half===1&&G.t>=G.dur/2&&G.add1==null)G.add1=addT();
  if(timeUp()){if(canEnd()){endPeriod();return}if(!G.waitSaid){G.waitSaid=1;say(pick([`Le temps est écoulé, mais l'arbitre laisse aller l'action jusqu'au bout.`,`On joue les dernières secondes, l'arbitre attend la fin de l'action.`,`L'arbitre a le sifflet à la bouche, mais il laisse jouer.`]),1,1)}}
  if(G.half===2&&G.t>=G.dur&&G.add2==null)G.add2=addT();

  crowdTick();G.ex*=Math.exp(-dt*.35);if(Math.min(b.x,PW-b.x)<22&&Math.abs(b.y-34)<25)G.ex=Math.max(G.ex,.4);
  attackSwell(dt);
  G.chantT-=dt;if(G.chantT<=0){G.chantT=10+rnd()*7;const r=rnd();if(r<.16)G.wave=-14;else if(r<.7)chant();else if(r<.85)drums();else if(G.ex<.4)claps()}
  if(first){G.shT=(G.shT||3)-dt;if(G.shT<=0){G.shT=.6+rnd()*(2.6-G.ex*1.8);shout()}}
  if(first&&b.owner&&G.time-G.lastCom>9){const o=b.owner,ax=o.team.dir>0?o.x:PW-o.x;com(ax>72?'box':'idle',{tm:o.team,p:o})}
  if(first&&((G.tacT=(G.tacT||0)-dt)<=0)){G.tacT=2;for(const tm of G.teams)aiTac(tm)}
  think();
  for(const tm of G.teams)for(const p of tm.pl)if(!(tm.human&&p===tm.ctrl))aiPlayer(p,dt);
  for(const[tm,map]of G.ctl)human(tm,map,dt,first);
  autoSteal(dt);
  for(const tm of G.teams)for(const p of tm.pl)movePl(p,dt);
  ballPhys(dt,true);
}

/* ---------- render ---------- */
const cv=$('#cv'),ctx=cv.getContext('2d');let S=24,DPR=1,CW=0,CH=0,noiseP=null,crowdP=null;const cam={x:52.5,y:34};
const TY=.6,ZK=.9;
const SKIN=['#f1c9a5','#e0ac69','#c68642','#8d5524','#5c3a21','#d9a27a','#3b2414'];
const FANC=['#e8e2d6','#c0392b','#2c6fbb','#f1c40f','#27ae60','#ffffff','#8e44ad','#e67e22','#30343a','#ffd23f'];
const FANS=Array.from({length:260},()=>({x:-14+rnd()*133,h:.6+rnd()*8.8,c:FANC[(rnd()*FANC.length)|0],ph:rnd()*6.3,s:rnd()}));
FANS.sort((a,b)=>b.h-a.h);
let FX=[];
function mkPat(w,h,m,fn){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const p=ctx.createPattern(c,'repeat');try{p.setTransform(new DOMMatrix().scale(m/w))}catch(e){}return p}
function resize(){
  const r=$('#wrap').getBoundingClientRect();if(!r.width||!r.height)return;DPR=Math.min(2,devicePixelRatio||1);CW=r.width;CH=r.height;
  cv.width=Math.round(CW*DPR);cv.height=Math.round(CH*DPR);if(R3.ok)R3.resize();
  let vw=TOUCH||CW<900?30:46;S=CW/vw;if(CH/(S*TY)<22)S=CH/(22*TY);
  if(!noiseP){
    noiseP=mkPat(128,128,5,(c,w,h)=>{const d=c.createImageData(w,h);for(let i=0;i<d.data.length;i+=4){const v=rnd()<.5;d.data[i]=v?0:200;d.data[i+1]=v?30:255;d.data[i+2]=v?0:150;d.data[i+3]=rnd()*26}c.putImageData(d,0,0)});
    crowdP=mkPat(80,80,7,(c,w,h)=>{c.fillStyle='#1b2027';c.fillRect(0,0,w,h);
      for(let y=0;y<h;y+=10){c.fillStyle='#2b313a';c.fillRect(0,y+8,w,2);for(let x=0;x<w;x+=5){c.fillStyle=FANC[(rnd()*FANC.length)|0];c.beginPath();c.arc(x+2.5,y+4+rnd()*1.5,2.2,0,7);c.fill()}}});
  }
}
new ResizeObserver(()=>requestAnimationFrame(()=>{if(G)resize()})).observe($('#wrap'));
const SX=x=>CW/2+(x-cam.x)*S, SY=(y,z)=>CH/2+(y-cam.y)*S*TY-(z||0)*S*ZK;
function worldT(){ctx.setTransform(DPR*S,0,0,DPR*S*TY,DPR*(CW/2-cam.x*S),DPR*(CH/2-cam.y*S*TY))}
function facadeT(){ctx.setTransform(DPR*S,0,0,DPR*S*ZK,DPR*SX(0),DPR*SY(-10.5,0))}
function drawWorld(){
  worldT();
  ctx.fillStyle=crowdP;ctx.fillRect(-30,-11,165,110);
  ctx.fillStyle='#0d1117';ctx.fillRect(-9.5,-9.5,124,1.2);ctx.fillRect(-9.5,76.3,124,1.2);ctx.fillRect(-9.5,-9.5,1.2,87);ctx.fillRect(113.3,-9.5,1.2,87);
  ctx.fillStyle='#226b38';ctx.fillRect(-8.3,-8.3,121.6,84.6);
  for(let i=0;i<20;i++){ctx.fillStyle=i%2?'#2f914b':'#298443';ctx.fillRect(i*PW/20,-3,PW/20+.02,PH+6)}
  ctx.fillStyle=noiseP;ctx.fillRect(-8.3,-8.3,121.6,84.6);
  ctx.strokeStyle='#ffffffe6';ctx.lineWidth=.14;ctx.fillStyle='#ffffffe6';
  ctx.strokeRect(0,0,PW,PH);ctx.beginPath();ctx.moveTo(52.5,0);ctx.lineTo(52.5,PH);ctx.stroke();
  ctx.beginPath();ctx.arc(52.5,34,9.15,0,7);ctx.stroke();ctx.beginPath();ctx.arc(52.5,34,.25,0,7);ctx.fill();
  for(const[x,s]of[[0,1],[PW,-1]]){
    ctx.strokeRect(s>0?0:PW-16.5,34-20.16,16.5,40.32);ctx.strokeRect(s>0?0:PW-5.5,34-9.16,5.5,18.32);
    ctx.beginPath();ctx.arc(x+s*11,34,.25,0,7);ctx.fill();
    ctx.beginPath();if(s>0)ctx.arc(11,34,9.15,-.927,.927);else ctx.arc(94,34,9.15,Math.PI-.927,Math.PI+.927);ctx.stroke();
  }
  for(const[x,y,a]of[[0,0,0],[PW,0,Math.PI/2],[PW,PH,Math.PI],[0,PH,-Math.PI/2]]){ctx.beginPath();ctx.arc(x,y,1,a,a+Math.PI/2);ctx.stroke()}
  // panneaux pub côté proche (à plat) et côtés
  ctx.fillStyle='#0b2236';ctx.fillRect(0,PH+5.2,PW,1.1);ctx.fillRect(-7.2,4,1,60);ctx.fillRect(PW+6.2,4,1,60);
  // tribune du fond, debout
  facadeT();
  ctx.fillStyle=crowdP;ctx.fillRect(-30,-11,165,11);
  const t=G.time,ex=G.ex||0,x0=cam.x-CW/S/2-2,x1=cam.x+CW/S/2+2;
  for(const f of FANS){if(f.x<x0||f.x>x1)continue;
    const wave=G.wave!=null&&Math.abs(f.x-G.wave)<3?.5:0;
    const j=Math.max(wave,(ex*.45+.02)*Math.abs(Math.sin(t*(7+f.s*3)+f.ph)));const y=-f.h-j;
    ctx.fillStyle=f.c;ctx.fillRect(f.x-.2,y-.1,.4,.5);ctx.fillStyle='#e0ac69';ctx.beginPath();ctx.arc(f.x,y-.32,.17,0,7);ctx.fill();
    if(ex>.45||wave){ctx.strokeStyle=f.c;ctx.lineWidth=.1;ctx.beginPath();ctx.moveTo(f.x-.2,y);ctx.lineTo(f.x-.35,y-.75);ctx.moveTo(f.x+.2,y);ctx.lineTo(f.x+.35,y-.75);ctx.stroke()}}
  for(const g of G.flags||[]){if(g.x<x0-6||g.x>x1+6)continue;const w=Math.sin(t*4+g.x)*.4;ctx.fillStyle=g.c1;ctx.beginPath();ctx.moveTo(g.x,-g.h);ctx.quadraticCurveTo(g.x+1.5,-g.h-1.3+w,g.x+3,-g.h-.6);ctx.lineTo(g.x+3,-g.h+.9);ctx.quadraticCurveTo(g.x+1.5,-g.h+.3+w,g.x,-g.h+1.4);ctx.fill();ctx.fillStyle=g.c2;ctx.fillRect(g.x+1.1,-g.h-.35+w*.5,.8,1.2)}
  for(const p of FX){if(p.k==='smoke'){ctx.fillStyle=`rgba(200,200,205,${Math.min(.35,p.l*.12)})`;ctx.beginPath();ctx.arc(p.x,-p.h,p.r,0,7);ctx.fill()}
    else if(p.k==='flare'){const r=.5+rnd()*.35;const g=ctx.createRadialGradient(p.x,-p.h,0,p.x,-p.h,r*2.2);g.addColorStop(0,'#fff6d0');g.addColorStop(.3,p.c);g.addColorStop(1,'rgba(255,60,20,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,-p.h,r*2.2,0,7);ctx.fill()}
    else if(p.k==='flash'){ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(p.x,-p.h,.22,0,7);ctx.fill()}}
  ctx.fillStyle='#0b2236';ctx.fillRect(-12,-1.1,129,1.1);ctx.font='800 .8px "Saira Condensed",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  for(let x=7;x<PW;x+=15){ctx.fillStyle=(x/15|0)%2?'#ffd23f':'#ffffff';ctx.fillText('F2A FOOTBALL ARENA 27',x,-.55,13)}
  ctx.fillStyle='#00000099';ctx.fillRect(-30,-11.6,165,.8);
}
function goalNet(s,front){
  const x=s>0?0:PW,d=2.2,hb=1.9,H=2.44,n=G.net&&G.net.s===s?G.net:null,age=n?G.time-n.t:9,amp=n&&age<1.4?.55*Math.exp(-age*2.5)*Math.cos(age*14):0;
  const P=(xx,y,z)=>[SX(xx)+(SX(xx)-CW/2)*z*.09,SY(y,z)];
  const back=(y,z)=>{let dx=d;if(amp){const k=Math.exp(-((y-n.y)**2)/3-((z-Math.min(n.z,2))**2)/1.5);dx+=amp*k}return P(x-s*dx,y,z*(hb/H))};
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.lineWidth=Math.max(.6,S*.03);
  if(!front){
    ctx.fillStyle='#ffffff12';ctx.beginPath();let q=back(GY0,0);ctx.moveTo(...q);for(const[y,z]of[[GY1,0],[GY1,H],[GY0,H]]){q=back(y,z);ctx.lineTo(...q)}ctx.fill();
    ctx.strokeStyle='#ffffff55';ctx.beginPath();
    for(let y=GY0;y<=GY1+.01;y+=.45){for(let z=0;z<=H;z+=.3){const q=back(y,z);z?ctx.lineTo(...q):ctx.moveTo(...q)}}
    for(let z=0;z<=H+.01;z+=.4){for(let y=GY0;y<=GY1+.01;y+=.3){const q=back(y,z);y===GY0?ctx.moveTo(...q):ctx.lineTo(...q)}}
    ctx.stroke();
    // côté du fond (y=GY0)
    ctx.beginPath();for(let k=0;k<=d+.01;k+=.4){ctx.moveTo(...P(x-s*k,GY0,0));ctx.lineTo(...P(x-s*k,GY0,H-(H-hb)*k/d))}ctx.stroke();
    // poteau lointain
    post(x,GY0);
  }else{
    ctx.strokeStyle='#ffffff55';ctx.beginPath();for(let k=0;k<=d+.01;k+=.4){ctx.moveTo(...P(x-s*k,GY1,0));ctx.lineTo(...P(x-s*k,GY1,H-(H-hb)*k/d))}
    for(let y=GY0;y<=GY1+.01;y+=.45){ctx.moveTo(...P(x,y,H));ctx.lineTo(...back(y,H))}ctx.stroke();
    ctx.strokeStyle='#ffffffaa';ctx.beginPath();ctx.moveTo(...P(x,GY0,H));ctx.lineTo(...back(GY0,H));ctx.lineTo(...back(GY1,H));ctx.lineTo(...P(x,GY1,H));ctx.stroke();
    post(x,GY1);
    ctx.strokeStyle='#ffffff';ctx.lineWidth=Math.max(2.5,S*.15);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(...P(x,GY0,H));ctx.lineTo(...P(x,GY1,H));ctx.stroke();ctx.lineCap='butt';
  }
}
function post(x,y){const a=[SX(x),SY(y,0)],b=[SX(x)+(SX(x)-CW/2)*2.44*.09,SY(y,2.44)];ctx.strokeStyle='#00000044';ctx.lineWidth=Math.max(2,S*.12);ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(a[0]+S*1.6,a[1]+S*TY*.6);ctx.stroke();ctx.strokeStyle='#fff';ctx.lineWidth=Math.max(2.5,S*.15);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();ctx.lineCap='butt'}
function shadowPl(p){ctx.fillStyle='#00000038';ctx.beginPath();ctx.ellipse(p.x+.75,p.y+.35,1.05,.32,.35,0,7);ctx.fill();ctx.fillStyle='#0000001c';ctx.beginPath();ctx.ellipse(p.x-.7,p.y+.4,.95,.3,-.35,0,7);ctx.fill()}
function limb(x1,y1,x2,y2,w,c){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
function drawPl(p,dt){
  const tm=p.team,gk=p.role==='GK',sh=gk?tm.gkc:tm.sh,so=gk?'#1a1a1a':tm.so,sk=SKIN[(p.i*5+tm.T.c.charCodeAt(0))%SKIN.length];
  const sp=Math.hypot(p.vx,p.vy);p.ph=(p.ph||0)+sp*dt*2.4;const sw=Math.sin(p.ph)*Math.min(1,sp/2.5);
  let jump=0;if(G.cel===tm&&G.phase==='goal')jump=Math.abs(Math.sin(G.time*6+p.i))*.5;
  const side=Math.abs(p.fx)>.55,dir=p.fx<0?-1:1,back=!side&&p.fy<0;
  ctx.setTransform(DPR*S*1.12,0,0,DPR*S*ZK*1.12,DPR*SX(p.x),DPR*SY(p.y,jump));
  ctx.lineCap='round';
  if(p.stun>0||p.slide>0){ctx.translate(0,-.15);ctx.rotate(dir*1.35);ctx.globalAlpha=.85}
  const sock=gk?'#222':sh;
  if(side){
    for(const s of[-1,1]){const fx=sw*s*.34*dir,lift=Math.max(0,sw*s)*.1,kx=(fx*.5)+dir*.07;const shade=s<0?.75:1;ctx.globalAlpha*=1;
      limb(0,-.9,kx,-.48-lift*.5,.15,s<0?shadeC(sk):sk);limb(kx,-.48-lift*.5,fx,-.1-lift,.13,s<0?shadeC(sock):sock);
      ctx.fillStyle='#111';ctx.beginPath();ctx.ellipse(fx+dir*.06,-.06-lift,.12,.06,0,0,7);ctx.fill()}
    limb(0,-1.38,-sw*.24*dir,-1.0,.11,shadeC(sk));
    ctx.fillStyle=so;rr(-.13,-1.02,.26,.26,.05);
    ctx.fillStyle=sh;rr(-.15,-1.5,.3,.54,.1);pattern(tm,gk,-.15,-1.5,.3,.54);
    limb(0,-1.38,sw*.24*dir,-1.0,.11,sk);ctx.fillStyle=sh;ctx.beginPath();ctx.arc(sw*.06*dir,-1.36,.09,0,7);ctx.fill();
    if(gk){ctx.fillStyle='#eee';ctx.beginPath();ctx.arc(sw*.24*dir,-1,.07,0,7);ctx.fill()}
    ctx.fillStyle=sk;ctx.beginPath();ctx.arc(dir*.02,-1.66,.13,0,7);ctx.fill();
    ctx.fillStyle=p.hair;ctx.beginPath();ctx.arc(-dir*.015,-1.69,.13,dir>0?Math.PI*.55:-Math.PI*.45,dir>0?Math.PI*1.95:Math.PI*.95);ctx.fill();
  }else{
    for(const s of[-1,1]){const lift=Math.max(0,sw*s)*.16;limb(s*.09,-.9,s*.1,-.48-lift*.5,.14,sk);limb(s*.1,-.48-lift*.5,s*.1,-.1-lift,.13,sock);
      ctx.fillStyle='#111';ctx.beginPath();ctx.ellipse(s*.1,-.06-lift,.08,.06,0,0,7);ctx.fill()}
    ctx.fillStyle=so;rr(-.19,-1.02,.38,.26,.05);
    for(const s of[-1,1]){const sw2=sw*s*.08;limb(s*.24,-1.38,s*.29+sw2,-1.0,.1,sk);ctx.fillStyle=sh;ctx.beginPath();ctx.arc(s*.23,-1.38,.09,0,7);ctx.fill();if(gk){ctx.fillStyle='#eee';ctx.beginPath();ctx.arc(s*.29+sw2,-.98,.07,0,7);ctx.fill()}}
    ctx.fillStyle=sh;rr(-.22,-1.5,.44,.54,.1);pattern(tm,gk,-.22,-1.5,.44,.54);
    if(back){ctx.fillStyle=cd(sh,'#ffffff')<200?'#14213d':'#ffffff';ctx.font='800 .3px "Saira Condensed",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p.num,0,-1.22)}
    else{ctx.fillStyle=so;ctx.beginPath();ctx.arc(-.1,-1.38,.035,0,7);ctx.fill()}
    ctx.fillStyle=sk;ctx.beginPath();ctx.arc(0,-1.66,.13,0,7);ctx.fill();
    ctx.fillStyle=p.hair;ctx.beginPath();if(back)ctx.arc(0,-1.67,.135,0,7);else ctx.arc(0,-1.69,.135,Math.PI*1.05,Math.PI*1.95);ctx.fill();
  }
  ctx.globalAlpha=1;ctx.lineCap='butt';
}
const shadeC=c=>{const h=hx(c);return`rgb(${h.map(v=>v*.78|0).join(',')})`};
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.fill()}
function pattern(tm,gk,x,y,w,h){if(!tm.pat||gk)return;ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();if(tm.pat==='str'){ctx.fillStyle=tm.pc;for(let k=x+.04;k<x+w;k+=.12)ctx.fillRect(k,y,.05,h)}else{ctx.fillStyle='#e21d2a';for(let i=0;i*.08<w;i++)for(let j=0;j*.08<h;j++)if((i+j)%2===0)ctx.fillRect(x+i*.08,y+j*.08,.08,.08)}ctx.restore()}
function drawBall(b,dt){
  const sp=Math.hypot(b.vx,b.vy);b.rot=(b.rot||0)+sp*dt/.22;
  ctx.setTransform(DPR,0,0,DPR,0,0);
  const x=SX(b.x),y=SY(b.y,b.z+.3),r=Math.max(3,S*.3);
  if(!b.owner&&sp>15){ctx.strokeStyle='#ffffff40';ctx.lineWidth=r*1.2;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-b.vx*.04*S,y-b.vy*.04*S*TY+b.vz*.04*S*ZK);ctx.stroke();ctx.lineCap='butt'}
  const g=ctx.createRadialGradient(x-r*.35,y-r*.35,r*.1,x,y,r);g.addColorStop(0,'#ffffff');g.addColorStop(1,'#bfc3c9');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();
  const ang=Math.atan2(b.vy,b.vx);ctx.fillStyle='#22262b';
  for(let k=0;k<3;k++){const o=Math.sin(b.rot+k*2.1)*r*.55;if(Math.cos(b.rot+k*2.1)<-.2)continue;ctx.beginPath();ctx.arc(x+Math.cos(ang)*o+Math.cos(ang+1.57)*(k-1)*r*.45,y+Math.sin(ang)*o*TY+Math.sin(ang+1.57)*(k-1)*r*.45,r*.22,0,7);ctx.fill()}
}
function drawMini(){
  const mw=document.documentElement.classList.contains('tv')?Math.round(CW<1200?150:Math.max(170,CW*.15)):CW<520?Math.max(76,Math.round(CW*.22)):TOUCH||CW<700?112:CW>1600?200:160,mh=mw*68/105,x0=CW-mw-10,y0=10,k=mw/105;
  ctx.setTransform(DPR,0,0,DPR,0,0);
  ctx.fillStyle='#03100acc';ctx.fillRect(x0-4,y0-4,mw+8,mh+8);ctx.strokeStyle='#ffffff99';ctx.lineWidth=1;ctx.strokeRect(x0,y0,mw,mh);
  ctx.beginPath();ctx.moveTo(x0+mw/2,y0);ctx.lineTo(x0+mw/2,y0+mh);ctx.stroke();ctx.strokeRect(x0,y0+(34-20.16)*k,16.5*k,40.32*k);ctx.strokeRect(x0+mw-16.5*k,y0+(34-20.16)*k,16.5*k,40.32*k);
  for(const tm of G.teams){for(const p of tm.pl){ctx.fillStyle=p.role==='GK'?tm.gkc:tm.sh;ctx.beginPath();ctx.arc(x0+p.x*k,y0+p.y*k,2.6,0,7);ctx.fill();ctx.strokeStyle='#000a';ctx.stroke()}}
  for(const[tm]of G.ctl){const c=tm.ctrl;if(c){ctx.strokeStyle=tm===G.A?'#3ad0ff':'#ff6b5a';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x0+c.x*k,y0+c.y*k,4.5,0,7);ctx.stroke()}}
  const b=G.ball;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x0+b.x*k,y0+b.y*k,2.4,0,7);ctx.fill();
  if(R3.ok)return;const vw=CW/S,vh=CH/(S*TY);ctx.strokeStyle='#ffd23f';ctx.lineWidth=1;ctx.strokeRect(x0+(cam.x-vw/2)*k,y0+(cam.y-vh/2)*k,vw*k,vh*k);
}
function updFX(dt){
  for(const p of FX){p.l-=dt;if(p.k==='smoke'){p.h+=dt*1.2;p.x+=dt*.6;p.r+=dt*.5}else if(p.k==='flare'&&rnd()<dt*6)FX.push({k:'smoke',x:p.x,h:p.h+.5,r:.6,l:3})}
  FX=FX.filter(p=>p.l>0);if(FX.length>400)FX.splice(0,FX.length-400);
  if(G.wave!=null){G.wave+=dt*14;if(G.wave>125)G.wave=null}
}
function flashes(n){if(R3.ok)return R3.flash(n);for(let i=0;i<n;i++)FX.push({k:'flash',x:cam.x+(rnd()-.5)*CW/S,h:1+rnd()*8.5,l:.05+rnd()*.12})}
function flares(){if(R3.ok)return R3.flare();for(let i=0;i<6;i++)FX.push({k:'flare',x:cam.x+(rnd()-.5)*CW/S*1.2,h:1+rnd()*7,l:4+rnd()*2,c:rnd()<.5?'#ff3b1f':'#ffb300'})}
/* ---------- rendu 3D (Three.js) ---------- */
const R3={ok:false};
function initR3(){
  if(R3.ok)return true;if(!window.THREE)return false;
  try{
  const T=THREE;
  const old=$('#gl'),gl=old.cloneNode();old.replaceWith(gl);
  const rd=new T.WebGLRenderer({canvas:gl,antialias:!ECO(),powerPreference:'high-performance'});
  rd.setPixelRatio(Math.min(2,devicePixelRatio||1));rd.outputEncoding=T.sRGBEncoding;rd.toneMapping=T.ACESFilmicToneMapping;rd.toneMappingExposure=1.0;rd.shadowMap.enabled=true;rd.shadowMap.type=ECO()?T.BasicShadowMap:T.PCFSoftShadowMap;
  const sc=new T.Scene();R3.sc=sc;sc.background=new T.Color(0x060a14);sc.fog=new T.Fog(0x060a14,110,260);
  const cam=new T.PerspectiveCamera(32,1,.5,500);R3.cam=cam;{const rc=new T.Raycaster(),pl=new T.Plane(new T.Vector3(0,1,0),0),v=new T.Vector3(),n=new T.Vector2();R3.pick=(cx,cy)=>{const el=document.getElementById('gl'),r=el.getBoundingClientRect();n.set((cx-r.left)/r.width*2-1,-((cy-r.top)/r.height)*2+1);rc.setFromCamera(n,cam);if(!rc.ray.intersectPlane(pl,v))return null;return{x:v.x+52.5,y:v.z+34}}}
  const W=(x,y,z=0)=>new T.Vector3(x-52.5,z,y-34);
  const MATS=new Map();const lam=(c,o)=>{const k=c+(o?JSON.stringify(o):'');if(!MATS.has(k))MATS.set(k,new T.MeshLambertMaterial(Object.assign({color:c},o||{})));return MATS.get(k)};
  const ctex=(w,h,fn,rx,ry)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=rd.capabilities.getMaxAnisotropy();if(rx){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry||1)}t.canvas=c;return t};
  const glow=ctex(128,128,(c,w,h)=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.2,'rgba(255,250,225,.7)');g.addColorStop(1,'rgba(255,240,200,0)');c.fillStyle=g;c.fillRect(0,0,w,h)});
  const soft=ctex(64,64,(c,w,h)=>{const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,w,h)});
  // lumières
  const hemi=new T.HemisphereLight(0xc8d8ff,0x203a20,.62);sc.add(hemi);
  const sun=new T.DirectionalLight(0xfff6e8,.85);sun.castShadow=true;R3.sun=sun;const sm=TOUCH||ECO()?1024:2048;sun.shadow.mapSize.set(sm,sm);
  Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:10,far:140});sun.shadow.bias=-.0005;sc.add(sun);sc.add(sun.target);
  const fill=new T.DirectionalLight(0xdde6ff,.35);fill.position.set(-40,50,-30);sc.add(fill);
  // pelouse
  const grass=ctex(2048,1390,(c,w,h)=>{const k=w/115,k0=k;c.fillStyle='#1e5e32';c.fillRect(0,0,w,h);
    for(let i=0;i<20;i++){c.fillStyle=i%2?'#2e8a46':'#277a3e';c.fillRect((5+i*PW/20)*k,0,PW/20*k+1,h)}
    for(let i=0;i<9;i++){c.fillStyle=i%2?'#ffffff08':'#00000008';c.fillRect(0,(5+i*PH/9)*k,w,PH/9*k)}
    const d=c.getImageData(0,0,w,h),a=d.data;for(let i=0;i<a.length;i+=4){const n=(rnd()-.5)*22;a[i]+=n*.6;a[i+1]+=n;a[i+2]+=n*.4}c.putImageData(d,0,0);
    for(let k=0;k<900;k++){const gx=rnd()<.5?5+rnd()*6:5+PW-rnd()*6,gy=5+34+(rnd()-.5)*(k%3?10:18);c.fillStyle=`rgba(${110+rnd()*30|0},${95+rnd()*20|0},55,${.08+rnd()*.12})`;c.beginPath();c.arc(gx*k0,gy*k0,(.15+rnd()*.5)*k0,0,7);c.fill()}
    for(const[x,y,r]of[[5+3,5+34,6],[5+PW-3,5+34,6],[5+11,5+34,3],[5+PW-11,5+34,3],[5+52.5,5+34,4]]){const g=c.createRadialGradient(x*k,y*k,0,x*k,y*k,r*k);g.addColorStop(0,'rgba(120,105,60,.45)');g.addColorStop(1,'rgba(120,105,60,0)');c.fillStyle=g;c.fillRect((x-r)*k,(y-r)*k,2*r*k,2*r*k)}});
  const gpm=new T.MeshLambertMaterial({map:grass});gpm.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}')
    .replace('#include <map_fragment>','#include <map_fragment>\n{vec2 q=vWp.xz;float n=gn(q*.08)*.5+gn(q*.35)*.3+gn(q*2.2)*.2;float fine=gn(q*9.)*.5+gn(q*23.)*.5;diffuseColor.rgb*=.9+.18*n+.07*(fine-.5);float st=mod(floor((vWp.x+60.)/5.25),2.);vec3 vd=normalize(cameraPosition-vWp);diffuseColor.rgb*=1.+(st-.5)*.16*clamp(vd.x*1.6,-1.,1.);float d=length(cameraPosition-vWp);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.93,1.,.95),clamp(d/90.,0.,.5));}');};
  const gp=new T.Mesh(new T.PlaneGeometry(115,78),gpm);gp.rotation.x=-Math.PI/2;gp.receiveShadow=true;sc.add(gp);
  const det=ctex(256,256,(c,w,h)=>{const d=c.createImageData(w,h),a=d.data;for(let i=0;i<a.length;i+=4){const v=rnd();a[i]=v<.5?8:130;a[i+1]=v<.5?38:175;a[i+2]=v<.5?8:70;a[i+3]=rnd()*70}c.putImageData(d,0,0)},46,31);
  const dpl=new T.Mesh(new T.PlaneGeometry(115,78),new T.MeshBasicMaterial({map:det,transparent:true,depthWrite:false,opacity:.5}));dpl.rotation.x=-Math.PI/2;dpl.position.y=.005;sc.add(dpl);
  const sur=new T.Mesh(new T.PlaneGeometry(300,240),lam('#173b24'));sur.rotation.x=-Math.PI/2;sur.position.y=-.02;sur.receiveShadow=true;sc.add(sur);
  const track=new T.Mesh(new T.PlaneGeometry(131,94),lam('#1b4a2b'));track.rotation.x=-Math.PI/2;track.position.y=-.015;sc.add(track);
  // lignes
  const lm=new T.MeshBasicMaterial({color:0xf2f2ee,polygonOffset:true,polygonOffsetFactor:-2});const LW=.12;
  const strip=(x1,y1,x2,y2)=>{const l=Math.hypot(x2-x1,y2-y1),m=new T.Mesh(new T.PlaneGeometry(l+LW,LW),lm);m.rotation.x=-Math.PI/2;m.rotation.z=-Math.atan2(y2-y1,x2-x1);const c=W((x1+x2)/2,(y1+y2)/2,.012);m.position.copy(c);sc.add(m)};
  const arc=(x,y,r,a0,al)=>{const m=new T.Mesh(new T.RingGeometry(r-LW/2,r+LW/2,64,1,a0,al),lm);m.rotation.x=-Math.PI/2;m.position.copy(W(x,y,.012));sc.add(m)};
  const rect=(x,y,w,h)=>{strip(x,y,x+w,y);strip(x,y+h,x+w,y+h);strip(x,y,x,y+h);strip(x+w,y,x+w,y+h)};
  rect(0,0,PW,PH);strip(52.5,0,52.5,PH);arc(52.5,34,9.15,0,7);arc(52.5,34,.01,0,7);
  const spot=(x,y)=>{const m=new T.Mesh(new T.CircleGeometry(.2,16),lm);m.rotation.x=-Math.PI/2;m.position.copy(W(x,y,.012));sc.add(m)};spot(52.5,34);spot(11,34);spot(94,34);
  rect(0,34-20.16,16.5,40.32);rect(PW-16.5,34-20.16,16.5,40.32);rect(0,34-9.16,5.5,18.32);rect(PW-5.5,34-9.16,5.5,18.32);
  arc(11,34,9.15,-.927,1.854);arc(94,34,9.15,Math.PI-.927,1.854);
  for(const[x,y]of[[0,0],[PW,0],[0,PH],[PW,PH]]){const sx=x?-1:1,sz=y?1:-1;arc(x,y,1,Math.atan2(-(y?-1:1),sx)-Math.PI/4,Math.PI/2);
    const fl=new T.Mesh(new T.CylinderGeometry(.025,.025,1.5,6),lam('#dddddd'));fl.position.copy(W(x,y,.75));sc.add(fl);
    const fg=new T.Mesh(new T.PlaneGeometry(.45,.32),new T.MeshLambertMaterial({color:'#ffd23f',side:T.DoubleSide}));fg.position.copy(W(x,y,1.33));fg.position.x+=.23*sx;sc.add(fg)}
  // panneaux LED
  const led=ctex(1024,64,(c,w,h)=>{c.fillStyle='#05070d';c.fillRect(0,0,w,h);c.font='800 44px "Saira Condensed",Impact,sans-serif';c.textBaseline='middle';for(let i=0;i<4;i++){c.fillStyle=i%2?'#ffd23f':'#ffffff';c.fillText('F2A FOOTBALL ARENA 27',i*256+16,34,224)}},6,1);
  const ledM=new T.MeshBasicMaterial({map:led});
  const board=(x,y,len,rot)=>{const m=new T.Mesh(new T.BoxGeometry(len,.9,.12),ledM);m.position.copy(W(x,y,.45));m.rotation.y=rot;sc.add(m)};
  board(52.5,-4.5,104,0);board(52.5,PH+4.5,104,0);board(-4.5,34,44,Math.PI/2);board(PW+4.5,34,44,Math.PI/2);
  // tribunes
  const seat=ctex(64,64,(c,w,h)=>{c.fillStyle='#1d2530';c.fillRect(0,0,w,h);c.fillStyle='#2c3644';for(let y=0;y<h;y+=16)c.fillRect(0,y,w,7)},30,12);
  const conc=lam('#3a3f47'),roofM=lam('#14181f',{side:T.DoubleSide}),wallM=lam('#262c35');
  const headTex=ctex(32,32,(c)=>{c.fillStyle='#fff';c.beginPath();c.arc(16,16,14,0,7);c.fill()});
  // ---- public : supporters individuels (tenues, tailles, humeurs, désynchronisés) ----
  const fanPos=[],fanCol=[],fanBase=[],fanX=[],fanSk=[],fanHr=[],fanSc=[],fanCl=[],fanPn=[],fanFx=[],fanR=[],fanTf=[];
  const SKC=['#f1c7a5','#e0ac83','#c68a5e','#9b6a43','#6e4a2e','#4a3020'].map(c=>new T.Color(c)),HRC=['#1a1410','#2b1d14','#4a3322','#7a5a36','#c9a46a','#8a8a8a'].map(c=>new T.Color(c));
  const neutral=['#e8e2d6','#30343a','#ffffff','#2c3e50','#7f8c8d','#c0392b','#2c6fbb','#e0e0e0','#556b2f','#4a4a52','#d9cbb0','#1f1f24'].map(c=>new T.Color(c));
  const JK=['#1c1f26','#2b2f38','#3b3f46','#20304a','#4a3b2c','#5a5f66','#111111','#6b2b2b'].map(c=>new T.Color(c)),PN=['#1f2a44','#2a3550','#1c1c1f','#3a3a40','#4b4136','#2f3d5c','#5d6a7a'].map(c=>new T.Color(c));
  const COLD=G.wx&&(G.wx.w==='froid'||G.wx.w==='pluie'),HOT=G.wx&&G.wx.w==='chaud';
  const DESK=!TOUCH&&innerWidth>=900&&cfg.stad!=='simple'&&!ECO();let standTeam=null,curStand=0,fanTeam=0,stCorner=0;const cA=new T.Color(G.A.sh),cB=new T.Color(G.B.sh),cA2=new T.Color(G.A.so||G.A.sh),cB2=new T.Color(G.B.so||G.B.sh);
  const fanColor=(x,ultra)=>{const k=standTeam||(rnd()<.7?'A':rnd()<.6?'B':null);const r=rnd();fanTeam=k==='A'?1:k==='B'?2:0;
    if(k){const tm=k==='A'?cA:cB,t2=k==='A'?cA2:cB2;if(!standTeam&&r<.25){fanTeam=0;return neutral[(rnd()*neutral.length)|0]}return ultra?(r<.88?tm:t2):(r<.55?tm:r<.68?t2:neutral[(rnd()*neutral.length)|0])}return neutral[(rnd()*neutral.length)|0]};
  // tifos : mosaïque de cartons par supporter, échantillonnée sur un dessin
  const tifoPix=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');draw(x,w,h);const d=x.getImageData(0,0,w,h).data;return(u,v)=>{const i=((Math.min(h-1,Math.max(0,v*h|0)))*w+Math.min(w-1,Math.max(0,u*w|0)))*4;return[d[i]/255,d[i+1]/255,d[i+2]/255]}};
  const nameUp=s=>(s||'').toUpperCase();
  const tifoFar=tifoPix(248,64,(c,w,h)=>{c.fillStyle=G.A.sh;c.fillRect(0,0,w,h);c.fillStyle=G.A.so||'#fff';for(let i=-4;i<w/12+4;i++){c.beginPath();c.moveTo(i*24,0);c.lineTo(i*24+12,0);c.lineTo(i*24-8,h);c.lineTo(i*24-20,h);c.fill()}
    c.fillStyle=G.A.sh;c.fillRect(0,h*.18,w,h*.64);c.fillStyle=G.A.so&&G.A.so!==G.A.sh?G.A.so:'#ffffff';c.font='bold '+(h*.52|0)+'px Arial Black,Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('ALLEZ '+nameUp(G.A.T.n),w/2,h*.52,w*.94)});
  const tifoEnd=tm=>tifoPix(160,60,(c,w,h)=>{const a=tm.sh,b=tm.so&&tm.so!==tm.sh?tm.so:'#ffffff';for(let i=0;i<8;i++){c.fillStyle=i%2?b:a;c.fillRect(i*w/8,0,w/8+1,h)}c.fillStyle=a;c.beginPath();c.arc(w/2,h/2,h*.46,0,7);c.fill();c.strokeStyle=b;c.lineWidth=4;c.stroke();
    c.fillStyle=b;c.font='bold '+(h*.36|0)+'px Arial Black,Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(tm.T.c,w/2,h*.52)});
  const TIF={far:tifoFar,A:tifoEnd(G.A),B:tifoEnd(G.B)};
  const flagSpots=[];
  function stand(cx,cy,rotY,L){
    const g=new T.Group();g.position.copy(W(cx,cy,0));g.rotation.y=rotY;sc.add(g);const sk=standTeam||'far',tif=TIF[sk];
    const tier=(d0,d1,y0,y1)=>{const D=d1-d0,H=y1-y0,len=Math.hypot(D,H);const m=new T.Mesh(new T.PlaneGeometry(L,len),new T.MeshLambertMaterial({map:seat}));m.rotation.x=-Math.atan2(D,H);m.position.set(0,(y0+y1)/2,-(d0+d1)/2);m.receiveShadow=true;g.add(m);
      if(!R3.aisM)R3.aisM=new T.MeshLambertMaterial({color:'#8a8d92'});for(let xa=-L/2+6.5;xa<L/2;xa+=13){if(standTeam&&d0<2&&Math.abs(xa)<L*.24)continue;const a=new T.Mesh(new T.PlaneGeometry(1.05,len),R3.aisM);a.position.set(xa,0,.03);m.add(a)}
      const fw=new T.Mesh(new T.BoxGeometry(L,1.3,.4),wallM);fw.position.set(0,y0-.1,-d0);g.add(fw);
      for(let d=d0+.5;d<d1;d+=.8){const y=y0+(d-d0)/D*H;for(let x=-L/2+.4;x<L/2;x+=.52){if(Math.abs(((x+L/2)%13)-6.5)<.55&&!(standTeam&&d0<2&&Math.abs(x)<L*.24))continue;const ultra=standTeam&&d0<2&&Math.abs(x)<L*.24?1:0;if(rnd()<(ultra?.02:.07))continue;
        const v=new T.Vector3(x+(rnd()-.5)*.18,y+.55,-d);fanPos.push(v.x,v.y,v.z);fanBase.push(v.y);fanX.push(g);
        const c=fanColor(x,ultra);fanCol.push(c.r,c.g,c.b);const k=SKC[(rnd()*SKC.length)|0];fanSk.push(k.r,k.g,k.b);
        const hat=rnd()<(COLD?.45:.12),h=hat?(rnd()<.5&&fanTeam?(fanTeam===1?cA:cB):JK[(rnd()*JK.length)|0]):rnd()<.1?k:HRC[(rnd()*HRC.length)|0];fanHr.push(h.r,h.g,h.b);
        const jr=rnd(),sl=jr<(COLD?.6:HOT?.05:.25)?JK[(rnd()*JK.length)|0]:jr<(COLD?.8:HOT?.15:.45)?c:k;fanCl.push(sl.r,sl.g,sl.b);
        const pn=PN[(rnd()*PN.length)|0];fanPn.push(pn.r,pn.g,pn.b);fanSc.push(rnd()<(ultra?.6:COLD?.35:.2)?1:0);
        const sz=rnd()<.06?.78+rnd()*.08:.9+rnd()*.2;fanFx.push(fanTeam,ultra,!standTeam&&!ultra&&rnd()<.7?1:standTeam&&!ultra&&rnd()<.3?1:0,sz);
        fanR.push(rnd(),rnd(),rnd(),rnd());
        const tu=(x+L/2)/L,tv=(d-1)/30,tc=tif(sk==='B'?1-tu:tu,1-tv);fanTf.push(tc[0],tc[1],tc[2],1);
        if(ultra&&rnd()<.035)flagSpots.push({g,x:v.x,y:v.y,z:v.z,t:fanTeam});else if(!standTeam&&rnd()<.0035)flagSpots.push({g,x:v.x,y:v.y,z:v.z,t:fanTeam||1})}}};
    tier(1,15,1.2,9.5);
    const walk=new T.Mesh(new T.BoxGeometry(L,.3,2.5),conc);walk.position.set(0,9.6,-16.2);g.add(walk);
    const band=new T.Mesh(new T.BoxGeometry(L,1.6,.5),new T.MeshBasicMaterial({map:led}));band.position.set(0,11,-17.4);g.add(band);
    tier(17.5,31,12,23);
    const T3=DESK&&!stCorner;if(T3){const w2=new T.Mesh(new T.BoxGeometry(L,.3,2.2),conc);w2.position.set(0,23.6,-32);g.add(w2);const b2=new T.Mesh(new T.BoxGeometry(L,1.2,.4),new T.MeshBasicMaterial({map:led}));b2.position.set(0,24.6,-33.1);g.add(b2);tier(33.5,44,25.2,33)}
    const RH=T3?37:28.5,BK=T3?45:32,RD=T3?44:30;
    const back=new T.Mesh(new T.PlaneGeometry(L,RH+2),wallM);back.position.set(0,(RH+2)/2,-BK);g.add(back);
    const roof=new T.Mesh(new T.PlaneGeometry(L,RD),roofM);roof.rotation.x=-Math.PI/2+.12;roof.position.set(0,RH,-BK+RD/2+2);g.add(roof);
    const edge=new T.Mesh(new T.BoxGeometry(L,.35,.35),new T.MeshBasicMaterial({color:0xfff3d0}));edge.position.set(0,RH-1.6,-BK+RD+1.2);g.add(edge);
    for(let x=-L/2+6;x<L/2;x+=12){const p=new T.Mesh(new T.BoxGeometry(.5,RH+2,.5),conc);p.position.set(x,(RH+2)/2-1,-BK+.5);g.add(p)}
    if(DESK){// charpente métallique sous le toit (poutres en treillis + rampe lumineuse)
      const stl=lam('#9aa3ad'),zf=-BK+RD+1.2,yf=RH-1.6,zb=-BK+1,yb=RH+1.6,ln=Math.hypot(zf-zb,yf-yb),an=Math.atan2(yf-yb,zf-zb);
      for(let x=-L/2+6;x<=L/2-5;x+=12){const bm=new T.Mesh(new T.BoxGeometry(.35,.9,ln),stl);bm.position.set(x,(yf+yb)/2-.6,(zf+zb)/2);bm.rotation.x=-an;g.add(bm);
        for(let k=1;k<6;k++){const t=k/6,d=new T.Mesh(new T.BoxGeometry(.12,1.6,.12),stl);d.position.set(x,yb+(yf-yb)*t-1.3,zb+(zf-zb)*t);d.rotation.x=(k%2?.6:-.6);g.add(d)}}
      const ch=new T.Mesh(new T.BoxGeometry(L,.5,.5),stl);ch.position.set(0,yf-1.1,zf-.2);g.add(ch);
      const lb=new T.Mesh(new T.BoxGeometry(L*.96,.28,.5),new T.MeshBasicMaterial({color:0xfffbe8}));lb.position.set(0,yf-1.55,zf-1.5);g.add(lb);
      const fac=new T.Mesh(new T.BoxGeometry(L,2.2,.3),new T.MeshLambertMaterial({color:'#e9edf2'}));fac.position.set(0,yf+.5,zf+.15);g.add(fac)}
    // banderoles sur le muret
    const tms=standTeam?[standTeam==='A'?G.A:G.B]:[G.A,G.B,G.A];const nb=stCorner?0:standTeam?3:5;
    for(let i=0;i<nb;i++){const tm=tms[i%tms.length],txt=standTeam?(i===1?'ULTRAS '+nameUp(tm.T.c):i===0?'ALLEZ '+nameUp(tm.T.n):'ON CHANTE POUR TOI'):(i%2?'FIERS DE NOS COULEURS':'ALLEZ '+nameUp(tm.T.n));
      const tx=ctex(512,64,(c,w,h)=>{c.fillStyle=i%2&&tm.so?tm.so:tm.sh;c.fillRect(0,0,w,h);c.fillStyle=i%2?tm.sh:(tm.so&&tm.so!==tm.sh?tm.so:'#fff');c.font='bold 40px Arial Black,Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(txt,w/2,h/2+2,w*.94);c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=4;c.strokeRect(2,2,w-4,h-4)},1,1);
      const bw=Math.min(18,L/(nb+1)),m=new T.Mesh(new T.PlaneGeometry(bw,bw/8),new T.MeshLambertMaterial({map:tx}));m.position.set((i-(nb-1)/2)*L/(nb+.4),1.15,-.78);m.rotation.x=-.05;g.add(m)}
    return g;
  }
  const fstand=stand(52.5,-9,0,124);
  standTeam='A';stand(-10,34,Math.PI/2,80);standTeam='B';stand(PW+10,34,-Math.PI/2,80);standTeam=null;
  if(DESK){stCorner=1;stand(-13.5,-12.5,Math.PI/4,26);stand(PW+13.5,-12.5,-Math.PI/4,26);stand(-13.5,PH+12.5,3*Math.PI/4,26);stand(PW+13.5,PH+12.5,-3*Math.PI/4,26);stCorner=0;stand(52.5,PH+16,Math.PI,118)}
  const nb=new T.Mesh(new T.BoxGeometry(124,3,8),wallM);nb.position.copy(W(52.5,PH+13,1.5));sc.add(nb);
  const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(fanPos,3));fg.setAttribute('color',new T.Float32BufferAttribute(fanCol,3));
  {const p=fg.attributes.position.array,v=new T.Vector3();for(let i=0;i<p.length/3;i++){const gr=fanX[i];v.set(p[i*3],p[i*3+1],p[i*3+2]);gr.updateMatrixWorld();v.applyMatrix4(gr.matrixWorld);p[i*3]=v.x;p[i*3+1]=v.y;p[i*3+2]=v.z;fanBase[i]=v.y}}
  const FA=(n,a,k)=>fg.setAttribute(n,new T.Float32BufferAttribute(a,k));FA('skin',fanSk,3);FA('hair',fanHr,3);FA('scarf',fanSc,1);FA('cl',fanCl,3);FA('pn',fanPn,3);FA('fx',fanFx,4);FA('rr',fanR,4);FA('tf',fanTf,4);
  // drapeaux agités dans les tribunes
  {const fl=[],uv=[],ph=[],idx=[],tex=ctex(256,128,(c,w,h)=>{for(const[k,tm]of[[0,G.A],[1,G.B]]){const a=tm.sh,b=tm.so&&tm.so!==tm.sh?tm.so:'#ffffff';const x0=k*w/2;c.fillStyle=a;c.fillRect(x0,0,w/2,h);c.fillStyle=b;c.fillRect(x0+w/6,0,w/6,h);c.fillStyle=a;c.beginPath();c.arc(x0+w/4,h/2,h*.2,0,7);c.fill()}},1,1);
    const v=new T.Vector3(),R=new T.Vector3();let n=0;
    for(const s of flagSpots){v.set(s.x,s.y,s.z);s.g.updateMatrixWorld();v.applyMatrix4(s.g.matrixWorld);R.set(1,0,0).applyQuaternion(s.g.quaternion);const W2=2.2,H2=1.4,top=v.y+2.9,p0=rnd()*6.3,u0=s.t===2?.5:0;
      for(let j=0;j<=4;j++)for(let i=0;i<=8;i++){const a=i/8,b=j/4;fl.push(v.x+R.x*a*W2,top-b*H2,v.z+R.z*a*W2);uv.push(u0+a*.5,1-b);ph.push(p0,a)}
      for(let j=0;j<4;j++)for(let i=0;i<8;i++){const q=n+j*9+i;idx.push(q,q+9,q+1,q+1,q+9,q+10)}n+=45;
      fl.push(v.x-.03,v.y-.2,v.z,v.x+.03,v.y-.2,v.z,v.x+.03,top+.1,v.z,v.x-.03,top+.1,v.z);uv.push(0,0,0,0,0,0,0,0);ph.push(p0,-1,p0,-1,p0,-1,p0,-1);idx.push(n,n+1,n+2,n,n+2,n+3);n+=4}
    if(n){const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(fl,3));ge.setAttribute('uv',new T.Float32BufferAttribute(uv,2));ge.setAttribute('ph',new T.Float32BufferAttribute(ph,2));ge.setIndex(idx);
      R3.flagU={uT:{value:0},uM:{value:tex},uEx:{value:0}};
      const fm=new T.ShaderMaterial({uniforms:R3.flagU,side:T.DoubleSide,vertexShader:`attribute vec2 ph;uniform float uT,uEx;varying vec2 vU;varying float vP,vS;void main(){vec3 p=position;vU=uv;vP=ph.y;float a=max(ph.y,0.);float sw=sin(uT*(1.3+uEx)+ph.x)*(.5+uEx*.6);
        p.z+=sin(uT*5.+ph.x-a*6.)*a*.35+sw*a*.9;p.x+=sw*a*.15;p.y+=cos(uT*1.3+ph.x)*a*.2*uEx;vS=.75+.25*cos(uT*5.+ph.x-a*6.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
        fragmentShader:`uniform sampler2D uM;varying vec2 vU;varying float vP,vS;void main(){if(vP<0.){gl_FragColor=vec4(.25,.25,.25,1.);return;}gl_FragColor=vec4(texture2D(uM,vU).rgb*vS*.9,1.);}`});
      const mesh=new T.Mesh(ge,fm);mesh.frustumCulled=false;sc.add(mesh)}}
  // atlas des poses : rendu du modèle humain (marqueurs de couleur + ombrage)
  const NC=16;let fanAtlas=null,fanShade=null;
  if(MX.ok){try{const mkRT=()=>{const r=new T.WebGLRenderTarget(NC*128,256);r.texture.generateMipmaps=true;r.texture.minFilter=T.LinearMipmapLinearFilter;r.texture.anisotropy=4;return r};const RT=mkRT(),RS=mkRT();const s2=new T.Scene(),cam2=new T.OrthographicCamera(-.6,.6,2,-.4,-10,10);cam2.position.set(0,0,5);
    const root=T.SkeletonUtils.clone(MX.tpl),k=1.75/MX.H;root.scale.setScalar(k);const mk=[[1,0,0],[0,0,.55],[0,0,.35],[0,1,0],[0,0,.2],[0,0,1],[0,1,0],[0,0,.8]];
    const mats=[],shMat=new T.MeshLambertMaterial({color:0xffffff,skinning:true});
    root.traverse(o=>{if(!o.isSkinnedMesh)return;const R=MX.reg[o.userData.mi],src=o.geometry,ge=new T.BufferGeometry();for(const n in src.attributes)ge.setAttribute(n,src.attributes[n]);ge.setIndex(src.index);const ca=new Float32Array(R.length*3);for(let i=0;i<R.length;i++){const c=mk[R[i]];ca[i*3]=c[0];ca[i*3+1]=c[1];ca[i*3+2]=c[2]}ge.setAttribute('color',new T.BufferAttribute(ca,3));o.geometry=ge;o.material=new T.MeshBasicMaterial({vertexColors:true,skinning:true});mats.push(o);o.frustumCulled=false});
    s2.add(root);const dl=new T.DirectionalLight(0xffffff,.85);dl.position.set(-1.5,2.5,3);s2.add(dl);s2.add(new T.AmbientLight(0xffffff,.35));
    const bn=n=>root.getObjectByName('mixamorig'+n);const mx=new T.AnimationMixer(root);
    const arm=(s,a,f)=>{const S=s==='L'?1:-1,P=s==='L'?'Left':'Right';if(a){mxAim(bn(P+'Arm'),bn(P+'ForeArm'),a[0]*S,a[1],a[2])}if(f){mxAim(bn(P+'ForeArm'),bn(P+'Hand'),f[0]*S,f[1],f[2])}};
    const both=(a,f)=>{arm('L',a,f);arm('R',a,f)};
    const POSES=[
      ['idle',.3,null],['idle',1.4,()=>{bn('Spine').rotation.z+=.05}],
      ['idle',.3,()=>both([.15,-.9,.35],[-.95,.1,.4])],
      ['idle',.3,()=>both([.28,-.72,.62],[-.28,.3,.9])],['idle',.3,()=>both([.24,-.68,.68],[-.78,.3,.55])],
      ['idle',.3,()=>both([.85,-.05,.35],[.05,1,.15])],['idle',.3,()=>both([.42,1,.12],[.35,1,.1])],['victory',1.6,null],
      ['idle',.3,()=>{both([.85,.5,.18],[-.9,.42,.05]);const h=bn('Head');h.rotation.x+=.25}],
      ['idle',.3,()=>both([.72,-.55,.45],[.5,.12,.85])],['idle',.3,()=>{arm('R',[-.25,.8,.6],[-.25,.8,.6])}],
      ['idle',.3,()=>both([.62,-.75,-.12],[-.63,-.78,0])],
      ['idle',.3,()=>{arm('R',[-.25,-.2,.95],[.1,.95,.3])}],['idle',.3,()=>both([.3,-.85,.45],[-.45,.65,.6])],['idle',2.2,null],['victory',.45,null]];
    const pose=(n,t,f)=>{mx.stopAllAction();const a=mx.clipAction(MX.clips[n]);a.reset();a.play();mx.setTime(t);root.updateMatrixWorld(true);if(f){f();root.updateMatrixWorld(true)}};
    const ac=rd.autoClear;rd.autoClear=false;
    for(const[RTx,shade]of[[RT,0],[RS,1]]){rd.setRenderTarget(RTx);rd.setClearColor(0x000000,0);rd.clear();for(const o of mats)o.material=shade?shMat:o.userData.mm||(o.userData.mm=o.material);
      POSES.forEach(([n,t,f],i)=>{pose(n,t,f);rd.setViewport(i*128,0,128,256);rd.setScissor(i*128,0,128,256);rd.setScissorTest(true);rd.render(s2,cam2)})}
    rd.setScissorTest(false);rd.setRenderTarget(null);rd.autoClear=ac;rd.setViewport(0,0,rd.domElement.width/rd.getPixelRatio(),rd.domElement.height/rd.getPixelRatio());
    fanAtlas=RT.texture;fanShade=RS.texture;R3.fanRT=[RT,RS];R3.rd=rd;R3.fanOk=1}catch(e){fanAtlas=null;R3.fanErr=e.message}}
  // humeur des tribunes : 0 calme 1 tension 2 occasion manquée 3 joie 4 abattement 5 colère
  const fanU={uT:{value:0},uEx:{value:0},uWave:{value:-999},uH:{value:800},uSz:{value:fanAtlas?2.05:1.05},uB:{value:.8},uA:{value:fanAtlas},uS:{value:fanShade},uMA:{value:new T.Vector4(0,0,99,0)},uMB:{value:new T.Vector4(0,0,99,0)},uTifo:{value:0},uBeat:{value:0}};
  const fanM=new T.ShaderMaterial({uniforms:fanU,transparent:false,
    vertexShader:`attribute vec3 color,skin,hair,cl,pn;attribute float scarf;attribute vec4 fx,rr,tf;uniform float uT,uEx,uWave,uH,uSz,uTifo,uBeat;uniform vec4 uMA,uMB;
    varying vec3 vC,vS,vH,vL,vP,vTf;varying float vCell,vSc,vD,vCut,vLean,vTif;
    float h1(float n){return fract(sin(n*91.7)*43758.5);}
    void main(){vec3 p=position;float team=fx.x,ultra=fx.y,seatF=fx.z,sz=fx.w;
      vec4 M=team>1.5?uMB:uMA;float neut=team<.5?.6:1.;
      float dl=rr.x*.9+(1.-rr.y)*.5;float el=M.z-dl;float mood=el>0.?M.x:M.y;float tt=el>0.?el:M.z+M.w;
      float temper=.35+.65*rr.y;float ph=rr.z*6.283;float t=uT+rr.z*40.;
      float cell=rr.z<.33?0.:rr.z<.66?1.:14.;if(rr.w<.12)cell=2.;if(rr.w>.93)cell=11.;if(fract(rr.x*13.7)<.05)cell=12.;
      float stand=1.-seatF;float jump=0.;
      float sway=sin(t*(.35+rr.w*.45))*.05+sin(t*1.7+ph)*.012;float lean=sin(t*(.25+rr.x*.3)+ph)*.04;
      float bob=0.;
      if(mood<.5){
        float clapOn=step(.965,fract(uT*.031+rr.z))+step(.55,uEx)*step(.5,rr.y);
        if(clapOn>.5){float c=fract(t*2.1);cell=c<.5?3.:4.;}
        stand=max(stand,smoothstep(.45+rr.y*.3,.75+rr.y*.3,uEx));
        if(ultra>.5){float beat=fract(uT*2.05+rr.x*.08);bob=1.;jump=(1.-abs(beat*2.-1.))*.18*temper;cell=rr.w<.5?(beat<.5?5.:6.):(beat<.5?3.:4.);if(rr.y<.15)cell=6.;}
      }else if(mood<1.5){stand=max(stand,smoothstep(.3,1.2,tt+rr.y*.4));float c=fract(t*2.2);cell=rr.w<.5?(c<.5?3.:4.):rr.w<.66?5.:rr.w<.82?13.:cell;
        if(ultra>.5){float beat=fract(uT*2.3+rr.x*.08);jump=(1.-abs(beat*2.-1.))*.22*temper;cell=beat<.5?5.:6.;}
      }else if(mood<2.5){stand=max(stand,smoothstep(0.,.35,tt));
        float up=tt<.18+rr.x*.2?5.:8.;cell=rr.w<.7*neut?up:rr.w<.85?9.:cell;
        if(tt>2.2+rr.y*1.2){float c=fract(t*2.4);cell=rr.w<.5?(c<.5?3.:4.):rr.w<.8?0.:9.;}
        jump=tt<.5?.06*temper*(1.-tt*2.):0.;
      }else if(mood<3.5){stand=max(stand,smoothstep(0.,.25,tt));float f=2.+rr.w*.8,j=abs(sin((t)*f*1.5708));float fade=1.-smoothstep(4.5,7.,tt-rr.y*2.);
        if(tt<.2+rr.x*.25)cell=5.;else{cell=rr.w<.15?10.:rr.w<.6?(j>.5?6.:7.):(j>.6?6.:5.);jump=j*(.25+.25*temper)*fade;}
        if(fade<.4){float c=fract(t*2.2);cell=c<.5?3.:4.;}
      }else if(mood<4.5){float s2=1.-smoothstep(1.5+rr.x*2.,3.5+rr.x*3.,tt);stand=max(1.-seatF,s2);
        cell=tt<4.+rr.y*3.?(rr.w<.4?8.:rr.w<.7?11.:rr.w<.8?2.:cell):(rr.w<.2?2.:cell);
      }else{stand=max(stand,smoothstep(0.,.4,tt));cell=tt<3.+rr.y*2.?(rr.w<.45?9.:rr.w<.7?10.:rr.w<.85?11.:cell):cell;}
      float w=exp(-pow((p.x+52.5-uWave-rr.x*1.5)/3.2,2.));if(w>.05){stand=1.;cell=w>.6?6.:5.;jump=max(jump,w*.45);}
      vTif=0.;if(uTifo>.01){float a=smoothstep(rr.x*.4,rr.x*.4+.15,uTifo);if(a>.5){vTif=1.;stand=1.;}}
      p.y+=jump+(uSz>1.5?.48:0.)-(1.-stand)*.42;p.x+=sway*.6;
      vCut=1.-(1.-stand)*.3;vLean=lean+sway*.25;vCell=cell;vSc=scarf;vC=color;vS=skin;vH=hair;vL=cl;vP=pn;vTf=tf.rgb;
      vec4 mv=modelViewMatrix*vec4(p,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;gl_PointSize=uSz*sz*projectionMatrix[1][1]*uH*.5/-mv.z;}`,
    fragmentShader:`uniform float uB;varying vec3 vC,vS,vH,vL,vP,vTf;varying float vCell,vSc,vD,vCut,vLean,vTif;
    float box(vec2 p,vec2 a,vec2 b){return step(a.x,p.x)*step(p.x,b.x)*step(a.y,p.y)*step(p.y,b.y);}
    void main(){vec2 q=gl_PointCoord;float dim=uB*(1.-clamp((vD-60.)/220.,0.,.45));
      if(vTif>.5){if(q.x<.22||q.x>.78||q.y>.5)discard;gl_FragColor=vec4(vTf*dim*.95,1.);return;}
      if(q.y>vCut)discard;float arm=step(4.5,vCell)*step(vCell,7.5)+step(9.5,vCell)*step(vCell,10.5);
      vec2 hd=q-vec2(.5,.27);float head=step(length(hd*vec2(1.,.9)),.105);
      float tor=box(q,vec2(.33,.4),vec2(.67,1.));float neck=box(q,vec2(.46,.34),vec2(.54,.42));
      float armUp=arm*(box(q,vec2(.25,.08),vec2(.33,.48))+box(q,vec2(.67,.08),vec2(.75,.48)));
      float armDn=(1.-arm)*(box(q,vec2(.26,.45),vec2(.33,.85))+box(q,vec2(.67,.45),vec2(.74,.85)));
      if(head+tor+neck+armUp+armDn<.5)discard;vec3 c=vC*(1.-.35*smoothstep(.45,1.,q.y));if(armUp+armDn>.5)c=vL*.85;if(head>.5){c=vS;if(hd.y<-.02)c=vH;}
      gl_FragColor=vec4(c*dim,1.);}`});
  if(fanAtlas){fanM.fragmentShader=`uniform float uB,uT;uniform sampler2D uA,uS;varying vec3 vC,vS,vH,vL,vP,vTf;varying float vCell,vSc,vD,vCut,vLean,vTif;
    void main(){vec2 q=gl_PointCoord;float dim=uB*(1.-clamp((vD-60.)/220.,0.,.45));
      if(vTif>.5){if(q.x<.2||q.x>.8||q.y>.52)discard;float e=step(.24,q.x)*step(q.x,.76)*step(.04,q.y);gl_FragColor=vec4(vTf*dim*(.8+.15*e),1.);return;}
      if(q.y>vCut)discard;
      float x=(q.x-.25)*2.+(1.-q.y)*vLean;if(x<0.||x>1.)discard;vec2 uv=vec2((vCell+x)/${NC}.,1.-q.y);
      vec4 t=texture2D(uA,uv);if(t.a<.4)discard;float sh=texture2D(uS,uv).r;float b=t.b;
      vec3 c=vC*t.r+vS*t.g*.95;c+=b>.9?vH:b>.67?vL:b>.45?vP:b>.27?vec3(.12):b>.1?vec3(.07):vec3(0.);
      if(vSc>.5&&(vCell>5.5&&vCell<6.5)&&q.y<.13&&q.y>.05&&q.x>.33&&q.x<.67)c=mix(vC,vec3(1.),step(.5,fract(q.x*14.)));
      c*=(.5+.62*sh)*dim;gl_FragColor=vec4(c,1.);}`;fanM.needsUpdate=true}
  const fans=new T.Points(fg,fanM);fans.frustumCulled=false;sc.add(fans);
  // pylônes
  const halos=[];
  for(const[x,y]of[[-14,-16],[PW+14,-16],[-14,PH+16],[PW+14,PH+16]]){
    const pole=new T.Mesh(new T.CylinderGeometry(.5,.9,40,8),conc);pole.position.copy(W(x,y,20));sc.add(pole);
    const head=new T.Mesh(new T.BoxGeometry(9,4.5,.8),new T.MeshBasicMaterial({color:0xfffbe8}));head.position.copy(W(x,y,41));head.lookAt(W(52.5,34,0));sc.add(head);
    const s=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xfff4d8,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:.9}));s.scale.set(26,26,1);s.position.copy(W(x,y,41));sc.add(s);halos.push(s);
  }
  // écran géant
  const scr=ctex(512,256,()=>{});const scrM=new T.MeshBasicMaterial({map:scr});
  for(const[x,r]of[[PW+16,-Math.PI/2],[-16,Math.PI/2]]){const fr=new T.Mesh(new T.BoxGeometry(14.5,7.5,.6),lam('#111'));fr.position.copy(W(x,34,34));fr.rotation.y=r;sc.add(fr);const m=new T.Mesh(new T.PlaneGeometry(13.5,6.75),scrM);m.position.copy(W(x+(x>0?-.35:.35),34,34));m.rotation.y=r;sc.add(m)}
  // bancs de touche
  for(const x of[44,61]){const g=new T.Group();g.position.copy(W(x,-3.4,0));sc.add(g);
    const bk=new T.Mesh(new T.BoxGeometry(6,2.2,.15),lam('#1c2b3a'));bk.position.set(0,1.1,-.9);g.add(bk);
    const rf=new T.Mesh(new T.BoxGeometry(6,.08,1.9),new T.MeshLambertMaterial({color:'#9fc3e6',transparent:true,opacity:.45}));rf.position.set(0,2.2,0);g.add(rf);
    const st=new T.Mesh(new T.BoxGeometry(5.6,.45,.6),lam('#b3261e'));st.position.set(0,.5,-.5);g.add(st)}
  // personnages
  const CY=(rt,rb,h,seg)=>new T.CylinderGeometry(rt,rb,h,seg||10);
  const LA=(pts,seg)=>{const g=new T.LatheGeometry(pts.map(([r,y])=>new T.Vector2(r,y)),seg||12);g.computeVertexNormals();return g};
  const GEO={torso:LA([[.001,-.29],[.158,-.29],[.162,-.2],[.178,-.05],[.205,.08],[.222,.17],[.215,.24],[.17,.285],[.08,.3],[.001,.3]],16),shoulder:new T.SphereGeometry(.082,12,10),shorts:LA([[.001,.135],[.18,.135],[.19,.05],[.205,-.08],[.215,-.135],[.001,-.135]],16),
    thigh:LA([[.001,.23],[.083,.23],[.094,.13],[.09,.0],[.074,-.14],[.058,-.22],[.001,-.22]],12),shin:LA([[.001,.21],[.056,.21],[.064,.11],[.058,.0],[.046,-.12],[.039,-.21],[.001,-.21]],12),boot:new T.BoxGeometry(.105,.085,.27),
    upArm:CY(.072,.06,.17,12),arm:LA([[.001,.06],[.047,.06],[.052,.0],[.043,-.06],[.001,-.06]],10),fore:LA([[.001,.13],[.044,.13],[.047,.06],[.038,-.06],[.031,-.13],[.001,-.13]],10),hand:new T.SphereGeometry(.046,8,6),glove:new T.SphereGeometry(.078,8,6),neck:CY(.05,.056,.12),
    head:LA([[.001,-.125],[.045,-.122],[.08,-.095],[.1,-.05],[.112,.0],[.113,.04],[.1,.085],[.07,.115],[.001,.128]],18),jaw:new T.SphereGeometry(.07,12,8),hair:new T.SphereGeometry(.118,14,10,0,Math.PI*2,0,Math.PI*.55),afro:new T.SphereGeometry(.15,12,10),bun:new T.SphereGeometry(.055,8,6),ear:new T.SphereGeometry(.026,6,4),eye:new T.SphereGeometry(.015,6,4),brow:new T.BoxGeometry(.05,.012,.012),beard:new T.SphereGeometry(.104,12,8,0,Math.PI*2,Math.PI*.52,Math.PI*.4),collar:new T.TorusGeometry(.068,.017,6,16),front:new T.PlaneGeometry(.3,.22),sockTop:CY(.064,.064,.05),nose:new T.BoxGeometry(.032,.045,.045),back:new T.PlaneGeometry(.34,.36)};
  const BOOTS=['#111111','#f2f2f2','#ff5a1f','#21d4fd','#c6ff3d','#ff3e8a','#ffd400'];
  function human(sh,so,sock,sk,hair,num,gloves,name,style,boot,stripe){
    const g=new T.Group();g.rotation.order='YXZ';
    const add=(geo,m,x,y,z,par,sh2)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);if(sh2)o.castShadow=true;(par||g).add(o);return o};
    const body=new T.Group();g.add(body);const shM=new T.MeshPhongMaterial({color:sh,shininess:18});
    let tM=shM;if(stripe){const cv=document.createElement('canvas');cv.width=128;cv.height=16;const c=cv.getContext('2d');c.fillStyle=sh;c.fillRect(0,0,128,16);c.fillStyle=stripe;for(let x=0;x<128;x+=16)c.fillRect(x,0,7,16);const tx=new T.CanvasTexture(cv);tx.encoding=T.sRGBEncoding;tM=new T.MeshPhongMaterial({map:tx,shininess:18})}
    add(GEO.torso,tM,0,1.23,0,body,1).scale.set(1,1,.6);
    const col=add(GEO.collar,lam(cd(sh,so)<60?(cd(sh,'#ffffff')<200?'#14213d':'#ffffff'):so),0,1.53,0,body);col.rotation.x=Math.PI/2;col.scale.set(1,.75,1);
    for(const s of[-1,1])add(GEO.shoulder,shM,s*.2,1.46,0,body).scale.set(1,.8,.85);
    add(GEO.shorts,lam(so),0,.9,0,body,1).scale.z=.72;
    const hips=[],knees=[],arms=[],elbows=[];
    for(const s of[-1,1]){
      const hp=new T.Group();hp.position.set(s*.1,.92,0);body.add(hp);add(GEO.thigh,lam(sk),0,-.22,0,hp,1);
      const kn=new T.Group();kn.position.set(0,-.44,0);hp.add(kn);add(GEO.shin,lam(sock),0,-.21,0,kn,1);add(GEO.sockTop,lam(cd(sock,'#ffffff')<200?'#14213d':'#ffffff'),0,-.03,0,kn);add(GEO.boot,lam(boot||'#111111'),0,-.44,.06,kn);
      hips.push(hp);knees.push(kn);
      const ap=new T.Group();ap.position.set(s*.255,1.45,0);body.add(ap);add(GEO.upArm,shM,0,-.085,0,ap);add(GEO.arm,lam(sk),0,-.21,0,ap);
      const el=new T.Group();el.position.set(0,-.27,0);ap.add(el);add(GEO.fore,lam(sk),0,-.13,0,el);add(gloves?GEO.glove:GEO.hand,lam(gloves?'#f0f0f0':sk),0,-.28,0,el);
      arms.push(ap);elbows.push(el)}
    add(GEO.neck,lam(sk),0,1.57,0,body);
    const head=new T.Group();head.position.set(0,1.69,0);body.add(head);
    add(GEO.head,lam(sk),0,0,0,head,1).scale.set(.9,1,1);add(GEO.jaw,lam(sk),0,-.068,.035,head).scale.set(1,.75,.9);
    for(const s of[-1,1])add(GEO.ear,lam(sk),s*.105,0,0,head);add(GEO.nose,lam(sk),0,-.01,.105,head);
    const eyeM=lam('#1a1410'),brM=lam(hair);for(const s of[-1,1]){add(GEO.eye,eyeM,s*.038,.022,.095,head);add(GEO.brow,brM,s*.04,.05,.098,head).rotation.z=-s*.12}
    if(style%5===1||style%7===3){add(GEO.beard,lam(hair),0,-.004,.004,head).scale.set(.95,1.05,1.02)}
    const st=style%4;
    if(st===0){const h=add(GEO.hair,lam(hair),0,.025,-.01,head);h.rotation.x=-.3}
    else if(st===2){const h=add(GEO.afro,lam(hair),0,.04,-.02,head);h.scale.set(1,.82,1)}
    else if(st===3){const h=add(GEO.hair,lam(hair),0,.025,-.01,head);h.rotation.x=-.3;add(GEO.bun,lam(hair),0,.09,-.1,head)}
    else{const h=add(GEO.hair,lam(hair),0,.04,-.01,head);h.rotation.x=-.5;h.scale.set(.98,.6,.98)}
    if(num!=null){const t=ctex(128,128,(c)=>{c.fillStyle=cd(sh,'#ffffff')<200?'#14213d':'#ffffff';c.textAlign='center';c.textBaseline='middle';
        if(name){let fs=24;c.font=`800 ${fs}px "Saira Condensed",Impact,sans-serif`;const up=name.toUpperCase();while(c.measureText(up).width>118&&fs>12){fs--;c.font=`800 ${fs}px "Saira Condensed",Impact,sans-serif`}c.fillText(up,64,20)}
        c.font='800 86px "Saira Condensed",Impact,sans-serif';c.fillText(num,64,82)});
      const n=new T.Mesh(GEO.back,new T.MeshBasicMaterial({map:t,transparent:true}));n.position.set(0,1.26,-.122);n.rotation.y=Math.PI;body.add(n);
      const ft=ctex(128,96,(c)=>{const ink=cd(sh,'#ffffff')<200?'#14213d':'#ffffff';c.fillStyle=so===sh?ink:so;c.beginPath();c.moveTo(14,14);c.lineTo(46,14);c.lineTo(46,40);c.quadraticCurveTo(46,56,30,64);c.quadraticCurveTo(14,56,14,40);c.closePath();c.fill();c.fillStyle=ink;c.globalAlpha=.85;c.fillRect(76,22,30,6);c.globalAlpha=1;c.font='800 40px "Saira Condensed",Impact,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(num,64,80)});
      const fr=new T.Mesh(GEO.front,new T.MeshBasicMaterial({map:ft,transparent:true}));fr.position.set(0,1.3,.122);body.add(fr)}
    g.scale.setScalar(.95+rnd()*.1);
    sc.add(g);return{g,body,legs:hips,hips,knees,arms,elbows,head,ph:rnd()*6};
  }
  function mxCel(p,m,tm,sp,t){const B=m.B,fx=p.fx,fy=p.fy,lx=fy,lz=-fx;m.g.updateMatrixWorld(true);
    if(G.cel===tm){const cp=G.celP,inG=()=>G&&G.phase==='goal';
      if(!m.cel1&&p.role!=='GK'&&((p===cp&&(p.cs||sp<1.2))||(p!==cp&&cp&&dist(p,cp)<3.6&&sp<2))){m.cel1=1;if(p===cp){const K=G.celK;if(CELPOSE[K]){m.cel1=2;m.celT=G.time;return}const CV={genoux:'celA',ciel:'celB',poing:'celC',tourne:'spin'}[K];let cn=CV&&m.act[CV]?CV:pick(['spin','celB','celC'].filter(n=>m.act[n]));mxPlay(m,cn,0,cn==='spin'?1.1:1,cn==='celA'?inG:null);m.celQ=cn==='celA'?null:'victory'}else mxPlay(m,'victory',rnd()*.6,1,inG);return}
      if(m.cel1===2&&p===cp){celHM(p,m,B,G.celK,t,fx,fy,lx,lz);return}
      if(m.cel1)return;
      if(p===cp&&G.celK==='avion'&&sp>.5){mxAim(B.LeftArm,B.LeftForeArm,lx,.1,lz);mxAim(B.LeftForeArm,B.LeftHand,lx,.1,lz);mxAim(B.RightArm,B.RightForeArm,-lx,.1,-lz);mxAim(B.RightForeArm,B.RightHand,-lx,.1,-lz);m.g.rotation.z=Math.sin(t*2.5)*.25}
      else if(p===cp||p.role==='GK'||(cp&&dist(p,cp)<3.4&&sp<2.5)){if(sp<1.5)m.g.position.y=Math.abs(Math.sin(t*6+p.i))*.4;const one=p===cp&&G.celK==='poing';
        mxAim(B.RightArm,B.RightForeArm,-lx*.3,1,-lz*.3);mxAim(B.RightForeArm,B.RightHand,-lx*.15,1,-lz*.15);if(!one){mxAim(B.LeftArm,B.LeftForeArm,lx*.3,1,lz*.3);mxAim(B.LeftForeArm,B.LeftHand,lx*.15,1,lz*.15)}}}
    else if(sp<1.2&&p.role!=='GK'){mxAim(B.LeftArm,B.LeftForeArm,lx*.75+fx*.15,.65,lz*.75+fy*.15);mxAim(B.LeftForeArm,B.LeftHand,-lx*.8,.45,-lz*.8);mxAim(B.RightArm,B.RightForeArm,-lx*.75+fx*.15,.65,-lz*.75+fy*.15);mxAim(B.RightForeArm,B.RightHand,lx*.8,.45,lz*.8)}}
  // poses de célébration sur le squelette Mixamo (directions monde : F = devant, L = gauche du joueur)
  function celHM(p,m,B,K,t,fx,fy,lx,lz){const e=G.time-(m.celT||G.time),w=Math.min(1,e/.35),A=(b,c,x,y,z)=>{if(b&&c)mxAim(b,c,x,y,z)};
    const v=(f,l,u)=>[fx*f+lx*l,u,fy*f+lz*l];
    const RA=(a,b)=>{const p1=v(...a),p2=v(...b);A(B.RightArm,B.RightForeArm,...p1);A(B.RightForeArm,B.RightHand,...p2)},LA=(a,b)=>{const p1=v(...a),p2=v(...b);A(B.LeftArm,B.LeftForeArm,...p1);A(B.LeftForeArm,B.LeftHand,...p2)};
    if(w<1)return;
    if(K==='chut'){RA([.55,-.15,-.7],[.2,.3,1])}
    else if(K==='oreille'){RA([.1,-1,.15],[.05,.9,.6]);LA([.3,.6,.1],[.6,.3,.5])}
    else if(K==='coeur'){RA([.8,-.3,-.2],[.35,.75,.7]);LA([.8,.3,-.2],[.35,-.75,.7])}
    else if(K==='bras'){RA([.45,-.35,-.8],[.3,1,.2]);LA([.45,.35,-.8],[.35,-1,.3])}
    else if(K==='calme'){const o=Math.sin(t*4)*.3;RA([.6,-.35,-.6],[1,-.25,.05+o]);LA([.6,.35,-.6],[1,.25,.05+o])}
    else if(K==='pointe'){RA([.15,-.3,1],[.1,-.1,1]);LA([.15,.3,1],[.1,.1,1])}
    else if(K==='salut'){RA([.35,-.75,.35],[.15,.65,.8])}
    else if(K==='saut'){m.g.position.y+=Math.abs(Math.sin(t*4.2))*.5;RA([0,-.25,1],[0,-.1,1]);LA([.5,.3,-.2],[.3,.1,.9])}}
  function celPose(p,m,tm,sp,t){const cp=G.celP;
    if(G.cel===tm){
      if(p===cp){const k=G.celK,arr=p.cs||sp<1;
        if(k==='avion'){m.arms[0].rotation.x=m.arms[1].rotation.x=0;m.arms[0].rotation.z=-1.45;m.arms[1].rotation.z=1.45;m.elbows[0].rotation.x=m.elbows[1].rotation.x=0;m.g.rotation.z=Math.sin(t*2.5)*.28;if(arr){m.g.position.y=0}}
        else if(k==='genoux'&&p.cs){m.hips[0].rotation.x=m.hips[1].rotation.x=0;m.knees[0].rotation.x=m.knees[1].rotation.x=1.55;m.g.position.y=-.44;m.g.rotation.x=-.22;m.arms[0].rotation.x=m.arms[1].rotation.x=-2.7;m.arms[0].rotation.z=-.45;m.arms[1].rotation.z=.45;m.elbows[0].rotation.x=m.elbows[1].rotation.x=-.15;m.head&&(m.head.rotation.x=-.4)}
        else if(k==='poing'&&arr){m.g.position.y=Math.abs(Math.sin(t*5))*.55;m.arms[1].rotation.x=-2.95;m.elbows[1].rotation.x=-.35;m.arms[0].rotation.x=-.9+Math.sin(t*10)*.3;m.elbows[0].rotation.x=-1.6;m.hips[0].rotation.x=-.3;m.knees[0].rotation.x=.9}
        else if(k==='ciel'&&arr){m.arms[0].rotation.x=m.arms[1].rotation.x=-2.9;m.arms[0].rotation.z=-.12;m.arms[1].rotation.z=.12;m.elbows[0].rotation.x=m.elbows[1].rotation.x=0;m.head&&(m.head.rotation.x=-.5)}
        else if(k==='salut'&&arr){m.arms[1].rotation.x=-1.25;m.arms[1].rotation.z=1.15;m.elbows[1].rotation.x=-2.3;m.arms[0].rotation.x=0;m.arms[0].rotation.z=-.1;m.elbows[0].rotation.x=-.1}
        else if(!arr){m.arms[0].rotation.x=m.arms[1].rotation.x=-2.6+Math.sin(t*9)*.25;m.elbows[0].rotation.x=m.elbows[1].rotation.x=-.3}
      }else if(p.role==='GK'||(cp&&dist(p,cp)<3.2&&sp<2.5)){m.g.position.y=Math.abs(Math.sin(t*6+p.i))*.42;m.arms[0].rotation.x=m.arms[1].rotation.x=-2.8;m.arms[0].rotation.z=-.3;m.arms[1].rotation.z=.3;m.elbows[0].rotation.x=m.elbows[1].rotation.x=-.2}
    }else if(sp<1.2){// déception : mains sur la tête
      m.arms[0].rotation.x=m.arms[1].rotation.x=-2.5;m.arms[0].rotation.z=-.75;m.arms[1].rotation.z=.75;m.elbows[0].rotation.x=m.elbows[1].rotation.x=-2.2;m.head&&(m.head.rotation.x=.35);if(p.role==='GK'&&(p.i+G.A.score+G.B.score)%2){m.hips[0].rotation.x=m.hips[1].rotation.x=-1.5;m.knees[0].rotation.x=m.knees[1].rotation.x=.2;m.g.position.y=-.5}}
  }
  // cycles de marche/course issus de capture de mouvement (squelette humanoïde), rejoués sur nos joueurs
  const MOC={"idle":[[0.07,0.21,0.07,0.17,-0.0,0.19,0.02,0.13,-0.01,1.03],[0.07,0.21,0.07,0.17,-0.01,0.19,0.02,0.13,-0.0,1.03],[0.07,0.21,0.07,0.17,-0.01,0.19,0.02,0.13,-0.01,1.03],[0.07,0.21,0.07,0.17,-0.01,0.19,0.02,0.13,-0.01,1.03],[0.07,0.21,0.07,0.17,-0.01,0.19,0.02,0.13,-0.01,1.03],[0.07,0.21,0.07,0.17,-0.01,0.19,0.02,0.13,-0.01,1.03],[0.07,0.21,0.07,0.17,-0.01,0.19,0.02,0.13,-0.01,1.03],[0.07,0.21,0.07,0.17,-0.0,0.19,0.03,0.13,-0.01,1.03],[0.07,0.21,0.07,0.17,-0.0,0.19,0.03,0.13,-0.01,1.03],[0.08,0.21,0.07,0.17,-0.0,0.19,0.02,0.13,-0.01,1.03],[0.08,0.21,0.07,0.17,-0.01,0.19,0.02,0.13,-0.01,1.03],[0.08,0.21,0.07,0.17,-0.01,0.19,0.02,0.13,-0.01,1.03],[0.08,0.21,0.07,0.17,-0.01,0.19,0.02,0.13,-0.01,1.03],[0.08,0.21,0.08,0.17,-0.01,0.19,0.02,0.13,-0.01,1.03],[0.08,0.21,0.08,0.17,-0.01,0.2,0.02,0.13,-0.01,1.03],[0.08,0.21,0.08,0.17,-0.01,0.2,0.02,0.13,-0.01,1.03],[0.08,0.21,0.08,0.17,-0.01,0.19,0.02,0.13,-0.01,1.03],[0.08,0.21,0.08,0.18,-0.01,0.19,0.02,0.13,-0.01,1.03],[0.08,0.21,0.08,0.18,-0.0,0.19,0.02,0.13,-0.01,1.03],[0.08,0.21,0.07,0.18,-0.0,0.19,0.02,0.13,-0.01,1.03],[0.07,0.21,0.07,0.18,-0.0,0.19,0.03,0.13,-0.01,1.03],[0.07,0.21,0.07,0.17,-0.0,0.19,0.03,0.13,-0.01,1.03],[0.07,0.21,0.07,0.17,-0.0,0.19,0.03,0.13,-0.01,1.03],[0.07,0.21,0.07,0.17,-0.0,0.19,0.02,0.13,-0.01,1.03]],"run":[[0.89,2.36,0.25,0.84,-0.92,1.43,0.1,1.02,0.17,0.93],[1.01,2.22,0.06,0.68,-0.95,1.42,0.38,0.93,0.18,0.95],[1.05,1.99,-0.13,0.5,-1.04,1.48,0.56,0.87,0.2,0.97],[1.04,1.7,-0.26,0.4,-1.15,1.61,0.66,0.89,0.21,0.98],[0.99,1.38,-0.31,0.46,-1.23,1.76,0.72,0.95,0.22,0.99],[0.9,1.01,-0.29,0.64,-1.25,1.85,0.75,1.04,0.23,1.0],[0.75,0.62,-0.24,0.89,-1.21,1.89,0.73,1.08,0.22,1.01],[0.59,0.29,-0.18,1.17,-1.13,1.89,0.67,1.06,0.2,1.0],[0.52,0.29,-0.11,1.46,-1.02,1.87,0.59,0.91,0.17,0.98],[0.61,0.69,-0.02,1.69,-0.85,1.76,0.48,0.73,0.16,0.95],[0.6,0.91,0.09,1.86,-0.64,1.61,0.33,0.67,0.15,0.93],[0.52,1.0,0.25,1.96,-0.41,1.46,0.16,0.7,0.16,0.92],[0.36,0.96,0.42,1.96,-0.2,1.34,-0.02,0.81,0.16,0.92],[0.19,0.86,0.57,1.84,-0.05,1.27,-0.23,1.0,0.16,0.94],[0.04,0.75,0.67,1.61,0.03,1.25,-0.45,1.27,0.17,0.96],[-0.02,0.72,0.7,1.3,0.06,1.29,-0.65,1.52,0.18,0.99],[-0.03,0.86,0.67,0.97,0.07,1.37,-0.84,1.75,0.2,1.01],[-0.04,1.06,0.64,0.68,0.12,1.44,-1.02,1.96,0.2,1.01],[-0.03,1.3,0.61,0.47,0.16,1.49,-1.1,2.1,0.2,1.0],[0.01,1.57,0.6,0.43,0.14,1.56,-1.08,2.13,0.18,0.98],[0.08,1.84,0.61,0.56,0.01,1.64,-0.99,2.06,0.16,0.96],[0.19,2.07,0.62,0.76,-0.22,1.7,-0.81,1.86,0.15,0.94],[0.37,2.26,0.56,0.9,-0.5,1.68,-0.53,1.56,0.15,0.93],[0.62,2.38,0.44,0.93,-0.74,1.54,-0.2,1.27,0.16,0.93]],"walk":[[0.4,1.2,0.18,0.38,-0.12,0.62,-0.35,0.57,-0.05,1.02],[0.49,1.05,0.11,0.37,-0.2,0.57,-0.22,0.58,-0.04,1.02],[0.54,0.82,0.04,0.38,-0.3,0.57,-0.1,0.58,-0.02,1.02],[0.56,0.58,-0.04,0.37,-0.39,0.55,0.0,0.57,-0.01,1.01],[0.59,0.41,-0.13,0.33,-0.45,0.47,0.08,0.56,-0.01,1.0],[0.64,0.39,-0.22,0.31,-0.52,0.44,0.13,0.6,-0.02,0.99],[0.64,0.41,-0.27,0.34,-0.58,0.45,0.17,0.63,-0.03,0.98],[0.56,0.38,-0.28,0.43,-0.59,0.42,0.23,0.61,-0.03,0.98],[0.5,0.4,-0.22,0.64,-0.59,0.45,0.25,0.63,-0.04,0.98],[0.45,0.44,-0.09,0.9,-0.56,0.48,0.21,0.69,-0.04,0.99],[0.38,0.45,0.07,1.09,-0.48,0.49,0.14,0.74,-0.04,1],[0.29,0.42,0.24,1.17,-0.38,0.48,0.06,0.77,-0.03,1.01],[0.21,0.4,0.37,1.13,-0.27,0.47,-0.01,0.75,-0.03,1.02],[0.13,0.38,0.48,0.98,-0.18,0.48,-0.08,0.72,-0.02,1.02],[0.06,0.38,0.56,0.77,-0.09,0.5,-0.16,0.67,-0.02,1.02],[-0.0,0.39,0.62,0.52,-0.02,0.56,-0.25,0.63,-0.02,1.01],[-0.06,0.43,0.65,0.39,0.02,0.65,-0.38,0.62,-0.03,1.0],[-0.1,0.5,0.69,0.46,0.03,0.78,-0.51,0.63,-0.03,0.98],[-0.14,0.53,0.65,0.5,0.03,0.88,-0.58,0.6,-0.04,0.98],[-0.16,0.59,0.59,0.52,0.01,0.96,-0.61,0.56,-0.05,0.98],[-0.11,0.77,0.53,0.5,-0.05,1.05,-0.62,0.54,-0.06,0.98],[0.02,1.03,0.47,0.56,-0.11,1.08,-0.58,0.52,-0.06,0.99],[0.15,1.2,0.39,0.53,-0.14,1.01,-0.51,0.5,-0.05,1.0],[0.28,1.24,0.28,0.45,-0.15,0.84,-0.43,0.51,-0.05,1.01]]};
  const MS=(cl,ph)=>{const f=MOC[cl],n=f.length,x=(ph-Math.floor(ph))*n,i=x|0,t=x-i,a=f[i],b=f[(i+1)%n];return a.map((v,k)=>v+(b[k]-v)*t)};
  function anim(m,sp,dt){
    m.ss=(m.ss??0)+(sp-(m.ss??0))*Math.min(1,dt*7);const v0=m.ss;
    m.ph=(m.ph||0)+dt*(v0<.25?.4:v0<2.2?v0/1.35:v0/2.6*(1+Math.max(0,v0-5)*.04));
    const wI=clamp(1-v0/1.1,0,1),wR=clamp((v0-1.7)/1.7,0,1),wW=Math.max(0,1-wI-wR),r=clamp((v0-5)/2.5,0,1);
    const I=MS('idle',G.time*.4+(m.k0??(m.k0=rnd()))),W=MS('walk',m.ph),R=MS('run',m.ph),q=I.map((x,k)=>x*wI+W[k]*wW+R[k]*wR);
    const amp=1+.15*r;
    m.g.rotation.x=0;m.g.position.y=0;
    m.hips[0].rotation.x=-q[2]*amp;m.knees[0].rotation.x=q[3]*amp;m.hips[1].rotation.x=-q[0]*amp;m.knees[1].rotation.x=q[1]*amp;
    m.hips[0].rotation.z=m.hips[1].rotation.z=0;
    m.arms[0].rotation.x=-q[6]*amp;m.elbows[0].rotation.x=-q[7];m.arms[1].rotation.x=-q[4]*amp;m.elbows[1].rotation.x=-q[5];
    m.arms[0].rotation.z=-.1-.05*r;m.arms[1].rotation.z=.1+.05*r;
    m.body.rotation.x=q[8]*.9+.06*r;m.body.position.y=(q[9]-1.028)*.85;
    if(m.head)m.head.rotation.x=-m.body.rotation.x*.6;
  }

  function mxHuman(pal,num,name){if(HM.ok)return hmBuild(T,sc,pal,num,name,ctex,GEO,cd);const root=T.SkeletonUtils.clone(MX.tpl),s=1.8/MX.H*(.95+rnd()*.1);root.scale.setScalar(s);const cols=pal.map(c=>new T.Color(c));
    root.traverse(o=>{if(!o.isSkinnedMesh)return;const R=MX.reg[o.userData.mi],src=o.geometry,ge=new T.BufferGeometry();for(const k in src.attributes)ge.setAttribute(k,src.attributes[k]);ge.setIndex(src.index);
      const ca=new Float32Array(R.length*3);for(let i=0;i<R.length;i++){const c=cols[R[i]];ca[i*3]=c.r;ca[i*3+1]=c.g;ca[i*3+2]=c.b}ge.setAttribute('color',new T.BufferAttribute(ca,3));o.geometry=ge;o.material=MX.mat;o.castShadow=true;o.frustumCulled=false});
    const g=new T.Group();g.rotation.order='YXZ';g.add(root);sc.add(g);const mixer=new T.AnimationMixer(root),act={};for(const n in MX.clips)act[n]=mixer.clipAction(MX.clips[n]);
    for(const n of['idle','walk','run','strafeL','strafeR']){act[n].play();act[n].setEffectiveWeight(0)}act.idle.setEffectiveWeight(1);act.idle.time=rnd()*2;act.run.time=rnd()*.7;act.walk.time=rnd();
    const B={};root.traverse(o=>{if(/^mixamorig/.test(o.name))B[o.name.replace('mixamorig','')]=o});g.updateMatrixWorld(true);
    if(num!=null){const sh=pal[0],so=pal[1],ink=cd(sh,'#ffffff')<200?'#14213d':'#ffffff';
      const t=ctex(128,128,c=>{c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';if(name){let fs=24;c.font=`800 ${fs}px "Saira Condensed",Impact,sans-serif`;const up=name.toUpperCase();while(c.measureText(up).width>118&&fs>12){fs--;c.font=`800 ${fs}px "Saira Condensed",Impact,sans-serif`}c.fillText(up,64,20)}c.font='800 86px "Saira Condensed",Impact,sans-serif';c.fillText(num,64,82)});
      const n=new T.Mesh(GEO.back,new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));n.scale.set(.85,.85,1);n.position.set(0,MX.chestY*s-.04,MX.backZ*s-.015);n.rotation.y=Math.PI;sc.add(n);B.Spine2.attach(n);
      const ft=ctex(128,96,c=>{c.fillStyle=so===sh?ink:so;c.beginPath();c.moveTo(14,14);c.lineTo(46,14);c.lineTo(46,40);c.quadraticCurveTo(46,56,30,64);c.quadraticCurveTo(14,56,14,40);c.closePath();c.fill();c.fillStyle=ink;c.font='800 40px "Saira Condensed",Impact,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(num,64,80)});
      const fr=new T.Mesh(GEO.front,new T.MeshBasicMaterial({map:ft,transparent:true,depthWrite:false}));fr.scale.set(.8,.8,1);fr.position.set(0,MX.chestY*s,MX.frontZ*s+.015);sc.add(fr);B.Spine2.attach(fr)}
    return{mx:true,g,root,mixer,act,B,ph:0}}
  R3.mxHuman=mxHuman;
  const mkP=p=>{const tm=p.team;const gk=p.role==='GK';if(MX.ok){const h=(p.i*7+tm.T.c.charCodeAt(1))%13,st=pskin(tm.T.c,p.i),sk=SKT[st-1],sh=gk?tm.gkc:tm.sh;if(st>=4&&!p.hairSet){p.hair=['#111111','#1b120c','#2c1b10'][p.i%3];p.hairSet=1}const tp=G.wx?G.wx.temp:20,ls=gk||tp<11||(tp<16&&(p.i*5+tm.T.c.charCodeAt(0))%3===0);p.m3=mxHuman([sh,gk?'#1a1a1a':tm.so,gk?'#222':(tm.pat==='str'?tm.so:tm.sh),sk,BOOTS[h%BOOTS.length],p.hair,gk?'#f0f0f0':sk,gk?sh:sk,ls],p.num,p.name);return}const h=(p.i*7+tm.T.c.charCodeAt(1))%13;p.m3=human(gk?tm.gkc:tm.sh,gk?'#1a1a1a':tm.so,gk?'#222':(tm.pat==='str'?tm.so:tm.sh),SKT[pskin(tm.T.c,p.i)-1],p.hair,p.num,gk,p.name,h,BOOTS[h%BOOTS.length],!gk&&tm.pat==='str'?tm.pc:null)};
  for(const tm of G.teams)for(const p of tm.pl)mkP(p);R3.rebuild=p=>{if(p.m3)sc.remove(p.m3.g);mkP(p)};
  const refC=[G.A.sh,G.B.sh].some(c=>cd(c,'#d7ff3a')<140)?'#151515':'#d7ff3a';
  const RH=(c,sk,hr)=>MX.ok?mxHuman([c,'#111','#111',sk,'#111',hr,sk,sk],null):human(c,'#111','#111',sk,hr,null);
  const refs=[{m:RH(refC,'#c68642','#1b120c'),x:45,y:40,k:'ref'},{m:RH(refC,'#e0ac69','#3b2416'),x:70,y:-.6,k:'l1'},{m:RH(refC,'#8d5524','#111'),x:35,y:PH+.6,k:'l2'}];R3.refs=refs;
  const handAt=(m,o,dx,dy,dz)=>{if(!m.mx){o.position.set(dx,dy,dz);m.elbows[1].add(o);return}m.g.updateMatrixWorld(true);const hp=m.B.RightHand.getWorldPosition(new T.Vector3());o.position.set(hp.x+dx*.3,hp.y-.05,hp.z+dz*.5);sc.add(o);m.B.RightHand.attach(o)};
  for(const r of refs.slice(1)){const f=new T.Mesh(new T.PlaneGeometry(.35,.25),new T.MeshLambertMaterial({color:'#ff3b1f',side:T.DoubleSide}));handAt(r.m,f,.05,-.3,.2)}
  {const cm=new T.Mesh(new T.PlaneGeometry(.11,.15),new T.MeshBasicMaterial({color:'#ffd400',side:T.DoubleSide}));cm.visible=false;const rm=refs[0].m;if(rm.mx&&rm.act&&rm.act.refY&&rm.B.LeftHand){rm.g.updateMatrixWorld(true);const hp=rm.B.LeftHand.getWorldPosition(new T.Vector3());cm.position.set(hp.x,hp.y+.1,hp.z);sc.add(cm);rm.B.LeftHand.attach(cm)}else handAt(rm,cm,0,-.36,.06);refs[0].card=cm}
  // sélectionneurs : même modèle humain que les joueurs (costume sombre), animés
  const coaches=MX.ok?[RH('#20252d','#e0ac69','#555'),RH('#20252d','#8d5524','#222')]:[human('#20252d','#20252d','#111','#e0ac69','#555',null),human('#20252d','#20252d','#111','#8d5524','#222',null)];
  const coachS=coaches.map((m,i)=>({m,x:i?57:48,y:-2,fx:0,fy:1,vx:0,vy:0,vx0:0,k:'coach',role:'coach'}));
  coaches[0].g.position.copy(W(48,-2,0));coaches[1].g.position.copy(W(57,-2,0));R3.coaches=coaches;
  {const fo={m:RH(refC,'#e0ac69','#2a1a10'),x:52.5,y:-1.5,fx:0,fy:1,vx0:0,vx:0,vy:0};fo.m.g.position.copy(W(52.5,-1.5,0));fo.m.g.rotation.y=0;
    const bc=document.createElement('canvas');bc.width=256;bc.height=224;const bt=new T.CanvasTexture(bc);bt.encoding=T.sRGBEncoding;
    const bd=new T.Group(),fr=new T.Mesh(new T.BoxGeometry(.78,.7,.06),lam('#111')),fc=new T.Mesh(new T.PlaneGeometry(.72,.63),new T.MeshBasicMaterial({map:bt,toneMapped:false}));fc.position.z=.035;bd.add(fr);bd.add(fc);
    const bk=fc.clone();bk.rotation.y=Math.PI;bk.position.z=-.035;bd.add(bk);sc.add(bd);bd.visible=false;let key='',up=0;
    const draw=(o,i,col)=>{const x=bc.getContext('2d');x.fillStyle='#050505';x.fillRect(0,0,256,224);x.fillStyle=col||'#444';x.fillRect(0,0,256,10);x.textAlign='center';x.textBaseline='middle';
      x.font='800 92px "Saira Condensed",Impact,sans-serif';x.shadowBlur=14;x.shadowColor='#ff2a2a';x.fillStyle='#ff3b3b';x.fillText(String(o),150,62);x.shadowColor='#2aff6a';x.fillStyle='#34ff78';x.fillText(String(i),150,166);
      x.shadowBlur=0;x.font='800 40px sans-serif';x.fillStyle='#ff3b3b';x.fillText('◀',52,62);x.fillStyle='#34ff78';x.fillText('▶',52,166);bt.needsUpdate=true};
    R3.foUpd=dt=>{const S=G.phase==='sub'?G.subS:null,on=!!S&&G.time-S.t0>.35;up+=((on?1:0)-up)*Math.min(1,dt*4);
      if(S){const e=S.L[S.k%S.L.length],k=e.outN+'/'+e.inN+'/'+e.tm.T.c;if(k!==key){key=k;draw(e.outN,e.inN,e.tm.sh)}}
      bd.visible=up>.03;fo.vx0=0;if(fo.m.mx)mxUpdate(fo,fo.m,0,dt,0);
      if(fo.m.mx&&up>.03){fo.m.g.updateMatrixWorld(true);const a=up;mxAim(fo.m.B.RightArm,fo.m.B.RightForeArm,.25,a*1.6-.6,.35);mxAim(fo.m.B.LeftArm,fo.m.B.LeftForeArm,-.25,a*1.6-.6,.35);
        const hp=fo.m.B.RightHand.getWorldPosition(new T.Vector3()),hq=fo.m.B.LeftHand.getWorldPosition(new T.Vector3());bd.position.set((hp.x+hq.x)/2,(hp.y+hq.y)/2+.32,(hp.z+hq.z)/2+.05)}
      else bd.position.copy(W(52.5,-1.2,1.1+up*1.25));bd.rotation.set(0,0,0)};R3.fo=fo}
  // ballon
  const btex=ctex(256,128,(c,w,h)=>{c.fillStyle='#f4f4f4';c.fillRect(0,0,w,h);c.fillStyle='#1d2126';for(let i=0;i<12;i++){const x=(i%6)*w/6+(i>5?w/12:0),y=i>5?h*.7:h*.3;c.beginPath();for(let k=0;k<5;k++){const a=k*1.2566;c.lineTo(x+14*Math.cos(a),y+14*Math.sin(a))}c.fill()}});
  const BRAD=.115,ball=new T.Mesh(new T.SphereGeometry(BRAD,24,16),new T.MeshLambertMaterial({map:btex}));ball.castShadow=true;sc.add(ball);
  try{const be=document.getElementById('ball3d');let bb=null;if(be){const z=atob(be.textContent.trim()),u=new Uint8Array(z.length);for(let i=0;i<z.length;i++)u[i]=z.charCodeAt(i);bb=u.buffer}if(bb&&T.GLTFLoader)new T.GLTFLoader().parse(bb,'',g=>{const o=g.scene,bx=new T.Box3().setFromObject(o),c=bx.getCenter(new T.Vector3()),sz=bx.getSize(new T.Vector3()).x||1,k=2*BRAD/sz;
    o.traverse(m=>{if(m.isMesh){const mt=m.material;m.material=new T.MeshPhongMaterial({map:mt.map,shininess:40,specular:0x222222});m.castShadow=true}});
    const pv=new T.Group();o.position.sub(c);pv.add(o);pv.scale.setScalar(k);ball.add(pv);ball.material.visible=false},e=>{window.__ballErr=''+e})}catch(e){window.__ballErr=e.message}
  const bsh=new T.Mesh(new T.CircleGeometry(BRAD,16),new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.35,depthWrite:false}));bsh.rotation.x=-Math.PI/2;sc.add(bsh);
  // buts
  const postM=new T.MeshLambertMaterial({color:0xffffff,emissive:0x333333});const netM=new T.MeshBasicMaterial({color:0xffffff,wireframe:true,transparent:true,opacity:.42});
  const bar=(a,b,r,m)=>{const d=b.clone().sub(a),o=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),10),m);o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());o.castShadow=true;sc.add(o);return o};
  const grid=(p0,pu,pv,nu,nv)=>{const g=new T.PlaneGeometry(1,1,nu,nv),pa=g.attributes.position;for(let i=0;i<pa.count;i++){const u=pa.getX(i)+.5,v=pa.getY(i)+.5;pa.setXYZ(i,p0.x+u*pu.x+v*pv.x,p0.y+u*pu.y+v*pv.y,p0.z+u*pu.z+v*pv.z)}const m=new T.Mesh(g,netM);sc.add(m);return m};
  const nets=[];
  for(const s of[1,-1]){const x=s>0?0:PW,H=2.44,d=2.1,hb=1.8;
    const A0=W(x,GY0,0),A1=W(x,GY1,0),T0=W(x,GY0,H),T1=W(x,GY1,H),B0=W(x-s*d,GY0,0),B1=W(x-s*d,GY1,0),C0=W(x-s*d,GY0,hb),C1=W(x-s*d,GY1,hb);
    bar(A0,T0,.065,postM);bar(A1,T1,.065,postM);bar(T0.clone().add(new T.Vector3(0,0,-.06)),T1.clone().add(new T.Vector3(0,0,.06)),.065,postM);
    const sm=lam('#cfcfcf');bar(T0,C0,.03,sm);bar(T1,C1,.03,sm);bar(C0,C1,.03,sm);bar(B0,C0,.03,sm);bar(B1,C1,.03,sm);bar(B0,B1,.025,sm);
    const back=grid(B0,B1.clone().sub(B0),C0.clone().sub(B0),24,6);
    grid(A0,B0.clone().sub(A0),T0.clone().sub(A0),7,8);grid(A1,B1.clone().sub(A1),T1.clone().sub(A1),7,8);
    const roof=grid(T0,T1.clone().sub(T0),C0.clone().sub(T0),24,6);nets.push({s,back,roof,base:Float32Array.from(back.geometry.attributes.position.array),rbase:Float32Array.from(roof.geometry.attributes.position.array)});
  }
  // effets
  const pool=[];for(let i=0;i<70;i++){const s=new T.Sprite(new T.SpriteMaterial({map:soft,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));s.visible=false;sc.add(s);pool.push({s,l:0})}
  const spawn=(k,pos,l,scale,color,add=true)=>{const p=pool.find(q=>q.l<=0);if(!p)return;p.l=l;p.L=l;p.k=k;p.s.visible=true;p.s.position.copy(pos);p.s.scale.set(scale,scale,1);p.s.material.color.set(color);p.s.material.blending=add?T.AdditiveBlending:T.NormalBlending;p.s.material.opacity=1;p.s.material.needsUpdate=true};
  const standPt=()=>{const i=(rnd()*fanBase.length)|0,a=fg.attributes.position.array;return new T.Vector3(a[i*3],fanBase[i]+.4,a[i*3+2])};
  R3.flash=n=>{for(let i=0;i<n;i++)spawn('flash',standPt(),.06+rnd()*.1,.9,'#ffffff')};
  R3.flare=()=>{for(let i=0;i<7;i++){const p=standPt();spawn('flare',p,4+rnd()*2,2.6,rnd()<.5?'#ff4020':'#ffaa20');}};
  // ring & flèche du joueur contrôlé
  const ctrlM=G.ctl.map(([tm])=>{const col=tm===G.A?'#3ad0ff':'#ff6b5a';const r=new T.Mesh(new T.RingGeometry(.85,1.05,32),new T.MeshBasicMaterial({color:col,transparent:true,opacity:.9,depthWrite:false}));r.rotation.x=-Math.PI/2;sc.add(r);
    const c=new T.Mesh(new T.ConeGeometry(.22,.4,12),new T.MeshBasicMaterial({color:col}));c.rotation.x=Math.PI;sc.add(c);const h=new T.Mesh(new T.RingGeometry(.6,.78,28),new T.MeshBasicMaterial({color:'#ffe14d',transparent:true,opacity:.8,depthWrite:false}));h.rotation.x=-Math.PI/2;h.visible=false;sc.add(h);return{tm,r,c,h}});
  const tgt=new T.Vector3(0,0,0),tmpV=new T.Vector3();R3.tgt=tgt;let scrKey='';
  R3.setPR=pr=>{rd.setPixelRatio(pr);R3.resize()};
  R3.resize=()=>{rd.setSize(CW,CH,false);cam.aspect=CW/CH;{let vf=cfg.cam==='near'?(TOUCH||CW<900?31:33):(TOUCH||CW<900?29:31.5);const as=CW/CH;if(as<1.6){const hf=2*Math.atan(Math.tan(vf*Math.PI/360)*1.6);const need=2*Math.atan(Math.tan(hf/2)/as),cap=46*Math.PI/180;if(need>cap){R3.dm=Math.min(2.2,Math.tan(need/2)/Math.tan(cap/2));vf=46}else{R3.dm=1;vf=need*180/Math.PI}}else R3.dm=1;cam.fov=vf}cam.updateProjectionMatrix()};
  R3.proj=(x,y,z)=>{tmpV.copy(W(x,y,z)).project(cam);return[(tmpV.x+1)/2*CW,(1-tmpV.y)/2*CH,tmpV.z<1]};
  // météo et moment de la journée
  const WXo=G.wx||{w:'beau',night:true};let wxP=null,wxV=null,wxN=0,wxK=0;
  {const w=WXo.w,day=!WXo.night;
    if(day){const sky={beau:0x8db8ea,pluie:0x8e98a3,chaud:0xb8cde0,froid:0xc4d3e2}[w];sc.background=new T.Color(sky);sc.fog=new T.Fog(sky,w==='pluie'?70:120,w==='pluie'?220:320);
      hemi.intensity=w==='pluie'?.75:.9;hemi.color.set(w==='chaud'?0xfff0d8:0xdfeaff);sun.intensity=w==='pluie'?.45:w==='froid'?.85:1.15;sun.color.set(w==='chaud'?0xffdcae:0xfff6e8);fill.intensity=.45;
      for(const h of halos)h.material.opacity=0;fanU.uB.value=1}
    else{if(w==='pluie'){sc.background=new T.Color(0x05070b);sc.fog=new T.Fog(0x070a10,60,200);sun.intensity=.7}if(w==='froid'){sc.fog=new T.Fog(0x0a1220,90,240)}if(w==='chaud'){sun.color.set(0xffe6c0)}}
    if(w==='pluie'){gp.material.color.setRGB(.82,.86,.9);gp.material.needsUpdate=true}else if(w==='froid'){gp.material.color.setRGB(.9,.95,1)}else if(w==='chaud'){gp.material.color.setRGB(1,.96,.84)}
    if(w==='pluie'||w==='froid'){const rain=w==='pluie';wxN=rain?(TOUCH?900:1600):(TOUCH?600:1000);wxK=rain?1:0;const pos=new Float32Array(wxN*(rain?6:3));wxV=new Float32Array(wxN*3);
      for(let i=0;i<wxN;i++){const x=(rnd()-.5)*80,y=rnd()*28,z=(rnd()-.5)*60;wxV[i*3]=x;wxV[i*3+1]=y;wxV[i*3+2]=z}
      const gm=new T.BufferGeometry();gm.setAttribute('position',new T.BufferAttribute(pos,3));
      wxP=rain?new T.LineSegments(gm,new T.LineBasicMaterial({color:0xb8cce4,transparent:true,opacity:WXo.night?.45:.35,depthWrite:false})):new T.Points(gm,new T.PointsMaterial({color:0xffffff,size:.26,map:soft,transparent:true,depthWrite:false,opacity:.9}));wxP.frustumCulled=false;sc.add(wxP)}}
  R3.render=dt=>{
    if(wxP){const pa=wxP.geometry.attributes.position.array,ox=tgt.x,oz=tgt.z,t=G.time;
      for(let i=0;i<wxN;i++){let x=wxV[i*3],y=wxV[i*3+1],z=wxV[i*3+2];if(wxK){y-=24*dt;x-=3*dt}else{y-=1.4*dt;x+=Math.sin(t*.8+i)*.4*dt}if(y<0){y+=28;x=(rnd()-.5)*80;z=(rnd()-.5)*60}if(x<-40)x+=80;wxV[i*3]=x;wxV[i*3+1]=y;
        if(wxK){const j=i*6;pa[j]=x+ox;pa[j+1]=y;pa[j+2]=z+oz;pa[j+3]=x+ox+.12;pa[j+4]=y+.9;pa[j+5]=z+oz}else{const j=i*3;pa[j]=x+ox;pa[j+1]=y;pa[j+2]=z+oz}}
      wxP.geometry.attributes.position.needsUpdate=true}
    const b=G.ball,t=G.time;
    // caméra
    const cf=G.phase==='goal'&&G.celP&&G.time-G.goalT>.9?G.celP:null;let tx,tz;
    if(cf){let sx=cf.x,sy=cf.y,n=1;for(const q of cf.team.pl)if(q!==cf&&dist(q,cf)<4.5){sx+=q.x;sy+=q.y;n++}tx=clamp(sx/n-52.5,-52,52);tz=clamp(sy/n-34,-30,33)}
    else if(G.spOn&&(G.spOn.type==='corner'||G.spC)&&b.owner&&b.owner.locked){let fx2,fy2;const S=G.spOn;if(S.type==='corner'){fx2=S.tm.dir>0?PW-10:10;fy2=34+(S.y<34?-4:4)}else{const L=G.spC.L;fx2=L.reduce((a,q)=>a+q.x,0)/L.length;fy2=L.reduce((a,q)=>a+q.y,0)/L.length}
       tx=clamp(b.x*.45+fx2*.55-52.5,-50,50);tz=clamp(b.y*.45+fy2*.55-34,-33,35)}
     else if(G.thrW&&G.phase==='dead'||G.spType==='throw'&&b.owner&&b.owner.locked){const th=G.thrW&&G.phase==='dead'?G.thrW:{x:b.x,y:b.y},inw=th.y<34?1:-1;tx=clamp(th.x-52.5,-48,48);tz=clamp(th.y+inw*2.2-34,-31,33.5)}
     else{const o=b.owner;tx=clamp(b.x+(o?o.vx*.55:b.vx*.3)-52.5,-50,50);tz=clamp(b.y+(o?o.vy*.35:b.vy*.2)-34,-33,35)}
    {const thr=!cf&&(G.thrW&&G.phase==='dead'||G.spType==='throw'&&b.owner&&b.owner.locked),bs=Math.hypot(b.vx,b.vy),gx=Math.min(b.x,PW-b.x);let zt=thr?.6:G.spOn&&G.spOn.type==='corner'?1:.84+clamp((bs-11)/18,0,.16)+(gx<22&&Math.abs(b.y-34)<24?.08:0);if(G.phase==='walk'||G.phase==='goal'||G.phase==='sub')zt=1;R3.zm=(R3.zm??zt)+(zt-(R3.zm??zt))*Math.min(1,dt*(thr?1.6:1.1));const zb=thr&&tz>10?7:0;R3.zb=(R3.zb||0)+(zb-(R3.zb||0))*Math.min(1,dt*1.6)}
    {const cs=R3.cs||(R3.cs={vx:0,vz:0}),w=cf?2:G.phase==='walk'?1.3:2.5,h2=Math.min(dt,.05);cs.vx+=(w*w*(tx-tgt.x)-2*w*cs.vx)*h2;cs.vz+=(w*w*(tz-tgt.z)-2*w*cs.vz)*h2;tgt.x+=cs.vx*h2;tgt.z+=cs.vz*h2}
    {const dm=R3.dm||1,dh=dm>1.05?dm*1.4:dm;const zm=R3.zm||1;if(cfg.cam==='near'){cam.position.set(tgt.x*.92,10.5*dh*(.35+.65*zm),tgt.z*(.5+.4*(1-zm))+29*dm*zm+(R3.zb||0));cam.lookAt(tgt.x,.8,tgt.z-(tgt.z<-20?3:1))}else{const zt2=.5+.5*zm;cam.position.set(tgt.x*.9,14.5*dh*zt2,tgt.z*.45+42*dm*zt2);cam.lookAt(tgt.x,.8,tgt.z-(tgt.z<-20?4:1.5))}}
    if(cf&&G.time-G.goalT>1.1){const e=G.time-G.goalT-1.1;if(!G.ccp){G.ccp=cam.position.clone();G.cca=Math.atan2(cam.position.x-tgt.x,cam.position.z-tgt.z);G.ccs=tgt.x>0?-1:1;G.ccl=new T.Vector3(tgt.x,.8,tgt.z)}
      const r=Math.max(5.4,11-e*1.5),hh=Math.max(1.85,3.8-e*.42),a=G.cca+Math.min(e*.2,.85)*G.ccs,px=clamp(tgt.x+Math.sin(a)*r,-56,56),pz=clamp(tgt.z+Math.cos(a)*r,-36.5,37);const k=Math.min(1,dt*2);
      G.ccp.x+=(px-G.ccp.x)*k;G.ccp.y+=(hh-G.ccp.y)*k;G.ccp.z+=(pz-G.ccp.z)*k;const k2=Math.min(1,dt*3.5);G.ccl.x+=(tx+52.5-52.5-G.ccl.x)*k2;G.ccl.y+=(1.25-G.ccl.y)*k;G.ccl.z+=(tz-G.ccl.z)*k2;cam.position.copy(G.ccp);cam.lookAt(G.ccl)}
    else if(G.ccp){const k=Math.min(1,dt*1.4);G.ccp.lerp(cam.position,k);G.ccl.lerp(tmpV.set(tgt.x,.8,tgt.z),k);if(G.ccp.distanceTo(cam.position)<.3)G.ccp=null;else{cam.position.copy(G.ccp);cam.lookAt(G.ccl)}}
    if(R3.camOv)R3.camOv(cam);
    if(G.rpS)rpCam(cam,dt);else if(G.ref)refCam(cam,dt);
    if(R3.foUpd)R3.foUpd(dt);
    if(G.phase==='sub'&&G.subS){const S=G.subS,e=S.L[S.k%S.L.length],c=e.c,fx=(clamp(c.x,32,73)*.35+52.5*.65)-52.5,fz=clamp(c.y,-3,14)*.2-34+.6;
      if(!G.scp){G.scp=cam.position.clone();G.scl=new T.Vector3(tgt.x,.8,tgt.z)}const k=Math.min(1,dt*1.5);G.scp.lerp(tmpV.set(fx*.9,3.4,fz+10.5),k);G.scl.lerp(tmpV.set(fx,1.45,fz),k);cam.position.copy(G.scp);cam.lookAt(G.scl)}
    else if(G.scp){G.ccp=G.scp;G.ccl=G.scl;G.scp=null;cam.position.copy(G.ccp);cam.lookAt(G.ccl)}
    sun.position.set(tgt.x+22,55,tgt.z+18);sun.target.position.set(tgt.x,0,tgt.z);
    // joueurs
    for(const tm of G.teams)for(const p of tm.pl){const m=p.m3,sp=Math.hypot(p.vx,p.vy);
      if(m.mx){m.g.position.copy(W(p.x,p.y,0));const h=Math.atan2(p.fx,p.fy);let dh=h-(m.h0??h);if(dh>Math.PI)dh-=2*Math.PI;if(dh<-Math.PI)dh+=2*Math.PI;m.h0=h;const lt=clamp(-dh/(dt||.016)*sp*.02,-.22,.22);m.lean=(m.lean||0)+(lt-(m.lean||0))*Math.min(1,dt*6);{if(m.yw==null||p.dive>0||G.phase==='replay'&&!dt)m.yw=h;let d=h-m.yw;if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;const own=G.ball.owner===p,k=Math.min(1,dt*(sp>4?11:own?10:7)),st=d*k,mx=dt*(sp>4?8:own?10:8);m.yw+=Math.abs(st)>mx?Math.sign(st)*mx:st;if(Math.abs(d)<.002)m.yw=h}m.g.rotation.y=m.yw;m.g.rotation.z=m.one?0:m.lean;m.g.position.y=p.role==='GK'&&p.dive>0&&p.dvT?(p.dvh||0)*(m.hm?.3:.65)*Math.sin(Math.min(1,(1-p.dive/p.dvT)*1.7)*Math.PI):0;
        if(p.jmp&&G.time>=p.jmp&&G.time-p.jmp<.7)m.g.position.y+=.45*Math.sin((G.time-p.jmp)/.7*Math.PI);mxUpdate(p,m,sp,dt,sp>.5?(p.vx*p.fy-p.vy*p.fx)/sp:0);hmAnchor(p,m,dt);hmIK(p,m,dt);if(p.skill&&p.skill.type!=='roulette'){const k=p.skill,q=Math.min(1,k.t/k.dur);m.g.rotation.z+=(k.type==='crochet'?.3:k.type==='passement'?.18*Math.sin(q*Math.PI*4):0)}
        if(G.phase==='goal')mxCel(p,m,tm,sp,t);continue}
      anim(m,sp,dt);
      m.g.position.copy(W(p.x,p.y,0));{const h=Math.atan2(p.fx,p.fy);let dh=h-(m.h0??h);if(dh>Math.PI)dh-=2*Math.PI;if(dh<-Math.PI)dh+=2*Math.PI;m.h0=h;const lt=clamp(-dh/(dt||.016)*sp*.03,-.32,.32);m.lean=(m.lean||0)+(lt-(m.lean||0))*Math.min(1,dt*6);m.g.rotation.y=h;m.g.rotation.z=m.lean}
      if(p.ka>0){p.ka-=dt;const k=1-Math.max(0,p.ka)/.32;if(k<.4){m.hips[1].rotation.x=.7*k/.4;m.knees[1].rotation.x=1.3}else{const q=(k-.4)/.6;m.hips[1].rotation.x=.7-2*q;m.knees[1].rotation.x=1.3*(1-q)}m.hips[0].rotation.x=.1;m.knees[0].rotation.x=.3;m.arms[0].rotation.z=-.7;m.arms[1].rotation.z=.5}
      if(p.skill){const k=p.skill,q=Math.min(1,k.t/k.dur);if(k.type==='roulette')m.g.rotation.y+=q*Math.PI*2*-k.side;else if(k.type==='passement'){m.hips[0].rotation.z=Math.sin(q*Math.PI*4)*.5;m.hips[1].rotation.z=-Math.sin(q*Math.PI*4+1)*.5;m.body.rotation.z=Math.sin(q*Math.PI*4)*.15}else if(k.type==='crochet'){m.body.rotation.z=.35*Math.sin(q*Math.PI);m.hips[1].rotation.x=-.6}else if(k.type==='demi'){m.hips[1].rotation.x=-.7;m.knees[1].rotation.x=.2}else{m.hips[1].rotation.x=-.9}}
      else{m.body.rotation.z=0;m.hips[0].rotation.z=m.hips[1].rotation.z=0}
      if(p.slide>0){m.g.rotation.x=-1.05;m.g.position.y=.35;m.hips[0].rotation.x=-1.25;m.knees[0].rotation.x=0;m.hips[1].rotation.x=-.5;m.knees[1].rotation.x=1;m.arms[0].rotation.x=-.4;m.arms[1].rotation.x=-.9}
      else if(p.stun>0){m.g.rotation.x=1.45;m.g.position.y=.25}
      if(G.phase==='goal')celPose(p,m,tm,sp,t);
      if(p.role==='GK'&&p.dive>0){const q=Math.min(1,(.8-p.dive)/.25),ls=Math.sign(-p.dvs*p.fx)||1;m.g.rotation.z=-ls*1.3*q;m.g.position.y=.25+.55*Math.sin(Math.min(1,(.8-p.dive)/.6)*Math.PI)*q;m.arms[0].rotation.x=m.arms[1].rotation.x=-2.9;m.elbows[0].rotation.x=m.elbows[1].rotation.x=-.1;m.hips[0].rotation.x=-.3;m.hips[1].rotation.x=.2;m.knees[0].rotation.x=m.knees[1].rotation.x=.4}
      else if(p.role==='GK'&&p.ready&&sp<2.5){m.hips[0].rotation.x=m.hips[1].rotation.x=-.45;m.knees[0].rotation.x=m.knees[1].rotation.x=.85;m.g.position.y-=.12;m.arms[0].rotation.x=m.arms[1].rotation.x=-.7;m.arms[0].rotation.z=-.5;m.arms[1].rotation.z=.5;m.elbows[0].rotation.x=m.elbows[1].rotation.x=-.6}
      if(p.role==='GK'&&b.owner===p){m.arms[0].rotation.x=m.arms[1].rotation.x=-1.2;m.elbows[0].rotation.x=m.elbows[1].rotation.x=-.5}}
    // arbitres
    for(const r of refs){let x,y;const att=(b.owner?b.owner.team:b.lastTeam)||G.A,ad=att.dir;
      if(r.k==='ref'){// système en diagonale : derrière l'action, décalé côté gauche de l'attaque, cible lissée
        const dy0=b.y-34;x=clamp(b.x-ad*(9+Math.abs(dy0)*.12),10,95);y=clamp(b.y-14*Math.tanh(dy0/12)+ad*3,5,63)}
      else{const tmL=r.k==='l1'?G.teams.find(t=>t.dir<0):G.teams.find(t=>t.dir>0),xs=tmL.pl.map(p=>p.x).sort((a,c)=>tmL.dir>0?a-c:c-a);x=r.k==='l1'?clamp(Math.max(xs[1],b.x),52.5,PW):clamp(Math.min(xs[1],b.x),0,52.5);y=r.y0??(r.y0=r.y)}
      if(r.tx==null){r.tx=x;r.ty=y;r.vx=0;r.vy=0;r.fa=0}
      const kT=1-Math.exp(-dt*(r.k==='ref'?1.1:2.2));r.tx+=(x-r.tx)*kT;r.ty+=(y-r.ty)*kT;
      const dx=r.tx-r.x,dy=r.k==='ref'?r.ty-r.y:0,d=Math.hypot(dx,dy),calm=G.phase!=='play',vmax=calm?2.6:r.k==='ref'?7:6.5,ds=d<.8?0:Math.min(vmax,(d-.8)*.9);
      const dvx=d>.01?dx/d*ds:0,dvy=d>.01?dy/d*ds:0,ac=(calm?2.2:4)*dt,ex=dvx-r.vx,ey=dvy-r.vy,el=Math.hypot(ex,ey);
      if(el>ac){r.vx+=ex/el*ac;r.vy+=ey/el*ac}else{r.vx=dvx;r.vy=dvy}
      r.x+=r.vx*dt;r.y+=r.vy*dt;if(r.k!=='ref')r.y=r.y0;
      const m=r.m,sp=Math.hypot(r.vx,r.vy);
      m.g.position.copy(W(r.x,r.y,0));
      {let fa0=r.k==='ref'?Math.atan2(b.x-r.x,b.y-r.y):Math.atan2((b.x-r.x)*.6,34-r.y);let da=fa0-r.fa;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;r.fa+=clamp(da,-4.5*dt,4.5*dt)}
      const fa=r.fa;m.g.rotation.y=fa;const up=r.k==='ref'?!!(G.cardShow&&G.time-G.cardShow.t<2.6):!!(G.flagT&&G.time-G.flagT<2.5);
      if(m.mx){const fx=Math.sin(fa),fy=Math.cos(fa),lt=sp>.5?(r.vx*fy-r.vy*fx)/sp:0;r.fx=fx;r.fy=fy;r.vx0=r.vx;
        const rc=r.k==='ref'&&up&&m.act&&m.act.refY;if(rc&&r.cardT!==G.cardShow.t){r.cardT=G.cardShow.t;const red=G.cardShow.c!=='#ffd400';mxPlay(m,red&&m.act.refYR?'refYR':'refY',red?2.7:.25,1.1,()=>G&&G.cardShow&&G.time-G.cardShow.t<2.4)}
        mxUpdate(r,m,sp,dt,lt);if(up&&!rc){m.g.updateMatrixWorld(true);mxAim(m.B.RightArm,m.B.RightForeArm,fy*.15,1,-fx*.15);mxAim(m.B.RightForeArm,m.B.RightHand,0,1,0)}}
      else{anim(m,sp,dt);if(up){m.arms[1].rotation.x=-2.9;m.elbows[1].rotation.x=0}else if(r.k!=='ref'){m.arms[1].rotation.x=-.3}}if(r.card){r.card.visible=up;if(up)r.card.material.color.set(G.cardShow.c)}}
    for(const[i,c]of coaches.entries()){const st=G.coach&&G.coach[i],a=st?st.a:0,bx=i?57:48;if(st&&st.out){c.g.visible=false;continue}const w=a>.35?Math.sin(G.time*1.6+i)*1.6*a:0;
      if(c.mx){const S=coachS[i],nx=bx+w+Math.sin(G.time*.23+i*2)*.8,ny=-2+(a>.35?Math.min(1.2,a*1.5):0);S.vx=(nx-S.x)/Math.max(dt,.001);S.vy=(ny-S.y)/Math.max(dt,.001);S.x=nx;S.y=ny;c.g.position.copy(W(S.x,S.y,0));const fa=Math.atan2(b.x-S.x,b.y-S.y);c.g.rotation.y=fa;S.fx=Math.sin(fa);S.fy=Math.cos(fa);const sp=Math.hypot(S.vx,S.vy),lt=sp>.3?(S.vx*S.fy-S.vy*S.fx)/sp:0;mxUpdate(S,c,sp,dt,lt);if(a>.6&&c.B&&c.B.RightArm){c.g.updateMatrixWorld(true);mxAim(c.B.RightArm,c.B.RightForeArm,S.fx*.4,.9+Math.sin(G.time*6)*.3,S.fy*.4)}continue}
      c.g.position.x=bx-52.5+w;c.g.position.z=-36+(a>.35?Math.min(1.2,a*1.5):0);c.g.position.y=a>.6?Math.abs(Math.sin(G.time*7))*.1:0;anim(c,a>.35?2.2:0,dt);c.g.rotation.y=Math.atan2(b.x-52.5-c.g.position.x,b.y-34-c.g.position.z)}
    // ballon
    const bs=Math.hypot(b.vx,b.vy),go=b.owner,gm=go&&go.role==='GK'&&go.hand&&go.m3&&go.m3.B&&go.m3.B.LeftHand?go.m3:null;if(gm){gm.g.updateMatrixWorld(true);const B=gm.B,l=B.LeftHand.getWorldPosition(tmpV),lx=l.x,ly=l.y,lz=l.z,r=B.RightHand.getWorldPosition(tmpV);ball.position.set((lx+r.x)/2+go.fx*.07,Math.max(BRAD,(ly+r.y)/2),(lz+r.z)/2+go.fy*.07)}else ball.position.copy(W(b.x,b.y,b.z+BRAD));if(bs>.05){tmpV.set(b.vy,0,-b.vx).normalize();ball.rotateOnWorldAxis(tmpV,-bs*dt/BRAD)}
    bsh.position.copy(W(b.x,b.y,.015));bsh.scale.setScalar(1+b.z*.15);bsh.material.opacity=.35/(1+b.z*.4);
    // filets
    for(const n of nets){const pa=n.back.geometry.attributes.position,net=G.net&&G.net.s===n.s?G.net:null,age=net?t-net.t:9;
      const ra=n.roof.geometry.attributes.position;
      if(age>=0&&age<2.2){const A=(net.a||1)*.75*Math.exp(-age*2.1);for(let i=0;i<pa.count;i++){const yy=n.base[i*3+2]+34,zz=n.base[i*3+1],r=Math.hypot(yy-net.y,(zz-Math.min(net.z,1.8))*1.3);const k=Math.exp(-r*r/4.5),w=Math.cos(age*14-r*2.6)*Math.exp(-r*.35);pa.array[i*3]=n.base[i*3]-n.s*A*(k*(age<.12?age/.12:1)+.35*w*(1-k))}pa.needsUpdate=true;
        for(let i=0;i<ra.count;i++){const yy=n.rbase[i*3+2]+34,r=Math.abs(yy-net.y);ra.array[i*3+1]=n.rbase[i*3+1]+A*.28*Math.cos(age*12-r*2.2)*Math.exp(-r*.4)}ra.needsUpdate=true;n.dirty=true}
      else if(n.dirty){pa.array.set(n.base);pa.needsUpdate=true;ra.array.set(n.rbase);ra.needsUpdate=true;n.dirty=false}}
    // foule
    fanU.uT.value=t;fanU.uEx.value=G.ex||0;if(G.cm){const a=G.cm.A,b2=G.cm.B;fanU.uMA.value.set(a.m,a.pm,t-a.t0,a.w);fanU.uMB.value.set(b2.m,b2.pm,t-b2.t0,b2.w)}{const k=G.tifoT!=null?t-G.tifoT:99;fanU.uTifo.value=k<0||k>12?0:Math.min(1,k/1.5,(12-k)/1.5)}if(R3.flagU){R3.flagU.uT.value=t;R3.flagU.uEx.value=G.ex||0}fanU.uWave.value=G.wave!=null?G.wave:-999;fanU.uH.value=rd.domElement.height;
    led.offset.x=(t*.04)%1;
    if(WXo.night)for(const h of halos)h.material.opacity=.8+Math.sin(t*1.3+h.position.x)*.05;
    for(const p of pool){if(p.l<=0)continue;p.l-=dt;if(p.l<=0){p.s.visible=false;continue}
      if(p.k==='flare'){p.s.scale.setScalar(2+rnd()*1.4);if(rnd()<dt*5)spawn('smoke',p.s.position.clone(),3,2.5,'#9a9a9a',false)}
      else if(p.k==='smoke'){p.s.position.y+=dt*1.4;p.s.position.x+=dt*.5;p.s.scale.setScalar(p.s.scale.x+dt*1.6);p.s.material.opacity=.35*p.l/p.L}}
    {const C=G.spC;R3.spM=R3.spM||[];while(R3.spM.length<4){const g=new T.Group(),r=new T.Mesh(new T.RingGeometry(.7,.92,28),new T.MeshBasicMaterial({color:'#ffe14d',transparent:true,opacity:.9,depthWrite:false}));r.rotation.x=-Math.PI/2;r.position.y=.04;g.add(r);
      const cv=document.createElement('canvas');cv.width=cv.height=64;const sp=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(cv),depthTest:false,transparent:true}));sp.scale.set(.7,.7,1);sp.position.y=2.55;g.add(sp);g.userData={r,sp,cv,n:-1};g.visible=false;sc.add(g);R3.spM.push(g)}
    R3.spM.forEach((g,i)=>{const q=C&&C.L[i];g.visible=!!q&&!G.paused;if(!q)return;g.position.copy(W(q.x,q.y,0));const on=i===C.sel;g.userData.r.material.color.set(on?'#ffe14d':'#ffffff');g.userData.r.material.opacity=on?.95:.55;g.scale.setScalar(on?1+.1*Math.sin(t*8):1);
      const key=i+(on?'s':'');if(g.userData.n!==key){g.userData.n=key;const c2=g.userData.cv.getContext('2d');c2.clearRect(0,0,64,64);c2.fillStyle=on?'#ffe14d':'rgba(255,255,255,.85)';c2.beginPath();c2.arc(32,32,26,0,7);c2.fill();c2.fillStyle='#14213d';c2.font='800 34px sans-serif';c2.textAlign='center';c2.textBaseline='middle';c2.fillText(String(i+1),32,34);g.userData.sp.material.map.needsUpdate=true}})}
    for(const c of ctrlM){const hp=c.tm.hint,bo=G.ball.owner;c.h.visible=!!hp&&!!bo&&bo.team===c.tm&&G.phase==='play'&&hp!==bo;if(c.h.visible){c.h.position.copy(W(hp.x,hp.y,.035));c.h.scale.setScalar(1+.12*Math.sin(t*8));c.h.material.opacity=.55+.3*Math.sin(t*8)}const p=c.tm.ctrl;c.r.visible=c.c.visible=!!p&&G.phase!=='goal';if(!p)continue;c.r.position.copy(W(p.x,p.y,.03));c.c.position.copy(W(p.x,p.y,2.35+Math.sin(t*5)*.06))}
    // écran géant
    const key=`${G.A.score}-${G.B.score}-${Math.min(90,Math.floor(G.t/G.dur*90))}-${G.phase==='goal'}`;
    if(key!==scrKey){scrKey=key;const c=scr.canvas.getContext('2d');c.fillStyle='#05070d';c.fillRect(0,0,512,256);
      if(G.phase==='goal'){c.fillStyle='#ffd23f';c.font='800 120px "Saira Condensed",Impact,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('BUT !',256,128)}
      else{c.textAlign='center';c.textBaseline='middle';c.font='800 64px "Saira Condensed",Impact,sans-serif';c.fillStyle='#fff';c.fillText(G.A.T.c,100,95);c.fillText(G.B.T.c,412,95);c.fillStyle='#ffd23f';c.font='800 96px "Saira Condensed",Impact,sans-serif';c.fillText(`${G.A.score} - ${G.B.score}`,256,100);
        c.fillStyle=G.A.sh;c.fillRect(40,150,120,14);c.fillStyle=G.B.sh;c.fillRect(352,150,120,14);c.fillStyle='#9fb8a7';c.font='600 44px Barlow,sans-serif';c.fillText(Math.min(90,Math.floor(G.t/G.dur*90))+"'",256,200)}
      scr.needsUpdate=true}
    if(!R3.noGL)rd.render(sc,cam);
  };
  R3.dispose=()=>{try{rd.dispose();rd.forceContextLoss();sc.traverse(o=>{if(o.geometry)o.geometry.dispose()})}catch(e){}};
  R3.ok=true;return true;
  }catch(e){console.error(e);R3.err=e.message+" "+(e.stack||"").split("\n")[1];R3.ok=false;return false}
}
function hud3d(){
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);ctx.setTransform(DPR,0,0,DPR,0,0);ctx.textAlign='center';ctx.textBaseline='middle';
  for(const[tm]of G.ctl){const c=tm.ctrl;if(!c)continue;const[x,y,ok]=R3.proj(c.x,c.y,2.9);if(!ok)continue;const col=tm===G.A?'#3ad0ff':'#ff6b5a';
    ctx.font='700 12px Barlow,sans-serif';ctx.fillStyle=col;ctx.fillText((G.ctl.length>1?(tm===G.A?'J1 · ':'J2 · '):'')+c.name,x,y-6);
    if(c.charge>0){ctx.save();chBar(ctx,x,y-24,c.charge,!c.locked);ctx.restore()}else if(c.pch!=null&&G.time-c.pch>.15){ctx.save();pwBar(ctx,x,y-24,Math.min(1,(G.time-c.pch-.12)/.9));ctx.restore()}
    if(c.sta<.98){const[x2,y2]=R3.proj(c.x,c.y,0);ctx.fillStyle='#00000088';ctx.fillRect(x2-16,y2+10,32,4);ctx.fillStyle=c.sta>.5?'#7cf29a':c.sta>.25?'#f5c542':'#ff5a4a';ctx.fillRect(x2-16,y2+10,32*c.sta,4)}}
}
function offHud(){const L=G.offL;if(!L||!R3.ok||G.time-L.t>2.6)return;const a=R3.proj(L.x,0,0),c=R3.proj(L.x,PH,0),q=R3.proj(L.px,L.py,0);ctx.save();ctx.setTransform(DPR,0,0,DPR,0,0);ctx.lineWidth=3;ctx.strokeStyle='#ffd23f';ctx.shadowColor='#000a';ctx.shadowBlur=4;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(c[0],c[1]);ctx.stroke();ctx.fillStyle='#ff5a4a';ctx.beginPath();ctx.arc(q[0],q[1],7,0,7);ctx.fill();ctx.font='700 15px Barlow,sans-serif';ctx.fillStyle='#ffd23f';ctx.fillText('Ligne du hors-jeu',Math.min(a[0],c[0])+8,Math.min(a[1],c[1])+18);ctx.restore()}
function penHud(){const S=G.penSel,b=G.ball;if(!G.pen||G.penDive||!R3.ok||!b.owner||!b.owner.locked)return;const tm=other(G.pen.team);if(!tm.human)return;const gx=tm.dir>0?0:PW,y=S&&S.tm===tm?S.y:0;
  ctx.save();ctx.setTransform(DPR,0,0,DPR,0,0);for(const k of[-1,0,1]){const[x,yy,ok]=R3.proj(gx,34+k*2.7,1.1);if(!ok)continue;ctx.globalAlpha=k===y?1:.45;ctx.fillStyle=k===y?'#ffd23f':'#ffffff';ctx.beginPath();ctx.arc(x,yy,k===y?11:7,0,7);ctx.fill()}
  ctx.globalAlpha=1;const w=Math.min(330,CW*.8),x0=CW/2-w/2,y0=CH-(TOUCH?64:56);ctx.fillStyle='#000000b8';ctx.fillRect(x0,y0-16,w,34);ctx.font='800 13px "Saira Condensed",Impact,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ffd23f';ctx.fillText('PENALTY · TON GARDIEN : '+(y<0?'PLONGE EN HAUT':y>0?'PLONGE EN BAS':'RESTE AU CENTRE'),CW/2,y0-5);
  ctx.fillStyle='#fff';ctx.font='600 11px Barlow,sans-serif';ctx.fillText(TOUCH?'Joystick haut ou bas pour choisir · Tacle = rester au centre':'Haut ou bas pour choisir le côté · Tacle = rester au centre',CW/2,y0+10);ctx.restore()}
function spHud(){try{penHud()}catch(e){}const S=G.spOn;if(!S||!R3.ok||S.type==='pen')return;ctx.save();ctx.setLineDash([6,6]);ctx.lineWidth=2;ctx.strokeStyle='#ffffffb0';ctx.beginPath();
  if(S.type==='gk'){const x0=S.tm.dir>0?0:PW,x1=S.tm.dir>0?16.5:PW-16.5;const pts=[[x0,13.84],[x1,13.84],[x1,54.16],[x0,54.16]];pts.forEach(([x,y],i)=>{const[a,c]=R3.proj(x,y,.05);i?ctx.lineTo(a,c):ctx.moveTo(a,c)})}
  else{const r=S.type==='throw'?2:9.15;let st=true;for(let i=0;i<=48;i++){const a=i/48*Math.PI*2,x=S.x+Math.cos(a)*r,y=S.y+Math.sin(a)*r;if(x<-1||x>PW+1||y<-1||y>PH+1){st=true;continue}const[px,py,ok]=R3.proj(x,y,.05);if(!ok){st=true;continue}st?ctx.moveTo(px,py):ctx.lineTo(px,py);st=false}
    const[lx,ly,ok]=R3.proj(S.x,S.y,0);if(ok){ctx.setLineDash([]);ctx.font='700 12px Barlow,sans-serif';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText(S.type==='throw'?'2 m':'9,15 m',lx,ly+22)}}
  ctx.stroke();ctx.restore()}
function thruHud(){if(!R3.ok)return;for(const[tm]of G.ctl){const T=tm.thru,c=tm.ctrl,b=G.ball;if(!T||!c||b.owner!==c||G.phase!=='play'||c.locked)continue;const m=T.m;
  const a=R3.proj(m.x,m.y,.05),q=R3.proj(T.lp.x,T.lp.y,.05);if(!a[2]||!q[2])continue;const t=performance.now()/1000;ctx.save();ctx.setTransform(DPR,0,0,DPR,0,0);ctx.strokeStyle='#7ee081';ctx.fillStyle='#7ee081';ctx.lineWidth=3;ctx.setLineDash([7,6]);ctx.lineDashOffset=-t*30;ctx.shadowColor='#000b';ctx.shadowBlur=4;
  ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();ctx.setLineDash([]);const an=Math.atan2(q[1]-a[1],q[0]-a[0]);ctx.beginPath();ctx.moveTo(q[0]+Math.cos(an)*9,q[1]+Math.sin(an)*9);ctx.lineTo(q[0]+Math.cos(an+2.5)*9,q[1]+Math.sin(an+2.5)*9);ctx.lineTo(q[0]+Math.cos(an-2.5)*9,q[1]+Math.sin(an-2.5)*9);ctx.fill();
  ctx.font='800 14px "Saira Condensed",Impact,sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#000c';const lb='Profondeur : Sprint + Passe';ctx.strokeText(lb,q[0],q[1]-14);ctx.fillText(lb,q[0],q[1]-14);ctx.restore()}}
function skHud(){spHud();offHud();try{thruHud()}catch(e){}try{fkHud()}catch(e){}const s=G.skTxt;if(!s||G.time-s.t>1.1||!R3.ok)return;const[x,y,ok]=R3.proj(s.p.x,s.p.y,3.3);if(!ok)return;ctx.save();ctx.globalAlpha=Math.min(1,(1.1-(G.time-s.t))*2);ctx.font='800 16px "Saira Condensed",Impact,sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#000a';ctx.strokeText(s.txt,x,y-22);ctx.fillStyle='#ffd23f';ctx.fillText(s.txt,x,y-22);ctx.restore()}
let tbMode='';function updTouch(){if(!TOUCH||!G)return;const tm=G.A,b=G.ball,att=b.owner?b.owner.team===tm:b.lastTeam===tm,m=att?'att':'def';if(m===tbMode)return;tbMode=m;const tb=$('#tb');tb.className=m;
  const L=att?{b1:'Passe',b2:'Lob',b3:'Tir',b4:'Geste'}:{b1:'Tacle',b2:'Presser',b3:'Glissé',b4:'Changer<small>maintenir : 2e déf.</small>'};for(const k in L)tb.querySelector('.'+k).innerHTML=L[k]}
function hudText(){skHud();updTouch();
  $('#score').textContent=`${G.A.score} - ${G.B.score}`;
  $('#clock').textContent=clkS();
  if(G.ban&&G.time>G.ban.until){G.ban=null;$('#ban').classList.add('hidden')}try{tkTick();ambTick()}catch(e){}
  if(G.comUntil&&G.time>G.comUntil){G.comUntil=0;$('#com').classList.add('hidden')}
}
function draw(dt=1/60){
  if(R3.ok&&CW){R3.render(dt);if(ADBG.on)try{ADBG.tick(dt)}catch(e){console.warn('animdbg',e)}if(BDBG.on)try{BDBG.tick(dt)}catch(e){console.warn('balldbg',e)}hud3d();if(cfg.radar!==false)drawMini();hudText();logoHud();return}
  if(!crowdP||!CW)return;const b=G.ball;
  const vw=CW/S,vh=CH/(S*TY),tx=b.x+b.vx*.35,ty=b.y+b.vy*.25,f=Math.min(1,dt*3.5);
  cam.x+=(tx-cam.x)*f;cam.y+=(ty-cam.y)*f;
  cam.x=clamp(cam.x,-10+vw/2,115-vw/2);cam.y=clamp(cam.y,-14+vh/2,78-vh/2);
  updFX(dt);
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#1b2027';ctx.fillRect(0,0,cv.width,cv.height);
  drawWorld();
  worldT();
  for(const[tm]of G.ctl){const c=tm.ctrl;if(!c)continue;ctx.strokeStyle=tm===G.A?'#3ad0ff':'#ff6b5a';ctx.lineWidth=.16;ctx.beginPath();ctx.ellipse(c.x,c.y,1.1,1.1,0,0,7);ctx.stroke()}
  const L=cam.x-vw/2-3,Rr=cam.x+vw/2+3,T=cam.y-vh/2-3,B=cam.y+vh/2+5;
  const all=G.teams.flatMap(t=>t.pl).filter(p=>p.x>L&&p.x<Rr&&p.y>T&&p.y<B);
  for(const p of all)shadowPl(p);
  ctx.fillStyle='#00000050';ctx.beginPath();ctx.ellipse(b.x+.3+b.z*.5,b.y+.15+b.z*.2,.3,.3,0,0,7);ctx.fill();
  goalNet(1,false);goalNet(-1,false);
  const ents=all.map(p=>({y:p.y,p})).concat([{y:b.y+.01,b}]).sort((a,c)=>a.y-c.y);
  for(const e of ents)e.p?drawPl(e.p,dt):drawBall(b,dt);
  goalNet(1,true);goalNet(-1,true);
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.textAlign='center';ctx.textBaseline='middle';
  for(const[tm]of G.ctl){const c=tm.ctrl;if(!c)continue;const col=tm===G.A?'#3ad0ff':'#ff6b5a',x=SX(c.x),y=SY(c.y,2.3);
    ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x-7,y-10);ctx.lineTo(x+7,y-10);ctx.lineTo(x,y);ctx.fill();
    ctx.font='700 12px Barlow,sans-serif';ctx.fillText((G.ctl.length>1?(tm===G.A?'J1 · ':'J2 · '):'')+c.name,x,y-18);
    if(c.charge>0){ctx.save();chBar(ctx,x,y-34,c.charge,!c.locked);ctx.restore()}else if(c.pch!=null&&G.time-c.pch>.15){ctx.save();pwBar(ctx,x,y-34,Math.min(1,(G.time-c.pch-.12)/.9));ctx.restore()}
    if(c.sta<.98){const yy=SY(c.y,0)+8;ctx.fillStyle='#00000088';ctx.fillRect(x-16,yy,32,4);ctx.fillStyle=c.sta>.5?'#7cf29a':c.sta>.25?'#f5c542':'#ff5a4a';ctx.fillRect(x-16,yy,32*c.sta,4)}}
  const vg=ctx.createRadialGradient(CW/2,CH/2,Math.min(CW,CH)*.35,CW/2,CH/2,Math.max(CW,CH)*.75);vg.addColorStop(0,'#00000000');vg.addColorStop(1,'#00000066');ctx.fillStyle=vg;ctx.fillRect(0,0,CW,CH);
  if(cfg.radar!==false)drawMini();logoHud();
  $('#score').textContent=`${G.A.score} - ${G.B.score}`;
  $('#clock').textContent=clkS();
  if(G.ban&&G.time>G.ban.until){G.ban=null;$('#ban').classList.add('hidden')}try{tkTick();ambTick()}catch(e){}
  if(G.comUntil&&G.time>G.comUntil){G.comUntil=0;$('#com').classList.add('hidden')}
}
function loop(ts){
  if(!G)return;if(G.lastTs===ts)return;G.lastTs=ts;let dt=Math.min(.1,(ts-G.last)/1000);G.last=ts;pollPads();
  if(G.ref)refTick(dt);
  if(G.rpS)replayTick(dt);if(G.lu)luTick();
  if(!G.paused&&G.phase!=='end'&&!(G.ref&&G.ref.q)&&!G.rpS&&!G.lu){G.acc+=dt;let first=true;const h=1/120;while(G.acc>=h){step(h,first);first=false;G.acc-=h;if(!G||G.phase==='end')break}}
  for(const k in E)delete E[k];for(const k in U)delete U[k];
  if(G){crowdUpd();{const sd=G.rpS?dt*G.rpS.segs[G.rpS.k].sp:G.ref&&G.ref.q&&G.ref.q.rp?dt*(G.ref.q.slow||.45):dt;if(sd!==dt&&!G.paused)G.time+=sd;draw(sd)}if(R3.ok&&R3.setPR&&dt>0){let q=G.perf;if(!q){q=G.perf={a:16,t:0,pr:prCap()};R3.setPR(q.pr)}q.a+=(Math.min(dt,.1)*1000-q.a)*.05;q.t+=dt;if(q.t>2){q.t=0;const mx=prCap();if(q.a>19.5&&q.pr>.75){q.pr=Math.max(.75,q.pr-.25);q.dn=(q.dn||0)+1;R3.setPR(q.pr)}else if(q.a>26&&q.pr<=.76&&cfg.gfx!=='eco'&&cfg.gfxA!=='eco'&&G.phase==='play'){q.slow=(q.slow||0)+1;if(q.slow>=2){cfg.gfxA='eco';save();if(R3.sun)R3.sun.castShadow=false;try{ticker('Graphismes','Mode économie activé : le jeu était trop lent sur cet écran',4)}catch(e){}}}else if(q.pr>mx+.01){q.pr=mx;R3.setPR(q.pr)}else if(q.a<12.5&&q.pr<mx-.01&&!q.dn){q.pr=Math.min(mx,q.pr+.25);R3.setPR(q.pr)}}}setRaf(requestAnimationFrame(loop))}
}
// ordinateur : grande fenêtre Retina = trop de pixels à calculer ; on plafonne à ~2,3 millions de pixels rendus
const ECO=()=>cfg.gfx==='eco'||cfg.gfxA==='eco'||(TVUA&&cfg.gfx!=='hd');
function prCap(){const d=Math.min(2,devicePixelRatio||1);if(ECO())return Math.min(d,TVUA&&cfg.gfx!=='hd'?.75:1);if(TOUCH)return d;return Math.max(1,Math.min(d,Math.sqrt(2.3e6/Math.max(1,CW*CH))))}
function box(html){$('#box').innerHTML=html;$('#ov').classList.remove('hidden');for(const k in K)K[k]=false}
new MutationObserver(()=>document.body.classList.toggle('modal',!$('#ov').classList.contains('hidden'))).observe(document.getElementById('ov'),{attributes:true,attributeFilter:['class']});
function togglePause(){
  if(!G||G.phase==='end')return;G.paused=!G.paused;
  if(G.paused){hush();try{if(crowd&&crowd.out)crowd.out.gain.setTargetAtTime(.25,AC.currentTime,.3)}catch(e){}box(`<h2>Pause</h2><p class="keys">${G.A.T.n} ${G.A.score} - ${G.B.score} ${G.B.T.n} · ${clk()}</p><div class="btns"><button class="pri" data-a="resume">Reprendre</button><button data-a="restart">Recommencer</button>${G.teams.some(t=>t.human&&t.subs<5&&t.bench&&t.bench.length)?'<button data-a="subm">🔁 Changement</button>':''}<button data-a="menu">Menu</button></div>`);$('#box button').focus()}
  else{audioWake(true);$('#ov').classList.add('hidden');if(document.activeElement)document.activeElement.blur();for(const k in K)K[k]=false;for(const k in E)E[k]=false;G.padInit=0;if(G.rpS){G.rpS.pb=true;G.rpS.el=Math.min(G.rpS.el,.2)}}
}
function showEnd(){
  const A=G.A,B=G.B,po=A.st.po+B.st.po||1,pa=Math.round(A.st.po/po*100);
  const row=(l,a,b)=>`<tr><td>${a}</td><td>${l}</td><td>${b}</td></tr>`;
  let res=A.score===B.score?'Match nul':`Victoire ${A.score>B.score?A.T.n==='France'?'de la France':'de '+A.T.n:'de '+B.T.n}`;
  const ro=G.runObj||cfg.run;G.runT=null;if(G.run&&ro&&ro.ko&&A.score===B.score){G.runT=shootout(cfg.a,cfg.b);res=`Tirs au but : ${A.T.n} ${G.runT[0]} - ${G.runT[1]} ${B.T.n}`}
  box(`<h2>Fin du match</h2><div class="fs">${flag(A.T)}<span>${A.score} - ${B.score}</span>${flag(B.T)}</div><p class="keys">${res}</p>${motm()}
  <table class="st">${row('Tirs',A.st.sh,B.st.sh)}${row('Tirs cadrés',A.st.on,B.st.on)}${row('Passes',A.st.pa,B.st.pa)}${row('Possession',pa+' %',(100-pa)+' %')}${row('Fautes',A.st.fo,B.st.fo)}${row('Cartons jaunes',A.st.yc,B.st.yc)}${row('Cartons rouges',A.st.rc,B.st.rc)}${row('Remplacements',A.subs,B.subs)}</table>
  ${G.ref?refSummary():''}
  ${G.meP?(()=>{const m=MS(G.meP),r=pcRating(m,A.score,B.score,pcRole(cfg.pc||{pos:'FW'}));return`<p class="keys"><b>${G.meP.name}</b> · note ${r} · ${m.g} but${m.g>1?'s':''} · ${m.a} passe${m.a>1?'s':''} déc. · ${m.sh} tir${m.sh>1?'s':''} · ${m.pa} passes</p>`})():''}
  ${G.run?`<div class="btns"><button class="pri" data-a="cont">${G.run==='car'||G.run==='pc'?'Continuer la carrière':'Continuer la compétition'}</button></div>`:'<div class="btns"><button class="pri" data-a="restart">Revanche</button><button data-a="teams">Changer d\'équipes</button></div>'}`);
}
function subMenu(){const H=G.teams.filter(t=>t.human);let h='<h2>Changement</h2><p class="keys">Choisis le joueur qui sort. Le changement se fera au prochain arrêt de jeu (touche, corner, six mètres, coup franc, hors-jeu ou but).</p>';
  for(const tm of H){const ti=G.teams.indexOf(tm);h+=`<p class="keys"><b>${tm.T.n}</b> · ${tm.subs}/5 changements · entre : ${tm.bench.length?benchName(tm.T,tm.bench[0])+' (n°'+tm.bench[0]+')':'-'}${tm.subReq?` · demandé : ${tm.subReq.name}`:''}</p><div class="btns subl">`;
    if(tm.subs<5&&tm.bench.length)for(const p of tm.pl){if(p.role==='GK')continue;const f=Math.round((1-(p.fat||0))*100);h+=`<button data-a="subp" data-t="${ti}" data-p="${tm.pl.indexOf(p)}" class="${tm.subReq===p?'pri':''}">n°${p.num} ${p.name}<small> · forme ${f}%${p.inj?' · blessé':''}</small></button>`}
    if(tm.subReq)h+=`<button data-a="subx" data-t="${ti}">Annuler la demande</button>`;h+='</div>'}
  h+='<div class="btns"><button class="pri" data-a="resume">Reprendre</button></div>';box(h);$('#box button').focus()}
$('#box').addEventListener('click',e=>{const bt=e.target.closest('button'),a=bt?.dataset.a;if(a==='subm'){subMenu();return}
  if(a==='subp'&&G){const tm=G.teams[+bt.dataset.t],p=tm.pl[+bt.dataset.p];if(p){tm.subReq=p;G.skTxt={p,txt:`Changement demandé : ${p.name} sortira au prochain arrêt de jeu`,t:G.time}}subMenu();return}
  if(a==='subx'&&G){G.teams[+bt.dataset.t].subReq=null;subMenu();return}
  if(a==='resume')togglePause();else if(a==='restart'){RUNM=G&&G.run;RUNO=G&&G.runObj;startGame()}else if(a==='teams')toMenu('menu');else if(a==='menu'){const r=G&&G.run;if(r){hush();setG(null);cancelAnimationFrame(raf);crowdOn(false);r==='car'?showCareer():r==='pc'?showPC():showCup()}else toMenu()}
  else if(a==='cont'&&G.run==='pc'){const sc=[G.A.score,G.B.score],ro=G.runObj,m=G.meP?Object.assign({},MS(G.meP)):{g:0,a:0,sh:0,pa:0,tk:0};hush();setG(null);cancelAnimationFrame(raf);crowdOn(false);pcResult(cfg.pc,ro,sc,m);showPC()}
  else if(a==='cont'){const sc=[G.A.score,G.B.score,G.runT],car=G.run==='car',ro=G.runObj,nm=Object.entries(G.sc||{}).flatMap(([n,k])=>Array(k).fill(n));hush();setG(null);cancelAnimationFrame(raf);crowdOn(false);if(car)careerResult(sc,ro,nm);else{recordRound(cfg.run,sc);showCup()}}});
$('#pauseBtn').addEventListener('click',e=>{e.currentTarget.blur();togglePause()});
function toggleFS(){const d=document,el=d.documentElement;try{if(d.fullscreenElement||d.webkitFullscreenElement){(d.exitFullscreen||d.webkitExitFullscreen).call(d)}else{const r=(el.requestFullscreen||el.webkitRequestFullscreen);if(r){const pr=r.call(el);if(pr&&pr.catch)pr.catch(()=>{})}}}catch(e){}}
$('#fsBtn').addEventListener('click',e=>{e.currentTarget.blur();toggleFS()});
if(!(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)||/iPhone|iPod/.test(navigator.userAgent))$('#fsBtn').style.display='none';
addEventListener('keydown',()=>{try{audio()}catch(e){}},true);addEventListener('mousedown',()=>{try{audio()}catch(e){}},true);
addEventListener('fullscreenchange',()=>setTimeout(()=>{try{resize()}catch(e){}},60));addEventListener('webkitfullscreenchange',()=>setTimeout(()=>{try{resize()}catch(e){}},60));
$('#tacBtn').addEventListener('click',e=>{e.currentTarget.blur();if(G)cycleTac(G.A)});
$('#vBtn').addEventListener('click',e=>{voiceOn=!voiceOn;e.currentTarget.setAttribute('aria-pressed',voiceOn);e.currentTarget.innerHTML=voiceOn?'🎙<span class="lb"> Voix</span>':'🤐<span class="lb"> Sans voix</span>';e.currentTarget.blur();if(!voiceOn)hush()});
$('#sndBtn').addEventListener('click',e=>{snd=!snd;e.currentTarget.setAttribute('aria-pressed',snd);e.currentTarget.innerHTML=snd?'🔊<span class="lb"> Son</span>':'🔇<span class="lb"> Muet</span>';e.currentTarget.blur();audio();crowdOn(snd&&G&&G.phase!=='end')});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G&&!G.paused&&G.phase!=='end')togglePause()});
for(const ev of['pointerdown','touchend','keydown'])addEventListener(ev,()=>{if(G&&AC&&AC.state!=='running')audioWake(true)},true);
{
  const jz=$('#jz'),jb=$('#jb'),jk=$('#jk'),R=50;
  const mv=e=>{let dx=e.clientX-TJ.ox,dy=e.clientY-TJ.oy;const m=Math.hypot(dx,dy);if(m>R){dx*=R/m;dy*=R/m}jk.style.transform=`translate(${dx}px,${dy}px)`;const n=Math.hypot(dx,dy)/R;TJ.x=n<.15?0:dx/R;TJ.y=n<.15?0:dy/R};
  jz.addEventListener('pointerdown',e=>{e.preventDefault();audio();TJ.id=e.pointerId;TJ.on=true;TJ.ox=e.clientX;TJ.oy=e.clientY;const r=jz.getBoundingClientRect();jb.style.left=(e.clientX-r.left)+'px';jb.style.top=(e.clientY-r.top)+'px';jb.style.display='block';$('#jh').style.display='none';try{jz.setPointerCapture(e.pointerId)}catch(_){}mv(e)});
  jz.addEventListener('pointermove',e=>{if(e.pointerId===TJ.id)mv(e)});
  const end=e=>{if(e.pointerId!==TJ.id)return;TJ.on=false;TJ.x=TJ.y=0;TJ.id=null;jb.style.display='none';jk.style.transform=''};
  ['pointerup','pointercancel','lostpointercapture'].forEach(t=>jz.addEventListener(t,end));
  document.querySelectorAll('#tb button').forEach(b=>{const k=b.dataset.k;
    b.addEventListener('pointerdown',e=>{e.preventDefault();audio();if(!K[k])E[k]=true;K[k]=true;b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch(_){}});
    const up=()=>{if(K[k]){K[k]=false;U[k]=true}b.classList.remove('on')};
    ['pointerup','pointercancel','lostpointercapture'].forEach(t=>b.addEventListener(t,up));
    b.addEventListener('contextmenu',e=>e.preventDefault())});
}
/* ---------- manettes (Gamepad API, PS4) ---------- */
const GP=[{x:0,y:0},{x:0,y:0}],PADPREV=[[],[]];let padUIprev=[],padNavT=0;
const padSet=(c,on)=>{if(on){if(!K[c])E[c]=true;K[c]=true}else if(K[c]){K[c]=false;U[c]=true}};
// manettes : vraies manettes d'abord (mapping standard, assez de boutons), télécommandes/capteurs ignorés ;
// mapping non standard (Firefox, navigateurs de télé) ramené au mapping standard
const PADNB=Array.from({length:17},()=>({pressed:false,value:0}));
function padNorm(g){if(g.mapping==='standard')return{id:g.id,index:g.index,mapping:'standard',connected:true,buttons:Array.from(g.buttons,b=>({pressed:!!(b&&(b.pressed||b.value>.5)),value:b?b.value:0})),axes:Array.from(g.axes||[])};const raw=g.buttons,ax=g.axes||[],sony=/054c|sony|wireless controller|dualshock|dualsense/i.test(g.id||'');
  const b=Array.from({length:17},(_,j)=>raw[j]?{pressed:!!(raw[j].pressed||raw[j].value>.5),value:raw[j].value}:PADNB[j]);if(sony&&raw.length>=13&&raw.length<17){b[0]=raw[1];b[1]=raw[2];b[2]=raw[0];b[3]=raw[3];b[12]=b[13]=b[14]=b[15]=PADNB[0]}
  let h=ax.length>=10?ax[9]:null;const P=v=>({pressed:v,value:v?1:0});if(h!=null&&Math.abs(h)<=1.05){const k=Math.round((h+1)*3.5);b[12]=P(k===0||k===1||k===7);b[14]=P(k>=5&&k<=7);b[13]=P(k>=3&&k<=5);b[15]=P(k>=1&&k<=3)}
  return{id:g.id,index:g.index,mapping:'standard',connected:true,buttons:b,axes:[ax[0]||0,ax[1]||0,ax[2]||0,(sony&&ax.length>5?ax[5]:ax[3])||0]}}
(function(){const KC={37:'ArrowLeft',38:'ArrowUp',39:'ArrowRight',40:'ArrowDown',13:'Enter',32:'Space',27:'Escape',8:'Escape',461:'Escape',10009:'Escape',415:'Enter',19:'Escape'};
  for(const t of['keydown','keyup'])addEventListener(t,e=>{if(e.code||e.__fx)return;const c=KC[e.keyCode]||(e.key&&/^Arrow|^Enter$|^Escape$/.test(e.key)?e.key:null);if(!c)return;e.stopImmediatePropagation();const n=new KeyboardEvent(t,{code:c,key:c==='Space'?' ':c,bubbles:true,cancelable:true});n.__fx=1;(e.target||window).dispatchEvent(n)},true)})();
const PADORD=[];
function padList(){try{const A=Array.from(navigator.getGamepads?navigator.getGamepads():[]).filter(g=>g&&g.connected!==false&&g.buttons&&g.buttons.length>=8);
  for(const g of A)if(!PADORD.includes(g.index)&&Array.from(g.buttons).some(b=>b&&(b.pressed||b.value>.5)))PADORD.push(g.index);
  const o=g=>{const k=PADORD.indexOf(g.index);return k<0?99:k};
  return A.sort((a,b)=>o(a)-o(b)||(b.mapping==='standard')-(a.mapping==='standard')||a.index-b.index).map(padNorm)}catch(e){return[]}}
function pollPads(){
  const L=padList();
  for(let i=0;i<2;i++){const g=L[i],pre='Pad'+i+'_';const S=['pass','lob','shoot','skill','sprint','sw','thru'];
    if(!g){GP[i].x=GP[i].y=0;for(const k of S)padSet(pre+k,false);continue}
    const B=j=>!!(g.buttons[j]&&(g.buttons[j].pressed||g.buttons[j].value>.5));
    let x=g.axes[0]||0,y=g.axes[1]||0;if(Math.hypot(x,y)<.22){x=0;y=0}
    if(B(14))x=-1;if(B(15))x=1;if(B(12))y=-1;if(B(13))y=1;GP[i].x=x;GP[i].y=y;
    let att=true;if(G){const tm=(G.padTeam&&G.padTeam[i])||G.A,b=G.ball;att=b.owner?b.owner.team===tm:b.lastTeam===tm}
    const M=PADM(),on={sprint:B(M.g.sprint)||B(10),sw:B(M.g.sw)};
    for(const[k,j]of Object.entries(att?M.att:M.def))on[k]=on[k]||B(j);
    if(G&&!G.padInit)for(const k in on)on[k]=false;
    for(const k of S)padSet(pre+k,!!on[k]);
    const p=PADPREV[i];if(B(9)&&!p[9]&&G&&G.padInit)togglePause();if(B(6)&&!p[6]&&G&&G.padInit&&G.phase!=='end'){const tm=(G.padTeam&&G.padTeam[i])||G.A;if(tm.human)cycleTac(tm)}PADPREV[i]=g.buttons.map((_,j)=>B(j));
  }
  if(G&&!G.padInit&&!L.some(g=>g.buttons.some(b=>b.pressed)))G.padInit=1;
}
/* sélection simultanée à deux : chaque joueur déplace son propre curseur dans sa grille */
function selMove(sd,dx,dy){const P=pool(),g=[...document.querySelectorAll('#tp'+sd+' .grid .ch')];if(!g.length)return;let cols=1;const t0=g[0].offsetTop;while(cols<g.length&&g[cols].offsetTop===t0)cols++;
  let k=P.indexOf(cfg[sd]);if(k<0)k=0;k=clamp(k+dx+dy*cols,0,P.length-1);if(P[k]===cfg[sd==='a'?'b':'a']&&(dx||dy))k=clamp(k+((dx||dy)>0?1:-1),0,P.length-1);cfg[sd]=P[k];SELR[sd]=false;upd(sd);updIn();const el=document.querySelector(`#tp${sd} .ch[data-i="${cfg[sd]}"]`);if(el)el.scrollIntoView({block:'nearest'})}
function selReady(sd){SELR[sd]=!SELR[sd];updIn();if(SELR.a&&SELR.b){setTimeout(()=>{if(SELR.a&&SELR.b&&!G&&!$('#menu').classList.contains('hidden')){SELR.a=SELR.b=false;const gb=[$('#go'),$('#goC')].find(padVisible);gb&&gb.click()}},600)}}
const selOn=()=>!G&&cfg.mode!=='cpu'&&!$('#menu').classList.contains('hidden');
addEventListener('keydown',e=>{if(!selOn())return;const t=e.target;if(t&&/INPUT|SELECT|TEXTAREA/.test(t.tagName))return;const P=ctlPlan(),c=e.code;
  const sideFor=half=>['a','b'].find(sd=>P[sd]&&P[sd].dev==='kb'&&(P[sd].keys===half||P[sd].keys==='A'));
  let D=null;for(const h of['L','R'])for(const[k,dx,dy]of[['u',0,-1],['d',0,1],['l',-1,0],['r',1,0]])if(KB[h][k].includes(c))D=[h,dx,dy];
  if(D){const sd=sideFor(D[0]);if(sd){e.preventDefault();selMove(sd,D[1],D[2])}return}
  const R=KB.L.pass.includes(c)||KB.L.shoot.includes(c)?'L':KB.R.pass.includes(c)||KB.R.shoot.includes(c)||c==='Enter'?'R':null;if(R&&!e.repeat){const sd=sideFor(R);if(sd){e.preventDefault();selReady(sd)}}},true);
const SELPAD=[{t:0,p:[]},{t:0,p:[]}];
function selPads(L){const P=ctlPlan();let used=false;L.slice(0,2).forEach((g,i)=>{const sd=['a','b'].find(x=>P[x]&&P[x].dev==='pad'&&P[x].pad===i);if(!sd)return;used=true;const S=SELPAD[i],B=j=>!!(g.buttons[j]&&g.buttons[j].pressed);
  let x=g.axes[0]||0,y=g.axes[1]||0;if(Math.abs(x)<.5)x=0;if(Math.abs(y)<.5)y=0;if(B(14))x=-1;if(B(15))x=1;if(B(12))y=-1;if(B(13))y=1;
  const now=performance.now();if((x||y)&&now>S.t){S.t=now+(S.t&&now-S.t<80?150:260);selMove(sd,Math.sign(x),x?0:Math.sign(y))}if(!x&&!y)S.t=0;
  if(B(0)&&!S.p[0])selReady(sd);if(B(1)&&!S.p[1])padBack();if(B(9)&&!S.p[9]){const gb=[$('#go'),$('#goC')].find(padVisible);gb&&gb.click()}
  if((B(4)&&!S.p[4])||(B(5)&&!S.p[5])){const bs=[...document.querySelectorAll('#comp button')].filter(padVisible);if(bs.length){let k=bs.findIndex(b=>b.dataset.v===cfg.comp);k=(k+(B(5)?1:-1)+bs.length)%bs.length;bs[k].click()}}
  S.p=g.buttons.map(b=>b.pressed)});return used}
function padUI(){try{padUI1()}catch(e){console.warn('padUI',e)}requestAnimationFrame(padUI)}
function padHelpUpd(){let el=$('#padHelp');const on=padSeen&&!G&&!$('#menu').classList.contains('hidden');if(!on){el&&el.classList.add('hidden');return}
  if(!el){el=document.createElement('div');el.id='padHelp';document.body.appendChild(el)}
  let h;if(cfg.mode==='cpu'){const a=document.activeElement,st=a&&a.closest&&a.closest('#tpb')?2:a&&(a.id==='go'||a.id==='goC')?3:1;
    h=['<b>1.</b> ✕ sur ton équipe','<b>2.</b> ✕ sur l\'adversaire','<b>3.</b> ✕ sur « Coup d\'envoi »'].map((t,i)=>i+1===st?'<span style="background:#ffd40033;border-radius:6px;padding:0 6px">'+t+'</span>':t).join(' → ')+'<br><b>Options</b> : lancer tout de suite · <b>○</b> : retour'}
  else h='<b>J1</b> '+(SELR.a?'✅ prêt':'choisis ton équipe puis ✕')+' · <b>J2</b> '+(SELR.b?'✅ prêt':'choisis ton équipe puis ✕')+'<br>Le match démarre quand les deux sont prêts · <b>Options</b> : lancer · <b>○</b> : retour';
  if(el.innerHTML!==h)el.innerHTML=h;el.classList.remove('hidden')}
function padUI1(){
  try{padHelpUpd()}catch(e){}
  const L=padList();if(L.length){if(!padSeen){setPadSeen(true);document.documentElement.classList.add('pad');help&&help()}}
  const ui=!G||G.paused||G.phase==='end';const g=L.length>1?{buttons:Array.from({length:17},(_,j)=>({pressed:L.some(q=>q.buttons[j]&&q.buttons[j].pressed)})),axes:[0,1].map(a=>L.map(q=>q.axes[a]||0).reduce((m,v)=>Math.abs(v)>Math.abs(m)?v:m,0))}:L[0];
  // pendant le générique, ✕ sert seulement à le lancer/passer : ne rien cliquer derrière
  const ie=$('#intro');if(ie&&!ie.classList.contains('hidden')){padUIprev=g?g.buttons.map(b=>b.pressed):[];return}
  if(typeof kPadCap==='function'&&kPadCap())return;
  if(selOn()&&L.length&&selPads(L))return;
  if(ui&&g){const B=j=>!!(g.buttons[j]&&g.buttons[j].pressed),P=padUIprev;
    let x=g.axes[0]||0,y=g.axes[1]||0;if(Math.abs(x)<.5)x=0;if(Math.abs(y)<.5)y=0;if(B(14))x=-1;if(B(15))x=1;if(B(12))y=-1;if(B(13))y=1;
    const now=performance.now();if((x||y)&&now>padNavT){padNavT=now+(padNavT&&now-padNavT<80?140:260);padMove(x,y)}if(!x&&!y)padNavT=0;
    if(B(0)&&!P[0]){const a=document.activeElement;if(a&&a.tagName==='BUTTON'&&padVisible(a)){a.click();
      // choix d'équipe à la manette : ✕ sur ton équipe -> l'adversaire, ✕ sur l'adversaire -> bouton « Jouer »
      const gr=a.closest('#tpa .grid,#tpb .grid');if(gr&&!G){setTimeout(()=>{const nx=gr.closest('#tpa')?document.querySelector('#tpb .ch[data-i="'+cfg.b+'"]'):[$('#go'),$('#goC')].find(padVisible);if(nx&&padVisible(nx)){nx.focus();nx.scrollIntoView({block:'nearest'})}},60)}}else padMove(0,1)}
    if(B(1)&&!P[1]&&!G)padBack();
    if(B(9)&&!P[9]&&!G&&!$('#menu').classList.contains('hidden')){const gb=[$('#go'),$('#goC')].find(padVisible);gb&&gb.click()}
    padUIprev=g.buttons.map(b=>b.pressed)}
}
function padBack(){const ov=$('#ov');if(ov&&!ov.classList.contains('hidden')){const c=[...ov.querySelectorAll('button')].filter(padVisible).pop();c&&c.click();return}
  const bs=[...document.querySelectorAll('button')].filter(b=>padVisible(b)&&!b.closest('#tc')&&(b.dataset.h==='back'||b.dataset.h==='home'||b.dataset.x==='home'||b.dataset.k==='back'||/^\s*(←|‹\s*(Retour|Accueil))/.test(b.textContent)));bs.length&&bs[0].click()}
function padVisible(el){const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&!el.closest('.hidden')}
function padMove(dx,dy){
  if(typeof homeOn==='function'&&homeOn()&&homeNav(dx,dy))return;
  const els=[...document.querySelectorAll('button')].filter(e=>padVisible(e)&&!e.closest('#tc')&&!e.closest('.sb'));if(!els.length)return;
  const a=document.activeElement;if(!a||!els.includes(a)){const pr=[...document.querySelectorAll('#menu .ch[aria-pressed="true"],#box button.pri')].find(e=>els.includes(e));(pr||els[0]).focus();return}
  const r=a.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let best=null,bs=1e9;
  for(const e of els){if(e===a)continue;const q=e.getBoundingClientRect(),ex=q.left+q.width/2,ey=q.top+q.height/2,vx=ex-cx,vy=ey-cy;const along=vx*dx+vy*dy;if(along<=4)continue;const perp=Math.abs(vx*dy-vy*dx);const sc=along+perp*2.2;if(sc<bs){bs=sc;best=e}}
  if(best){best.focus();best.scrollIntoView({block:'nearest'})}
}
/* diagnostic manettes : la fenêtre intégrée peut bloquer l'API Gamepad */
const INFRAME=(()=>{try{return window.top!==window}catch(e){return true}})();
const PADBLK=(()=>{try{const fp=document.permissionsPolicy||document.featurePolicy;if(fp&&fp.allowsFeature&&!fp.allowsFeature('gamepad'))return 'policy';if(!navigator.getGamepads)return 'api';navigator.getGamepads();return ''}catch(e){return 'err'}})();
function padDiag(){const el=$('#padBlk');if(!el)return;const n=padList().length;let t='';
  if(PADBLK){t='🎮 Les manettes sont bloquées dans cette fenêtre intégrée. Ouvre le jeu dans son propre onglet (version GitHub Pages : https://foukad.github.io/Games/) pour jouer à la manette.'}
  else if(!n&&!TOUCH)t='🎮 Aucune manette détectée par le navigateur. Branche-la, puis appuie sur un de ses boutons (✕) avec la fenêtre du jeu active.'+(INFRAME?' Si elle marche ailleurs, c\'est la page claude.ai qui la bloque : lance le jeu dans son propre onglet (GitHub Pages ou version hors ligne).':'');
  else if(n)t='🎮 '+n+' manette'+(n>1?'s':'')+' détectée'+(n>1?'s':'')+'. Croix ou stick : choisir · ✕ : valider · ○ : retour'+(n>1?' · J1 = la première manette qui a appuyé sur un bouton':'')+'.';
  if(TVUA||DIAG){let raw=[];try{raw=Array.from(navigator.getGamepads?navigator.getGamepads():[]).filter(Boolean)}catch(e){}
    t+=' | Appareils : '+(raw.length?raw.map(g=>(g.id||'?').slice(0,28)+' ['+(g.mapping||'non standard')+', '+g.buttons.length+' boutons, '+g.axes.length+' axes]').join(' ; '):'aucun')+' | Dernier bouton : '+(DIAGB||'—')+' | Dernière touche : '+(DIAGK||'—')}
  el.textContent=t;el.classList.toggle('hidden',!t)}
let DIAGB='',DIAGK='';const DIAG=/[?&]diag=1/.test(location.search);
addEventListener('keydown',e=>{DIAGK=(e.key||'')+' / '+(e.code||'sans code')+' / '+e.keyCode},true);
setInterval(()=>{if(!(TVUA||DIAG))return;try{for(const g of navigator.getGamepads()){if(!g)continue;g.buttons.forEach((b,j)=>{if(b&&(b.pressed||b.value>.5))DIAGB='manette '+g.index+' bouton '+j});g.axes.forEach((a,j)=>{if(Math.abs(a)>.6&&Math.abs(a)<1.05)DIAGB='manette '+g.index+' axe '+j+' = '+a.toFixed(2)})}}catch(e){}},100);
setInterval(()=>{if(!G)try{padDiag()}catch(e){}},1000);
addEventListener('gamepadconnected',e=>{if(G)banner('Manette connectée',`Manette ${e.gamepad.index+1}`,1.6);else try{updIn()}catch(_){}});addEventListener('gamepaddisconnected',()=>{if(!G)try{updIn()}catch(_){}});
requestAnimationFrame(padUI);

/* ---------- base de joueurs, équipes créées, palmarès ---------- */
const hsh=s=>{let h=7;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return Math.abs(h)};
function prating(i,k){const T=TEAMS[i];if(T.my&&T.r)return T.r[k];const b=T.s[ROLEST[FORM[k][0]]],n=pname(T.c,k);return clamp(b+(hsh(n)%9)-5,50,97)}
const ROLEN={GK:'Gardiens',DF:'Défenseurs',MF:'Milieux',FW:'Attaquants'};
function allPlayers(){const out=[];TEAMS.forEach((T,i)=>{for(let k=0;k<11;k++){const n=pname(T.c,k);if(!n||/^n°/.test(n))continue;out.push({n,i,k,role:FORM[k][0],r:prating(i,k),sk:pskin(T.c,k),nat:tnat(T),reg:treg(T)})}});return out}
function bestRating(name){let r=0;for(const p of allPlayers())if(p.n===name&&p.r>r)r=p.r;return r||70}
const DBF={reg:'',nat:'',team:'',role:'',q:''};
const sel=(id,opts,v)=>`<select id="${id}">${opts.map(([val,l])=>`<option value="${val}"${String(val)===String(v)?' selected':''}>${l}</option>`).join('')}</select>`;
const backBtn=`<button class="hset" data-x="home">← Accueil</button>`;
function showDB(){show1('#db');const regs=[['','Toutes les régions'],...REGS.map(r=>[r,r])];
  const nats=[['','Tous les pays'],...NATS.filter(i=>!DBF.reg||REGN[TEAMS[i].c]===DBF.reg).map(i=>[TEAMS[i].c,TEAMS[i].n])];
  const teams=[['','Toutes les équipes'],...TEAMS.map((T,i)=>[i,T]).filter(([i,T])=>(!DBF.reg||treg(T)===DBF.reg)&&(!DBF.nat||tnat(T)===DBF.nat)).map(([i,T])=>[i,(T.club?'':'Sélection · ')+T.n])];
  $('#dbc').innerHTML=`<div class="hero"><div><h1>Base de joueurs</h1><p class="sub">Tous les joueurs du jeu, classés par équipe, pays et région. Les noms se corrigent dans « Modifier les joueurs » au choix des équipes.</p></div>${backBtn}</div>
  <div class="flt">${sel('dbReg',regs,DBF.reg)}${sel('dbNat',nats,DBF.nat)}${sel('dbTeam',teams,DBF.team)}${sel('dbRole',[['','Tous les postes'],...Object.entries(ROLEN)],DBF.role)}<input id="dbQ" placeholder="Rechercher un nom" value="${DBF.q.replace(/"/g,'')}"></div><div id="dbT"></div>`;
  dbTable();window.scrollTo(0,0)}
function dbTable(){const q=DBF.q.trim().toLowerCase();let L=allPlayers().filter(p=>(!DBF.reg||p.reg===DBF.reg)&&(!DBF.nat||p.nat===DBF.nat)&&(DBF.team===''||p.i===+DBF.team)&&(!DBF.role||p.role===DBF.role)&&(!q||p.n.toLowerCase().includes(q)));
  L.sort((a,b)=>b.r-a.r);const n=L.length;L=L.slice(0,250);
  $('#dbT').innerHTML=`<p class="note">${n} joueur${n>1?'s':''}${n>250?' (250 premiers affichés)':''}</p><table class="pl"><thead><tr><th>Note</th><th>Joueur</th><th>Poste</th><th>Équipe</th><th>Pays</th></tr></thead><tbody>${L.map(p=>`<tr><td class="nt">${p.r}</td><td><span class="dot" style="background:${SKT[(p.sk||2)-1]}"></span> ${p.n}</td><td>${POSN[p.k]}</td><td>${tn(p.i)}</td><td>${TEAMS[natIdx(p.nat)]?TEAMS[natIdx(p.nat)].n:p.nat}</td></tr>`).join('')}</tbody></table>`}
$('#db').addEventListener('change',e=>{const id=e.target.id;if(id==='dbReg'){DBF.reg=e.target.value;DBF.nat='';DBF.team='';showDB()}else if(id==='dbNat'){DBF.nat=e.target.value;DBF.team='';showDB()}else if(id==='dbTeam'){DBF.team=e.target.value;dbTable()}else if(id==='dbRole'){DBF.role=e.target.value;dbTable()}});
$('#db').addEventListener('input',e=>{if(e.target.id==='dbQ'){DBF.q=e.target.value;dbTable()}});
// équipes créées
let MYED=null;
function myIdx(c){return TEAMS.findIndex(T=>T.my&&T.c===c)}
function showMy(edit){show1('#my');const M=cfg.myteams||[];MYED=edit===undefined?MYED:edit;
  let h=`<div class="hero"><div><h1>Mon équipe</h1><p class="sub">Crée ton club : nom, couleurs et onze titulaires choisis dans la base de joueurs ou inventés. Ton équipe est jouable en match rapide (onglet « Toutes »).</p></div>${backBtn}</div>`;
  if(M.length)h+=`<h2 class="rh">Mes équipes</h2><ul class="rl mk">${M.map((m,k)=>{const i=myIdx(m.c);return`<li><span>${tn(i)}<small>Note ${ovr(TEAMS[i])} · ${TEAMS[natIdx(m.nat)]?.n||''}</small></span><span><button data-x="myplay" data-i="${k}">Jouer</button></span><span><button data-x="myedit" data-i="${k}">Modifier</button> <button data-x="mydel" data-i="${k}">Supprimer</button></span></li>`}).join('')}</ul>`;
  const m=MYED!=null&&M[MYED]?M[MYED]:{n:'',c:'',nat:'FRA',c1:'#e4572e',c2:'#ffffff',pl:Array(11).fill('')};
  const P=allPlayers(),dl=r=>`<datalist id="dl${r}">${[...new Set(P.filter(p=>p.role===r).sort((a,b)=>b.r-a.r).map(p=>p.n))].map(n=>`<option value="${n.replace(/"/g,'&quot;')}">`).join('')}</datalist>`;
  h+=`<h2 class="rh">${MYED!=null&&M[MYED]?'Modifier '+m.n:'Nouvelle équipe'}</h2><div class="fm">
   <div class="row"><label>Nom du club<input id="myN" maxlength="22" value="${m.n.replace(/"/g,'')}" placeholder="Ex. : Étoile de Lyon"></label><label>Code (3 lettres)<input id="myC" maxlength="3" value="${m.c}" placeholder="ETL" style="width:90px;text-transform:uppercase"></label>
   <label>Pays${sel('myNat',NATS.map(i=>[TEAMS[i].c,TEAMS[i].n]),m.nat)}</label><label>Maillot<input type="color" id="myC1" value="${m.c1}"></label><label>Short<input type="color" id="myC2" value="${m.c2}"></label></div>
   <div class="slots">${FORM.map((f,k)=>`<label>${f[3]} · ${POSN[k]}<input data-k="${k}" class="myP" list="dl${f[0]}" value="${(m.pl[k]||'').replace(/"/g,'&quot;')}" placeholder="Choisis ou écris un nom"></label>`).join('')}</div>
   ${['GK','DF','MF','FW'].map(dl).join('')}
   <div class="btns" style="justify-content:flex-start"><button class="pri" data-x="mysave">Enregistrer l'équipe</button><button data-x="myauto">Remplir avec les meilleurs</button>${MYED!=null?'<button data-x="mynew">Nouvelle équipe</button>':''}</div><p class="note" id="myMsg"></p></div>`;
  $('#myc').innerHTML=h;window.scrollTo(0,0)}
function mySave(){const M=cfg.myteams=cfg.myteams||[];const n=$('#myN').value.trim(),c=$('#myC').value.trim().toUpperCase().replace(/[^A-Z]/g,'');
  const pl=[...document.querySelectorAll('.myP')].map(x=>x.value.trim());const msg=t=>{$('#myMsg').textContent=t};
  if(!n)return msg('Donne un nom à ton club.');if(c.length!==3)return msg('Le code doit faire 3 lettres.');
  const old=MYED!=null?M[MYED]:null;if(TEAMS.some(T=>T.c===c&&!(old&&T.my&&T.c===old.c)))return msg('Ce code est déjà pris par une autre équipe.');
  if(pl.some(x=>!x))return msg('Il manque des joueurs : remplis les 11 postes.');
  const r=pl.map(x=>bestRating(x)),av=a=>Math.round(a.reduce((s,v)=>s+v,0)/a.length),by=R=>r.filter((v,k)=>FORM[k][0]===R);
  const s=[av(by('FW')),av(by('MF')),av(by('DF')),av(r)-2,r[0]];
  const m={n,c,nat:$('#myNat').value,c1:$('#myC1').value,c2:$('#myC2').value,pl,r,s};
  if(old){const i=myIdx(old.c);if(old.c!==c&&NAMES[old.c])delete NAMES[old.c];M[MYED]=m;TEAMS[i]=myTeamObj(m)}else{M.push(m);TEAMS.push(myTeamObj(m));MYED=M.length-1}
  NAMES[c]=pl.slice();if(cfg.names)delete cfg.names[c];save();showMy();$('#myMsg').textContent=`${n} est enregistrée (note ${ovr(TEAMS[myIdx(c)])}).`}
function myAuto(){const P=allPlayers().sort((a,b)=>b.r-a.r),used=new Set(),nat=$('#myNat').value;
  document.querySelectorAll('.myP').forEach(x=>{if(x.value.trim())return;const k=+x.dataset.k,R=FORM[k][0];const p=P.find(q=>q.role===R&&!used.has(q.n)&&q.nat===nat)||P.find(q=>q.role===R&&!used.has(q.n));if(p){used.add(p.n);x.value=p.n}})}
$('#my').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const x=b.dataset.x,M=cfg.myteams||[];
  if(x==='mysave')mySave();else if(x==='myauto')myAuto();else if(x==='mynew'){MYED=null;showMy(null)}
  else if(x==='myedit')showMy(+b.dataset.i);
  else if(x==='myplay'){const i=myIdx(M[+b.dataset.i].c);setMM('quick');cfg.mode='cpu';cfg.comp='my';cfg.a=i;if(cfg.b===i)cfg.b=0;save();openMenu()}
  else if(x==='mydel'){if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Confirmer';return}const m=M[+b.dataset.i],i=myIdx(m.c);M.splice(+b.dataset.i,1);TEAMS.splice(i,1);delete NAMES[m.c];
    if(cfg.a>=TEAMS.length||cfg.a===i)cfg.a=0;else if(cfg.a>i)cfg.a--;if(cfg.b>=TEAMS.length||cfg.b===i)cfg.b=1;else if(cfg.b>i)cfg.b--;MYED=null;save();showMy()}
  else if(x==='home')showHome()});
// palmarès
function allTrophies(){const L=[];for(const t of(cfg.troph||[]))L.push({t:t.c,s:`${t.team} · ${t.d}`,k:'Compétition'});
  if(cfg.car)for(const t of cfg.car.trophies)L.push({t,s:`Entraîneur de ${TEAMS[cfg.car.club].n}`,k:'Carrière entraîneur'});
  for(const t of(cfg.pcTro||[]))L.push({t:t.t,s:t.s,k:'Carrière joueur'});if(cfg.pc&&cfg.pc.phase!=='retired')for(const t of cfg.pc.troph)L.push({t:t.t,s:t.s,k:'Carrière joueur'});return L}
const TROI='data:image/png;base64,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';
function showTro(){show1('#tro');const L=allTrophies(),g={};for(const t of L)(g[t.k]=g[t.k]||[]).push(t);
  let h=`<div class="hero"><div style="display:flex;gap:18px;align-items:center"><img src="${TROI}" alt="" style="height:110px;filter:drop-shadow(0 6px 14px #0008)"><div><h1>Trophées</h1><p class="sub">${L.length?`${L.length} titre${L.length>1?'s':''} remporté${L.length>1?'s':''}.`:'Aucun titre pour l’instant : gagne une coupe, un championnat ou brille en carrière.'}</p></div></div>${backBtn}</div>`;
  for(const k of['Compétition','Carrière entraîneur','Carrière joueur'])if(g[k])h+=`<h2 class="rh">${k}</h2><div class="trl">${g[k].map(t=>`<div><b><img src="${TROI}" alt="" style="height:1.6em;vertical-align:-.35em;margin-right:6px">${t.t}</b><small>${t.s}</small></div>`).join('')}</div>`;
  const pc=cfg.pc;if(pc){h+=`<h2 class="rh">Statistiques de ${pc.name}</h2><div class="carbar"><div><small>Matchs</small><b>${pc.tot.mp+pc.st.mp}</b></div><div><small>Buts</small><b>${pc.tot.g+pc.st.g}</b></div><div><small>Passes décisives</small><b>${pc.tot.a+pc.st.a}</b></div><div><small>Sélections</small><b>${pc.caps} (${pc.ig} buts)</b></div></div>`}
  $('#troc').innerHTML=h;window.scrollTo(0,0)}
$('#tro').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b.dataset.x==='home')showHome()});
$('#db').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b.dataset.x==='home')showHome()});

/* ---------- carrière joueur ---------- */
let PCV=null;
const PCPOS={FW:[9,'Avant-centre'],W:[10,'Ailier'],MF:[7,'Milieu offensif'],DF:[2,'Défenseur central']};
const sname=y=>`${y}-${String(y+1).slice(2)}`;
function pcSched(L){const n=L.length,arr=L.slice().sort(()=>rnd()-.5),rounds=[];for(let r=0;r<n-1;r++){const pr=[];for(let i=0;i<n/2;i++){const x=arr[i],y=arr[n-1-i];pr.push(r%2?[y,x]:[x,y])}rounds.push(pr);arr.splice(1,0,arr.pop())}return rounds.concat(rounds.map(r=>r.map(([a,b])=>[b,a])))}
function pcSeason(c){const L=pool(c.lg);c.league={comp:c.lg,ko:false,user:c.club,teams:L,round:0,res:[],done:false,out:false,sched:pcSched(L)};c.st={mp:0,g:0,a:0,rt:[]};c.intl={};c.phase='season';c.offers=null;c.log=[]}
function pcStart(o){const T=TEAMS[o.club];cfg.pc={name:o.name,nat:o.nat,pos:o.pos,slot:PCPOS[o.pos][0],skin:o.skin,ovr:64,pot:84+((rnd()*10)|0),age:18,year:2026,season:1,club:o.club,lg:T.g,tot:{mp:0,g:0,a:0},caps:0,ig:0,hist:[],troph:[]};pcSeason(cfg.pc);save();showPC()}
function pcRole(c){return c.pos==='DF'?'DF':c.pos==='MF'?'MF':'FW'}
function pcNext(c){if(c.phase!=='season')return null;const L=c.league;if(L.done)return null;
  const r=L.round;if(c.ovr>=70&&(r===5||r===10)&&!c.intl[r]){const N=NATS.filter(i=>i!==c.nat);return{intl:true,r,f:[c.nat,N[(rnd()*N.length)|0]]}}
  const f=userFix(L);return f?{intl:false,f}:null}
function pcRating(ms,gf,ga,role){let r=5.9+ms.g*1.15+ms.a*.8+Math.min(ms.sh,6)*.08+Math.min(ms.pa,30)*.03+ms.tk*.18+(gf>ga?.35:gf<ga?-.35:0);if(role==='DF'&&ga===0)r+=.6;if(role==='DF')r-=ga*.15;return Math.round(clamp(r,3,10)*10)/10}
function pcSimPerf(c,gf,ga){const sh={FW:.3,W:.2,MF:.12,DF:.04}[c.pos],q=(c.ovr-60)/40;let g=0,a=0;for(let k=0;k<gf;k++){const r=rnd();if(r<sh*(.7+q))g++;else if(r<sh*(.7+q)+.16*(.6+q))a++}
  const ms={g,a,sh:g+((rnd()*3)|0),pa:10+((rnd()*15)|0),tk:c.pos==='DF'?2+((rnd()*4)|0):((rnd()*2)|0)};return ms}
function pcResult(c,nx,sc,ms){const role=pcRole(c),rt=pcRating(ms,sc[0],sc[1],role);
  if(nx.intl){c.intl[nx.r]={o:nx.f[1],sc,rt,g:ms.g};c.caps++;c.ig+=ms.g;c.log.unshift(`Sélection · ${TEAMS[c.nat].n} ${sc[0]}-${sc[1]} ${TEAMS[nx.f[1]].n} · note ${rt}${ms.g?` · ${ms.g} but${ms.g>1?'s':''}`:''}`)}
  else{const opp=nx.f[0]===c.club?nx.f[1]:nx.f[0];recordRound(c.league,sc);c.st.mp++;c.st.g+=ms.g;c.st.a+=ms.a;c.st.rt.push(rt);c.log.unshift(`J${c.league.round} · ${TEAMS[c.club].n} ${sc[0]}-${sc[1]} ${TEAMS[opp].n} · note ${rt}${ms.g?` · ${ms.g} but${ms.g>1?'s':''}`:''}${ms.a?` · ${ms.a} passe${ms.a>1?'s':''} déc.`:''}`)}
  c.log=c.log.slice(0,8);c.ovr=clamp(c.ovr+(rt>=8?.3:rt>=7?.15:rt<5?-.1:0),40,99);c.lastRt=rt;
  if(c.league.done)pcEndSeason(c);save()}
function pcEndSeason(c){const tab=table(c.league),pos=tab.findIndex(r=>r.i===c.club)+1,avg=c.st.rt.length?c.st.rt.reduce((a,b)=>a+b,0)/c.st.rt.length:6,s=sname(c.year);
  if(pos===1)c.troph.push({t:`${COMPS[c.lg].n} ${s}`,s:`Champion avec ${TEAMS[c.club].n}`});
  if(c.st.g+c.st.a>=16&&avg>=7.2)c.troph.push({t:`Étoile d'or ${s}`,s:`Meilleur joueur de la saison · ${c.st.g} buts, ${c.st.a} passes déc.`});
  if(c.st.g>=12)c.troph.push({t:`Meilleur buteur ${s}`,s:`${c.st.g} buts en ${COMPS[c.lg].n}`});
  const grow=Math.round((avg-6.5)*2+(c.age<21?2:c.age<24?1.5:c.age<29?.5:c.age<32?0:-2)+rnd());c.ovr=clamp(Math.round(c.ovr+Math.max(c.age>=31?-4:-1,grow)),40,Math.max(c.pot,Math.round(c.ovr)));
  c.hist.push({s,club:c.club,pos,mp:c.st.mp,g:c.st.g,a:c.st.a,avg:Math.round(avg*10)/10,ovr:c.ovr});
  c.tot.mp+=c.st.mp;c.tot.g+=c.st.g;c.tot.a+=c.st.a;c.phase='off';c.offers=pcOffers(c,avg)}
function pcOffers(c,avg){const L=carClubs().filter(i=>i!==c.club),me=ovr(TEAMS[c.club]),lo=c.ovr-6,hi=c.ovr+(avg>=7.2?10:avg>=6.6?5:1);
  const ok=L.filter(i=>{const o=ovr(TEAMS[i]);return o>=lo&&o<=hi}).sort(()=>rnd()-.5).slice(0,3);
  return ok.map(i=>({club:i,sal:Math.round((ovr(TEAMS[i])-60)*.9+c.ovr*.3)}))}
function pcNewSeason(club){const c=cfg.pc;if(club!=null&&club!==c.club){c.club=club;c.lg=TEAMS[club].g}c.season++;c.year++;c.age++;
  if(c.age>=37){c.phase='retired';cfg.pcTro=(cfg.pcTro||[]).concat(c.troph.map(t=>({t:t.t,s:`${c.name} · ${t.s}`})));save();showPC();return}pcSeason(c);save();showPC()}
function pcSetup(){const lg=cfg.pcLg||'l1',L=pool(lg).slice().sort((a,b)=>ovr(TEAMS[a])-ovr(TEAMS[b])).slice(0,4);
  let h=`<div class="hero"><div><h1>Carrière joueur</h1><p class="sub">Crée ton joueur, signe dans un club et joue tes matchs en ne contrôlant que lui. Ta note de match fait progresser ton niveau, les grands clubs et ta sélection te remarquent.</p></div>${backBtn}</div>
  <div class="fm"><div class="row"><label>Prénom et nom<input id="pcN" maxlength="22" value="${(cfg.pcName||'').replace(/"/g,'')}" placeholder="Ton nom"></label>
  <label>Nationalité${sel('pcNat',NATS.map(i=>[i,TEAMS[i].n]),cfg.pcNat??0)}</label>
  <label>Poste${sel('pcPos',Object.entries(PCPOS).map(([k,v])=>[k,v[1]]),cfg.pcPos||'FW')}</label>
  <label>Teint${sel('pcSk',SKT.map((c,k)=>[k+1,['Très clair','Clair','Mat','Brun','Foncé','Très foncé'][k]]),cfg.pcSk||3)}</label></div>
  <div class="row"><label>Championnat${sel('pcLg',[['l1','Ligue 1'],['liga','Liga'],['sa','Serie A']],lg)}</label></div></div>
  <h2 class="rh">Clubs intéressés</h2><div class="cgrid">${L.map(i=>`<button class="cclub" data-x="pcsign" data-i="${i}">${tn(i)}<small>Note du club ${ovr(TEAMS[i])} · titulaire dès le début</small></button>`).join('')}</div>`;
  $('#pcc').innerHTML=h}
function showPC(){show1('#pcar');const c=cfg.pc;if(!c){pcSetup();window.scrollTo(0,0);return}
  const T=TEAMS[c.club],nx=pcNext(c),avg=c.st.rt.length?(c.st.rt.reduce((a,b)=>a+b,0)/c.st.rt.length).toFixed(1):'–';PCV={c:T.c,i:c.slot,n:c.name,sk:c.skin};
  let h=`<div class="hero"><div><h1>${c.name}</h1><p class="sub">${PCPOS[c.pos][1]} · ${c.age} ans · ${TEAMS[c.nat].n} · ${tn(c.club)} · saison ${sname(c.year)}</p></div>${backBtn}</div>
  <div class="carbar"><div><small>Niveau</small><div class="ov2"><b>${Math.round(c.ovr)}</b><div class="bar"><i style="width:${Math.round(c.ovr)}%"></i></div></div></div><div><small>Saison</small><b>${c.st.mp} m · ${c.st.g} b · ${c.st.a} pd</b></div><div><small>Note moyenne</small><b>${avg}</b></div><div><small>Sélection</small><b>${c.ovr>=70?`${c.caps} cap${c.caps>1?'s':''} · ${c.ig} b`:'Niveau 70 requis'}</b></div></div>`;
  if(c.phase==='retired'){h+=`<div class="cupres win">${c.name} prend sa retraite à ${c.age} ans : ${c.tot.mp} matchs, ${c.tot.g} buts, ${c.tot.a} passes décisives, ${c.troph.length} trophée${c.troph.length>1?'s':''}.</div><div class="btns" style="justify-content:flex-start"><button class="pri" data-x="pcreset">Nouvelle carrière</button></div>`}
  else if(c.phase==='season'&&nx){const A=nx.f[0],B=nx.f[1],home=nx.intl||A===c.club,opp=home?B:A;
    h+=`<div class="next"><small>${nx.intl?'Match international · convoqué en sélection':COMPS[c.lg].n+' · Journée '+(c.league.round+1)+' sur '+c.league.sched.length+' · '+(home?'à domicile':'à l\'extérieur')}</small><div>${tn(nx.intl?c.nat:c.club)}<b>contre</b>${tn(opp)}</div>
    <div class="btns"><button class="pri" data-x="pcplay">Jouer le match (tu contrôles ${c.name})</button><button data-x="pcsim">Simuler</button></div></div>`}
  else if(c.phase==='off'){const hs=c.hist[c.hist.length-1];h+=`<div class="cupres ${hs.pos===1?'win':''}">Fin de saison : ${hs.pos}${hs.pos===1?'er':'e'} avec ${TEAMS[hs.club].n} · ${hs.mp} matchs, ${hs.g} buts, ${hs.a} passes déc. · note ${hs.avg} · niveau ${hs.ovr}</div>
    <h2 class="rh">Mercato</h2>${c.offers.length?`<ul class="rl mk">${c.offers.map((o,k)=>`<li><span>${tn(o.club)}<small>Note du club ${ovr(TEAMS[o.club])} · ${COMPS[TEAMS[o.club].g].n}</small></span><span class="gain">${o.sal} k€/sem.</span><span><button data-x="pcmove" data-i="${o.club}">Signer</button></span></li>`).join('')}</ul>`:'<p class="note">Aucune offre cette fois : brille la saison prochaine.</p>'}
    <div class="btns" style="justify-content:flex-start"><button class="pri" data-x="pcstay">Rester à ${T.n}</button></div>`}
  if(c.log&&c.log.length)h+=`<h2 class="rh">Derniers matchs</h2><ul class="rl">${c.log.map(l=>`<li><span>${l}</span><b></b><span></span></li>`).join('')}</ul>`;
  if(c.phase==='season'){const tab=table(c.league);h+=`<h2 class="rh">${COMPS[c.lg].n}</h2><table class="lt"><thead><tr><th>#</th><th>Équipe</th><th>J</th><th>Diff.</th><th>Pts</th></tr></thead><tbody>${tab.map((r,k)=>`<tr class="${r.i===c.club?'me':''}"><td>${k+1}</td><td>${tn(r.i)}</td><td>${r.j}</td><td>${r.bp-r.bc>0?'+':''}${r.bp-r.bc}</td><td><b>${r.pts}</b></td></tr>`).join('')}</tbody></table>`}
  if(c.troph.length)h+=`<h2 class="rh">Palmarès</h2><div class="trl">${c.troph.map(t=>`<div><b><img src="${TROI}" alt="" style="height:1.6em;vertical-align:-.35em;margin-right:6px">${t.t}</b><small>${t.s}</small></div>`).join('')}</div>`;
  if(c.hist.length)h+=`<h2 class="rh">Historique</h2><table class="lt"><thead><tr><th>Saison</th><th>Club</th><th>Matchs</th><th>Buts</th><th>Passes</th><th>Note</th><th>Niveau</th></tr></thead><tbody>${c.hist.map(x=>`<tr><td>${x.s}</td><td>${TEAMS[x.club].n}</td><td>${x.mp}</td><td>${x.g}</td><td>${x.a}</td><td>${x.avg}</td><td>${x.ovr}</td></tr>`).join('')}</tbody></table>`;
  if(c.phase!=='retired')h+=`<div class="btns" style="justify-content:flex-start;margin-top:24px"><button data-x="pcreset">Abandonner cette carrière</button></div>`;
  $('#pcc').innerHTML=h;window.scrollTo(0,0)}
function playPC(){const c=cfg.pc,nx=pcNext(c);if(!nx)return;const intl=nx.intl,me=intl?c.nat:c.club,opp=intl?nx.f[1]:(nx.f[0]===c.club?nx.f[1]:nx.f[0]);
  PCV={c:TEAMS[me].c,i:c.slot,n:c.name,sk:c.skin};cfg.a=me;cfg.b=opp;cfg.mode='cpu';RUNM='pc';RUNO=nx;$('#pcar').classList.add('hidden');startGame()}
$('#pcar').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const x=b.dataset.x,c=cfg.pc;
  if(x==='home'){showHome();return}
  if(x==='pcsign'){const n=($('#pcN').value||'').trim()||'Joueur';cfg.pcName=n;cfg.pcNat=+$('#pcNat').value;cfg.pcPos=$('#pcPos').value;cfg.pcSk=+$('#pcSk').value;pcStart({name:n,nat:cfg.pcNat,pos:cfg.pcPos,skin:cfg.pcSk,club:+b.dataset.i})}
  else if(x==='pcplay')playPC();
  else if(x==='pcsim'){const nx=pcNext(c),me=nx.intl?c.nat:c.club,opp=nx.intl?nx.f[1]:(nx.f[0]===c.club?nx.f[1]:nx.f[0]);const s=simMatch(me,opp);pcResult(c,nx,[s[0],s[1]],pcSimPerf(c,s[0],s[1]));showPC()}
  else if(x==='pcmove')pcNewSeason(+b.dataset.i);else if(x==='pcstay')pcNewSeason(null);
  else if(x==='pcreset'){if(b.dataset.sure||c.phase==='retired'){if(c.phase!=='retired')cfg.pcTro=(cfg.pcTro||[]).concat(c.troph.map(t=>({t:t.t,s:`${c.name} · ${t.s}`})));cfg.pc=null;PCV=null;save();showPC()}else{b.dataset.sure=1;b.textContent='Confirmer : tout effacer'}}});
$('#pcar').addEventListener('change',e=>{if(e.target.id==='pcLg'){cfg.pcName=$('#pcN').value;cfg.pcNat=+$('#pcNat').value;cfg.pcPos=$('#pcPos').value;cfg.pcSk=+$('#pcSk').value;cfg.pcLg=e.target.value;pcSetup()}});

/* ---------- accueil et paramètres ---------- */
function show1(id){['#home','#menu','#set','#keyp','#cup','#car','#match','#db','#my','#tro','#pcar'].forEach(s=>$(s).classList.toggle('hidden',s!==id))}
function showHome(){show1('#home');try{if(!INTRO.on)logoHome()}catch(e){}setTimeout(()=>{try{rubRender()}catch(e){}},0);PCV=null;{const p=cfg.pc;$('#hPc').textContent=p?(p.phase==='retired'?`${p.name} · retraité`:`${p.name} · ${TEAMS[p.club].n} · niveau ${Math.round(p.ovr)}`):'Crée ton joueur et vise le sommet';const n=allTrophies().length;$('#hTro').textContent=n?`${n} titre${n>1?'s':''} au palmarès`:'Tes titres en compétitions et en carrière';const m=(cfg.myteams||[]).length;$('#hMy').textContent=m?`${m} équipe${m>1?'s':''} créée${m>1?'s':''}`:'Crée ton club : nom, couleurs, joueurs'}const c=cfg.car;$('#hCar').textContent=c?`${TEAMS[c.club].n} · saison ${c.year}-${String(c.year+1).slice(2)}`:"Deviens entraîneur d'un club";
  const RL=Object.values(cfg.runs||{}).filter(r=>r&&!r.done&&COMPS[r.comp]&&TEAMS[r.user]);$('#hRes').classList.toggle('hidden',!RL.length);if(RL.length)$('#hResS').textContent=RL.length===1?`${COMPS[RL[0].comp].run} · ${TEAMS[RL[0].user].n} · ${runPh(RL[0])}`:`${RL.length} compétitions sauvegardées`;window.scrollTo(0,0)}
function openMenu(){show1('#menu');$('#mTitle').textContent=REFON?'Mode arbitre':MM==='comp'?COMPS[cfg.comp].run:cfg.mode==='pvp'?'2 joueurs':'Match rapide';$('#refRow').classList.toggle('hidden',!REFON);$('#modesRow').classList.toggle('hidden',REFON);document.querySelectorAll('#refRow [data-rr]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.rr===(cfg.refRole||'main')));panel('a');panel('b');help();window.scrollTo(0,0)}
function showSet(){const v=['#home','#menu'].find(x=>!$(x).classList.contains('hidden'));setSETFROM(v||'#home');show1('#set');help();window.scrollTo(0,0)}
function goBack(){if(SETFROM==='#menu')openMenu();else showHome()}
function syncSB(){const a=$('#sndBtn'),v=$('#vBtn');a.setAttribute('aria-pressed',snd);a.innerHTML=snd?'🔊<span class="lb"> Son</span>':'🔇<span class="lb"> Muet</span>';v.setAttribute('aria-pressed',voiceOn);v.innerHTML=voiceOn?'🎙<span class="lb"> Voix</span>':'🤐<span class="lb"> Sans voix</span>'}
$('#home').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const h=b.dataset.h;
  REFON=h==='ref'||(h==='set'&&REFON);
  if(h==='quick'||h==='ref'){setMM('quick');cfg.mode='cpu';openMenu()}
  else if(h==='pvp'){setMM('quick');cfg.mode='pvp';openMenu()}
  else if(h&&h.startsWith('comp:')&&cfg.runs&&cfg.runs[h.slice(5)]&&!cfg.runs[h.slice(5)].done&&!b.dataset.nw){const r=cfg.runs[h.slice(5)];box(`<h2>${COMPS[r.comp].run}</h2><p class="keys">Une compétition est sauvegardée avec <b>${TEAMS[r.user].n}</b> (${runPh(r)}).</p><div class="btns"><button class="pri" data-rs="${r.comp}">Reprendre</button><button data-rn="${r.comp}">Nouvelle compétition</button></div>`)}
  else if(h&&h.startsWith('comp:')){setMM('comp');cfg.mode='cpu';cfg.comp=h.slice(5);const P=pool();if(!P.includes(cfg.a))cfg.a=P[0];if(!P.includes(cfg.b)||cfg.b===cfg.a)cfg.b=P.find(i=>i!==cfg.a);openMenu()}
  else if(h==='car'){showCareer()}
  else if(h==='pc'){showPC()}else if(h==='tro'){showTro()}else if(h==='db'){showDB()}else if(h==='my'){MYED=null;showMy(null)}
  else if(h==='resume'){const L=Object.values(cfg.runs||{}).filter(r=>r&&!r.done);if(L.length===1){cfg.run=L[0];showCup()}else box(`<h2>Sauvegardes</h2><p class="keys">Choisis la compétition à reprendre.</p><div class="btns" style="flex-direction:column">${L.map(r=>`<button data-rs="${r.comp}">${COMPS[r.comp].run} · ${TEAMS[r.user].n} · ${runPh(r)}</button>`).join('')}</div><div class="btns"><button data-rx="1">Fermer</button></div>`)}
  else if(h==='set'){showSet()}
  save()});

/* ---------- générique « F2A, le jeu » : musique de suspense synthétisée + voix grave ---------- */
function introMusic(){if(!AC||!snd)return;const t0=AC.currentTime+.05,out=AC.createGain();out.gain.value=.9;out.connect(AC.destination);const rv0=bus(),rv=rv0?AC.createGain():null;if(rv){rv.gain.value=1;rv.connect(rv0)}
  const env=(g,a,peak,hold,rel)=>{g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(peak,a+.02);g.gain.setValueAtTime(peak,a+hold);g.gain.exponentialRampToValueAtTime(.0001,a+hold+rel)};
  // nappe grave qui monte (drone)
  const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(120,t0);lp.frequency.exponentialRampToValueAtTime(1800,t0+3.1);lp.Q.value=6;const dg=AC.createGain();dg.gain.setValueAtTime(0,t0);dg.gain.linearRampToValueAtTime(.22,t0+2.6);dg.gain.linearRampToValueAtTime(.05,t0+3.25);dg.gain.linearRampToValueAtTime(.16,t0+3.6);dg.gain.exponentialRampToValueAtTime(.0001,t0+8.5);lp.connect(dg);dg.connect(out);if(rv)dg.connect(rv);
  for(const[f,d]of[[55,0],[55,7],[82.4,-5],[110,4]]){const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=d;o.connect(lp);o.start(t0);o.stop(t0+8.6)}
  // battements de coeur qui accélèrent
  let t=t0+.3,gap=.62;while(t<t0+3.05){for(const k of[0,.16]){const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.setValueAtTime(70,t+k);o.frequency.exponentialRampToValueAtTime(38,t+k+.18);env(g,t+k,k?.35:.55,.01,.22);o.connect(g);g.connect(out);o.start(t+k);o.stop(t+k+.3)}t+=gap;gap=Math.max(.26,gap*.84)}
  // souffle qui monte (riser)
  {const n=AC.createBufferSource();n.buffer=NB;n.loop=true;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.Q.value=3;bp.frequency.setValueAtTime(300,t0+.8);bp.frequency.exponentialRampToValueAtTime(7000,t0+3.15);const g=AC.createGain();g.gain.setValueAtTime(0,t0+.8);g.gain.linearRampToValueAtTime(.18,t0+3.1);g.gain.linearRampToValueAtTime(0,t0+3.2);n.connect(bp);bp.connect(g);g.connect(out);n.start(t0+.8);n.stop(t0+3.3)}
  // impact au moment du logo
  const H=t0+3.2;{const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.setValueAtTime(110,H);o.frequency.exponentialRampToValueAtTime(30,H+1.2);env(g,H,1,.05,1.6);o.connect(g);g.connect(out);o.start(H);o.stop(H+1.8)}
  {const n=AC.createBufferSource();n.buffer=NB;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(5000,H);f.frequency.exponentialRampToValueAtTime(300,H+1);const g=AC.createGain();env(g,H,.7,.02,1.2);n.connect(f);f.connect(g);g.connect(out);if(rv)g.connect(rv);n.start(H);n.stop(H+1.4)}
  // accord de cuivres (synthé) qui s'ouvre sur le titre
  const C=t0+3.25;for(const f of[110,164.8,220,277.2,329.6,440]){const o=AC.createOscillator(),o2=AC.createOscillator(),fl=AC.createBiquadFilter(),g=AC.createGain();o.type='sawtooth';o2.type='square';o.frequency.value=f;o2.frequency.value=f*1.003;fl.type='lowpass';fl.frequency.setValueAtTime(400,C);fl.frequency.linearRampToValueAtTime(2600,C+.5);fl.frequency.exponentialRampToValueAtTime(700,C+4.5);g.gain.setValueAtTime(0,C);g.gain.linearRampToValueAtTime(.045,C+.08);g.gain.setValueAtTime(.045,C+2.4);g.gain.exponentialRampToValueAtTime(.0001,C+5);o.connect(fl);o2.connect(fl);fl.connect(g);g.connect(out);if(rv)g.connect(rv);o.start(C);o2.start(C);o.stop(C+5.1);o2.stop(C+5.1)}
  // deux frappes de timbales finales
  for(const k of[5.35,5.6]){const T=t0+k,o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.setValueAtTime(98,T);o.frequency.exponentialRampToValueAtTime(60,T+.4);env(g,T,.6,.02,.6);o.connect(g);g.connect(out);if(rv)g.connect(rv);o.start(T);o.stop(T+.8)}
  {const P0=t0+7.2;for(const f of[146.8,220,293.7,370]){const o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,P0);g.gain.linearRampToValueAtTime(.03,P0+1.5);g.gain.setValueAtTime(.03,P0+5.5);g.gain.linearRampToValueAtTime(0,P0+7.8);o.connect(g);g.connect(out);if(rv)g.connect(rv);o.start(P0);o.stop(P0+8)}}
  INTRO.out=out;INTRO.wet=rv}
function introVoice(){if(!snd||!window.speechSynthesis)return;try{hush();const male=/thomas|henri|paul|daniel|jacques|nicolas|guillaume|antoine/i,vs=speechSynthesis.getVoices().filter(v=>/^fr/i.test(v.lang)),v=vs.find(x=>male.test(x.name))||frVoice||vs[0]||null;
  const u=new SpeechSynthesisUtterance('F, 2, A.');u.lang='fr-FR';u.voice=v;u.rate=.72;u.pitch=.05;u.volume=1;const u2=new SpeechSynthesisUtterance('Allume le stade.');u2.lang='fr-FR';u2.voice=v;u2.rate=.62;u2.pitch=.05;speechSynthesis.speak(u);setTimeout(()=>{try{if(INTRO.on)speechSynthesis.speak(u2)}catch(e){}},2100)}catch(e){}}
const LOGOFONT={"glyphs":{"0":{"ha":483,"x_min":30,"x_max":453,"o":"m 242 -8 q 97 21 141 -8 q 42 119 53 50 q 30 344 30 187 l 30 344 q 42 570 30 501 q 97 667 53 638 q 242 696 141 696 l 242 696 q 387 667 343 696 q 442 570 430 638 q 453 344 453 501 l 453 344 q 442 119 453 187 q 387 21 430 50 q 242 -8 343 -8 l 242 -8 m 242 140 q 267 150 261 140 q 275 196 273 159 q 276 344 276 232 l 276 344 q 275 493 276 456 q 267 539 273 529 q 242 548 261 548 l 242 548 q 217 539 223 548 q 209 493 210 529 q 207 344 207 456 l 207 344 q 209 196 207 232 q 217 150 210 159 q 242 140 223 140 l 242 140 "},"1":{"ha":326,"x_min":8,"x_max":287,"o":"m 287 0 l 107 0 l 107 498 l 8 460 l 8 613 l 155 688 l 287 688 l 287 0 "},"2":{"ha":462,"x_min":30,"x_max":431,"o":"m 212 225 q 208 197 209 216 q 207 149 207 177 l 207 149 l 431 149 l 431 0 l 30 0 l 30 92 q 34 238 30 192 q 53 312 37 283 q 104 360 68 341 l 104 360 l 147 382 q 206 412 168 392 l 206 412 q 226 423 210 414 q 246 446 241 431 q 251 487 251 460 l 251 487 q 246 530 251 517 q 227 545 240 542 q 180 548 213 548 l 180 548 q 39 540 127 548 l 39 540 l 39 677 q 128 691 75 685 q 226 696 180 696 l 226 696 q 334 683 291 696 q 404 627 376 670 q 431 496 431 583 l 431 496 q 409 363 431 404 q 347 301 387 321 l 347 301 q 238 247 277 267 l 238 247 q 223 238 230 243 q 212 225 215 232 l 212 225 "},"3":{"ha":450,"x_min":23,"x_max":422,"o":"m 205 -8 q 114 -2 165 -8 q 23 12 62 4 l 23 12 l 23 147 q 168 140 114 140 l 168 140 q 218 144 203 140 q 237 160 232 147 q 242 203 242 172 l 242 203 q 237 253 242 238 q 221 271 232 267 q 184 275 210 275 l 184 275 l 91 275 l 91 420 l 184 420 q 220 425 209 420 q 233 442 230 429 q 236 487 236 455 l 236 487 q 232 530 236 518 q 213 545 227 541 q 162 548 199 548 l 162 548 q 24 540 94 548 l 24 540 l 24 677 q 115 691 64 685 q 206 696 166 696 l 206 696 q 327 680 281 696 q 395 625 373 663 q 417 518 417 586 l 417 518 q 394 405 417 444 q 323 353 371 366 l 323 353 l 323 349 q 399 300 375 336 q 422 181 422 263 l 422 181 q 401 71 422 112 q 333 11 380 30 q 205 -8 286 -8 l 205 -8 "},"4":{"ha":480,"x_min":16,"x_max":470,"o":"m 419 0 l 242 0 l 242 125 l 16 125 l 16 255 l 136 688 l 323 688 l 190 273 l 245 273 l 298 412 l 419 412 l 419 273 l 470 273 l 470 125 l 419 125 l 419 0 "},"5":{"ha":467,"x_min":43,"x_max":441,"o":"m 43 147 q 178 140 125 140 l 178 140 q 235 144 219 140 q 256 164 250 148 q 261 219 261 179 l 261 219 q 256 274 261 258 q 236 295 251 290 q 180 299 220 299 l 180 299 q 48 292 114 299 l 48 292 l 48 688 l 412 688 l 412 539 l 208 539 l 208 441 q 277 446 238 446 l 277 446 q 405 393 369 446 q 441 233 441 340 l 441 233 q 423 91 441 142 q 359 16 405 40 q 225 -8 312 -8 l 225 -8 q 134 -2 185 -8 q 43 11 83 3 l 43 11 l 43 147 "},"6":{"ha":481,"x_min":30,"x_max":456,"o":"m 248 -8 q 150 2 187 -8 q 88 38 113 11 q 47 118 63 65 l 47 118 q 30 346 30 183 l 30 346 q 54 575 30 509 l 54 575 q 128 669 79 642 q 267 696 177 696 l 267 696 q 346 690 300 696 q 431 674 391 684 l 431 674 l 431 538 q 299 548 348 548 l 299 548 q 236 539 254 548 q 213 500 218 529 q 207 399 207 471 l 207 399 l 216 399 q 248 432 224 417 q 310 446 271 446 l 310 446 q 392 431 361 446 q 439 371 422 416 q 456 237 456 326 l 456 237 q 439 91 456 143 q 377 16 421 39 q 248 -8 332 -8 l 248 -8 m 245 137 q 271 142 263 137 q 282 163 279 146 q 285 219 285 179 l 285 219 q 282 274 285 258 q 271 295 278 290 q 245 299 263 299 l 245 299 q 220 295 227 299 q 210 274 212 290 q 207 220 207 258 l 207 220 q 211 162 207 179 q 221 141 214 145 q 245 137 228 137 l 245 137 "},"7":{"ha":434,"x_min":20,"x_max":421,"o":"m 241 0 l 50 0 l 236 539 l 20 539 l 20 688 l 421 688 l 421 555 l 241 0 "},"8":{"ha":494,"x_min":27,"x_max":467,"o":"m 247 -8 q 117 11 165 -8 q 48 71 69 30 q 27 181 27 112 l 27 181 q 51 299 27 262 q 126 349 75 336 l 126 349 l 126 353 q 56 406 78 367 q 33 518 33 444 l 33 518 q 56 625 33 586 q 125 680 78 663 q 247 696 171 696 l 247 696 q 370 680 323 696 q 438 625 416 663 q 460 518 460 586 l 460 518 q 438 406 460 444 q 367 353 415 367 l 367 353 l 367 349 q 443 299 419 336 q 467 181 467 262 l 467 181 q 446 71 467 112 q 376 11 424 30 q 247 -8 328 -8 l 247 -8 m 247 413 q 273 417 266 413 q 282 433 280 420 q 284 483 284 446 l 284 483 q 282 534 284 520 q 273 551 280 547 q 247 555 266 555 l 247 555 q 221 551 228 555 q 211 534 213 547 q 209 483 209 520 l 209 483 q 211 434 209 447 q 220 417 213 420 q 247 413 227 413 l 247 413 m 247 132 q 274 137 266 132 q 284 156 281 141 q 286 207 286 170 l 286 207 q 284 259 286 244 q 274 279 281 274 q 247 283 266 283 l 247 283 q 220 278 228 283 q 210 259 212 273 q 207 207 207 244 l 207 207 q 210 156 207 171 q 220 137 212 141 q 247 132 228 132 l 247 132 "},"9":{"ha":481,"x_min":25,"x_max":451,"o":"m 214 -8 q 133 -2 179 -8 q 50 14 87 4 l 50 14 l 50 150 q 182 140 132 140 l 182 140 q 245 150 227 140 q 269 188 263 159 q 274 289 274 217 l 274 289 l 266 289 q 233 256 258 270 q 171 242 208 242 l 171 242 q 90 257 120 242 q 42 317 59 272 q 25 451 25 362 l 25 451 q 43 597 25 545 q 105 673 60 649 q 233 696 149 696 l 233 696 q 333 687 295 696 q 396 652 371 678 q 432 576 420 626 l 432 576 q 451 342 451 503 l 451 342 q 422 105 451 175 l 422 105 q 349 18 398 43 q 214 -8 300 -8 l 214 -8 m 236 389 q 261 394 254 389 q 271 414 268 398 q 273 468 273 430 l 273 468 q 270 526 273 509 q 260 547 267 543 q 236 551 253 551 l 236 551 q 210 547 218 551 q 199 526 202 542 q 196 469 196 509 l 196 469 q 199 414 196 430 q 210 394 202 398 q 236 389 217 389 l 236 389 "},"A":{"ha":517,"x_min":1,"x_max":516,"o":"m 516 0 l 335 0 l 319 117 l 194 117 l 178 0 l 1 0 l 127 688 l 390 688 l 516 0 m 297 260 l 260 529 l 253 529 l 216 260 l 297 260 "},"B":{"ha":492,"x_min":40,"x_max":469,"o":"m 40 0 l 40 688 l 297 688 q 464 515 464 688 l 464 515 q 442 404 464 441 q 372 353 419 366 l 372 353 l 372 349 q 446 301 422 336 q 469 185 469 266 l 469 185 q 428 46 469 91 q 297 0 386 0 l 297 0 l 40 0 m 245 415 q 275 419 266 415 q 286 435 283 423 q 288 478 288 447 l 288 478 q 286 523 288 511 q 275 539 283 535 q 245 542 267 542 l 245 542 l 217 542 l 217 415 l 245 415 m 245 146 q 275 150 267 146 q 286 166 283 153 q 288 213 288 178 l 288 213 q 285 259 288 246 q 274 276 282 272 q 245 280 266 280 l 245 280 l 217 280 l 217 146 l 245 146 "},"C":{"ha":403,"x_min":30,"x_max":378,"o":"m 378 10 q 319 -3 355 2 q 251 -8 283 -8 l 251 -8 q 107 25 153 -8 q 45 129 60 57 q 30 344 30 200 l 30 344 q 46 559 30 487 q 108 664 61 631 q 251 696 154 696 l 251 696 q 322 691 286 696 q 376 679 357 686 l 376 679 l 376 542 q 288 548 313 548 l 288 548 q 233 536 247 548 q 215 488 218 524 q 211 344 211 451 l 211 344 q 215 200 211 237 q 233 152 218 163 q 288 140 247 140 l 288 140 q 378 146 341 140 l 378 146 l 378 10 "},"D":{"ha":500,"x_min":40,"x_max":470,"o":"m 40 0 l 40 688 l 240 688 q 401 658 353 688 q 459 563 448 627 q 470 344 470 498 l 470 344 q 459 126 470 190 q 401 31 448 61 q 240 0 353 0 l 240 0 l 40 0 m 219 148 l 241 148 q 277 158 268 148 q 288 202 286 167 q 290 344 290 236 l 290 344 q 288 487 290 452 q 277 531 286 522 q 241 540 268 540 l 241 540 l 219 540 l 219 148 "},"E":{"ha":426,"x_min":40,"x_max":393,"o":"m 393 0 l 40 0 l 40 688 l 393 688 l 393 540 l 220 540 l 220 421 l 367 421 l 367 274 l 220 274 l 220 148 l 393 148 l 393 0 "},"F":{"ha":397,"x_min":40,"x_max":377,"o":"m 220 0 l 40 0 l 40 688 l 377 688 l 377 540 l 220 540 l 220 402 l 356 402 l 356 254 l 220 254 l 220 0 "},"G":{"ha":494,"x_min":30,"x_max":458,"o":"m 299 272 l 256 272 l 256 413 l 458 413 l 458 14 q 366 -2 420 4 q 264 -8 311 -8 l 264 -8 q 117 22 166 -8 q 49 125 68 51 q 30 344 30 198 l 30 344 q 50 564 30 490 q 122 667 70 637 q 276 696 173 696 l 276 696 q 366 690 315 696 q 456 675 417 684 l 456 675 l 456 538 q 326 548 360 548 l 326 548 q 243 539 264 548 q 214 490 221 529 q 207 344 207 451 l 207 344 q 211 203 207 244 q 228 149 215 162 q 271 135 240 135 l 271 135 l 299 136 l 299 272 "},"H":{"ha":520,"x_min":40,"x_max":480,"o":"m 480 0 l 300 0 l 300 266 l 220 266 l 220 0 l 40 0 l 40 688 l 220 688 l 220 426 l 300 426 l 300 688 l 480 688 l 480 0 "},"I":{"ha":260,"x_min":40,"x_max":220,"o":"m 220 0 l 40 0 l 40 688 l 220 688 l 220 0 "},"J":{"ha":326,"x_min":9,"x_max":289,"o":"m 9 139 q 78 146 59 139 q 103 173 97 152 q 108 250 108 194 l 108 250 l 108 688 l 289 688 l 289 328 q 274 97 289 158 q 207 18 259 35 q 9 0 154 0 l 9 0 l 9 139 "},"K":{"ha":509,"x_min":40,"x_max":507,"o":"m 507 0 l 316 0 l 233 273 l 220 273 l 220 0 l 40 0 l 40 688 l 220 688 l 220 425 l 233 425 l 319 688 l 505 688 l 376 360 l 507 0 "},"L":{"ha":385,"x_min":40,"x_max":372,"o":"m 372 0 l 40 0 l 40 688 l 220 688 l 220 153 l 372 153 l 372 0 "},"M":{"ha":723,"x_min":40,"x_max":684,"o":"m 684 0 l 511 0 l 511 467 l 502 467 l 436 0 l 283 0 l 218 467 l 208 467 l 208 0 l 40 0 l 40 688 l 306 688 l 360 270 l 368 270 l 421 688 l 684 688 l 684 0 "},"N":{"ha":526,"x_min":40,"x_max":486,"o":"m 486 0 l 327 0 l 216 310 l 211 310 l 211 0 l 40 0 l 40 688 l 213 688 l 309 421 l 315 421 l 315 688 l 486 688 l 486 0 "},"O":{"ha":509,"x_min":30,"x_max":479,"o":"m 254 -8 q 98 24 144 -8 q 41 122 51 55 q 30 344 30 188 l 30 344 q 41 567 30 501 q 98 665 51 633 q 254 696 144 696 l 254 696 q 411 665 364 696 q 468 567 457 633 q 479 344 479 500 l 479 344 q 468 122 479 188 q 411 24 457 56 q 254 -8 364 -8 l 254 -8 m 254 140 q 286 150 278 140 q 296 196 294 159 q 298 344 298 232 l 298 344 q 296 493 298 456 q 286 539 294 529 q 254 548 278 548 l 254 548 q 223 539 230 548 q 213 493 215 529 q 211 344 211 456 l 211 344 q 213 196 211 232 q 223 150 215 159 q 254 140 230 140 l 254 140 "},"P":{"ha":483,"x_min":40,"x_max":468,"o":"m 40 0 l 40 688 l 288 688 q 403 663 364 688 q 455 587 441 637 q 468 447 468 536 l 468 447 q 456 313 468 363 q 405 235 444 263 q 288 206 366 206 l 288 206 l 220 206 l 220 0 l 40 0 m 220 353 l 241 353 q 273 358 264 353 q 284 382 281 363 q 287 447 287 400 l 287 447 q 284 514 287 495 q 273 537 281 532 q 241 541 264 541 l 241 541 l 220 541 l 220 353 "},"Q":{"ha":509,"x_min":30,"x_max":525,"o":"m 341 -115 l 278 -7 q 254 -8 270 -8 l 254 -8 q 98 24 144 -8 q 41 122 51 55 q 30 344 30 188 l 30 344 q 41 567 30 501 q 98 665 51 633 q 254 696 144 696 l 254 696 q 411 665 364 696 q 468 567 457 633 q 479 344 479 500 l 479 344 q 470 147 479 213 q 430 45 461 80 l 430 45 l 525 -108 l 525 -115 l 341 -115 m 254 140 q 286 150 278 140 q 296 196 294 159 q 298 344 298 232 l 298 344 q 296 493 298 456 q 286 539 294 529 q 254 548 278 548 l 254 548 q 223 539 230 548 q 213 493 215 529 q 211 344 211 456 l 211 344 q 213 196 211 232 q 223 150 215 159 q 254 140 230 140 l 254 140 "},"R":{"ha":501,"x_min":40,"x_max":490,"o":"m 490 0 l 305 0 l 251 226 l 220 226 l 220 0 l 40 0 l 40 688 l 293 688 q 408 664 369 688 q 461 591 447 639 q 474 457 474 542 l 474 457 q 462 333 474 380 q 414 258 450 285 l 414 258 l 490 0 m 220 541 l 220 368 l 247 368 q 278 373 269 368 q 290 394 287 377 q 293 455 293 411 l 293 455 q 291 516 293 499 q 279 537 288 532 q 247 541 270 541 l 247 541 l 220 541 "},"S":{"ha":449,"x_min":23,"x_max":428,"o":"m 225 -8 q 126 -2 179 -8 q 36 11 73 3 l 36 11 l 36 147 q 173 140 129 140 l 173 140 q 218 142 204 140 q 238 151 232 144 l 238 151 q 246 168 244 157 q 248 199 248 179 l 248 199 q 244 242 248 229 q 228 260 240 254 q 185 271 216 266 l 185 271 l 100 287 q 41 345 58 295 q 23 484 23 394 l 23 484 q 50 619 23 572 q 122 681 76 665 q 236 696 167 696 l 236 696 q 332 690 288 696 q 401 678 376 684 l 401 678 l 401 541 q 278 548 341 548 l 278 548 q 236 547 249 548 q 215 539 222 545 l 215 539 q 206 522 208 533 q 203 490 203 511 l 203 490 q 206 455 203 466 q 216 439 208 444 q 243 430 224 434 l 243 430 l 316 416 q 374 394 350 409 q 412 341 397 379 l 412 341 q 428 223 428 297 l 428 223 q 403 72 428 122 q 335 7 377 22 q 225 -8 293 -8 l 225 -8 "},"T":{"ha":433,"x_min":7,"x_max":426,"o":"m 307 0 l 126 0 l 126 535 l 7 535 l 7 688 l 426 688 l 426 535 l 307 535 l 307 0 "},"U":{"ha":506,"x_min":37,"x_max":469,"o":"m 289 688 l 469 688 l 469 309 q 459 110 469 170 q 403 21 448 49 q 253 -8 358 -8 l 253 -8 q 103 21 148 -8 q 48 109 58 49 q 37 309 37 169 l 37 309 l 37 688 l 217 688 l 217 261 q 219 175 217 196 q 227 147 220 153 q 253 141 233 141 l 253 141 q 279 147 272 141 q 287 175 285 153 q 289 261 289 197 l 289 261 l 289 688 "},"V":{"ha":499,"x_min":5,"x_max":494,"o":"m 379 0 l 120 0 l 5 688 l 187 688 l 247 184 l 258 184 l 315 688 l 494 688 l 379 0 "},"W":{"ha":781,"x_min":10,"x_max":771,"o":"m 686 0 l 442 0 l 394 422 l 386 422 l 338 0 l 94 0 l 10 688 l 190 688 l 225 186 l 234 186 l 290 688 l 496 688 l 554 186 l 563 186 l 593 688 l 771 688 l 686 0 "},"X":{"ha":521,"x_min":6,"x_max":515,"o":"m 515 0 l 321 0 l 262 221 l 253 221 l 193 0 l 6 0 l 136 346 l 9 688 l 202 688 l 258 477 l 267 477 l 325 688 l 512 688 l 386 351 l 515 0 "},"Y":{"ha":490,"x_min":-2,"x_max":492,"o":"m 335 0 l 155 0 l 155 229 l -2 688 l 179 688 l 244 410 l 253 410 l 315 688 l 492 688 l 335 229 l 335 0 "},"Z":{"ha":453,"x_min":29,"x_max":423,"o":"m 423 0 l 29 0 l 29 140 l 219 540 l 36 540 l 36 688 l 423 688 l 423 550 l 231 148 l 423 148 l 423 0 "}," ":{"ha":181,"x_min":0,"x_max":0,"o":""},".":{"ha":277,"x_min":51,"x_max":227,"o":"m 227 0 l 51 0 l 51 152 l 227 152 l 227 0 "},"!":{"ha":295,"x_min":51,"x_max":251,"o":"m 96 233 q 51 655 51 602 l 51 655 l 51 688 l 251 688 l 251 655 q 206 233 251 602 l 206 233 l 96 233 m 239 0 l 63 0 l 63 152 l 239 152 l 239 0 "}},"familyName":"Saira Condensed","ascender":1135,"descender":-439,"underlinePosition":-100,"underlineThickness":50,"boundingBox":{"yMin":-420,"xMin":-480,"yMax":1119,"xMax":923},"resolution":1000,"original_font_information":{}};
/* ---------- logo F2A Football Arena 27 (flamme + ballon, texte en cercle), 3D animé ---------- */
const LOGO={host:null,on:false,t0:0,ring:'F2A ★ FOOTBALL ARENA ★ 27 ★ '};
function logoFlamePts(sc,dy){const P=[[0,-.5],[-.2,-.46],[-.36,-.3],[-.4,-.06],[-.3,.16],[-.32,.36],[-.16,.22],[-.12,.44],[-.02,.66],[.06,.46],[.18,.58],[.2,.34],[.32,.22],[.4,.02],[.36,-.26],[.2,-.46]];return P.map(([x,y])=>[x*sc,y*sc+dy])}
function logoShape(pts){const S=new THREE.Shape();const n=pts.length,m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];let s=m(pts[n-1],pts[0]);S.moveTo(s[0],s[1]);for(let i=0;i<n;i++){const p=pts[i],q=m(p,pts[(i+1)%n]);S.quadraticCurveTo(p[0],p[1],q[0],q[1])}return S}
function logoRingTex(c,R0,R1,col){const x=c.getContext('2d'),W=c.width,C=W/2,txt=LOGO.ring,ch=[...txt],rm=(R0+R1)/2*C,fs=(R1-R0)*C*.78;
  x.clearRect(0,0,W,W);x.font=`800 ${fs}px "Saira Condensed",Impact,sans-serif`;x.textAlign='center';x.textBaseline='middle';
  const wd=ch.map(k=>x.measureText(k).width+fs*.08),tot=wd.reduce((a,b)=>a+b,0),k=Math.PI*2*rm/tot;let a=-Math.PI/2-wd[0]*k/rm/2;
  for(let i=0;i<ch.length;i++){const w=wd[i]*k,an=a+w/rm/2;x.save();x.translate(C+Math.cos(an)*rm,C+Math.sin(an)*rm);x.rotate(an+Math.PI/2);x.scale(k,1);
    x.lineWidth=fs*.16;x.strokeStyle='#3a1300';x.strokeText(ch[i],0,0);x.fillStyle=ch[i]==='★'?'#ffd23f':col;x.fillText(ch[i],0,0);x.restore();a+=w/rm}}
/* version 2D : icône, secours sans WebGL */
function drawLogo2D(c,t){const x=c.getContext('2d'),W=c.width,C=W/2;t=t||0;x.clearRect(0,0,W,W);
  const g=x.createRadialGradient(C,C*.9,C*.1,C,C,C);g.addColorStop(0,'#2a1a22');g.addColorStop(1,'#0a080c');x.fillStyle=g;x.beginPath();x.arc(C,C,C*.98,0,7);x.fill();
  x.lineWidth=C*.07;x.strokeStyle='#ff7a12';x.beginPath();x.arc(C,C,C*.94,0,7);x.stroke();x.lineWidth=C*.025;x.beginPath();x.arc(C,C,C*.7,0,7);x.stroke();
  LOGO.rc=LOGO.rc||{};let r=LOGO.rc[W];if(!r||(!r.ok&&document.fonts&&document.fonts.status==='loaded')){r=document.createElement('canvas');r.width=r.height=W;logoRingTex(r,.72,.9,'#ff8a1e');r.ok=document.fonts?document.fonts.status==='loaded':1;LOGO.rc[W]=r}x.save();x.translate(C,C);x.rotate(t*.25);x.drawImage(r,-C,-C);x.restore();
  const fl=(pts,col)=>{x.beginPath();const n=pts.length,P=pts.map(([a,b],i)=>[C+(a+Math.sin(b*7+t*6+i)*.012*(b+.5))*C,C-b*C]),m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];let s=m(P[n-1],P[0]);x.moveTo(...s);for(let i=0;i<n;i++){const q=m(P[i],P[(i+1)%n]);x.quadraticCurveTo(P[i][0],P[i][1],q[0],q[1])}x.fillStyle=col;x.fill()};
  x.shadowColor='#ff6a00';x.shadowBlur=C*.15;fl(logoFlamePts(.92,0),'#ff6d0d');x.shadowBlur=0;fl(logoFlamePts(.53,-.14),'#ffd23f');
  const by=C+C*.38,br=C*.2,bg=x.createRadialGradient(C-br*.4,by-br*.4,br*.1,C,by,br);bg.addColorStop(0,'#fff');bg.addColorStop(1,'#bfc4cc');x.fillStyle=bg;x.beginPath();x.arc(C,by,br,0,7);x.fill();
  x.fillStyle='#111';const pent=(px,py,s)=>{x.beginPath();for(let i=0;i<5;i++){const a=i*1.2566-1.5708;x.lineTo(px+Math.cos(a)*s,py+Math.sin(a)*s)}x.fill()};pent(C,by,br*.36);for(let i=0;i<5;i++){const a=i*1.2566+1.5708;pent(C+Math.cos(a)*br*.86,by+Math.sin(a)*br*.86,br*.24)}
  x.lineWidth=C*.012;x.strokeStyle='#111';x.beginPath();x.arc(C,by,br,0,7);x.stroke()}
function logoIcon(){try{const c=document.createElement('canvas');c.width=c.height=256;drawLogo2D(c,0);const u=c.toDataURL('image/png');
  for(const rel of ['icon','apple-touch-icon']){let l=document.querySelector(`link[rel="${rel}"]`);if(!l){l=document.createElement('link');l.rel=rel;document.head.appendChild(l)}l.href=u}}catch(e){}}
function logoBuild(){if(LOGO.R!==undefined)return LOGO.R;LOGO.R=null;if(!window.THREE||TVUA||/[?&]logo2d=1/.test(location.search))return null;
  let rd;try{rd=new THREE.WebGLRenderer({antialias:true,alpha:true})}catch(e){return null}
  rd.setPixelRatio(Math.min(devicePixelRatio||1,2));rd.outputEncoding=THREE.sRGBEncoding;rd.domElement.className='logo3d';
  const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.1,20);cam.position.set(0,0,4.6);
  sc.add(new THREE.AmbientLight(0xffffff,.35));const dl=new THREE.DirectionalLight(0xffffff,.9);dl.position.set(-2,3,4);sc.add(dl);
  const fl=new THREE.PointLight(0xff6a10,1.6,4,1.5);fl.position.set(0,.1,.9);sc.add(fl);const gl=new THREE.PointLight(0xffffff,0,3,2);sc.add(gl);
  const G3=new THREE.Group();sc.add(G3);const U={time:{value:0}};
  /* disque + bordure */
  const disk=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.16,96),new THREE.MeshStandardMaterial({color:0x0c090e,roughness:.6,metalness:.4}));disk.rotation.x=Math.PI/2;disk.position.z=-.1;G3.add(disk);
  const om=new THREE.MeshStandardMaterial({color:0xff6a00,emissive:0x5a1c00,roughness:.3,metalness:.75});
  const rim=new THREE.Mesh(new THREE.TorusGeometry(.97,.055,16,160),om);G3.add(rim);const rim2=new THREE.Mesh(new THREE.TorusGeometry(.71,.022,10,160),om);G3.add(rim2);
  /* texte en cercle, tourne */
  const rc=document.createElement('canvas');rc.width=rc.height=1024;const rt=new THREE.CanvasTexture(rc);rt.encoding=THREE.sRGBEncoding;rt.anisotropy=4;
  const drawR=()=>{logoRingTex(rc,.72,.94,'#ff8a1e');rt.needsUpdate=true};drawR();try{document.fonts&&document.fonts.ready.then(drawR)}catch(e){}
  const ring=new THREE.Mesh(new THREE.RingGeometry(.72,.94,160),new THREE.MeshBasicMaterial({map:rt,transparent:true,depthWrite:false}));ring.position.z=.0;G3.add(ring);
  const ringS=new THREE.Mesh(ring.geometry,new THREE.MeshBasicMaterial({map:rt,transparent:true,color:0x000000,opacity:.6,depthWrite:false}));ringS.position.set(.012,-.018,-.015);G3.add(ringS);
  /* flammes qui ondulent */
  const wav=(m,amp,spd)=>{m.onBeforeCompile=sh=>{sh.uniforms.time=U.time;sh.vertexShader='uniform float time;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float h=clamp(position.y+.5,0.,1.3);transformed.x+=sin(position.y*7.-time*${spd.toFixed(1)})*${amp.toFixed(3)}*h*h+sin(time*1.7)*.02*h;transformed.y*=1.+sin(time*${(spd*.7).toFixed(1)}+position.x*4.)*.04*h;`)}};
  const ex={depth:.1,bevelEnabled:true,bevelThickness:.04,bevelSize:.025,bevelSegments:3,curveSegments:14};
  const fo=new THREE.MeshStandardMaterial({color:0xff4d00,emissive:0xd02a00,emissiveIntensity:.5,roughness:.4,metalness:.1});wav(fo,.05,5.5);
  const f1=new THREE.Mesh(new THREE.ExtrudeGeometry(logoShape(logoFlamePts(.92,0)),ex),fo);f1.position.z=-.02;G3.add(f1);
  const fy=new THREE.MeshStandardMaterial({color:0xffc21a,emissive:0xff9a00,emissiveIntensity:.45,roughness:.35});wav(fy,.04,7);
  const f2=new THREE.Mesh(new THREE.ExtrudeGeometry(logoShape(logoFlamePts(.53,-.13)),{...ex,depth:.08}),fy);f2.position.z=.1;G3.add(f2);
  /* ballon qui brille */
  const bc=document.createElement('canvas');bc.width=512;bc.height=256;{const x=bc.getContext('2d');x.fillStyle='#f4f4f4';x.fillRect(0,0,512,256);x.fillStyle='#141414';
    const pent=(px,py,s)=>{x.beginPath();for(let i=0;i<5;i++){const a=i*1.2566;x.lineTo(px+Math.cos(a)*s*1.15,py+Math.sin(a)*s)}x.fill()};
    for(let j=0;j<4;j++)for(let i=0;i<6;i++){const py=32+j*64,px=(i*85+(j%2)*42)%512+20;pent(px,py,j%3?22:16)}pent(256,4,30);pent(256,252,30)}
  const bt=new THREE.CanvasTexture(bc);bt.encoding=THREE.sRGBEncoding;
  const ball=new THREE.Mesh(new THREE.SphereGeometry(.21,40,28),new THREE.MeshStandardMaterial({map:bt,roughness:.22,metalness:.05}));ball.position.set(0,-.4,.24);G3.add(ball);
  const gc=document.createElement('canvas');gc.width=gc.height=64;{const x=gc.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.25,'#fff8');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,64,64);x.fillStyle='#fff9';x.fillRect(31,0,2,64);x.fillRect(0,31,64,2)}
  const glint=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(gc),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0}));glint.scale.set(.34,.34,1);G3.add(glint);
  /* braises */
  const NE=40,ep=new Float32Array(NE*3),es=[];for(let i=0;i<NE;i++){es.push({x:(Math.random()-.5)*.7,y:Math.random()*1.3-.5,v:.2+Math.random()*.35,o:Math.random()*6})}
  const eg=new THREE.BufferGeometry();eg.setAttribute('position',new THREE.BufferAttribute(ep,3));
  const ec=document.createElement('canvas');ec.width=ec.height=32;{const x=ec.getContext('2d'),g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'#ffe9a0');g.addColorStop(.4,'#ff8a1e');g.addColorStop(1,'#ff4a0000');x.fillStyle=g;x.fillRect(0,0,32,32)}
  const em=new THREE.Points(eg,new THREE.PointsMaterial({size:.07,map:new THREE.CanvasTexture(ec),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));G3.add(em);
  G3.traverse(o=>{const m=o.material;if(m&&m.isMeshStandardMaterial&&!m.userData.lin){m.userData.lin=1;m.color.convertSRGBToLinear();m.emissive.convertSRGBToLinear()}});
  /* nom du jeu en 3D (lettres extrudées) */
  const TG=new THREE.Group();sc.add(TG);const TL=[],R0={W1:3.6,W2:2.9};
  try{const font=new THREE.Font(LOGOFONT),mF=new THREE.MeshStandardMaterial({color:0xfff1dc,roughness:.3,metalness:.55,emissive:0x2a1200}),mS=new THREE.MeshStandardMaterial({color:0xff5a00,roughness:.4,metalness:.4,emissive:0x5a1c00}),
    mF2=new THREE.MeshStandardMaterial({color:0xffc21a,roughness:.25,metalness:.6,emissive:0x6a3000}),mS2=new THREE.MeshStandardMaterial({color:0xd03a00,roughness:.4,metalness:.4});
    [mF,mS,mF2,mS2].forEach(m=>{m.color.convertSRGBToLinear();m.emissive.convertSRGBToLinear()});
    const lay=(txt,size,mats)=>{const g=LOGOFONT.glyphs,k=size/LOGOFONT.resolution,tr=size*.06;const L=[];let x=0;
      for(const c of txt){const a=(g[c]?g[c].ha:300)*k;if(c!==' '){const geo=new THREE.TextGeometry(c,{font,size,height:size*.28,curveSegments:5,bevelEnabled:true,bevelThickness:size*.05,bevelSize:size*.03,bevelSegments:2});geo.translate(-a/2,-size*.35,0);
        const m=new THREE.Mesh(geo,mats);m.userData={x:x+a/2,i:TL.length};TG.add(m);TL.push(m);L.push(m)}x+=a+tr}return{L,w:x-tr}};
    const A=lay('FOOTBALL ARENA',.42,[mF,mS]),B=lay('27',.5,[mF2,mS2]),B2=.62/.5,gap=.22,W1=A.w+gap+B.w;
    A.L.forEach(m=>{const u=m.userData;u.xa=u.x-W1/2;u.ya=0;u.sa=1;u.xb=u.x-A.w/2;u.yb=0;u.sb=1});
    B.L.forEach(m=>{const u=m.userData;u.xa=u.x-W1/2+A.w+gap;u.ya=-.02;u.sa=1;u.xb=(u.x-B.w/2)*B2;u.yb=-.6;u.sb=B2});
    R0.W1=W1;R0.W2=A.w}catch(e){console.warn('logo titre',e)}
  TG.visible=false;
  LOGO.R={R0,rd,sc,cam,G3,TG,TL,U,ring,ringS,ball,glint,gl,fl,es,ep,eg,f1,f2,intro:0};return LOGO.R}
function logoMount(host,mode){const R=logoBuild();if(!host)return;LOGO.host=host;LOGO.mode=mode||'';if(R){R.intro=R.tT=R.cT=0;R.TG.visible=false}
  if(!R){if(!host.querySelector('canvas')){const c=document.createElement('canvas');c.className='logo3d';c.width=c.height=512;host.appendChild(c);drawLogo2D(c,0)}return}
  if(R.rd.domElement.parentNode!==host)host.appendChild(R.rd.domElement);logoSize();if(!LOGO.on){LOGO.on=true;requestAnimationFrame(logoLoop)}}
function logoSize(){const R=LOGO.R,h=LOGO.host;if(!R||!h)return;const w=h.clientWidth||100,hh=h.clientHeight||w;if(w===R.w&&hh===R.h)return;R.w=w;R.h=hh;R.rd.setSize(w,hh,false);R.rd.domElement.style.width=w+'px';R.rd.domElement.style.height=hh+'px';R.cam.aspect=w/hh;R.cam.updateProjectionMatrix()}
function logoVisible(){const h=LOGO.host;if(!h||document.hidden||!h.isConnected)return false;if(h.closest('.hidden'))return false;if(typeof G!=='undefined'&&G&&!h.closest('#intro'))return false;return h.offsetParent!==null||getComputedStyle(h).position==='fixed'}
function logoLoop(now){const R=LOGO.R;if(!R||!LOGO.host){LOGO.on=false;return}requestAnimationFrame(logoLoop);if(!logoVisible())return;logoSize();
  if(!LOGO.t0)LOGO.t0=now;const t=(now-LOGO.t0)/1000,dt=Math.min(.05,(now-(LOGO.pt||now))/1000);LOGO.pt=now;R.U.time.value=t;
  /* générique : phases lues sur #intro (p2 logo, p3 nom, p5 crédits) */
  let s=1,spin=0,ly=0,cz=4.6,cy=0;const IN=LOGO.mode==='intro'?$('#intro'):null,asp=R.w/R.h;
  if(IN){const c=IN.classList;if(c.contains('p2')&&!R.intro)R.intro=now;if(c.contains('p3')&&!R.tT)R.tT=now;if(c.contains('p5')&&!R.cT)R.cT=now;
    R.G3.visible=!!R.intro;R.TG.visible=!!R.tT;const tn=Math.tan(15*Math.PI/180),wide=asp>1.15;
    const top=1.6,bot=wide?-1.08:-1.6,ty0=wide?-.85:-.72,mid=(top+bot)/2,hh=Math.max((top-bot)/2/.8,(wide?R.R0.W1:R.R0.W2)/2*1.08/asp,1.25/asp);cz=hh/tn;cy=mid-hh*.16;ly=.6;
    const cr=R.cT?Math.min(1,(now-R.cT)/1200):0,ce=cr*cr*(3-2*cr);if(cr){ly=.6+(cy+hh*.62-.6)*ce}
    R.TG.position.set(0,ty0,0);R.TG.scale.setScalar(Math.max(.001,1-ce));R.TG.visible=!!R.tT&&ce<.99;R.TG.userData.wide=wide;
    if(R.intro){const k=Math.min(1,(now-R.intro)/1100),e=1-Math.pow(1-k,3);s=(.2+.8*e+Math.sin(k*Math.PI)*.12)*(1-.5*ce);spin=(1-e)*Math.PI*2}
    for(const m of R.TL){const d=R.tT?Math.max(0,Math.min(1,(now-R.tT-m.userData.i*55)/420)):0,e=1-Math.pow(1-d,3);m.visible=d>0;
      const u=m.userData,W=R.TG.userData.wide;m.position.set(W?u.xa:u.xb,(W?u.ya:u.yb)+Math.sin(t*2.2+u.i*.45)*.02+(1-e)*.9,(1-e)*2.2);m.rotation.x=(1-e)*-1.4;m.scale.setScalar((.3+.7*e)*(W?u.sa:u.sb))}
R.TG.rotation.y=Math.sin(t*.6)*.12;
    R.gl.intensity=0}
  else{R.G3.visible=true;R.TG.visible=false;cz=5.1;if(asp<1)cz=5.1/asp}
  R.cam.position.set(0,cy,cz);R.cam.lookAt(0,cy,0);R.G3.position.y=ly;
  R.G3.scale.setScalar(s*(IN&&R.cT?1:1));R.G3.rotation.y=Math.sin(t*.8)*.38+spin;R.G3.rotation.x=Math.sin(t*.55)*.12;
  if(IN&&R.tT){const lx=Math.sin(t*1.3)*2.2;R.fl.position.set(lx,-.7,1.4);}else R.fl.position.set(0,.1+ly,.9);
  R.ring.rotation.z=R.ringS.rotation.z=-t*.35;R.ball.rotation.y=t*1.6;R.ball.rotation.x=Math.sin(t)*.3;
  const gp=(t*.6)%2.4,gi=gp<.9?Math.sin(gp/.9*Math.PI):0;R.glint.material.opacity=gi;R.glint.position.set(-.08,-.32,.48);R.glint.material.rotation=t;R.gl.intensity=gi*1.5;R.gl.position.set(-.3,-.1+ly,.9);
  R.fl.intensity=1.5+Math.sin(t*9)*.3+Math.sin(t*23)*.2;R.f1.scale.y=1+Math.sin(t*3.1)*.025;R.f2.scale.y=1+Math.sin(t*4.3+1)*.05;
  for(let i=0;i<R.es.length;i++){const e=R.es[i];e.y+=e.v*dt;if(e.y>.75){e.y=-.3;e.x=(Math.random()-.5)*.6}R.ep[i*3]=e.x+Math.sin(t*2+e.o)*.05;R.ep[i*3+1]=e.y;R.ep[i*3+2]=.25}R.eg.attributes.position.needsUpdate=true;
  R.rd.render(R.sc,R.cam)}
function logoHome(){logoMount($('#hlogo'))}

/* petit logo LIVE pendant le match (2D, peu coûteux) */
function logoHud(){const c=$('#mlogoC');if(!c||!G)return;const n=performance.now();if(n-(LOGO.ht||0)<66)return;LOGO.ht=n;drawLogo2D(c,n/1000)}

const INTRO={on:false,T:[]};
function introEnd(){if(!INTRO.on&&$('#intro').classList.contains('hidden'))return;INTRO.on=false;INTRO.T.forEach(clearTimeout);INTRO.T=[];const el=$('#intro');el.classList.add('out');try{if(window.speechSynthesis)speechSynthesis.cancel()}catch(e){}try{const o=INTRO.out,w=INTRO.wet;for(const g of[o,w])if(g){g.gain.cancelScheduledValues(AC.currentTime);g.gain.setTargetAtTime(0,AC.currentTime,.12)}setTimeout(()=>{try{o&&o.disconnect();w&&w.disconnect()}catch(e){}},700);INTRO.out=INTRO.wet=null}catch(e){}setTimeout(()=>{el.classList.add('hidden');el.className='hidden';try{logoHome()}catch(e){}try{if(homeOn())rubRender(true)}catch(e){}},850)}
function introPlay(){if(INTRO.on)return;try{audio()}catch(e){}INTRO.on=true;INTRO.t=performance.now();const el=$('#intro'),at=(ms,f)=>INTRO.T.push(setTimeout(f,ms));try{logoMount($('#i3d'),'intro')}catch(e){}
  el.classList.add('p1');try{introMusic()}catch(e){}
  at(3200,()=>{el.classList.add('p2','shake');setTimeout(()=>el.classList.remove('shake'),520)});at(3500,introVoice);at(4300,()=>el.classList.add('p3'));at(5600,()=>el.classList.add('p4'));at(7400,()=>el.classList.add('p5'));at(15200,introEnd)}
function introInput(){const el=$('#intro');if(el.classList.contains('hidden')||el.classList.contains('out'))return false;if(!INTRO.on)introPlay();else if(performance.now()-INTRO.t>900)introEnd();return true}
function introStart(force){if(cfg.intro===false&&!force)return;const el=$('#intro');el.className='';if(INTRO.bound)return;INTRO.bound=1;
  el.addEventListener('click',introInput);for(const ev of['wheel','touchmove'])el.addEventListener(ev,e=>e.preventDefault(),{passive:false});addEventListener('keydown',e=>{if(introInput())e.preventDefault()},true);addEventListener('touchstart',()=>{},{passive:true});
  let pv=false;const poll=()=>{if(el.classList.contains('hidden'))return;let p=false;try{for(const g of padList())if(g.buttons.some(b=>b.pressed))p=true}catch(e){}if(p&&!pv)introInput();pv=p;requestAnimationFrame(poll)};requestAnimationFrame(poll)}
if(cfg.snd===false)snd=false;if(cfg.voice===false)voiceOn=false;if(cfg.vox!==false||cfg.voxV!==4){cfg.vox=false;cfg.voxV=4;try{save()}catch(e){}}try{loadMX()}catch(e){}try{loadHM()}catch(e){}
function PADM(){const m=cfg.pmap||{};return{att:Object.assign({},PDEF.att,m.att),def:Object.assign({},PDEF.def,m.def),g:Object.assign({},PDEF.g,m.g)}}
function kApply(){const km=cfg.kmap||{};for(const sd of['L','R'])for(const[k]of KACT){const c=km[sd]&&km[sd][k];KB[sd][k]=c?[c]:KDEF[sd][k].slice();for(const x of KB[sd][k])GAMEKEYS.add(x)}}
const kName=c=>({ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Space:'Espace',ShiftLeft:'Maj gauche',ShiftRight:'Maj droite',ControlLeft:'Ctrl gauche',ControlRight:'Ctrl droite',AltLeft:'Alt gauche',AltRight:'Alt droite',Enter:'Entrée',Tab:'Tab',Backspace:'Retour'})[c]||(/^Digit/.test(c)?c.slice(5):/^Numpad/.test(c)?'Pavé '+c.slice(6):KL(c));
let KCAP=null;
const PACT={att:[['pass','Passe'],['shoot','Tir'],['lob','Passe lobée'],['thru','Passe en profondeur'],['skill','Geste technique']],def:[['pass','Tacle'],['lob','Presser'],['shoot','Tacle glissé'],['sw','Changer de joueur'],['skill','Geste / 2e défenseur']],g:[['sprint','Sprint'],['sw','Changer de joueur']]};
function showKeys(){show1('#keyp');const M=PADM(),cap=(t,a,b)=>KCAP&&KCAP.t===t&&KCAP.a===a&&KCAP.b===b;
  const kc=(sd,nm)=>`<div class="kcol"><h3>${nm}</h3>${KACT.map(([k,l])=>`<div class="krow"><span>${l}</span><button data-kk="${sd}" data-ka="${k}" class="${cap('kb',sd,k)?'cap':''}">${cap('kb',sd,k)?'…':KB[sd][k].map(kName).join(' / ')||'—'}</button></div>`).join('')}</div>`;
  const pc=(g,nm)=>`<div class="kcol"><h3>${nm}</h3>${PACT[g].map(([k,l])=>`<div class="krow"><span>${l}</span><button data-pg="${g}" data-pa="${k}" class="${cap('pad',g,k)?'cap':''}">${cap('pad',g,k)?'…':PBN[M[g][k]]||('B'+M[g][k])}</button></div>`).join('')}</div>`;
  $('#keyc').innerHTML=`<div class="kgrid">${kc('L','⌨ Clavier · joueur 1 (ou seul)')}${kc('R','⌨ Clavier · joueur 2')}${pc('att','🎮 Manette · avec le ballon')}${pc('def','🎮 Manette · en défense')}${pc('g','🎮 Manette · toujours')}</div>
  <p class="note">Contre l'ordinateur, un joueur seul au clavier utilise les deux colonnes. Options met en pause, L2 change la tactique, le stick et la croix servent à courir.</p>
  <div class="opts"><button class="go2b" data-kr="1">Rétablir les touches d'origine</button></div>`}
function kSet(sd,k,code){cfg.kmap=cfg.kmap||{};const m=cfg.kmap[sd]=cfg.kmap[sd]||{};const old=KB[sd][k][0];for(const[o]of KACT)if(o!==k&&KB[sd][o].includes(code)){m[o]=old}m[k]=code;kApply();save()}
function pSet(g,k,j){cfg.pmap=cfg.pmap||{};const M=PADM(),old=M[g][k];for(const h of g==='g'?['att','def','g']:[g,'g']){const mh=cfg.pmap[h]=cfg.pmap[h]||{};for(const o in M[h])if(!(h===g&&o===k)&&M[h][o]===j)mh[o]=old}cfg.pmap[g][k]=j;save()}
$('#keyp').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.k==='back'){KCAP=null;showSet();return}
  if(b.dataset.kr){delete cfg.kmap;delete cfg.pmap;save();kApply();KCAP=null;showKeys();return}
  if(b.dataset.kk){KCAP={t:'kb',a:b.dataset.kk,b:b.dataset.ka};showKeys();return}
  if(b.dataset.pg){KCAP={t:'pad',a:b.dataset.pg,b:b.dataset.pa,t0:performance.now(),pv:null};showKeys()}});
addEventListener('keydown',e=>{if(!KCAP||$('#keyp').classList.contains('hidden'))return;e.preventDefault();e.stopImmediatePropagation();
  if(e.code==='Escape'){KCAP=null;showKeys();return}if(KCAP.t==='kb'){kSet(KCAP.a,KCAP.b,e.code);KCAP=null;showKeys()}},true);
function kPadCap(){if(!KCAP||KCAP.t!=='pad'||$('#keyp').classList.contains('hidden'))return false;const L=padList();const pr=[];for(const g of L)g.buttons.forEach((b,j)=>{if(b.pressed)pr.push(j)});
  if(KCAP.pv===null){if(!pr.length)KCAP.pv=[];return true}const nj=pr.find(j=>!KCAP.pv.includes(j));KCAP.pv=pr;
  if(nj!=null&&performance.now()-KCAP.t0>250){if(nj===9||nj>=12){return true}pSet(KCAP.a,KCAP.b,nj);KCAP=null;setTimeout(showKeys,0);padUIprev=L[0]?L[0].buttons.map(b=>b.pressed):[]}return true}
$('#kmapBtn').addEventListener('click',()=>{KCAP=null;showKeys()});
kApply();

/* ---------- accueil en rubriques : une carte à la fois, ‹ › pour défiler ---------- */
const RUB={r:0,i:[]};
function homeRub(){const H=$('#home');if(H.dataset.rub)return;H.dataset.rub=1;const hs=[...H.querySelectorAll(':scope > .hh')];if(!hs.length)return;const wrap=document.createElement('div');wrap.className='rubs';hs[0].before(wrap);
  hs.forEach((h,i)=>{const t=h.nextElementSibling;const r=document.createElement('section');r.className='rub';r.dataset.r=i;
    r.innerHTML=`<div><h2 class="hh">${h.textContent}<span class="rsub"></span></h2></div><div><div class="rbody"><button class="rarr" data-rd="-1" aria-label="Précédent">‹</button><div class="rtile"></div><button class="rarr" data-rd="1" aria-label="Suivant">›</button></div><div class="rdots"></div></div>`;
    const tr=document.createElement('div');tr.className='rtrack';tr.append(...t.children);r.querySelector('.rtile').append(tr);h.remove();t.remove();wrap.append(r);RUB.i[i]=0;
    const rt=r.querySelector('.rtile');let sx=null,sy=0;rt.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
    rt.addEventListener('touchend',e=>{if(sx==null)return;const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;sx=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.3){RUB.r=i;rubStep(i,dx<0?1:-1);rt.dataset.sw=Date.now()}},{passive:true})});
  addEventListener('resize',()=>rubRender());
  wrap.addEventListener('click',e=>{const tl=e.target.closest('.tile'),rt=e.target.closest('.rtile');if(rt&&Date.now()-(+rt.dataset.sw||0)<400){e.stopPropagation();return}if(tl&&!tl.classList.contains('on')){e.stopPropagation();const r=+tl.closest('.rub').dataset.r,T=rubTiles(r);RUB.r=r;RUB.i[r]=Math.max(0,T.indexOf(tl));rubRender(true);return}const b=e.target.closest('.rarr');if(!b)return;e.stopPropagation();const r=+b.closest('.rub').dataset.r;RUB.r=r;rubStep(r,+b.dataset.rd)});
  wrap.addEventListener('focusin',e=>{const r=e.target.closest('.rub');if(r){RUB.r=+r.dataset.r;rubRender()}})}
const rubTiles=r=>[...document.querySelectorAll(`#home .rub[data-r="${r}"] .rtile .tile`)].filter(t=>!t.classList.contains('hidden'));
function rubStep(r,d){const T=rubTiles(r);if(!T.length)return;RUB.i[r]=((RUB.i[r]||0)+d+T.length)%T.length;rubRender(true)}
function rubRender(focus){document.querySelectorAll('#home .rub').forEach(R=>{const r=+R.dataset.r,T=rubTiles(r);let i=Math.min(RUB.i[r]||0,T.length-1);RUB.i[r]=i=Math.max(0,i);
  R.querySelectorAll('.rtile .tile').forEach(t=>t.classList.toggle('on',t===T[i]));
  {const rt=R.querySelector('.rtile'),tr=R.querySelector('.rtrack');if(rt&&tr&&T[i]){const W=rt.clientWidth,cw=T[i].offsetWidth,gap=12,tot=T.length*(cw+gap)-gap;tr.style.transform=`translateX(${tot<=W?0:clamp((W-cw)/2-i*(cw+gap),W-tot,0)}px)`}}R.classList.toggle('act',r===RUB.r);
  R.querySelector('.rdots').innerHTML=T.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join('');
  const nx=T[(i+1)%T.length];R.querySelector('.rsub').textContent=T.length>1?`${i+1} / ${T.length} · suivant : ${nx.querySelector('b').textContent}`:'';
  R.querySelectorAll('.rarr').forEach(b=>b.style.visibility=T.length>1?'':'hidden');
  if(focus&&r===RUB.r&&T[i]){T[i].focus({preventScroll:true});R.scrollIntoView({block:'nearest'})}})}
function homeNav(dx,dy){const n=document.querySelectorAll('#home .rub').length;if(!n)return false;const ae=document.activeElement;if(ae&&ae.closest&&ae.closest('#home .hero')){if(dy>0)rubRender(true);return true}if(dy<0&&RUB.r===0&&ae&&ae.closest&&ae.closest('#home .rub')){const hb=$('#home .hset');hb&&hb.focus();document.querySelectorAll('#home .rub').forEach(R=>R.classList.remove('act'));return true}if(dy)RUB.r=clamp(RUB.r+dy,0,n-1);if(dx)rubStep(RUB.r,dx);rubRender(true);return true}
const homeOn=()=>!G&&!$('#home').classList.contains('hidden')&&$('#intro').classList.contains('hidden');
addEventListener('keydown',e=>{if(!homeOn()||KCAP)return;const t=e.target;if(t&&/INPUT|SELECT|TEXTAREA/.test(t.tagName))return;const c=e.code;
  const D={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[c]||(KB.L.u.includes(c)?[0,-1]:KB.L.d.includes(c)?[0,1]:KB.L.l.includes(c)?[-1,0]:KB.L.r.includes(c)?[1,0]:null);
  if(D){e.preventDefault();homeNav(D[0],D[1])}});
homeRub();rubRender();

try{logoIcon();document.fonts&&document.fonts.ready.then(logoIcon)}catch(e){}
showHome();introStart();
export const FC_API={get G(){return G},startGame,cfg};

