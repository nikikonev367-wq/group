/* статичні сторінки словника: зібрано tools/build-dictionary.mjs */
(function(){
  var ev=function(n){try{window.clarity&&window.clarity("event",n)}catch(e){}};
  var id=document.body.getAttribute("data-term");
  if(id){ev("term_page");try{var v=JSON.parse(localStorage.getItem("mb_seen")||"[]");if(Array.isArray(v)&&v.indexOf(id)<0){v.push(id);localStorage.setItem("mb_seen",JSON.stringify(v))}}catch(e){}}
  document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("[data-ev]");if(a)ev(a.getAttribute("data-ev"))});
  var box=document.querySelector(".selfq");if(!box)return;
  var opts=box.querySelectorAll(".opt"),why=box.querySelector(".why"),verdict=why.querySelector(".v");
  opts.forEach(function(b){b.addEventListener("click",function(){
    var ok=b.hasAttribute("data-ok");
    opts.forEach(function(o){o.disabled=true;if(o.hasAttribute("data-ok"))o.classList.add("ok")});
    if(!ok)b.classList.add("no");
    verdict.textContent=ok?"Правильно.":"Правильна відповідь позначена зеленим.";verdict.className="v "+(ok?"ok":"no");
    why.hidden=false;ev("term_q_answer");why.scrollIntoView({block:"nearest",behavior:"smooth"});
  })});
})();
