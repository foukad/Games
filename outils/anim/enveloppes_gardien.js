/* À exécuter dans la page du jeu (Ch38 chargé, window.THREE) : relève la position des os des clips de plongeon et renvoie le texte
   de js/data/plongeons.js. Repère du gardien, en cm : avant, côté (y+ quand il regarde x+), hauteur. Joueur de 1,80 m, clip sur place. */
module.exports=`(async()=>{const{HM}=await import('/js/animation/mixer.js'),T=THREE,root=T.SkeletonUtils.clone(HM.tpl),B={},V=new T.Vector3(),R={};
root.scale.setScalar(1.8/HM.H);root.rotation.y=Math.PI/2;root.traverse(o=>{if(/^mixamorig/.test(o.name))B[o.name.replace(/^mixamorig\\d*:?/,'')]=o});const mx=new T.AnimationMixer(root);
for(const n of['diveL','diveR','gkDiveJ']){const a=mx.clipAction(HM.clips[n]);a.reset().play();R[n]=[];for(let i=0;i<=36;i++){a.time=.4+i*.05;mx.update(0);root.updateMatrixWorld(true);
 R[n].push(['LeftHand','RightHand','Head','LeftArm','RightArm','Hips','LeftFoot','RightFoot'].flatMap(b=>{B[b].getWorldPosition(V);return[V.x,V.z,V.y].map(x=>Math.round(x*100))}))}a.stop()}
return Object.entries(R).map(([n,L])=>'  '+n+':['+L.map(r=>'['+r.join()+']').join(',\\n    ')+']').join(',\\n')})()`;
