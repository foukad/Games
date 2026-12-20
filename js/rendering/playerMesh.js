/* Maillages des joueurs Ch38 : maillot (couleur d'équipe), peau, numéro et nom dans le shader. */
import { provideHooks } from '../core/state.js';
import { rnd } from '../core/utils.js';
import { HM, LOCO } from '../animation/mixer.js';

/* noms lus par des modules de couche inférieure via state.hooks (accès paresseux : pas de dépendance circulaire) */
provideHooks({
  get hmBuild() { return hmBuild; }
});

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

export { hmBuild };
