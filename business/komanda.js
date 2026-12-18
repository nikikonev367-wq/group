/* командний квіз: зібрано tools/build-dictionary.mjs */
(function(){
  var d=document,T=window.TEAM;if(!T)return;var N=T.qs.length;
  var ev=function(n){try{window.clarity&&window.clarity("event",n)}catch(e){}};
  var esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})};
  var copy=function(text,btn,label){try{navigator.clipboard.writeText(text).then(function(){btn.textContent="Скопійовано";setTimeout(function(){btn.textContent=label},1800)})}catch(e){}};
  var $=function(id){return d.getElementById(id)};
  $("tinvite").addEventListener("click",function(){copy("Пройдіть, будь ласка, "+N+" запитань (це п’ять хвилин) і надішліть мені код, який отримаєте наприкінці: "+T.url+"#play",this,"Скопіювати запрошення")});
  var form=$("tplay"),box=$("tcodebox"),msg=$("tmsg");
  form.addEventListener("submit",function(e){e.preventDefault();
    var a="",miss=0;for(var i=0;i<N;i++){var c=form.querySelector('input[name="q'+i+'"]:checked');if(c)a+=c.value;else{a+="x";miss++}}
    if(miss===N){msg.textContent="Дайте відповідь хоча б на одне запитання.";box.hidden=true;return}
    msg.textContent=miss?"Без відповіді лишилося запитань: "+miss+". Код усе одно можна надіслати.":"";
    var name=($("tname").value||"").replace(/[\r\n-]+/g," ").trim().slice(0,30);
    $("tcode").textContent=T.tag+"-"+a+(name?"-"+name:"");box.hidden=false;box.scrollIntoView({block:"nearest",behavior:"smooth"});ev("team_code");
  });
  $("tcopy").addEventListener("click",function(){copy($("tcode").textContent,this,"Скопіювати код")});
  var re=new RegExp("(MB[0-9A-F]{3})-([0-9x]{"+N+"})(?:-(.*))?$");
  function parse(text){var rows=[],bad=0,other=0;text.split(/\n+/).forEach(function(l){l=l.trim();if(!l)return;var m=l.match(re);if(!m){bad++;return}if(m[1]!==T.tag){other++;return}rows.push({a:m[2],name:(m[3]||"").trim()||"Учасник "+(rows.length+1)})});return{rows:rows,bad:bad,other:other}}
  function report(rows){
    var items=T.qs.map(function(q,i){var cnt={},who={},n=0;rows.forEach(function(r){var v=r.a.charAt(i);if(v==="x")return;n++;cnt[v]=(cnt[v]||0)+1;(who[v]=who[v]||[]).push(r.name)});
      var keys=Object.keys(cnt),right=cnt["0"]||0;return{q:q,i:i,cnt:cnt,who:who,n:n,right:right,kind:!n?"none":keys.length===1?(keys[0]==="0"?"ok":"same"):"split"}});
    var rank={same:0,split:1,ok:2,none:3};
    items.sort(function(a,b){return rank[a.kind]-rank[b.kind]||(a.n?a.right/a.n:1)-(b.n?b.right/b.n:1)||a.i-b.i});
    var talk=items.filter(function(x){return x.kind==="same"||x.kind==="split"});
    var h='<p class="lead" style="margin-top:22px">Учасників: '+rows.length+". "+(talk.length?"Запитань, які варто обговорити: "+talk.length+".":"Усі відповіли однаково й правильно.")+"</p>";
    items.forEach(function(x){
      var label=x.kind==="same"?"Усі помилилися однаково":x.kind==="split"?"Відповіді розійшлися: правильно "+x.right+" із "+x.n:x.kind==="ok"?"Усі відповіли правильно":"Ніхто не відповів";
      h+='<div class="card tr"><span class="kicker">'+label+'</span><p class="q">'+(x.i+1)+". "+esc(x.q.q)+'</p><ul class="tbars">';
      x.q.a.forEach(function(t,k){var c=x.cnt[k]||0;if(!c&&k!==0)return;h+='<li'+(k===0?' class="ok"':"")+'><i style="width:'+(x.n?Math.round(c/x.n*100):0)+'%"></i><span><b>'+c+"</b> · "+esc(t)+(k===0?" · правильна відповідь":"")+(c?'<span class="small"> '+esc(x.who[k].join(", "))+"</span>":"")+"</span></li>"});
      h+="</ul>";
      if(x.kind!=="ok"){h+='<p class="small" style="margin:0">'+esc(x.q.w)+"</p>";if(x.q.t.length)h+='<div class="links" style="margin-top:10px">'+x.q.t.map(function(t){return '<a class="chip" href="'+t[1]+'">'+esc(t[0])+"</a>"}).join(" ")+"</div>"}
      h+="</div>"});
    $("tout").innerHTML=h;
  }
  function run(){var p=parse($("tcodes").value),m=$("trmsg"),note=[];
    if(p.bad)note.push("Не вдалося прочитати рядків: "+p.bad+".");if(p.other)note.push("Кодів від іншої версії запитань: "+p.other+".");
    if(!p.rows.length){m.textContent=(note.join(" ")+" Вставте хоча б один код.").trim();$("tout").innerHTML="";return}
    m.textContent=note.join(" ");report(p.rows);ev("team_report");$("tout").scrollIntoView({block:"start",behavior:"smooth"})}
  $("treport").addEventListener("click",run);
  $("tdemo").addEventListener("click",function(){var names=["Олена","Андрій","Ірина","Максим","Тарас"],pat=["0000000000","0010030000","0210000100","0010020030","0013000000"];
    $("tcodes").value=names.map(function(n,i){return T.tag+"-"+pat[i].slice(0,N)+"-"+n}).join("\n");run();ev("team_demo")});
})();
