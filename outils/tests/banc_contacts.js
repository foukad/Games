/* Banc des contacts d'animation (P3.2, reprend la méthode de l'audit Codex, issue 68) : ouvre le jeu dans Chrome sans fenêtre et pose
   window.X dans la page. X.tirs : 48 tirs isolés sur un gardien ; X.resF : 100 frappes isolées ; X.pas : glissement des orteils à vitesse
   imposée. pps = poses affichées par seconde (30, 60, 120), la physique reste à 120 Hz. Utilisé par test_contacts.js. */
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),{spawn}=require('child_process');
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),MIME={'.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.png':'image/png','.jpg':'image/jpeg'};
exports.ouvre=async(ROOT,{gfx='eco',w=1280,h=720}={})=>{
 const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=path.join(ROOT,u==='/'?'index.html':u);if(f.startsWith(ROOT)&&fs.existsSync(f)&&fs.statSync(f).isFile()){r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f))}else{r.writeHead(404);r.end()}});await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 const dir=fs.mkdtempSync(os.tmpdir()+'/bc-'),ch=spawn(process.env.CHROME||'google-chrome',['--headless=new','--no-sandbox','--user-data-dir='+dir,'--remote-debugging-port=0','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run','--window-size='+w+','+h,'about:blank'],{stdio:'ignore'});
 let port;for(let i=0;i<100&&!port;i++){try{port=fs.readFileSync(dir+'/DevToolsActivePort','utf8').split('\n')[0]}catch(e){await sleep(100)}}
 const tabs=await(await fetch('http://127.0.0.1:'+port+'/json')).json(),ws=new WebSocket(tabs.find(x=>x.type==='page').webSocketDebuggerUrl),W={};let id=0;ws.onmessage=m=>{const d=JSON.parse(m.data);if(W[d.id]){W[d.id](d);delete W[d.id]}};await new Promise(r=>ws.onopen=r);
 const send=(method,params={})=>new Promise(r=>{W[++id]=r;ws.send(JSON.stringify({id,method,params}))});
 const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true});if(r.error||r.result.exceptionDetails)throw Error(JSON.stringify(r.error||r.result.exceptionDetails.exception.description));return r.result.result.value};
 await send('Page.enable');await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});
 await send('Page.addScriptToEvaluateOnNewDocument',{source:`try{localStorage.setItem('fcstar27',JSON.stringify({intro:false,gfx:'${gfx}',snd:false,voice:false,vox:false,voxV:4,wx:'beau',tod:'jour',dur:5}))}catch(e){};window.__errs=[];addEventListener('error',e=>__errs.push(String(e.message)));(()=>{let a=1;window.__graine=g=>{a=g>>>0};Math.random=()=>{a=(Math.imul(1664525,a)+1013904223)>>>0;return a/4294967296}})()`});
 await send('Page.navigate',{url:'http://127.0.0.1:'+srv.address().port+'/'});
 await ev(`(async()=>{for(let i=0;i<300&&!(window.__anim&&__anim.HM.ok);i++)await new Promise(r=>setTimeout(r,100));
 const [S,L,V,B,M,K,GK,MV,IK]=await Promise.all(['core/state','core/loop','rendering/scene','physics/ball','animation/mixer','ai/tactical','ai/goalkeeper','physics/movement','animation/ik'].map(n=>import('/js/'+n+'.js')));window.J={S,L,V,B,M,K,GK,MV,IK};
 document.querySelector('#intro')?.classList.add('hidden');__graine(1);S.cfg.a=0;S.cfg.b=5;L.startGame();window.requestAnimationFrame=()=>0;await new Promise(r=>setTimeout(r,1200));
 const G=S.G;G.lu=null;document.body.classList.remove('luon');document.querySelector('#lu')?.classList.add('hidden');G.ctl=[];G.A.human=0;G.rb=null;V.R3.noGL=true;})()`);
 await ev(fs.readFileSync(__dirname+'/banc_contacts_page.js','utf8'));
 return{ev,send,fin(){ws.close();ch.kill();srv.close();srv.closeAllConnections&&srv.closeAllConnections()}}};
