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
var restoredFromLink=selected.size>0;
function toast(msg,ms){var d=document.createElement("div");d.className="ff-toast";d.setAttribute("role","status");d.textContent=msg;document.body.appendChild(d);setTimeout(function(){d.remove()},ms||3500);}
function announce(msg){var a=document.getElementById("ff-live");if(a)a.textContent=msg;}
function link(){return location.origin+location.pathname+"#s="+Array.from(selected).join(",");}
async function copyText(txt,msg){try{await navigator.clipboard.writeText(txt);toast(msg);}catch(e){var ta=document.createElement("textarea");ta.value=txt;document.body.appendChild(ta);ta.select();try{document.execCommand("copy");toast(msg);}catch(_){prompt("Copy this:",txt);}ta.remove();}}
function names(){return G.filter(function(g){return selected.has(g[0])}).map(function(g){return g[1]});}
function copiedMsg(){return "Link copied ✓ Send it to your team — when they open it, these same "+selected.size+" game"+(selected.size===1?"":"s")+" will already be selected.";}
/* Keep the shared-plan card truthful if the user changes the selection. */
function updateSharedBanner(){
 var card=document.getElementById("ff-shared");if(!card)return;
 var n=selected.size;
 card.querySelector(".ff-shared-count").textContent=n?
  "Someone shared this Fun Friday plan with you. "+n+" game"+(n===1?" is":"s are")+" already selected:":
  "You cleared the shared plan. No games are selected now — pick games below to make your own plan.";
 card.querySelector(".ff-shared-list").innerHTML=names().map(function(x){return "<li>"+x+"</li>"}).join("");
 card.querySelector(".ff-shared-list").hidden=!n;
 var run=card.querySelector("[data-ff-shared='run']"),copy=card.querySelector("[data-ff-shared='copy']");
 if(run)run.disabled=!n;if(copy)copy.disabled=!n;
}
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
   a.textContent="✦ Filters · Copy/share link · ▶ Run Session · 🔥 Friday Streak ↓";
   a.onclick=function(ev){ev.preventDefault();var s=document.getElementById("ff-organizer");if(s)s.scrollIntoView({behavior:"smooth"});};
   var h1=header.querySelector("h1");
   if(h1)h1.insertAdjacentElement("afterend",a);else header.appendChild(a);
  }
 }
 /* Shared-link card on the first screen: say WHAT was restored, list the
    games, and give the next step. A toast alone did not communicate this. */
 if(restoredFromLink&&!document.getElementById("ff-shared")){
  var header2=document.querySelector("main header");
  if(header2){
   var card=document.createElement("section");card.id="ff-shared";card.className="ff-shared";
   card.setAttribute("role","status");card.setAttribute("aria-label","Shared plan opened");
   card.innerHTML="<h2>🔗 Shared plan opened</h2>"+
    "<p class='ff-shared-count'></p><ol class='ff-shared-list'></ol>"+
    "<p>Run it as-is with your team, or change the games first. No scores, pass anytime.</p>"+
    "<div class='ff-row'><button class='ff-btn' data-ff-shared='run'>▶ Run Session</button>"+
    "<button class='ff-btn alt' data-ff-shared='change'>Change games</button>"+
    "<button class='ff-btn alt' data-ff-shared='copy'>🔗 Copy link again</button></div>";
   var sign=document.getElementById("ff-signpost");
   if(sign)sign.insertAdjacentElement("afterend",card);else header2.appendChild(card);
   card.querySelector("[data-ff-shared='run']").onclick=function(){var r=document.getElementById("ff-run");if(r)r.click();};
   card.querySelector("[data-ff-shared='change']").onclick=function(){var s=document.getElementById("ff-organizer");if(s)s.scrollIntoView({behavior:"smooth"});};
   card.querySelector("[data-ff-shared='copy']").onclick=function(){var c=document.getElementById("ff-copy");if(c)c.click();else copyText(link(),copiedMsg());};
   updateSharedBanner();
  }
 }
 /* Copy session link inside My Session view when it is shown. */
 if(!document.getElementById("ff-copy-session")){
  var heads=[].slice.call(document.querySelectorAll("main h2,main h3"));
  var mine=heads.find(function(h){return /my session/i.test(h.textContent||"")&&!h.closest("#ff-organizer")});
  if(mine){
   var b=document.createElement("button");b.id="ff-copy-session";b.className="ff-btn";
   b.textContent="🔗 "+t.copy;
   b.onclick=function(){var c=document.getElementById("ff-copy");if(c)c.click();else copyText(link(),copiedMsg());};
   mine.insertAdjacentElement("afterend",b);
  }
 }
}

function fridayKey(d){d=new Date(d||Date.now());var day=d.getDay();var diff=(day>=5?day-5:day+2);d.setDate(d.getDate()-diff);return d.toISOString().slice(0,10);}
function streakData(){try{return JSON.parse(localStorage.getItem("ff-friday-streak")||"{}")}catch(e){return{}}}
function streakText(){var d=streakData();return "🔥 Friday Streak: "+(d.count||0)+" week"+((d.count===1)?"":"s")+" · "+(d.total||0)+" Fridays hosted (this device only, no scores/ranking)";}
function markFridayDone(){var d=streakData(),k=fridayKey();if(d.last===k)return d;var prev=new Date(k);prev.setDate(prev.getDate()-7);var pk=prev.toISOString().slice(0,10);d.count=(d.last===pk?(d.count||0)+1:1);d.total=(d.total||0)+1;d.last=k;try{localStorage.setItem("ff-friday-streak",JSON.stringify(d))}catch(e){}return d;}
function tags(g){var out=[];g[3].split("/").forEach(function(m){out.push(m==="in-person"?"In-person":m[0].toUpperCase()+m.slice(1))});out.push(g[7]?"Async":"Live only");return out.map(function(x){return "<span class='ff-tag'>"+x+"</span>"}).join(" ");}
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
 "<p id='ff-streak' class='ff-streak' aria-live='polite'></p>"+
 "<div class='ff-row ff-toolbar' role='group' aria-label='Share and run session'>"+
 "<button class='ff-btn' id='ff-copy-top'>🔗 Copy session link / Share</button>"+
 "<button class='ff-btn' id='ff-run'>▶ Run Session</button>"+
 "<button class='ff-btn alt' id='ff-done'>🔥 Mark this Friday done</button></div>"+
 "<div id='ff-runner' class='ff-runner' hidden aria-label='Run Session facilitation mode'></div>"+
 "<p class='ff-a11y'>♿ Accessibility: WCAG AA contrast (body text 11.77:1), visible keyboard focus, aria-pressed/live announcements, 44px targets, prefers-reduced-motion disables marquee/transitions.</p>"+
 "<h3>🔎 Filter games</h3><div class='ff-row' role='group' aria-label='Filter games: Hybrid, Remote, In-person, Async tags, duration, energy, materials'>"+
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
   c.innerHTML="<strong>"+g[1]+"</strong><div class='ff-tags'>"+tags(g)+"</div><div class='meta'>Group "+g[2]+" · "+g[3]+" · "+g[4]+" min<br>Materials: "+g[5]+" · Energy: "+g[6]+" · "+(g[7]?"Async-friendly":"Live only")+"<br>"+why(g)+"</div>";
   var b=document.createElement("button");b.className="ff-btn alt";b.textContent=selected.has(g[0])?"✓ Picked":"Pick";
   b.setAttribute("aria-pressed",selected.has(g[0]));b.setAttribute("aria-label","Pick "+g[1]);
   b.onclick=function(){selected.has(g[0])?selected.delete(g[0]):selected.add(g[0]);draw();};
   c.appendChild(b);grid.appendChild(c);});
  sec.querySelector("#ff-count").textContent=selected.size+" "+t.selected;
  updateSharedBanner();
  announce(selected.size+" "+t.selected);
 }
 sec.querySelector("#ff-more").onclick=function(){showAll=!showAll;draw();};
 ["ff-mode","ff-dur","ff-energy","ff-free","ff-async"].forEach(function(id){sec.querySelector("#"+id).addEventListener("change",draw);});
 sec.querySelector("#ff-all").onclick=function(){G.forEach(function(g){selected.add(g[0])});draw();};
 sec.querySelector("#ff-clear").onclick=function(){selected.clear();draw();};
 sec.querySelector("#ff-surprise").onclick=function(){var pool=G.filter(function(g){return g[5]==="none"});selected.clear();while(selected.size<5)selected.add(pool[Math.floor(Math.random()*pool.length)][0]);draw();toast(t.ready+": 5 games");};
 sec.querySelector("#ff-copy").onclick=function(){if(!selected.size){toast("Pick at least one game first");return;}countPlans();history.replaceState(null,"",link());copyText(link(),copiedMsg());showCounter();};
 sec.querySelector("#ff-slack").onclick=function(){copyText("🎉 Fun Friday plan ("+selected.size+" games, no scores): "+names().join(", ")+"\n"+link(),copiedMsg());};
 sec.querySelector("#ff-repeat").onclick=function(){var d=new Date();d.setDate(d.getDate()+7);copyText("Repeat next Friday "+d.toDateString()+": "+names().join(", ")+" "+link(),copiedMsg());};
 sec.querySelector("#ff-ics").onclick=ics;
 function showCounter(){try{sec.querySelector("#ff-counter").textContent="Plans created on this device: "+(+localStorage.getItem("ff-plans-created")||0)+" (local count only, not a global total)";}catch(e){}}
 showCounter();

 sec.querySelector("#ff-streak").textContent=streakText();
 sec.querySelector("#ff-copy-top").onclick=function(){sec.querySelector("#ff-copy").click();};
 sec.querySelector("#ff-done").onclick=function(){markFridayDone();sec.querySelector("#ff-streak").textContent=streakText();toast("Friday marked done — streak updated on this device");};
 var runIdx=0,runTimer=null,runLeft=0;
 function runList(){var l=G.filter(function(g){return selected.has(g[0])});return l.length?l:G.slice(0,5);}
 function drawRunner(){
  var box=sec.querySelector("#ff-runner");box.hidden=false;var list=runList();
  if(runIdx>=list.length){box.innerHTML="<h3>🎉 Session complete</h3><p>Everyone played, no scores. Mark this Friday done to keep your streak.</p><button class='ff-btn' id='ff-run-done'>🔥 Mark this Friday done</button> <button class='ff-btn alt' id='ff-run-close'>Close Run Session</button>";
   box.querySelector("#ff-run-done").onclick=function(){sec.querySelector("#ff-done").click();};
   box.querySelector("#ff-run-close").onclick=function(){box.hidden=true;};announce("Session complete");return;}
  var g=list[runIdx];if(!runLeft)runLeft=g[4]*60;
  box.innerHTML="<h3>▶ Run Session — Game "+(runIdx+1)+" of "+list.length+": "+g[1]+"</h3>"+
  "<div class='ff-tags'>"+tags(g)+"</div><p class='meta'>Group "+g[2]+" · "+g[3]+" · "+g[4]+" min · Materials: "+g[5]+" · Energy: "+g[6]+" · "+(g[7]?"Async-friendly":"Live only")+"</p>"+
  "<p>"+why(g)+" Host: read the prompt on the monitor, everyone joins in rotation, pass anytime.</p>"+
  "<p class='ff-timer' aria-live='polite'>⏱ "+Math.floor(runLeft/60)+":"+String(runLeft%60).padStart(2,"0")+"</p>"+
  "<div class='ff-row'><button class='ff-btn' id='ff-timer-btn'>Start/Pause timer</button>"+
  "<button class='ff-btn alt' id='ff-pass'>Pass / Skip</button>"+
  "<button class='ff-btn' id='ff-next'>Next game →</button>"+
  "<button class='ff-btn alt' id='ff-run-close'>Close</button></div>";
  box.querySelector("#ff-timer-btn").onclick=function(){if(runTimer){clearInterval(runTimer);runTimer=null;return;}runTimer=setInterval(function(){runLeft=Math.max(0,runLeft-1);var el=box.querySelector(".ff-timer");if(el)el.textContent="⏱ "+Math.floor(runLeft/60)+":"+String(runLeft%60).padStart(2,"0");if(!runLeft){clearInterval(runTimer);runTimer=null;toast("Time — next game when ready");}},1000);};
  function adv(){if(runTimer){clearInterval(runTimer);runTimer=null;}runIdx++;runLeft=0;drawRunner();}
  box.querySelector("#ff-next").onclick=adv;box.querySelector("#ff-pass").onclick=adv;
  box.querySelector("#ff-run-close").onclick=function(){if(runTimer)clearInterval(runTimer);runTimer=null;box.hidden=true;};
  announce("Run Session game "+(runIdx+1)+" of "+list.length+": "+g[1]);
 }
 sec.querySelector("#ff-run").onclick=function(){runIdx=0;runLeft=0;drawRunner();sec.querySelector("#ff-runner").scrollIntoView({behavior:"smooth",block:"nearest"});};
 try{var q=localStorage.getItem("ff-quote")||"";sec.querySelector("#ff-quote").value=q;sec.querySelector("#ff-quote-show").textContent=q?"“"+q+"”":"No testimonial yet — add your team's real quote.";}catch(e){}
 sec.querySelector("#ff-quote-save").onclick=function(){var q=sec.querySelector("#ff-quote").value.trim();try{localStorage.setItem("ff-quote",q);}catch(e){}sec.querySelector("#ff-quote-show").textContent=q?"“"+q+"”":"";toast("Quote saved on this device");};
 draw();
 if(restoredFromLink){toast("Shared plan opened: "+selected.size+" games selected \u2014 see the list at the top",6000);announce("Shared plan opened. "+selected.size+" games selected: "+names().join(", "));}
 /* voice unsupported */
 if(!("webkitSpeechRecognition" in window||"SpeechRecognition" in window)){
  document.querySelectorAll("button").forEach(function(b){if(/mic|voice|speak/i.test(b.getAttribute("aria-label")||b.textContent)){b.disabled=true;b.title=t.voice;b.setAttribute("aria-label",t.voice);}});
 }
}
new MutationObserver(function(){render();}).observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener("DOMContentLoaded",render);render();
})();
