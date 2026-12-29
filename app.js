const $=id=>document.getElementById(id);
const leer=k=>{try{return localStorage.getItem("jp_"+k);}catch(e){return null;}};
const guardar=(k,v)=>{try{localStorage.setItem("jp_"+k,v);return true;}catch(e){return false;}};
const ver=id=>{document.querySelectorAll("section").forEach(s=>s.hidden=s.id!==id);$("saludo").textContent="A sus órdenes, "+trato()+".";if(id==="energia")estado();$("quien").textContent=leer("nombre")||"Señor";caras();};
function trato(){const n=(leer("nombre")||"").replace(/^señor\s*/i,"").trim();return n?"Señor "+n.split(" ")[0]:"Señor";}
function estado(){$("estado").textContent="Internet: "+(navigator.onLine?"conectado":"sin conexión")+" · Idioma: Español (Nicaragua)";$("energia").append($("lista"));}
const PERMISOS=[["micro","Micrófono",async()=>{const s=await navigator.mediaDevices.getUserMedia({audio:true});s.getTracks().forEach(t=>t.stop());}],
["avisos","Notificaciones",async()=>{if(await Notification.requestPermission()!=="granted")throw 0;}],
["lugar","Ubicación",()=>new Promise((ok,no)=>navigator.geolocation.getCurrentPosition(()=>ok(),no,{timeout:15000}))]];
PERMISOS.forEach(([id,nombre,pedir])=>{const b=document.createElement("button");
 const pintar=()=>b.textContent=nombre+": "+({si:"permitido",no:"no permitido"}[leer(id)]||"tocar para permitir");
 b.onclick=async()=>{b.textContent=nombre+": esperando...";try{await pedir();guardar(id,"si");}catch(e){guardar(id,"no");}pintar();};
 pintar();$("lista").append(b);});
$("entrar").onclick=()=>{const n=$("nombre").value.trim();if(!n)return $("nombre").focus();guardar("nombre",n);guardar("idioma","es-NI");ver("permisos");};
$("listo").onclick=()=>{guardar("listo","1");ver("inicio");};
$("mini").onclick=()=>$("nota").textContent="La voz llega en otro día, Señor.";
document.querySelectorAll("nav button").forEach(b=>b.onclick=()=>ver(b.dataset.v));
document.querySelectorAll(".volver").forEach(b=>b.onclick=()=>ver("inicio"));
// Día 2
function caras(){document.querySelectorAll(".cara").forEach(c=>{const f=leer("foto");c.style.backgroundImage=f?`url(${f})`:"";c.textContent=f?"":(leer("nombre")||"S")[0].toUpperCase();});}
$("foto").onchange=e=>{const a=e.target.files[0];if(!a)return;const i=new Image();i.onload=()=>{const c=document.createElement("canvas"),l=Math.min(i.width,i.height);c.width=c.height=256;c.getContext("2d").drawImage(i,(i.width-l)/2,(i.height-l)/2,l,l,0,0,256,256);if(!guardar("foto",c.toDataURL("image/jpeg",.85)))alert("No se pudo guardar la foto, Señor.");URL.revokeObjectURL(i.src);caras();};i.src=URL.createObjectURL(a);};
$("perfil").onclick=()=>ver("ajustes");
const AJ={claro:["Modo","Oscuro","Claro","0"],letra:["Letra","Pequeña","Grande","0"],vibra:["Vibración","Apagada","Encendida","1"],sonido:["Sonido de inicio","Apagado","Encendido","1"]};
const activo=k=>(leer(k)??AJ[k][3])==="1";
function aplicar(){document.body.classList.toggle("claro",activo("claro"));document.documentElement.classList.toggle("letra",activo("letra"));
 document.querySelectorAll("[data-a]").forEach(b=>{const[t,no,si]=AJ[b.dataset.a];b.textContent=t+": "+(activo(b.dataset.a)?si:no);});}
document.querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>{guardar(b.dataset.a,activo(b.dataset.a)?"0":"1");aplicar();});
aplicar();
document.addEventListener("click",e=>{if(e.target.closest("button,label")&&activo("vibra"))navigator.vibrate?.(15);});
function sonar(){if(!activo("sonido"))return;const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=new C();
 const tocar=()=>{const o=c.createOscillator(),g=c.createGain(),t=c.currentTime;o.frequency.setValueAtTime(180,t);o.frequency.exponentialRampToValueAtTime(880,t+.8);g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+1);o.connect(g).connect(c.destination);o.start(t);o.stop(t+1);};
 if(c.state==="running")tocar();else addEventListener("pointerdown",()=>c.resume().then(tocar),{once:true});}
sonar();
const v=a=>({a:0,k:a}),m=(a,b)=>({a:1,k:[[0,a],[30,b],[60,a]].map(([t,s])=>({t,s,o:{x:[.4],y:[0]},i:{x:[.6],y:[1]}}))});
if(window.lottie)lottie.loadAnimation({container:$("latido"),renderer:"svg",loop:true,autoplay:true,animationData:{v:"5.7.0",fr:30,ip:0,op:60,w:300,h:300,layers:[{ty:4,ind:1,ip:0,op:60,st:0,ks:{o:m([15],[80]),p:v([150,150,0]),s:m([92,92,100],[100,100,100])},shapes:[{ty:"gr",it:[{ty:"el",p:v([0,0]),s:v([280,280])},{ty:"st",c:v([0,.9,1,1]),o:v(100),w:v(5)},{ty:"tr",p:v([0,0]),a:v([0,0]),s:v([100,100]),r:v(0),o:v(100)}]}]}]}});
if(window.lottie){$("anim").textContent="";lottie.loadAnimation({container:$("anim"),renderer:"svg",loop:false,autoplay:true,animationData:ENCENDIDO});}
setTimeout(()=>{$("carga").hidden=true;ver(!leer("nombre")?"bienvenida":leer("listo")?"inicio":"permisos");},2300);
if("serviceWorker"in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("service-worker.js");
