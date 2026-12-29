/* Interpolation des rotations (THREE.Quaternion.slerpFlat) : environ 7 700 appels par image pour 22 joueurs et les arbitres, plus de 40 % du
   JavaScript d'une image hors WebGL. Entre deux poses proches (moins de 18°, soit 94 % des appels), arc tangente et sinus sont remplacés
   par une série (D. Eberly, « A Fast and Accurate Algorithm for Computing SLERP ») dont l'écart reste sous 2e-8, donc sous la précision
   des Float32Array des poses : mêmes images, mêmes clips, même calage pied-ballon. Au-delà de 18°, calcul d'origine de Three.js. */
const U=[1/3,1/10,1/21,1/36,1/55],V=[1/3,2/5,3/7,4/9,5/11],[U0,U1,U2,U3,U4]=U,[V0,V1,V2,V3,V4]=V;
export function slerpRapide(orig){return function(d,i,A,a,B,b,t){
  const x0=A[a],y0=A[a+1],z0=A[a+2],w0=A[a+3],x1=B[b],y1=B[b+1],z1=B[b+2],w1=B[b+3];let c=x0*x1+y0*y1+z0*z1+w0*w1,g=1;if(c<0){c=-c;g=-1}
  const x=c-1;if(!(x>-.05&&x<1e-4)||t<=0||t>=1)return orig(d,i,A,a,B,b,t);
  const s=1-t,p=s*s,q=t*t,
    k=s*(1+(U0*p-V0)*x*(1+(U1*p-V1)*x*(1+(U2*p-V2)*x*(1+(U3*p-V3)*x*(1+(U4*p-V4)*x))))),
    m=g*t*(1+(U0*q-V0)*x*(1+(U1*q-V1)*x*(1+(U2*q-V2)*x*(1+(U3*q-V3)*x*(1+(U4*q-V4)*x)))));
  d[i]=x0*k+x1*m;d[i+1]=y0*k+y1*m;d[i+2]=z0*k+z1*m;d[i+3]=w0*k+w1*m}}
if(typeof window!=='undefined'&&window.THREE)window.THREE.Quaternion.slerpFlat=slerpRapide(window.THREE.Quaternion.slerpFlat);
