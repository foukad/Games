const fs=require('fs'),vm=require('vm');
global.window=global;global.self=global;global.document={createElementNS:()=>({}),createElement:()=>({getContext:()=>null,style:{}})};
global.FileReader=class{readAsArrayBuffer(b){b.arrayBuffer().then(r=>{this.result=r;this.onloadend&&this.onloadend({target:this});this.onload&&this.onload({target:this})})}readAsDataURL(b){b.arrayBuffer().then(r=>{this.result='data:application/octet-stream;base64,'+Buffer.from(r).toString('base64');this.onloadend&&this.onloadend({target:this})})}};
console.warn=()=>{};
for(const f of['three.min.js','fflate.min.js','FBXLoader.js','GLTFLoader.js','GLTFExporter.js'])vm.runInThisContext(fs.readFileSync(f,'utf8'),{filename:f});
const T=THREE;T.TextureLoader.prototype.load=function(){return new T.Texture()};
const ab=p=>{const b=fs.readFileSync(p);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
const Wq=o=>o.getWorldQuaternion(new T.Quaternion());
const FILES=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));const OUT=process.argv[3];const MODE=process.argv[4]||'bind';
(async()=>{
 const B=await new Promise((r,j)=>new T.GLTFLoader().parse(ab('/tmp/ch38/ch38_raw.glb'),'',r,j));const base=B.scene;base.updateMatrixWorld(true);
 const YB=[];base.traverse(o=>{if(o.isBone)YB.push(o)});const hb=base.getObjectByName('mixamorigHips');const yh0=hb.getWorldPosition(new T.Vector3()).y;
 const WrY={},PWY={};for(const b of YB){WrY[b.name]=Wq(b);PWY[b.name]=Wq(b.parent)}
 // pose de liaison de la cible (le repos des nœuds du glb n'est pas la pose T)
 let yhB=null;{const got={};base.traverse(m=>{if(!m.isSkinnedMesh)return;m.updateMatrixWorld(true);m.skeleton.bones.forEach((bn,i)=>{if(got[bn.name])return;got[bn.name]=1;const M=m.matrixWorld.clone().multiply(m.skeleton.boneInverses[i].clone().invert()),P=new T.Vector3(),Q=new T.Quaternion(),S=new T.Vector3();M.decompose(P,Q,S);WrY[bn.name]=Q;if(bn.name==='mixamorigHips')yhB=P})});console.log('target bind hips',yhB&&yhB.toArray().map(v=>v.toFixed(2)),'node hips',yh0.toFixed(2))}
 const HL=yhB?hb.parent.worldToLocal(yhB.clone()):hb.position.clone();console.log('hips local bind',HL.toArray().map(v=>v.toFixed(2)));
 const clips=[],info={};
 for(const [f,nm,o2] of FILES){const opt=o2||{};
   const o=new T.FBXLoader().parse(ab(f),'');const c=o.animations[0];
   o.traverse(b=>{b.name=b.name.replace(/^mixamorig\d*/,'mixamorig')});for(const t of c.tracks)t.name=t.name.replace(/^mixamorig\d*/,'mixamorig');
   const XN={};o.traverse(b=>{if(b.isBone&&!XN[b.name]&&!(b.parent&&b.parent.name===b.name))XN[b.name]=b});
   if(XN.mixamorigNeck){const hs=[];o.traverse(b=>{if(b.isBone&&b.name==='mixamorigHead')hs.push(b)});const h=hs.find(b=>b.parent===XN.mixamorigNeck);if(h)XN.mixamorigHead=h}
   o.traverse(b=>{if(b.isBone&&XN[b.name]!==b)b.name=b.name+'_dup'});
   o.updateMatrixWorld(true);const WrX={};for(const k in XN)WrX[k]=Wq(XN[k]);let xh0=XN.mixamorigHips.getWorldPosition(new T.Vector3()).y;
   if(MODE==='bind'){const got={};o.traverse(m=>{if(!m.isSkinnedMesh)return;const sk=m.skeleton;m.updateMatrixWorld(true);sk.bones.forEach((bn,i)=>{const n=bn.name;if(XN[n]!==bn||got[n])return;const M=m.matrixWorld.clone().multiply(sk.boneInverses[i].clone().invert()),P=new T.Vector3(),Q=new T.Quaternion(),S=new T.Vector3();M.decompose(P,Q,S);got[n]=1;WrX[n]=Q;if(n==='mixamorigHips')xh0=P.y})})}
   const mx=new T.AnimationMixer(o);{const a=mx.clipAction(c);a.setLoop(T.LoopOnce);a.clampWhenFinished=true;a.play()}
   const t0=opt.t0||0,t1=Math.min(c.duration,opt.t1||c.duration),dur=t1-t0,N=Math.round(dur*30),times=[],vals={},hp=[];
   for(const b of YB)if(WrX[b.name]&&!/Hand(Thumb|Index|Middle|Ring|Pinky)|_End/.test(b.name))vals[b.name]=[];
   let p0=null;const PR=[];
   for(let i=0;i<=N;i++){const t=t0+i*dur/N;times.push(i*dur/N);mx.setTime(t);o.updateMatrixWorld(true);const WY={};
     for(const b of YB){if(!WrX[b.name])continue;const w=Wq(XN[b.name]).multiply(WrX[b.name].clone().invert()).multiply(WrY[b.name]);WY[b.name]=w;if(!vals[b.name])continue;const pw=WY[b.parent.name]||PWY[b.name];vals[b.name].push(...pw.clone().invert().multiply(w).toArray())}
     const hw=XN.mixamorigHips.getWorldPosition(new T.Vector3());if(!p0)p0=hw.clone();if(process.env.PROF&&i%8===0){const rf=XN.mixamorigRightFoot.getWorldPosition(new T.Vector3()),lf=XN.mixamorigLeftFoot.getWorldPosition(new T.Vector3()),rh=XN.mixamorigRightHand.getWorldPosition(new T.Vector3()),lh=XN.mixamorigLeftHand.getWorldPosition(new T.Vector3());PR.push(`${(i/30).toFixed(1)}:h${hw.y.toFixed(0)} x${(hw.x-p0.x).toFixed(0)} z${(hw.z-p0.z).toFixed(0)} RF${rf.y.toFixed(0)} LF${lf.y.toFixed(0)} RH${rh.y.toFixed(0)}/${(rh.x-hw.x).toFixed(0)} LH${lh.y.toFixed(0)}/${(lh.x-hw.x).toFixed(0)}`)}const k=yh0/xh0;
     hp.push(HL.x,HL.y*hw.y/xh0,HL.z)}
   // lacet de la racine retiré : le jeu oriente le joueur
   if(opt.strip!==false){const hv=vals.mixamorigHips,q=new T.Quaternion(),fv=new T.Vector3(),qy=new T.Quaternion(),Y=new T.Vector3(0,1,0);fv.set(0,0,1).applyQuaternion(WrY.mixamorigHips);const th0=Math.atan2(fv.x,fv.z);
     let thA=null;for(let i=0;i<hv.length;i+=4){q.fromArray(hv,i);fv.set(0,0,1).applyQuaternion(q);const th=Math.atan2(fv.x,fv.z);if(thA==null)thA=th;const d=opt.strip==='start'?thA:th;qy.setFromAxisAngle(Y,-(d-th0));q.premultiply(qy).toArray(hv,i)}}
   const tr=[];for(const k in vals)tr.push(new T.QuaternionKeyframeTrack(k+'.quaternion',times,vals[k]));tr.push(new T.VectorKeyframeTrack('mixamorigHips.position',times,hp));
   const cl=new T.AnimationClip(nm,dur,tr);clips.push(cl);info[nm]={dur:+dur.toFixed(2),src:+c.duration.toFixed(2),xh0:+xh0.toFixed(1)};console.log(nm,JSON.stringify(info[nm]));if(process.env.PROF)console.log(PR.join(' | '))}
 const sk=new T.Object3D();sk.name='Ch38';const map={};
 base.traverse(o=>{if(o.isBone){const n=new T.Object3D();n.name=o.name;n.position.copy(o.position);n.quaternion.copy(o.quaternion);n.scale.copy(o.scale);map[o.name]=n;(map[o.parent.name]||sk).add(n)}});
 new T.GLTFExporter().parse(sk,res=>{fs.writeFileSync(OUT,Buffer.from(res));console.log('written',res.byteLength)},{binary:true,animations:clips,onlyVisible:false});
})().catch(e=>console.log('EXC',e.stack));
