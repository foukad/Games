/* Utilitaires purs : sélecteur DOM, maths, petits dessins SVG (drapeaux). */
const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>v<a?a:v>b?b:v, rnd=Math.random, dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let uid=0;
const V=(...c)=>c.map((x,i)=>`<rect x="${i*3/c.length}" width="${3/c.length+.02}" height="2" fill="${x}"/>`).join('');
const Hz=(...c)=>c.map((x,i)=>`<rect y="${i*2/c.length}" width="3" height="${2/c.length+.02}" fill="${x}"/>`).join('');
const R=(x,y,w,h,f)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
const C=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const star=(x,y,r,f,sw)=>{const p=[];for(let i=0;i<5;i++){const a=-Math.PI/2+i*4*Math.PI/5;p.push((x+r*Math.cos(a)).toFixed(3)+','+(y+r*Math.sin(a)).toFixed(3))}return sw?`<polygon points="${p.join(' ')}" fill="none" stroke="${f}" stroke-width="${sw}" stroke-linejoin="round"/>`:`<polygon points="${p.join(' ')}" fill="${f}"/>`};
const cres=(x,y,r,dx,r2,f)=>{const id='cm'+(++uid);return `<mask id="${id}"><rect width="3" height="2" fill="#fff"/>${C(x+dx,y,r2,'#000')}</mask><circle cx="${x}" cy="${y}" r="${r}" fill="${f}" mask="url(#${id})"/>`};

export { $, clamp, rnd, dist, uid, V, Hz, R, C, star, cres };
