/* Fun Friday organizer layer: metadata, filters, share. No PII, no scores. */
(function(){
"use strict";
var I18N={en:{copy:"Copy session link",copied:"Session link copied",ready:"Session ready",selectAll:"Select all",clear:"Clear selection",selected:"selected",surprise:"Surprise me",slack:"Copy for Slack/Teams",repeat:"Repeat next Friday",reminder:"Friday reminder (.ics)",voice:"Voice input is not supported in this browser. Use Chrome/Edge or type your prompt."}};
var t=I18N.en;
/* id,title,group,mode(remote/hybrid/in-person),mins,materials,energy,async */
var G=[
["bug-or-feature","Bug or Feature","6-20","remote/hybrid/in-person",10,"none","calm",1],
["most-likely-to","Most Likely To","6-20","remote/hybrid/in-person",10,"none","lively",1],
["reverse-acting","Reverse Acting","8-20","hybrid/in-person",15,"none","lively",0],
["dev-meme-recreation","Dev Meme Recreation","6-20","remote/hybrid/in-person",15,"phone","lively",1],
["memorize-and-copy","Memorize & Copy","6-20","hybrid/in-person",10,"none","calm",0],
["whisper-telephone","Whisper Telephone","10-20","in-person",10,"none","lively",0],
["drawing-telephone","Drawing Telephone Chain","8-20","remote/hybrid/in-person",15,"paper+pen","calm",1],
["guess-by-voice","Guess by Voice","6-20","remote/hybrid/in-person",10,"none","calm",0],
["headphone-lip-reading","Headphone Lip Reading","6-20","hybrid/in-person",10,"headphones","lively",0],
["cup-pyramid","Cup Pyramid","6-16","in-person",10,"cups","lively",0],
["paper-ball-toss","Paper Ball Toss","6-20","in-person",10,"paper","lively",0],
["this-or-that","This or That","4-30","remote/hybrid/in-person",5,"none","calm",1],
["emoji-movie-guess","Emoji Movie Guess","4-30","remote/hybrid/in-person",10,"none","calm",1],
["story-chain","Story Chain","5-20","remote/hybrid/in-person",10,"none","calm",1],
["yes-no-forbidden","Yes/No Forbidden","6-20","remote/hybrid/in-person",10,"none","lively",0],
["face-telephone","Face Telephone","8-20","hybrid/in-person",10,"none","lively",0],
["hum-and-guess","Hum and Guess","6-20","remote/hybrid/in-person",10,"none","lively",1],
["sound-dubbing","Sound Dubbing","6-16","hybrid/in-person",15,"phone","lively",1],
["sell-useless-item","Sell a Useless Item","6-16","remote/hybrid/in-person",15,"none","lively",1],
["caption-battle","Caption Battle","4-30","remote/hybrid/in-person",10,"none","calm",1],
["balloon-keep-up","Balloon Keep-Up","6-20","in-person",5,"balloon","lively",0],
["paper-tower","Paper Tower","6-16","in-person",15,"paper","calm",0],
["back-drawing","Back Drawing","8-20","in-person",10,"paper+pen","calm",0],
["draw-wrong-hand","Draw Wrong Hand","4-30","remote/hybrid/in-person",10,"paper+pen","calm",1],
["finish-dialogue","Finish the Dialogue","6-20","remote/hybrid/in-person",10,"none","lively",1],
["ai-vs-developer","AI vs Developer","4-30","remote/hybrid/in-person",10,"none","calm",1],
["estimate-game","Estimate Game","4-30","remote/hybrid/in-person",10,"none","calm",1],
["emoji-commit","Emoji Commit","4-30","remote/hybrid/in-person",10,"none","calm",1],
["freeze-frame","Freeze Frame","6-20","hybrid/in-person",10,"none","lively",0],
["string-cup-stack","String Cup Stack","6-16","in-person",10,"cups+string","lively",0],
["appreciation-notes","Appreciation Notes","4-30","remote/hybrid/in-person",10,"paper+pen","calm",1],
["guess-the-desk","Guess the Desk","6-20","remote/hybrid",10,"phone","calm",1]];
var selected=new Set();
try{var h=location.hash.match(/s=([a-z0-9,-]+)/);if(h)h[1].split(",").forEach(function(id){if(G.some(function(g){return g[0]===id}))selected.add(id)});}catch(e){}
function toast(msg){var d=document.createElement("div");d.className="ff-toast";d.setAttribute("role","status");d.textContent=msg;document.body.appendChild(d);setTimeout(function(){d.remove()},3500);}
function announce(msg){var a=document.getElementById("ff-live");if(a)a.textContent=msg;}
function link(){return location.origin+location.pathname+"#s="+Array.from(selected).join(",");}
async function copyText(txt,msg){try{await navigator.clipboard.writeText(txt);toast(msg);}catch(e){var ta=document.createElement("textarea");ta.value=txt;document.body.appendChild(ta);ta.select();try{document.execCommand("copy");toast(msg);}catch(_){prompt("Copy this:",txt);}ta.remove();}}
function names(){return G.filter(function(g){return selected.has(g[0])}).map(function(g){return g[1]});}
function countPlans(){try{var n=+localStorage.getItem("ff-plans-created")||0;localStorage.setItem("ff-plans-created",n+1);return n+1;}catch(e){return 1;}}
function ics(){var d=new Date();d.setDate(d.getDate()+((5-d.getDay()+7)%7||7));d.setHours(16,0,0,0);var f=function(x){return x.toISOString().replace(/[-:]/g,"").split(".")[0]+"Z"};var e=new Date(d.getTime()+3600000);
var s="BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nDTSTART:"+f(d)+"\r\nDTEND:"+f(e)+"\r\nSUMMARY:Fun Friday\r\nDESCRIPTION:"+link()+"\r\nEND:VEVENT\r\nEND:VCALENDAR";
var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([s],{type:"text/calendar"}));a.download="fun-friday.ics";a.click();}
function why(g){return "Why this pick: fits "+g[2]+" people, "+g[3]+", "+g[4]+" min, "+g[6]+" energy"+(g[5]==="none"?", no materials needed":", needs "+g[5])+(g[7]?", async-friendly":"")+".";}
function place(sec){
 /* App root is position:fixed with its own scroll; anything appended to
    <body> sits underneath it, invisible. Panel must live inside <main>,
    right after the sticky nav so it is seen on the first scroll. */
 var main=document.querySelector("main");if(!main)return false;
 var nav=main.querySelector("nav");
 if(sec.parentElement===main&&(!nav||sec.previousElementSibling===nav))return true;
 if(nav&&nav.nextSibling)main.insertBefore(sec,nav.nextSibling);else main.insertBefore(sec,main.firstChild);
 return true;
}
function injectExtras(){
 /* Metadata line on the app's own game cards (matched by exact title). */
 document.querySelectorAll("main h3,main h4,main strong").forEach(function(h){
  var title=(h.textContent||"").trim();
  var g=G.find(function(x){return x[1]===title});
  if(!g||h.dataset.ffMeta)return;
  var card=h.closest("article,li,div");if(!card||card.id==="ff-organizer"||card.closest("#ff-organizer"))return;
  h.dataset.ffMeta="1";
  var m=document.createElement("p");m.className="ff-meta-line";
  m.textContent="👥 "+g[2]+" · "+g[3]+" · ⏱ "+g[4]+" min · Materials: "+g[5]+" · Energy: "+g[6]+" · "+(g[7]?"Async-friendly":"Live only");
  h.insertAdjacentElement("afterend",m);
 });
 /* First-screen signpost so the toolkit is not missed on phone. */
 if(!document.getElementById("ff-signpost")){
  var header=document.querySelector("main header");
  if(header){
   var a=document.createElement("a");a.id="ff-signpost";a.href="#ff-organizer";a.className="ff-signpost";
   a.textContent="✦ NEW: Plan Friday in under a minute — filters, This Week's Pick, copy link ↓";
   a.onclick=function(ev){ev.preventDefault();var s=document.getElementById("ff-organizer");if(s)s.scrollIntoView({behavior:"smooth"});};
   var h1=header.querySelector("h1");
   if(h1)h1.insertAdjacentElement("afterend",a);else header.appendChild(a);
  }
 }
 /* Copy session link inside My Session view when it is shown. */
 if(!document.getElementById("ff-copy-session")){
  var heads=[].slice.call(document.querySelectorAll("main h2,main h3"));
  var mine=heads.find(function(h){return /my session/i.test(h.textContent||"")&&!h.closest("#ff-organizer")});
  if(mine){
   var b=document.createElement("button");b.id="ff-copy-session";b.className="ff-btn";
   b.textContent="🔗 "+t.copy;
   b.onclick=function(){var c=document.getElementById("ff-copy");if(c)c.click();else copyText(link(),t.copied);};
   mine.insertAdjacentElement("afterend",b);
  }
 }
}
function render(){
 var existing=document.getElementById("ff-organizer");
 if(existing){place(existing);injectExtras();return;}
 if(!document.querySelector("main"))return; /* wait for app; never append to body */
 var sec=document.createElement("section");sec.id="ff-organizer";sec.className="ff-panel";sec.setAttribute("aria-label","Plan organizer");
 var week=G[new Date().getDay()*4%G.length];
 sec.innerHTML="<p class='ff-kicker'>✦ NEW · ORGANIZER TOOLKIT</p>"+
 "<h2>Plan Friday in under a minute — no tab-hopping</h2>"+
 "<p>3 clicks: filter → pick games → copy link. No scores, no ranking, pass anytime.</p>"+
 "<p class='ff-weekly'><strong>⭐ This Week's Pick:</strong> "+week[1]+" ("+week[3]+") — "+why(week)+"</p>"+
 "<p id='ff-counter'></p>"+
 "<div class='ff-row' role='group' aria-label='Filters'>"+
 "<label>Mode <select id='ff-mode'><option value=''>Any</option><option>remote</option><option>hybrid</option><option>in-person</option></select></label>"+
 "<label>Max mins <select id='ff-dur'><option value='99'>Any</option><option>5</option><option>10</option><option>15</option></select></label>"+
 "<label>Energy <select id='ff-energy'><option value=''>Any</option><option>calm</option><option>lively</option></select></label>"+
 "<label><input type='checkbox' id='ff-free'> Materials-free</label>"+
 "<label><input type='checkbox' id='ff-async'> Async-friendly</label>"+
 "<button class='ff-btn alt' id='ff-surprise'>"+t.surprise+"</button></div>"+
 "<div class='ff-row'><button class='ff-btn alt' id='ff-all'>"+t.selectAll+"</button>"+
 "<button class='ff-btn alt' id='ff-clear'>"+t.clear+"</button>"+
 "<span id='ff-count' aria-live='polite'></span></div>"+
 "<p id='ff-showing' aria-live='polite'></p>"+
 "<div class='ff-grid' id='ff-grid'></div>"+
 "<div class='ff-row'><button class='ff-btn alt' id='ff-more' aria-expanded='false'>Show all games</button></div>"+
 "<div class='ff-row'><button class='ff-btn' id='ff-copy'>"+t.copy+"</button>"+
 "<button class='ff-btn alt' id='ff-slack'>"+t.slack+"</button>"+
 "<button class='ff-btn alt' id='ff-repeat'>"+t.repeat+"</button>"+
 "<button class='ff-btn alt' id='ff-ics'>"+t.reminder+"</button></div>"+
 "<div class='ff-row'><label>Team testimonial (editable, stored only on this device) <input type='text' id='ff-quote' placeholder='Add your team quote'></label>"+
 "<button class='ff-btn alt' id='ff-quote-save'>Save quote</button></div><p id='ff-quote-show'></p>"+
 "<div id='ff-live' class='ff-sr' aria-live='polite'></div>";
 place(sec);
 var grid=sec.querySelector("#ff-grid");var showAll=false;
 function draw(){
  var mode=sec.querySelector("#ff-mode").value,dur=+sec.querySelector("#ff-dur").value,en=sec.querySelector("#ff-energy").value,
  free=sec.querySelector("#ff-free").checked,asy=sec.querySelector("#ff-async").checked;
  grid.innerHTML="";
  var pool=G.filter(function(g){return(!mode||g[3].includes(mode))&&g[4]<=dur&&(!en||g[6]===en)&&(!free||g[5]==="none")&&(!asy||g[7])});
  sec.querySelector("#ff-showing").textContent="Showing "+Math.min(showAll?pool.length:6,pool.length)+" of "+pool.length+" games with full details — group size, mode, duration, materials, energy.";
  var more=sec.querySelector("#ff-more");
  more.textContent=showAll?"Show fewer games":"Show all "+pool.length+" games";
  more.setAttribute("aria-expanded",showAll);
  (showAll?pool:pool.slice(0,6))
  .forEach(function(g){
   var c=document.createElement("div");c.className="ff-card";
   c.innerHTML="<strong>"+g[1]+"</strong><div class='meta'>Group "+g[2]+" · "+g[3]+" · "+g[4]+" min<br>Materials: "+g[5]+" · Energy: "+g[6]+" · "+(g[7]?"Async-friendly":"Live only")+"<br>"+why(g)+"</div>";
   var b=document.createElement("button");b.className="ff-btn alt";b.textContent=selected.has(g[0])?"✓ Picked":"Pick";
   b.setAttribute("aria-pressed",selected.has(g[0]));b.setAttribute("aria-label","Pick "+g[1]);
   b.onclick=function(){selected.has(g[0])?selected.delete(g[0]):selected.add(g[0]);draw();};
   c.appendChild(b);grid.appendChild(c);});
  sec.querySelector("#ff-count").textContent=selected.size+" "+t.selected;
  announce(selected.size+" "+t.selected);
 }
 sec.querySelector("#ff-more").onclick=function(){showAll=!showAll;draw();};
 ["ff-mode","ff-dur","ff-energy","ff-free","ff-async"].forEach(function(id){sec.querySelector("#"+id).addEventListener("change",draw);});
 sec.querySelector("#ff-all").onclick=function(){G.forEach(function(g){selected.add(g[0])});draw();};
 sec.querySelector("#ff-clear").onclick=function(){selected.clear();draw();};
 sec.querySelector("#ff-surprise").onclick=function(){var pool=G.filter(function(g){return g[5]==="none"});selected.clear();while(selected.size<5)selected.add(pool[Math.floor(Math.random()*pool.length)][0]);draw();toast(t.ready+": 5 games");};
 sec.querySelector("#ff-copy").onclick=function(){if(!selected.size){toast("Pick at least one game first");return;}countPlans();history.replaceState(null,"",link());copyText(link(),t.copied);toast(t.ready+": "+selected.size+" games");showCounter();};
 sec.querySelector("#ff-slack").onclick=function(){copyText("🎉 Fun Friday plan ("+selected.size+" games, no scores): "+names().join(", ")+"\n"+link(),t.copied);};
 sec.querySelector("#ff-repeat").onclick=function(){var d=new Date();d.setDate(d.getDate()+7);copyText("Repeat next Friday "+d.toDateString()+": "+names().join(", ")+" "+link(),t.copied);};
 sec.querySelector("#ff-ics").onclick=ics;
 function showCounter(){try{sec.querySelector("#ff-counter").textContent="Plans created on this device: "+(+localStorage.getItem("ff-plans-created")||0)+" (local count only, not a global total)";}catch(e){}}
 showCounter();
 try{var q=localStorage.getItem("ff-quote")||"";sec.querySelector("#ff-quote").value=q;sec.querySelector("#ff-quote-show").textContent=q?"“"+q+"”":"No testimonial yet — add your team's real quote.";}catch(e){}
 sec.querySelector("#ff-quote-save").onclick=function(){var q=sec.querySelector("#ff-quote").value.trim();try{localStorage.setItem("ff-quote",q);}catch(e){}sec.querySelector("#ff-quote-show").textContent=q?"“"+q+"”":"";toast("Quote saved on this device");};
 draw();
 if(selected.size)toast(t.ready+": "+selected.size+" games restored from link");
 /* voice unsupported */
 if(!("webkitSpeechRecognition" in window||"SpeechRecognition" in window)){
  document.querySelectorAll("button").forEach(function(b){if(/mic|voice|speak/i.test(b.getAttribute("aria-label")||b.textContent)){b.disabled=true;b.title=t.voice;b.setAttribute("aria-label",t.voice);}});
 }
}
new MutationObserver(function(){render();}).observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener("DOMContentLoaded",render);render();
})();
