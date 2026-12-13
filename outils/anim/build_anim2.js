const fs=require('fs'),vm=require('vm'),cp=require('child_process');
global.window=global;global.self=global;global.document={createElementNS:()=>({}),createElement:()=>({getContext:()=>null,style:{}})};
global.FileReader=class{readAsArrayBuffer(b){b.arrayBuffer().then(r=>{this.result=r;this.onloadend&&this.onloadend({target:this});this.onload&&this.onload({target:this})})}readAsDataURL(b){b.arrayBuffer().then(r=>{this.result='data:application/octet-stream;base64,'+Buffer.from(r).toString('base64');this.onloadend&&this.onloadend({target:this})})}};
for(const f of['three.min.js','fflate.min.js','FBXLoader.js','GLTFLoader.js','GLTFExporter.js'])vm.runInThisContext(fs.readFileSync(f,'utf8'),{filename:f});
const T=THREE;T.TextureLoader.prototype.load=function(){return new T.Texture()};
const ab=p=>{const b=fs.readFileSync(p);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
const L=new T.FBXLoader();console.warn=()=>{};const STRIP={stop:1,cut:1,turn180:1,turnR:1,slideR:1,injS:1,injH:1};
const SEL={'Clapping':'clap','Standing Clap':'clap2','Standing Clap 1':'clap3','Run':'runB','Run To Stop':'stop','Left Strafe 1':'strafeRL2','Injured Stumble Idle':'injS','Injured Hurting Idle':'injH','Sprint':'sprint','Right Strafe':'strafeRR','Standard Run':'runStd','Left Strafe':'strafeRL','Change Direction':'cut','Running 4':'run4','Running 3':'run3','Running To Turn':'turn180','Running 2':'run2','Running Right Turn':'turnR','Running Slide':'slideR','Running 1':'run1','Running':'run0'};
function inPlace(cl,keepMove){for(const t of cl.tracks){if(t.name.endsWith('Hips.position')){const v=t.values,x0=v[0],z0=v[2];for(let i=0;i<v.length;i+=3){v[i]=x0;v[i+2]=z0}}}
 cl.tracks=cl.tracks.filter(t=>!t.name.endsWith('.scale')&&(!t.name.endsWith('.position')||t.name.endsWith('Hips.position')));return cl}
(async()=>{
 const B=await new Promise((r,j)=>new T.GLTFLoader().parse(ab('/tmp/ch38/ch38_raw.glb'),'',r,j));const base=B.scene;
 const hb=base.getObjectByName('mixamorigHips');const yh0=hb.position.y;console.log('base hips',yh0.toFixed(2));
 const restB={};base.traverse(o=>{if(o.isBone)restB[o.name]=o.quaternion.clone()});
 const clips=[],info={};
 for(const z of['Archive.zip','Archive 2.zip','Archive 3.zip']){const list=cp.execSync(`unzip -Z1 "/mnt/project-files/${z}"`).toString().split('\n').filter(f=>f.endsWith('.fbx')&&!f.includes('MACOSX'));
  for(const f of list){cp.execSync(`rm -rf /tmp/anims/x && mkdir -p /tmp/anims/x && unzip -q -o "/mnt/project-files/${z}" "${f}" -d /tmp/anims/x`);
   const o=L.parse(ab('/tmp/anims/x/'+f),'');const c=o.animations.find(a=>a.tracks.length)||o.animations[0];const nm=SEL[f.replace(/\.fbx$/,'')];
   for(const t of c.tracks)t.name=t.name.replace(/^mixamorig\d*/,'mixamorig');
   let fh=0,dq=0,n=0;o.traverse(b=>{if(b.isBone){b.name=b.name.replace(/^mixamorig\d*/,'mixamorig');if(b.name==='mixamorigHips'&&!fh)fh=b.position.y;if(restB[b.name]){dq+=b.quaternion.angleTo(restB[b.name]);n++}}});
   const hp=c.tracks.find(t=>t.name.endsWith('Hips.position'));const v=hp.values,dx=v[v.length-3]-v[0],dz=v[v.length-1]-v[2];
   const k=1;
   c.name=nm;info[nm]={dur:+c.duration.toFixed(2),dx:+(dx/100).toFixed(2),dz:+(dz/100).toFixed(2)};
   for(const t of c.tracks)if(/Hand(Thumb|Index|Middle|Ring|Pinky)|_End/.test(t.name))t.name='';c.tracks=c.tracks.filter(t=>t.name);
   if(STRIP[nm]){const qt=c.tracks.find(t=>t.name==='mixamorigHips.quaternion'),hv=qt.values,q=new T.Quaternion(),f=new T.Vector3(),qy=new T.Quaternion(),Y=new T.Vector3(0,1,0);f.set(0,0,1).applyQuaternion(hb.quaternion);const th0=Math.atan2(f.x,f.z);
     for(let i=0;i<hv.length;i+=4){q.fromArray(hv,i);f.set(0,0,1).applyQuaternion(q);const th=Math.atan2(f.x,f.z);qy.setFromAxisAngle(Y,-(th-th0));q.premultiply(qy).toArray(hv,i)}}
   console.log(nm,c.duration.toFixed(2),'hips',fh.toFixed(1),'move',dx.toFixed(0),dz.toFixed(0),'tracks',c.tracks.length);
   clips.push(inPlace(c))}}
 fs.writeFileSync('/tmp/an2/info.json',JSON.stringify(info));
 // squelette seul
 const sk=new T.Object3D();sk.name='Ch38';const map={};
 base.traverse(o=>{if(o.isBone){const n=new T.Object3D();n.name=o.name;n.position.copy(o.position);n.quaternion.copy(o.quaternion);n.scale.copy(o.scale);map[o.name]=n;(map[o.parent.name]||sk).add(n)}});
 for(const c of clips)c.tracks=c.tracks.filter(t=>map[T.PropertyBinding.parseTrackName(t.name).nodeName]);
 new T.GLTFExporter().parse(sk,res=>{fs.writeFileSync('/tmp/an2/anim2_raw.glb',Buffer.from(res));console.log('written',res.byteLength)},{binary:true,animations:clips,onlyVisible:false});
})().catch(e=>console.log('EXC',e.stack));
