// The tracking snippet client sites load: <script defer src="https://<this app>/t.js" data-site="KEY"></script>
// About 1.5 KB, no cookies, nothing stored on the visitor's device. It sends a pageview per page
// and the clicks that matter to a local business: call, email, Messenger, WhatsApp, Viber,
// directions, form sends, and anything marked data-track="name".
const SCRIPT = `(function(){
var s=document.currentScript;if(!s)return;var k=s.getAttribute("data-site");if(!k)return;
var h=location.hostname;if((h==="localhost"||/^127\\./.test(h)||h==="")&&!s.hasAttribute("data-dev"))return;
var e=new URL("/api/collect",s.src).href;
function u(){try{var q=new URLSearchParams(location.search);return q.get("utm_source")||q.get("ref")||null}catch(x){return null}}
function send(t,l){var d=JSON.stringify({k:k,t:t,l:l||null,p:location.pathname,r:document.referrer||null,u:u()});
try{if(navigator.sendBeacon&&navigator.sendBeacon(e,new Blob([d],{type:"text/plain"})))return}catch(x){}
try{fetch(e,{method:"POST",body:d,keepalive:true,mode:"no-cors",headers:{"content-type":"text/plain"}})}catch(x){}}
var last;function view(){if(location.pathname===last)return;last=location.pathname;send("pageview")}
view();var ps=history.pushState;history.pushState=function(){var r=ps.apply(this,arguments);setTimeout(view,0);return r};
addEventListener("popstate",view);
function kind(a){var x=(a.getAttribute("href")||"").toLowerCase();
if(x.indexOf("tel:")===0)return"call";if(x.indexOf("mailto:")===0)return"email";if(x.indexOf("sms:")===0)return"sms";
if(/m\\.me\\/|messenger\\.com|facebook\\.com\\/messages/.test(x))return"messenger";
if(/wa\\.me\\/|whatsapp\\.com|^whatsapp:/.test(x))return"whatsapp";if(/^viber:/.test(x))return"viber";
if(/maps\\.google|google\\.[a-z.]+\\/maps|goo\\.gl\\/maps|maps\\.app\\.goo\\.gl|waze\\.com/.test(x))return"directions";return null}
document.addEventListener("click",function(ev){var t=ev.target;if(!t||!t.closest)return;var el=t.closest("[data-track],a[href]");if(!el)return;
var n=el.getAttribute("data-track");if(n){send("click",n.slice(0,60));return}var c=kind(el);if(c)send("click",c)},true);
document.addEventListener("submit",function(ev){var f=ev.target;var n=f&&f.getAttribute?(f.getAttribute("data-track")||f.getAttribute("name")||f.id):"";send("form_submit",(n||"form").slice(0,60))},true);
})();`;

export function GET() {
  return new Response(SCRIPT, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
      "Access-Control-Allow-Origin": "*",
      "Cross-Origin-Resource-Policy": "cross-origin",
    },
  });
}
