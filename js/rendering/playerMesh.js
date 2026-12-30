/* Maillages des joueurs Ch38 : maillot (couleur d'équipe), peau, numéro et nom dans le shader. */
import { provideHooks } from '../core/state.js';
import { rnd } from '../core/utils.js';
import { HM, LOCO } from '../animation/mixer.js';

/* noms lus par des modules de couche inférieure via state.hooks (accès paresseux : pas de dépendance circulaire) */
provideHooks({
  get hmBuild() { return hmBuild; }
});

function hmBuild(T,sc,pal,num,name,ctex,GEO,cd,opt){if(!HM.numT&&ctex)HM.numT=(pal,num,name)=>{const sh=pal[0],cc=new T.Color(sh),ink=(cc.r*.3+cc.g*.59+cc.b*.11)>.62?'#14213d':'#ffffff';return ctex(128,186,c=>{c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';
    if(name){let fs=22;const up=name.toUpperCase();c.font=`800 ${fs}px "Saira Condensed",Impact,sans-serif`;while(c.measureText(up).width>112&&fs>11){fs--;c.font=`800 ${fs}px "Saira Condensed",Impact,sans-serif`}c.fillText(up,64,40)}
    c.font='800 96px "Saira Condensed",Impact,sans-serif';c.fillText(num,64,116)})};const root=T.SkeletonUtils.clone(HM.tpl),s=1.8/HM.H*(.95+rnd()*.1);root.scale.setScalar(s);
  const lin=c=>new T.Color(c),bl=lin('#b59079'),sk=lin(pal[3]),gl=lin(pal[6]||pal[3]),rs=[sk.r/bl.r,sk.g/bl.g,sk.b/bl.b],rg=[gl.r/bl.r,gl.g/bl.g,gl.b/bl.b];
  if(opt&&opt.tv&&num!==undefined)hmFuse(T,root,pal,num,name);else root.traverse(o=>{if(!o.isSkinnedMesh)return;const k=o.userData.part;o.castShadow=k==='body'||k==='shirt'||k==='shorts';o.frustumCulled=true;
    if(k==='body'){const R=HM.R,src=o.geometry,ge=new T.BufferGeometry();for(const a in src.attributes)ge.setAttribute(a,src.attributes[a]);ge.setIndex(src.index);ge.boundingSphere=src.boundingSphere;
      const ls=pal[8],sl=lin(pal[0]),rl=[sl.r/bl.r*.85,sl.g/bl.g*.85,sl.b/bl.b*.85],ca=new Float32Array(R.length*3);for(let i=0;i<R.length;i++){const r=R[i]===1?rg:R[i]===2&&ls?rl:rs;ca[i*3]=r[0];ca[i*3+1]=r[1];ca[i*3+2]=r[2]}ge.setAttribute('color',new T.BufferAttribute(ca,3));o.geometry=ge;o.material=HM.mBody}
    else if(k==='shirt'&&opt&&!opt.eco&&ctex)o.material=kitMat(T,ctex,o,'shirt',pal,num,name,opt);else if(k==='shorts'&&opt&&!opt.eco&&ctex)o.material=kitMat(T,ctex,o,'shorts',pal,num,name,opt);
    else if(k==='shirt')o.material=num!=null&&HM.numT?HM.shirtN(pal[0],HM.numT(pal,num,name)):HM.kit(pal[0]);else if(k==='shorts')o.material=HM.kit(pal[1]);else if(k==='socks')o.material=HM.kit(pal[2]);else if(k==='shoes')o.material=HM.kit(pal[4]);
    else{o.material=HM.hairM(k==='lash'?'#1a120c':pal[5]);if(k==='hair'&&pal[5]==='none')o.visible=false}});
  const g=new T.Group();g.rotation.order='YXZ';g.add(root);sc.add(g);const mixer=new T.AnimationMixer(root),act={};for(const n in HM.clips)act[n]=mixer.clipAction(HM.clips[n]);
  for(const n of LOCO){if(!act[n])continue;act[n].play();act[n].setEffectiveWeight(0)}act.idle.setEffectiveWeight(1);
  const B={};root.traverse(o=>{if(/^mixamorig/.test(o.name))B[o.name.replace('mixamorig','')]=o});g.updateMatrixWorld(true);
  if(false){const sh=pal[0],so=pal[1],ink=cd(sh,'#ffffff')<200?'#14213d':'#ffffff';
    const t=ctex(128,128,c=>{c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';if(name){let fs=24;c.font=`800 ${fs}px "Saira Condensed",Impact,sans-serif`;const up=name.toUpperCase();while(c.measureText(up).width>118&&fs>12){fs--;c.font=`800 ${fs}px "Saira Condensed",Impact,sans-serif`}c.fillText(up,64,20)}c.font='800 86px "Saira Condensed",Impact,sans-serif';c.fillText(num,64,82)});
    const n=new T.Mesh(GEO.back,new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));n.scale.set(.72,.72,1);n.position.set(0,HM.chestY*s-.02,HM.backZ*s-.02);n.rotation.y=Math.PI;sc.add(n);B.Spine2.attach(n)}
  return{mx:true,hm:true,g,root,mixer,act,B,ph:0}}

/* Profil Télé : les 7 pièces d'un joueur (environ 24 000 triangles, 7 appels, 7 squelettes) deviennent un corps allégé et des
   cheveux qui partagent un seul squelette complet (2 appels). Les os, les clips, l'IK et les poses sont les mêmes : seul le maillage change.
   Géométries calculées une fois et communes à tous ; les couleurs passent par une petite palette propre au joueur.
   Allègement : les sommets d'une même case de LOD m (LODC pour les cheveux) sont réunis (un sommet garde ses os), les triangles écrasés disparaissent. */
const LOD=.04,LODC=.03;let LG=null;
function hmLod(T,root){const P={};root.traverse(o=>{if(o.isSkinnedMesh)P[o.userData.part]=o});const ref=P.body,names=ref.skeleton.bones.map(b=>b.name),inv=ref.skeleton.boneInverses.map(m=>m.clone()),v=new T.Vector3(),n=new T.Vector3();
  const bake=(o,kp,cell)=>{const g=o.geometry,A=g.attributes,sk=o.skeleton,j0=sk.bones.findIndex(b=>names.includes(b.name)),
      /* chaque pièce a son propre repère (positions quantifiées) : M la ramène dans celui du corps */
      M=inv[names.indexOf(sk.bones[j0].name)].clone().invert().multiply(sk.boneInverses[j0]),Mi=M.clone().invert(),nm=new T.Matrix3().getNormalMatrix(M);
    const map=sk.bones.map((b,i)=>{let k=names.indexOf(b.name);if(k<0){k=names.push(b.name)-1;inv.push(sk.boneInverses[i].clone().multiply(Mi))}return k});
    const cs=new Map(),out=new Map(),vo=[],N=A.position.count;
    for(let i=0;i<N;i++){v.fromBufferAttribute(A.position,i).applyMatrix4(M);n.fromBufferAttribute(A.normal,i).applyMatrix3(nm).normalize();const u=A.uv.getX(i),w=A.uv.getY(i);
      const c=cell?[v.x,v.y,v.z].map(q=>Math.round(q/cell)).join():''+i;let C=cs.get(c);if(!C)cs.set(c,C={p:new T.Vector3(),n:0,i});C.p.add(v);C.n++;
      const kc=kp(i),k=c+'|'+kc+'|'+(cell?Math.floor(u*24)+','+Math.floor(w*24):'');let O=out.get(k);if(!O)out.set(k,O={C,n:new T.Vector3(),u:0,w:0,m:0,k:kc,x:out.size});O.n.add(n);O.u+=u;O.w+=w;O.m++;vo.push(O)}
    const pos=[],nor=[],uv=[],si=[],sw=[],kk=[],idx=[],I=g.index;
    for(const O of out.values()){const C=O.C,i=C.i;pos.push(C.p.x/C.n,C.p.y/C.n,C.p.z/C.n);O.n.normalize();nor.push(O.n.x,O.n.y,O.n.z);uv.push(O.u/O.m,O.w/O.m);kk.push(O.k);for(let q=0;q<4;q++){si.push(map[A.skinIndex.getComponent(i,q)]);sw.push(A.skinWeight.getComponent(i,q))}}
    for(let i=0;i<I.count;i+=3){const a=vo[I.getX(i)],b=vo[I.getX(i+1)],c=vo[I.getX(i+2)];if(a.C!==b.C&&b.C!==c.C&&a.C!==c.C)idx.push(a.x,b.x,c.x)}
    return{pos,nor,uv,si,sw,kk,idx}};
  const geo=L=>{const g=new T.BufferGeometry(),J=k=>L.flatMap(q=>q[k]),idx=[];let o=0;for(const q of L){for(const i of q.idx)idx.push(i+o);o+=q.kk.length}
    g.setAttribute('position',new T.Float32BufferAttribute(J('pos'),3));g.setAttribute('normal',new T.Float32BufferAttribute(J('nor'),3));g.setAttribute('uv',new T.Float32BufferAttribute(J('uv'),2));g.setAttribute('skinIndex',new T.Uint8BufferAttribute(J('si'),4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(J('sw'),4));g.setAttribute('kp',new T.Float32BufferAttribute(J('kk'),1));g.setIndex(idx);g.boundingSphere=ref.geometry.boundingSphere;return g};
  /* taille d'une case dans le repère du corps : l'échelle de ce repère vient de l'os de référence */
  const cell=LOD*HM.H/1.8*new T.Vector3().setFromMatrixColumn(inv[0].clone().premultiply(HM.tpl.getObjectByName(names[0]).matrixWorld),0).length()**-1;
  /* palette : 0 peau, 1 mains, 2 bras (manches longues), 3 maillot, 4 short, 5 chaussettes, 6 chaussures */
  const R=HM.R,corps=geo([bake(P.body,i=>R[i],cell),bake(P.shirt,()=>3,cell),bake(P.shorts,()=>4,cell),bake(P.socks,()=>5,cell),bake(P.shoes,()=>6,cell)]);
  return LG={corps,hair:geo([bake(P.hair,()=>0,cell*LODC/LOD)]),names,inv}}
function hmFuse(T,root,pal,num,name){const L=LG||hmLod(T,root),P={},lin=c=>new T.Color(c),bl=lin('#b59079'),B={};root.traverse(o=>{if(o.isSkinnedMesh)P[o.userData.part]=o;else if(o.isBone)B[o.name]=o});
  const rel=(c,k=1)=>{const q=lin(c);return new T.Vector3(q.r/bl.r*k,q.g/bl.g*k,q.b/bl.b*k)},kit=c=>{const q=lin(c);return new T.Vector3(q.r,q.g,q.b)};
  const U={pal:{value:[rel(pal[3]),rel(pal[6]||pal[3]),pal[8]?rel(pal[0],.85):rel(pal[3]),kit(pal[0]),kit(pal[1]),kit(pal[2]),kit(pal[4])]},numMap:{value:num!=null&&HM.numT?HM.numT(pal,num,name):null}};
  const avec=!!U.numMap.value,m=new T.MeshLambertMaterial({map:HM.tBody});m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float kp;uniform vec3 pal[7];varying vec4 vPal;').replace('#include <begin_vertex>','#include <begin_vertex>\nvPal=vec4(pal[int(kp+.5)],kp);');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D numMap;varying vec4 vPal;').replace('#include <map_fragment>',`vec4 tx=texture2D(map,vMapUv);if(vPal.w<2.5)diffuseColor.rgb*=tx.rgb*vPal.rgb;else{float lu=dot(tx.rgb,vec3(.299,.587,.114));diffuseColor.rgb*=vPal.rgb*clamp(lu/.78,0.,1.3);
${avec?'if(vPal.w<3.5){vec2 nq=(vMapUv-vec2(.497,.16))/vec2(.112,.162);if(nq.x>0.&&nq.x<1.&&nq.y>0.&&nq.y<1.){vec4 nn=texture2D(numMap,nq);diffuseColor.rgb=mix(diffuseColor.rgb,nn.rgb*clamp(lu/.78,.6,1.1),nn.a);}}':''}}`)};
  m.customProgramCacheKey=()=>'hmFuse'+avec;if(avec)m.userData.kit=U.numMap.value;
  const sk=new T.Skeleton(L.names.map(k=>B[k]),L.inv),par=P.body.parent,put=(g,mat)=>{const o=new T.SkinnedMesh(g,mat);o.userData.part=g===L.hair?'hair':'body';o.bind(sk,new T.Matrix4());o.matrixAutoUpdate=P.body.matrixAutoUpdate;o.position.copy(P.body.position);o.quaternion.copy(P.body.quaternion);o.scale.copy(P.body.scale);par.add(o)};
  for(const k in P){P[k].removeFromParent();P[k].skeleton.dispose()}
  put(L.corps,m);if(pal[5]!=='none')put(L.hair,HM.hairM(pal[5]))}

/* G4 : maillots dynamiques (hors Éco). Pour chaque joueur, un canvas 2D hors écran (THREE.CanvasTexture) dessine le maillot
   (moitié gauche = devant, moitié droite = dos) ou le short : couleur primaire, motif (uni, 'str' rayures verticales,
   'sash' bande diagonale, 'hoop' cerceaux, 'chk' damier) en couleur secondaire, col et poignets, nom + numéro dans le dos,
   numéro sur la poitrine et sur le short (jambe gauche). Le shader projette le canvas sur le vêtement en pose de référence
   (position et normale avant skinning : x largeur, y hauteur, z>0 devant) et garde l'ombrage (plis) de la texture Ch38. */
const KB={},KC=new Map();
function kitBounds(o,part){if(KB[part])return KB[part];const g=o.geometry;g.computeBoundingBox();const b=g.boundingBox,cx=(b.min.x+b.max.x)/2;
  return KB[part]={cx,hw:Math.max(cx-b.min.x,b.max.x-cx),y0:b.min.y,h:b.max.y-b.min.y}}
const inkOf=(T,c)=>{const k=new T.Color(c);k.convertLinearToSRGB();return(k.r*.3+k.g*.59+k.b*.11)>.62?'#14213d':'#ffffff'};
/* ly : 'base' = tissu (couleur, motif, col) sans numéro ; 'num' = numéro et nom seuls (posés sur la base) ; absent = tout */
function drawKit(T,c,W,H,part,pal,num,name,B,ly){const sh=pal[0],pat=pal[9]||'',pc=pal[10]||pal[1],HW=W/2;
  /* x canvas (dans une moitié) <-> x du vêtement : u=.5 au centre du corps ; tw = demi-largeur du torse en pixels */
  const tw=HW*(B.hw?Math.min(.5,1900/B.hw/2):.15),cxp=HW/2,yp=v=>H*(1-v);
  for(let side=0;side<2;side++){const x0=side*HW;c.save();c.beginPath();c.rect(x0,0,HW,H);c.clip();
    if(part==='shorts'){if(ly!=='num'){c.fillStyle=pal[1];c.fillRect(x0,0,HW,H);c.fillStyle=sh;c.fillRect(x0,yp(.97),HW,H*.05)}
      if(ly!=='base'&&num!=null&&side===0){const ink=inkOf(T,pal[1]);c.fillStyle=ink;c.font=`800 ${H*.2|0}px "Saira Condensed",Impact,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(num,x0+cxp+tw*.55,yp(.72))}
      c.restore();continue}
    if(ly!=='num'){c.fillStyle=sh;c.fillRect(x0,0,HW,H);c.fillStyle=pc;
    if(pat==='str'){const sw=tw*2/7;for(let i=-12;i<13;i+=2)c.fillRect(x0+cxp+(i-.5)*sw,0,sw,H)}
    else if(pat==='hoop'){const hh=H/9;for(let i=0;i<9;i+=2)c.fillRect(x0,i*hh,HW,hh)}
    else if(pat==='chk'){const q=tw*2/6;for(let i=-10;i<10;i++)for(let j=0;j<12;j++)if((i+j)&1)c.fillRect(x0+cxp+i*q,j*q,q,q)}
    else if(pat==='sash'){/* épaule droite du joueur -> hanche gauche ; de dos, l'image est en miroir */const d=side?-1:1;c.beginPath();c.moveTo(x0+cxp-d*tw*1.05,yp(1.02));c.lineTo(x0+cxp-d*tw*.45,yp(1.02));c.lineTo(x0+cxp+d*tw*1.05,yp(.18));c.lineTo(x0+cxp+d*tw*.45,yp(.12));c.closePath();c.fill()}
    /* manches unies (en pose T elles sont horizontales : des rayures verticales y feraient des anneaux) */if(pat==='str'||pat==='chk'){c.fillStyle=sh;c.fillRect(x0,0,cxp-tw*1.1,H);c.fillRect(x0+cxp+tw*1.1,0,HW,H)}
    /* col */c.fillStyle=pat?pc:pal[1];c.fillRect(x0+cxp-tw*.32,yp(1.005),tw*.64,H*.035)}
    const ink=inkOf(T,pat==='str'||pat==='chk'?'#808080':sh),panel=pat==='str'||pat==='chk'||pat==='hoop';c.textAlign='center';c.textBaseline='middle';
    if(ly!=='base'&&num!=null){if(side===1){if(panel){c.fillStyle=sh;c.fillRect(x0+cxp-tw*.62,yp(.9),tw*1.24,H*.62)}c.fillStyle=panel?inkOf(T,sh):ink;
        if(name){let fs=H*.085|0;const up=name.toUpperCase();c.font=`800 ${fs}px "Saira Condensed",Impact,sans-serif`;while(c.measureText(up).width>tw*1.5&&fs>8){fs--;c.font=`800 ${fs}px "Saira Condensed",Impact,sans-serif`}c.fillText(up,x0+cxp,yp(.83))}
        c.font=`800 ${H*.36|0}px "Saira Condensed",Impact,sans-serif`;c.fillText(num,x0+cxp,yp(.55))}
      else{c.fillStyle=ink;c.font=`800 ${H*.12|0}px "Saira Condensed",Impact,sans-serif`;c.fillText(num,x0+cxp-tw*.45,yp(.76))}}
    c.restore()}}
function kitMat(T,ctex,o,part,pal,num,name,opt){const B=kitBounds(o,part),sz=part==='shorts'?(opt.hi?[256,128]:[128,64]):(opt.hi?[1024,512]:[512,256]);
  /* cache par équipe : le tissu (couleur + motif + col) est dessiné une seule fois par maillot/short et par taille ;
     chaque joueur ne fait qu'une copie de ce canvas + son numéro/nom. Sans numéro, la texture elle-même est partagée. */
  const key=[part,sz[0],pal[0],pal[1],pal[9]||'',pal[10]||''].join('|');let K=KC.get(key);
  if(!K){if(KC.size>64)KC.clear();const bc=document.createElement('canvas');bc.width=sz[0];bc.height=sz[1];drawKit(T,bc.getContext('2d'),sz[0],sz[1],part,pal,null,null,B,'base');KC.set(key,K={bc,tex:null})}
  let tex;if(num==null)tex=K.tex||(K.tex=ctex(sz[0],sz[1],c=>c.drawImage(K.bc,0,0)));
  else tex=ctex(sz[0],sz[1],(c,w,h)=>{c.drawImage(K.bc,0,0);drawKit(T,c,w,h,part,pal,num,name,B,'num')});
  /* envoi au GPU dès la création (et non à la 1re image du match) */if(opt.rd)try{opt.rd.initTexture(tex)}catch(e){}
  const m=new T.MeshLambertMaterial({map:HM.tBody});m.userData.kit=tex;
  m.onBeforeCompile=s=>{s.uniforms.kitMap={value:tex};s.uniforms.kB={value:new T.Vector4(B.cx,B.hw,B.y0,B.h)};
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vKP;varying float vKZ;').replace('#include <begin_vertex>','#include <begin_vertex>\nvKP=position;vKZ=normal.z;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D kitMap;uniform vec4 kB;varying vec3 vKP;varying float vKZ;')
      .replace('#include <map_fragment>','vec4 tx=texture2D(map,vMapUv);float lu=dot(tx.rgb,vec3(.299,.587,.114));float kS=step(vKZ,0.);float kU=(vKP.x-kB.x)/(2.*kB.y)*(1.-2.*kS)+.5;vec4 kc=texture2D(kitMap,vec2((clamp(kU,.001,.999)+kS)*.5,clamp((vKP.y-kB.z)/kB.w,.002,.998)));diffuseColor.rgb*=kc.rgb*clamp(lu/.78,.35,1.3);')};
  m.customProgramCacheKey=()=>'hmKitG4';return m}

/* fin de match : HM.numT garde la fabrique de textures du match, KC jusqu'à 2 Mo par maillot ; mat(m) libère un matériau et ses textures */
function hmLibere(mat){HM.numT=null;for(const K of KC.values())if(K.tex)K.tex.dispose();KC.clear();if(HM.mBody)mat(HM.mBody);for(const k in HM.mats||{})mat(HM.mats[k])}

export { hmBuild, hmLibere };

/* Profil Télé : réunit les objets immobiles et opaques du décor (lignes, poteaux, gradins, murs) qui partagent texture et type de matériau
   en un seul objet ; leurs couleurs unies passent dans les sommets. Un décor de 170 objets se dessine ainsi en une vingtaine d'appels. */
export function fuseDecor(T,sc,objets){const F=new Map(),c=new T.Vector3(),k=new T.Matrix3();sc.updateMatrixWorld(true);
  for(const r of objets)r.traverse(o=>{const m=o.material;if(!o.isMesh||o.isSkinnedMesh||!o.visible||!(m.isMeshBasicMaterial||m.isMeshLambertMaterial)||m.transparent||!o.geometry.index||m.map&&m.map.image&&m.map.image.width===512)return;
    const s=[m.type,m.side,m.map?m.map.id:'',m.polygonOffset?m.polygonOffsetFactor:''].join();if(!F.has(s))F.set(s,[]);F.get(s).push(o)});
  for(const L of F.values()){if(L.length<2)continue;const pos=[],nor=[],uv=[],col=[],idx=[];
    for(const o of L){const g=o.geometry,A=g.attributes,b=pos.length/3,q=o.material.color;k.getNormalMatrix(o.matrixWorld);
      for(let i=0;i<A.position.count;i++){c.fromBufferAttribute(A.position,i).applyMatrix4(o.matrixWorld);pos.push(c.x,c.y,c.z);c.fromBufferAttribute(A.normal,i).applyMatrix3(k).normalize();nor.push(c.x,c.y,c.z);uv.push(A.uv.getX(i),A.uv.getY(i));col.push(q.r,q.g,q.b)}
      for(let i=0;i<g.index.count;i++)idx.push(g.index.getX(i)+b)}
    const g=new T.BufferGeometry();for(const[n,a,z]of[['position',pos,3],['normal',nor,3],['uv',uv,2],['color',col,3]])g.setAttribute(n,new T.Float32BufferAttribute(a,z));g.setIndex(idx);
    const mt=L[0].material.clone();mt.color.set(0xffffff);mt.vertexColors=true;const f=new T.Mesh(g,mt);f.matrixAutoUpdate=false;sc.add(f);
    for(const o of L){o.removeFromParent();o.geometry.dispose()}}}
