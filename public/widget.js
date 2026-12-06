/* PMind | isolated floating widget, shared demo and production UI */
(function(){
"use strict";
if(window.__pmiAiWidgetLoaded)return;window.__pmiAiWidgetLoaded=true;
const script=document.currentScript;
if(!script||!script.src)return;
const chatURL=new URL("chat.html?v=20261207",script.src);
function init(){
 if(document.getElementById("pmind-widget"))return;
 const host=document.createElement("div");host.id="pmind-widget";
 for(const [k,v] of Object.entries({position:"fixed",right:"max(16px, env(safe-area-inset-right))",bottom:"max(16px, env(safe-area-inset-bottom))","z-index":"2147483647",display:"block",width:"0",height:"0",margin:"0",padding:"0",border:"0",overflow:"visible"}))host.style.setProperty(k,v,"important");
 document.body.append(host);
 const root=host.attachShadow({mode:"open"});
 const style=document.createElement("style");
 style.textContent=`
 :host{font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
 *{box-sizing:border-box}
 button{font:inherit;cursor:pointer}
 .launch{position:absolute;bottom:0;right:0;display:flex;gap:10px;align-items:center;white-space:nowrap;background:#5B2B8C;color:#fff;border:1px solid #794ba8;border-radius:999px;padding:13px 18px;min-height:52px;font-weight:700;box-shadow:0 5px 24px #2e145c55}
 .launch:hover{background:#4a2270}.launch:focus-visible{outline:3px solid #E87722;outline-offset:3px}.brand{font-size:19px;letter-spacing:-.7px}.brand span{color:#ffbe79}.hint{font-size:12px;font-weight:500;border-left:1px solid #ffffff55;padding-left:10px}
 .panel{position:absolute;bottom:0;right:0;width:min(400px,calc(100vw - 32px));height:min(640px,calc(100vh - 32px));height:min(640px,calc(100dvh - 32px));border:1px solid #e5e7eb;background:#fff;border-radius:20px;box-shadow:0 16px 48px #20113655;overflow:hidden}
 iframe{display:block;width:100%;height:100%;border:0;background:#fff}
 [hidden]{display:none!important}
 @media(max-width:480px){.panel{width:calc(100vw - 32px);height:min(640px,calc(100dvh - 32px));border-radius:16px}.hint{display:none}}
 `;
 const launch=document.createElement("button");launch.className="launch";launch.type="button";launch.setAttribute("aria-label","PMind sohbetini aç");launch.setAttribute("aria-expanded","false");launch.innerHTML='<span class="brand">PM<span>ind</span></span><span class="hint">Size nasıl yardımcı olabiliriz?</span>';
 const panel=document.createElement("section");panel.className="panel";panel.hidden=true;panel.setAttribute("role","dialog");panel.setAttribute("aria-label","PMind sohbeti");
 const frame=document.createElement("iframe");frame.title="PMind | PMI Türkiye";panel.append(frame);root.append(style,launch,panel);
 function open(){if(!frame.getAttribute("src"))frame.src=chatURL.href;panel.hidden=false;launch.hidden=true;launch.setAttribute("aria-expanded","true");frame.focus();}
 function close(){panel.hidden=true;launch.hidden=false;launch.setAttribute("aria-expanded","false");launch.focus();}
 launch.addEventListener("click",open);
 window.addEventListener("message",e=>{if(e.origin===chatURL.origin&&e.source===frame.contentWindow&&e.data&&e.data.type==="pmind:close")close()});
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!panel.hidden)close()});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();