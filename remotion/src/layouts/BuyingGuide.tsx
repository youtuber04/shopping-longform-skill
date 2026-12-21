import React from "react";
import {AbsoluteFill,Img,staticFile,useCurrentFrame,useVideoConfig,interpolate} from "remotion";
import {font,C} from "../theme";
import {Scene} from "../types";
import {Hi} from "../parts";

const ease=(f:number,a:number,d=12)=>1-Math.pow(1-Math.max(0,Math.min(1,(f-a)/d)),3);
const paper="radial-gradient(ellipse at 48% 40%,#fff 18%,#f1f5fb 72%,#d9e3ef)";
const night="radial-gradient(ellipse at 60% 38%,#203450,#080f1e 72%)";
const cobalt="radial-gradient(ellipse at 60% 38%,#268aff,#034ec6 80%)";
const Product=({src,size}:{src:string;size:number})=><div style={{position:"relative",width:size,height:size,display:"flex",justifyContent:"center",alignItems:"center"}}>
<div style={{position:"absolute",bottom:-8,height:size*.14,width:"87%",borderRadius:"50%",background:"radial-gradient(ellipse,#0c1c3944,transparent 68%)"}}/>
<Img src={staticFile(src)} style={{width:size,height:size,objectFit:"contain",mixBlendMode:"multiply"}}/></div>;

export const BuyingGuide:React.FC<{s:Scene}>=({s})=>{
 const f=useCurrentFrame(),{durationInFrames:d}=useVideoConfig();
 const items=s.items||[],images=s.images||[];
 const reveal=(n:number)=>({opacity:ease(f,n)});
 const hero=s.layout==="spotlight",matrix=s.layout==="lineup",chart=s.layout==="meter";
 const dark=s.bg==="black"||s.bg==="blue";
 const ink=dark?"white":"#101e35";
 const blue=dark?"#ffdf54":C.blue;
 return <AbsoluteFill style={{background:s.bg==="blue"?cobalt:dark?night:paper,fontFamily:font,color:ink,letterSpacing:-1.5}}>
 {hero&&s.media?<><div style={{position:"absolute",inset:"110px 0 0",background:"linear-gradient(0deg,#dde4f0,transparent 55%)"}}/>
 <div style={{position:"absolute",left:92,top:175,width:770,height:680,display:"grid",placeItems:"center"}}>
 <svg width="800" height="230" viewBox="0 0 800 230" style={{position:"absolute",bottom:-6}}>
 {[0,1,2].map(i=><ellipse key={i} cx="400" cy="115" rx={380-i*44} ry={91-i*14} stroke={i===1?"#3073ed":"#fff"} strokeWidth={i===1?4:9} fill="none" strokeDasharray="2000" strokeDashoffset={2000*(1-ease(f,4*i,40))} opacity={.8-i*.14}/>)}</svg>
 <div style={{...reveal(2),position:"absolute",bottom:94}}><Product src={s.media} size={554}/></div></div>
 <div style={{position:"absolute",top:196,left:970,width:870}}>
 <div style={{fontSize:34,color:"#506582",letterSpacing:1}}>{s.kicker}</div>
 <div style={{fontSize:67,lineHeight:1.16,marginTop:20,wordBreak:"keep-all"}}>{s.title}</div>
 <div style={{fontSize:102,color:C.blue,marginTop:22,...reveal(8)}}>{s.price}</div>
 <div style={{height:2,background:"#bac9de",margin:"26px 0 15px",width:735}}/>
 {items.slice(0,3).map((v,i)=><div key={i} style={{display:"flex",alignItems:"center",gap:24,height:80,fontSize:40,...reveal(16+i*11)}}><span style={{fontSize:32,color:C.blue}}>✓</span>{v.text}</div>)}</div></>:null}
 {matrix?<><div style={{textAlign:"center",marginTop:134,fontSize:72}}><Hi text={s.title} color={ink} hi={blue}/></div>
 <div style={{position:"absolute",left:80,right:80,top:307,display:"flex",gap:16,justifyContent:"center"}}>
 {items.map((it,i)=>{const active=s.active===undefined||i===s.active;
 return <div key={i} style={{width:272,textAlign:"center",opacity:s.active===undefined?ease(f,4+i*6):1}}>
 <div style={{borderRadius:"148px 148px 34px 34px",border:"5px solid "+(active?C.blue:"#e2e8f1"),height:516,background:"white",color:C.ink,boxShadow:active?"0 12px 36px #1855b322":"none",overflow:"hidden"}}>
 <div style={{margin:"26px auto 0",width:58,height:58,borderRadius:60,lineHeight:"58px",fontSize:31,color:"white",background:active?C.blue:"#8695a9"}}>{i+1}</div>
 <div style={{display:"grid",placeItems:"center"}}>{images[i]?<Product src={images[i]} size={207}/>:null}</div>
 <div style={{fontSize:32,lineHeight:1.23,whiteSpace:"pre-line",marginTop:12}}>{it.text}</div>
 <div style={{fontSize:29,color:"#58687d",marginTop:13}}>{it.sub}</div>
 <div style={{marginTop:15,color:active?C.blue:C.ink,fontSize:38}}>{it.price}</div></div></div>})}</div></>:null}
 {chart?<><div style={{position:"absolute",top:180,left:178,right:178,fontSize:72,textAlign:"center"}}><Hi text={s.title} color={ink} hi={blue}/></div>
 <div style={{position:"absolute",left:244,top:365,right:244}}>{items.map((v,i)=>{
 const fraction=Number(v.tag||1);const p=ease(f,9+i*15,Math.min(31,d*.23));
 return <div key={i} style={{display:"flex",alignItems:"center",height:194,gap:36,...reveal(5+i*10)}}>
 <div style={{width:350,fontSize:43}}>{v.text}</div>
 <div style={{flex:1,height:84,borderRadius:16,overflow:"hidden",background:"#8192aa30"}}><div style={{width:(fraction*p*100)+"%",height:84,background:i?"linear-gradient(90deg,#397aff,#7fd4ff)":"linear-gradient(90deg,#ffa332,#ffe266)"}}/></div>
 <div style={{width:320,textAlign:"right",fontSize:63,fontVariantNumeric:"tabular-nums"}}>{v.sub}</div></div>})}</div>
 <div style={{position:"absolute",bottom:245,width:"100%",textAlign:"center",color:dark?"#b6c8e1":"#485b77",fontSize:32}}>{s.kicker}</div></>:null}
 {s.layout==="switches"?<><div style={{position:"absolute",top:190,left:228,width:635,fontSize:80,lineHeight:1.25,whiteSpace:"pre-line"}}><Hi text={s.title} color={ink} hi={blue}/><div style={{fontSize:36,letterSpacing:0,marginTop:48,color:dark?"#bbdcff":"#607894"}}>{s.kicker}</div></div>
 <div style={{position:"absolute",left:922,top:186,width:760}}>
 {items.map((v,i)=>{const p=ease(f,8+i*Math.min(30,d/5),12);return <div key={i} style={{height:184,display:"flex",alignItems:"center",justifyContent:"space-between",borderBottom:"2px solid #8a9fb644",...reveal(i*5)}}>
 <div style={{fontSize:51}}>{v.text}<div style={{fontSize:30,marginTop:8,color:dark?"#bbd8ff":"#677c95"}}>{v.sub}</div></div>
 <div style={{width:142,height:76,borderRadius:60,background:p>.5?"#267cff":"#98a7bc",position:"relative"}}><div style={{width:60,height:60,borderRadius:"50%",position:"absolute",left:8+p*66,top:8,background:"white",boxShadow:"0 3px 10px #193f8244"}}/></div>
 </div>})}</div></>:null}
 </AbsoluteFill>
};
