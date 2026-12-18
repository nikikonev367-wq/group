/* сторінки вакансій за ролями: зібрано tools/build-rynok-roles.mjs */
(function(){
  var ev=function(n){try{window.clarity&&window.clarity("event",n)}catch(e){}};
  ev("role_page");
  var n=document.getElementById("nav"),b=document.getElementById("burger");
  if(n&&b){var set=function(o){n.classList.toggle("open",o);b.setAttribute("aria-expanded",o)};b.onclick=function(){set(!n.classList.contains("open"))};n.addEventListener("click",function(e){if(e.target.closest("a"))set(false)})}
  document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("[data-ev]");if(a)ev(a.getAttribute("data-ev"));var s=e.target.closest&&e.target.closest("[data-sv]");if(s)ev("survey_click")});
})();
