const FAQ_IDS=["faq-001","faq-002","faq-003","faq-004","faq-005","faq-006","faq-007","faq-008","faq-009","faq-010","faq-011","faq-012","faq-013","faq-014","faq-015","faq-016","faq-017","faq-018","faq-019","faq-020","faq-021","faq-022","faq-023","faq-024","faq-025","faq-026","faq-027","faq-028","faq-029","faq-030","faq-031","faq-032","faq-033","faq-034","faq-035","faq-036","faq-037","faq-038","faq-039","faq-040","faq-041","faq-042","faq-043","faq-044","faq-045","faq-046","faq-047","faq-048","faq-049","faq-050","faq-051","faq-052","faq-053","faq-054","faq-055","faq-056","faq-057","faq-058","faq-059","faq-060","faq-061","faq-062","faq-063","faq-064","faq-065","faq-066","faq-067","faq-068","faq-069","faq-070","faq-071","faq-072","faq-073","faq-074","faq-075","faq-076","faq-077","faq-078","faq-079","faq-080","faq-081","faq-082","faq-083","faq-084","faq-085","faq-086","faq-087","faq-088","faq-089","faq-090","faq-091","faq-092","faq-093","faq-094","faq-095","faq-096","faq-097","faq-098","faq-099","faq-100","faq-101","faq-102","faq-103","faq-104","faq-105","faq-106","faq-107","faq-108","faq-109","faq-110","faq-111","faq-112","faq-113","faq-114","faq-115","faq-116","faq-117","faq-118","faq-119","faq-120","faq-121","faq-122","faq-123","faq-124","faq-125","faq-126","faq-127","faq-128","faq-129","faq-130","faq-131","faq-132","faq-133","faq-134","faq-135","faq-136","faq-137","faq-138","faq-139","faq-140","faq-141","faq-142","faq-143","faq-144","faq-145","faq-146","faq-147","faq-148","faq-149"];
function validFeedback(p){
 return p&&typeof p==="object"&&!Array.isArray(p)&&Object.keys(p).sort().join(",")==="eventId,faqId,helpful,rating"&&typeof p.eventId==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(p.eventId)&&FAQ_IDS.includes(p.faqId)&&(p.helpful===null||typeof p.helpful==="boolean")&&(p.rating===null||(Number.isInteger(p.rating)&&p.rating>=1&&p.rating<=5))&&(p.helpful!==null||p.rating!==null);
}
function reply(ok,status=200,code){return new Response(JSON.stringify(code?{ok,code}:{ok}),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","Content-Security-Policy":"default-src 'none'; frame-ancestors 'none'"}});}
export async function onRequest({request,env}){
 if(request.method!=="POST")return reply(false,405);
 if(request.headers.get("Origin")!==new URL(request.url).origin||!/^application\/json(?:;|$)/i.test(request.headers.get("Content-Type")||""))return reply(false,403);
 if(!env.FEEDBACK_URL||!env.FEEDBACK_SECRET||env.FEEDBACK_SECRET.length<32||!env.TURNSTILE_SECRET)return reply(false,503,"configuration");
 let p;try{const reader=request.body?.getReader();if(!reader)return reply(false,400);let len=0,raw="";const decoder=new TextDecoder();while(true){const {value,done}=await reader.read();if(done)break;len+=value.length;if(len>4096){await reader.cancel();return reply(false,413);}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();p=JSON.parse(raw);}catch{return reply(false,400);}
 if(!p||typeof p!=="object"||Array.isArray(p)||typeof p.token!=="string"||p.token.length<1||p.token.length>2048)return reply(false,400,"verification_required");
 const token=p.token;delete p.token;
 if(!validFeedback(p))return reply(false,400);
 const host=new URL(request.url).hostname;
 if(host!=="pmi-chatbot.pages.dev"&&!host.endsWith(".pmi-chatbot.pages.dev"))return reply(false,403,"hostname");
 let verifyStage="verification_fetch";
 try{
  const verify=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{
   method:"POST",
   headers:{"Content-Type":"application/x-www-form-urlencoded","Accept":"application/json"},
   body:new URLSearchParams({secret:env.TURNSTILE_SECRET.trim(),response:token}).toString(),
   redirect:"manual"
  });
  if(!verify.ok)return reply(false,503,"verification_http_"+verify.status);
  verifyStage="verification_json";
  const result=await verify.json();
  if(result.success!==true){
   const known=["missing-input-secret","invalid-input-secret","missing-input-response","invalid-input-response","bad-request","timeout-or-duplicate","internal-error"];
   const reason=Array.isArray(result["error-codes"])?result["error-codes"].find(code=>known.includes(code)):null;
   return reply(false,reason==="internal-error"?503:403,"verification_"+(reason||"rejected"));
  }
  if(result.hostname!==host)return reply(false,403,"verification_hostname");
  if(result.action!=="feedback")return reply(false,403,"verification_action");
  if(result.cdata!==p.eventId)return reply(false,403,"verification_event");
 }catch{return reply(false,503,verifyStage);}
 let stage="upstream_post";
 try{
  const target=new URL(env.FEEDBACK_URL);
  if(target.protocol!=="https:"||target.hostname!=="script.google.com"||!/^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(target.pathname)||target.search||target.hash||target.port||target.username||target.password)return reply(false,503,"configuration_url");
  let res=await fetch(target.href,{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({secret:env.FEEDBACK_SECRET,...p}),redirect:"manual"});
  let previous=target;
  for(let hop=0;[301,302,303,307,308].includes(res.status);hop++){
   stage="upstream_redirect";
   if(hop>=3||![301,302,303].includes(res.status))return reply(false,502,"redirect_status");
   const location=res.headers.get("Location");if(!location)return reply(false,502,"redirect_missing");
   const next=new URL(location,previous);
   if(next.protocol!=="https:"||next.hostname!=="script.googleusercontent.com"||next.port||next.username||next.password)return reply(false,502,"redirect_target");
   stage="upstream_get";
   res=await fetch(next.href,{method:"GET",headers:{"Accept":"application/json"},redirect:"manual"});
   previous=next;
  }
  if(!res.ok)return reply(false,502,"upstream_http_"+res.status);
  stage="upstream_json";
  const result=await res.json();
  if(result?.ok!==true)return reply(false,503,"upstream_rejected");
  return reply(true);
 }catch{return reply(false,503,stage);}
}
