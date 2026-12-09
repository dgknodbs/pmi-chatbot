"use strict";
const makeLegacyMatcher=function makeMatcher(data){
 const norm=s=>String(s||"").toLocaleLowerCase("tr-TR").replace(/[çğıöşü]/g,c=>({"ç":"c","ğ":"g","ı":"i","ö":"o","ş":"s","ü":"u"}[c])).replace(/\u0307/g,"").replace(/[^a-z0-9\s]/g," ").replace(/\s+/g," ").trim();
 const stop=new Set("ve veya ile bir bu su ne nedir nasil icin de da mi mu ben sen biz siz onlar ama olarak kadar var yok kim hangi nereden nereye nerede bilgi verebilir misiniz miyim mısınız istiyorum hakkinda konuda lutfen pmi turkiye alabilir miyim edebilir ediyorum".split(" "));
 const tokens=s=>[...new Set(norm(s).split(" ").filter(t=>t.length>=2&&!stop.has(t)))];
 const synonyms={uyelik:["uye","uyelik","uyeligi","uyeligin","uyeligim","uyeligimi","uyelikte","uyelikler","uyeliklerde"],gonullu:["gonullu","gonulluluk","gonullulugu"],pdu:["pdu","pdular"],ucret:["ucret","ucreti","ucretleri","fiyat","fiyati","fiyatlari","bedel","bedeli","maliyet","maliyeti","aidat","aidati"],sinav:["sinav","sinavi","sinavina","sinavinda"],egitim:["egitim","egitimi","egitimleri"],sertifika:["sertifika","sertifikasyon","sertifikasi"],basvuru:["basvuru","basvurusu","basvurmak","basvurabilirim"],mentor:["mentor","mentorluk","mentorlugu"]};
 const canon=t=>Object.keys(synonyms).find(k=>synonyms[k].includes(t))||t;
 const stem=t=>canon(t);
 const lev=(a,b)=>{let row=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let prev=row;row=[i];for(let j=1;j<=b.length;j++)row[j]=Math.min(row[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));}return row[b.length]};
 const similar=(a,b)=>{a=stem(a);b=stem(b);return a===b||(Math.min(a.length,b.length)>=5&&(a.startsWith(b)||b.startsWith(a)))||(Math.min(a.length,b.length)>=6&&Math.abs(a.length-b.length)<=1&&lev(a,b)<=1)};
 const index=data.map(d=>({d,n:norm(d.question),q:tokens(d.question),a:tokens(d.answer+" "+d.category)}));
 const df=t=>index.filter(e=>e.q.some(w=>similar(t,w))).length;
 return query=>{
 const n=norm(query), q=tokens(query); if(!n)return {kind:"none"};
 const exact=index.find(e=>e.n===n);if(exact)return {kind:"answer",item:exact.d};
 if(/^(merhaba|selam|gunaydin|iyi gunler|iyi aksamlar|hey)( pmind)?$/.test(n))return {kind:"greeting"};
 if(/^(tesekkurler|tesekkur ederim|sag ol|sagol|cok tesekkurler)$/.test(n))return {kind:"thanks"};
 if(!q.length||/^(proje yonetimi|proje yonetimi nedir|proje yonetimi ne demek)$/.test(n))return {kind:"none"};
 if(q.some(t=>canon(t)==="uyelik")&&q.some(t=>canon(t)==="ucret")&&!q.some(t=>/^(grup|coklu|kurumsal|ogrenci|emekli|pmp|capm|sinav|yenile)/.test(t)))return {kind:"answer",item:data.find(d=>d.id==="faq-132")};
 const weights=q.map(t=>1+Math.log((index.length+1)/(df(t)+1)));
 const total=weights.reduce((a,b)=>a+b,0);
 const certs=["pmp","capm","pmi-acp","pmi-rmp","pgmp","pfmp"];const requested=certs.filter(t=>q.includes(t));
 let ranked=index.filter(e=>!requested.length||!certs.some(t=>e.q.includes(t))||requested.some(t=>e.q.includes(t))).map(e=>{let score=0,strong=0,matched=0;for(let i=0;i<q.length;i++){if(e.q.some(w=>similar(q[i],w))){score+=weights[i];strong++;matched++;}else if(e.a.some(w=>similar(q[i],w))){score+=weights[i]*.30;matched++;}}
 return {e,score:score/total,strong,matched};}).filter(x=>x.strong>0&&x.matched>=Math.ceil(q.length*.7)&&x.score>=.58).sort((a,b)=>b.score-a.score||b.strong-a.strong);
 const seen=new Set();ranked=ranked.filter(x=>{if(seen.has(x.e.n))return false;seen.add(x.e.n);return true});
 if(!ranked.length)return {kind:"none"};
 const best=ranked[0],second=ranked[1];
 const exclusive=["coklu","grup","kurumsal","sponsor","ogrenci","emekli"]; if(exclusive.some(t=>best.e.q.some(w=>similar(t,w))&&!q.some(w=>similar(t,w))))return {kind:"choices",items:ranked.slice(0,3).map(x=>x.e.d)};
 if(q.length===1||best.strong<2||(second&&best.score-second.score<.12))return {kind:"choices",items:ranked.slice(0,3).map(x=>x.e.d)};
 return {kind:"answer",item:best.e.d};
 };
};
const improveMatcher=function improveMatcher(data,legacy){
 const nrm=s=>String(s||"").toLocaleLowerCase("tr-TR").normalize("NFD").replace(/\p{M}/gu,"").replace(/ı/g,"i").replace(/[^a-z0-9\s]/g," ").replace(/\s+/g," ").trim();
 const map=new Map(data.map(d=>[Number(d.id.split("-")[1]),d]));
 const exact=new Map();for(const d of data){const key=nrm(d.question);if(!exact.has(key))exact.set(key,d);}
 const answer=id=>map.has(id)?{kind:"answer",item:map.get(id)}:{kind:"none"};
 const choices=(ids,prompt)=>({kind:"choices",items:[...new Set(ids)].map(id=>map.get(id)).filter(Boolean),prompt});
 const aliases={
  16:["uye olmak istiyorum","pmi ye nasil uye olurum","uyelik basvurusu","pmi uyelik nasil yapilir","pmi tr ye katilmak istiyorum","pmi uyeligi nasil alinir"],
  17:["uyelik turleri","uyelik paketleri","hangi uyelik tipleri var"],18:["uyelik ne ise yarar","uye olmanin faydalari","pmi uyeligi avantajlari"],19:["chapter uyeligi avantajlari","turkiye uyeligi ne kazandirir"],
  20:["yuksek lisans ogrencisiyim","master ogrencisi uyelik","ogrenci uyeligi sartlari"],21:["grup uyeligi indirimi","toplu uyelik indirimi"],5:["kurumsal uyelik nedir"],6:["kurumsal uyelik basvurusu","sirket olarak nasil uye oluruz"],7:["kurumsal uyelik amaci"],8:["kurumsal uyelik avantajlari"],
  9:["pmp nasil alinir","pmp almak istiyorum","pmp sartlari","pmp basvuru kosullari","pmp olmak icin ne gerekli","pmp ye kimler girebilir","pmp icin kac yil deneyim","pmp icin kac saat egitim gerekli"],
  14:["pmp sinavi kac para","pmp sinav ucreti","pmp fiyati","pmp kac tl","pmp kac dolar"],35:["pmp basvuru linki","pmp ye nasil basvururum","pmp kayit","pmp nereden basvurulur"],36:["pmp turkce mi","pmp turkce sinav var mi","pmp sinavi hangi dilde"],37:["pmp egitimi nereden alinir","pmp egitim saglayicilari","pmp egitimi atp zorunlu mu"],38:["universite dersim sayilir mi","universitedeki proje yonetimi dersim pmp icin gecerli mi"],
  11:["capm nasil alinir","capm sartlari","capm deneyim gerekiyor mu","capm egitim saati","capm icin kac saat egitim gerekli"],12:["capm egitimi ne zaman","capm kursu tarihleri"],13:["pmi pmp egitimi veriyor mu","pmi turkiye pmp kursu var mi"],15:["pmp deneyim nasil belgelenir","proje deneyimi nasil kanitlanir"],39:["izmir pmp sinav merkezi","izmirde pmp sinavi var mi"],71:["pmp sinavi nerede","sinava online girebilir miyim","pmp sinavi online mi","sinav yeri"],
  24:["gonulluluk nedir","gonullu olmak ne demek"],25:["gonullu olmak istiyorum","pmi gonullu basvurusu","gonullu nasil olunur","gonullu ilanlari","vep","vrms"],26:["gonulluluk faydalari","gonullu olmanin avantajlari"],27:["gonullu hangi isleri yapar","gonullu roller"],28:["gonulluluk pdu kazandirir mi"],29:["gonullu pdu nasil girilir","gonulluluk pdu bildirimi"],30:["gonulluluk kac pdu","gonullu pdu limiti"],31:["gonulluluk hangi sehirlerde"],32:["uzaktan gonullu olabilir miyim","online gonulluluk"],
  51:["etkinliklerden nasil haberdar olurum","pmi etkinlik duyurulari"],56:["pmp yenileme","pmp kac pdu gerekli","sertifika yenileme","capm yenileme","pmp kac yil gecerli","sertifika kac yil gecerli"],
  72:["mentorluk nedir","mentorluk programi"],73:["kim mentor olabilir","mentor olma sartlari"],74:["kim menti olabilir","menti olma sartlari"],75:["mentorluk ucretli mi","mentorluk bedava mi","mentorluk fiyati"],76:["mentorluk kac ay","mentorluk ne kadar surer"],77:["mentorluk konulari"],80:["mentor olmak istiyorum","mentor basvurusu"],81:["menti olmak istiyorum","menti basvurusu","mentorluk almak istiyorum"],82:["kurumsal mentorluk basvurusu"],83:["mentorluk nerede yapiliyor"],84:["mentor menti eslesmesi"],
  1:["dergi nereden indirilir","dergiyi okumak istiyorum","dergi pdf","proje yonetimi dergisi"],2:["eski dergi sayilari","dergi arsivi"],3:["dergi reklam","dergiye reklam vermek istiyorum"],4:["dergi aboneligi","basili dergi aboneligi"],123:["sponsor olmak istiyorum","sponsorluk basvurusu","sponsorluk paketleri"],124:["mentorluk sponsorlugu"],
  129:["pmbok 7 nereden alinir","pmbok kitabi satin alma"],130:["udemy pmp egitimi gecerli mi","kayittan pmp egitimi","self paced pmp egitimi","udemy pmp","pmp online egitim gecerli mi","canli pmp egitimi sartlari"],131:["pmp kac soru","pmp sinavi kac dakika","pmp sinavi kac saat","pmp sinav suresi","pmp soru sayisi"],132:["uyelik fiyati","pmi uyelik kac para","uye olmak kac para","uyelik aidati","uyelik ne kadar","pmi kac para","chapter uyelik ucreti"],
  63:["pmp audit nedir","pmp denetime secildim","pmp audit sureci"],48:["audit ne kadar surer","denetim ne kadar surer"],49:["audit belge suresi","denetim belgeleri kac gunde"],46:["denetimde tercume gerekli mi"],45:["audit belgelerini kim imzalar"],47:["egitim sertifikam yok denetim"],50:["audit belgelerini gondermezsem ne olur"]
 };
 const aliasMap=new Map();for(const [id,list] of Object.entries(aliases))for(const a of list)aliasMap.set(nrm(a),Number(id));
 const is=(s,re)=>re.test(s);
 const topics={pmp:[9,14,35,37,131,56],capm:[11,133,135,137,12,56],membership:[16,132,18,17,19],corporate:[5,6,8,21],volunteer:[25,26,27,28,30,32],mentor:[72,75,76,80,81],magazine:[1,2,3,4],sponsor:[123,124],audit:[63,48,49,45],event:[51]};
 const topicOf=id=>[9,10,13,14,15,33,34,35,36,37,38,39,55,60,89,90,91,92,93,94,106,111,122,130,131].includes(id)?"pmp":[11,12,57,58,108,109].includes(id)?"capm":[16,17,18,19,20,132].includes(id)?"membership":[5,6,7,8,21,22,23].includes(id)?"corporate":[24,25,26,27,28,29,30,31,32,52,53,54].includes(id)?"volunteer":id>=72&&id<=87?"mentor":[1,2,3,4,125,126,127,128].includes(id)?"magazine":[123,124].includes(id)?"sponsor":[40,41,42,43,44,45,46,47,48,49,50,62,63,64,65,66,67,68,69,70,95,96,97,98,99,100,101,102,103,104,105,113,114,115,116,117,118,119,120,121].includes(id)?"audit":id===51?"event":null;
 const price=/\b(?:ucret\w*|fiyat\w*|para|tl|dolar|usd|aidat\w*|bedel\w*|maliyet\w*|ne kadar)\b/;
 const duration=/\b(?:sure\w*|dakika\w*|saat\w*|kac gun|kac ay|kac yil|ne kadar sur\w*)\b/;
 const signup=/\b(?:basvur\w*|kayit\w*|kayd\w*|uye ol\w*|katil\w*|almak istiyorum|nasil ol\w*)\b/;
 const benefit=/\b(?:avantaj\w*|fayda\w*|katki\w*|ne ise yarar)\b/;
 const unsupported=/\b(?:hava durumu|hava nasil|pizza|patates|kripto|bitcoin|telefonum|yemek tarif\w*|siyaset|futbol|burc\w*|doviz kuru|borsa|sifre\w*|iban|iptal\w*|iade\w*|indirim kodu|kupon\w*|hesabim\w*|sonucum\w*|kac kisi katildi|bugunku etkinlik|yarinki etkinlik|adresiniz|telefon numara\w*|maas\w*|is ilan\w*)\b/;
 const userTopic=s=>{
  const t=[];
  if(/\b(?:pmp|pmpye|pmpyi|pmpnin|pmpde)\b/.test(s))t.push("pmp");
  if(/\b(?:capm|capmye|capmyi|capmnin)\b/.test(s))t.push("capm");
  if(/\b(?:audit|denetim\w*|denetime)\b/.test(s))t.push("audit");
  if(/\b(?:mentor\w*|menti\w*|mentee\w*)\b/.test(s))t.push("mentor");
  if(/\b(?:gonull\w*|vep|vrms)\b/.test(s))t.push("volunteer");
  if(/\b(?:kurumsal uy\w*|grup uy\w*|toplu uy\w*|coklu uy\w*|sirket olarak uye)\b/.test(s))t.push("corporate");
  else if(/\b(?:uyelik\w*|uyeligi\w*|uye\w*|chapter)\b/.test(s))t.push("membership");
  if(/\b(?:dergi\w*|yayin\w*)\b/.test(s))t.push("magazine");
  if(/\b(?:sponsor\w*)\b/.test(s))t.push("sponsor");
  if(/\b(?:etkinlik\w*|webinar\w*|zirve\w*)\b/.test(s))t.push("event");
  return t;
 };
 return (query,context=null)=>{
  let s=nrm(query);if(!s)return {kind:"none"};
  if(exact.has(s))return {kind:"answer",item:exact.get(s)};
  s=s.replace(/\b(?:pmp sinavina|pmp sinavinda)\b/g,"pmp sinavi").replace(/\b(?:uyeliyk|uyelik|uyeligi)\b/g,"uyelik").replace(/\b(?:gonululuk|gonulluuk|gonulluluk)\b/g,"gonulluluk").replace(/\b(?:mentorluk|mentorluk)\b/g,"mentorluk").replace(/\b(?:sinv|sinavi|sinavina)\b/g,"sinav");
  s=s.replace(/^(?:merhaba|selam|iyi gunler|iyi aksamlar)\s+(?=.+)/,"").replace(/^(?:peki|ayrica|bir de|bide)\s+/,"");
  if(/^(?:merhaba|selam|gunaydin|iyi gunler|iyi aksamlar|hey)( pmind)?$/.test(nrm(query)))return {kind:"greeting"};
  if(/^(?:tesekkurler|tesekkur ederim|sag ol|sagol|cok tesekkurler|eyvallah)$/.test(s))return {kind:"thanks"};
  if(unsupported.test(s)||/\b(?:gecme notu|kac dogru|baraj\w*|sinav sonucu\w*|sonuc\w* ne zaman|sinav randevumu|randevu degis\w*|soru cozum\w*|sinav sorularini ver|soru bankasi|deneme sinav\w*|promosyon\w*)\b/.test(s))return {kind:"none"};
  if(/\b(?:pmi acp|pmi rmp|pmi sp|pgmp|pfmp|prince2|scrum master|agile coach)\b/.test(s))return {kind:"none"};
  if(/\b(?:pmp|capm)\b/.test(s)&&/\b(?:karsilastir\w*|fark\w*|hangisi|mi yoksa)\b/.test(s))return choices([9,11],"PMP ve CAPM koşullarını ayrı ayrı inceleyebilirsiniz.");
  if(aliasMap.has(s))return answer(aliasMap.get(s));

  // GYK and 4R: explicit topic isolation; avoid guessing logistics.
  const gyk=/\b(?:gyk\w*|genisletilmis yonetim kurulu\w*)\b/.test(s);
  const four=/\b(?:4\s*r\w*|dort r\w*)\b/.test(s);
  const components=[
   [145,/\b(?:recruitment|kazanim\w*|gonullu kazanimi)\b/],
   [146,/\b(?:retention|elde tutma\w*)\b/],
   [147,/\b(?:recognition|takdir\w*)\b/],
   [148,/\b(?:relationships?|iliski\w*)\b/]
  ];
  const hits=components.filter(([,re])=>re.test(s));
  const componentName=/^(?:recruitment|retention|recognition|relationships?)(?: nedir| ne demek| ne anlama gelir)?$/.test(s);
  if(gyk||four||componentName){
   if(/\b(?:ne zaman|tarih\w*|saat\w*|nerede|ucret\w*|fiyat\w*|kayit\w*|basvur\w*|adres\w*|kac kisi|kac gun|kim baskan|baskan kim)\b/.test(s))return {kind:"none"};
   if(gyk&&four&&hits.length===0)return answer(144);
   if(gyk&&/\b(?:kim\w*|katilimci\w*|katilabilir\w*|katilir\w*|katiliyor\w*|davet\w*)\b/.test(s))return answer(141);
   if(hits.length===1)return answer(hits[0][0]);
   if(gyk&&/\b(?:gonullu\w*|gonulluluk\w*|ekosistem\w*)\b/.test(s))return answer(149);
   if(gyk&&/\b(?:amac\w*|islev\w*|gorev\w*|fayda\w*|katki\w*|ne ise yarar|ne yapar|neden)\b/.test(s))return answer(142);
   if(four)return answer(143);
   if(gyk&&/^(?:pmi turkiye )?(?:gyk\w*|genisletilmis yonetim kurulu\w*)(?:\s+(?:nedir|ne demek|ne anlama gelir|acilimi|hakkinda bilgi ver|anlatir misin|toplantisi nedir))?$/.test(s))return answer(140);
   return {kind:"none"};
  }

  let ts=userTopic(s);
  let topic=ts[0]||null;
  if(context==="pmp"&&ts.length===1&&topic==="membership"&&price.test(s)&&/\b(?:uyeysem|uyeyim|uyeler|uye olursam|uye isem)\b/.test(s))return answer(138);
  if(context==="pmp"&&!topic&&/^(?:ne kadar|kac)$/.test(s))return choices([14,131,9],"PMP için sınav ücretini, sınav süresini veya deneyim koşulunu mu soruyorsunuz?");
  if(ts.includes("audit"))topic="audit";
  else if(ts.includes("mentor")&&ts.includes("sponsor"))return answer(124);
  else if(ts.includes("magazine")&&ts.includes("sponsor"))return answer(3);
  else if(ts.includes("pmp")&&ts.includes("membership")&&/\b(?:uyeysem|uyeler|uye olursam|uye isem|indirim\w*)\b/.test(s)&&price.test(s))return answer(138);
  else if(ts.includes("pmp")&&ts.includes("membership")&&price.test(s))return {kind:"choices",items:[map.get(14),map.get(132)],prompt:"PMP sınav ücreti mi, PMI üyelik ücreti mi? Üyeye özel sınav ücretinin güncel tutarı PMI başvuru ekranında gösterilir."};
  else if(ts.length>1)return choices(ts.flatMap(t=>topics[t].slice(0,1)),"Birden fazla konu var. Hangisinden başlayalım?");
  const short=s.split(" ").length<=6;
  if(!topic&&context&&short&&/^(?:(?:ucret\w*|fiyat\w*|ne kadar|kac (?:para|tl|dolar|saat|dakika|ay|yil|pdu|soru)|nasil basvur\w*|nereden basvur\w*|nerede|ucretli mi|online mi|turkce mi|ne zaman|suresi|avantajlari|yenile\w*|gecerli\w*|deneyim\w*)(?:\s.*)?)$/.test(s))topic=context;
  if(!topic&&/\b(?:sertifika\w*|pdu)\b/.test(s)&&/\b(?:yenile\w*|gecerli\w*|kac pdu)\b/.test(s))return answer(56);
  if(!topic&&/\b(?:sinav|egitim)\b/.test(s)&& (price.test(s)||duration.test(s)||signup.test(s)))return choices([9,11,14,131],"PMP mi CAPM mi? Hangi sınavı veya eğitimi kastediyorsunuz?");
  if(topic==="pmp"){
   if(/\b(?:udemy|self paced|kayittan|canli|atp|egitim saglayici\w*)\b/.test(s))return answer(130);
   if(/\b(?:universite\w*|transkript|dersim)\b/.test(s)&&/\b(?:ders\w*|egitim\w*)\b/.test(s))return answer(38);
   if(/\b(?:egitim\w*|kurs\w*)\b/.test(s)&&price.test(s))return {kind:"none"};
   if(/\b(?:basvur\w*|kayit\w*)\b/.test(s)&&duration.test(s))return choices([9,35],"Başvuru koşullarını mı, başvuru işlemini mi kastediyorsunuz?");
   if(/\b(?:egitim\w*|kurs\w*)\b/.test(s)&&/\b(?:veriyor\w*|veriyor musunuz|hazirlik grubu)\b/.test(s))return answer(13);
   if(/\b(?:yenile\w*|pdu\w*|gecerlilik|kac yil gecerli)\b/.test(s))return answer(56);
   if(/\b(?:deneyim\w*|tecrube\w*)\b/.test(s)&&/\b(?:belge\w*|kanit\w*|ispat\w*)\b/.test(s))return answer(15);
   if(/\b(?:egitim\w*|kurs\w*)\b/.test(s)&&/\b(?:nereden|hangi\s+(?:egitim\s+)?kurum\w*|nerede|gecerli\w*)\b/.test(s))return answer(37);
   if(/\b(?:egitim\w*|kurs\w*)\b/.test(s)&&/\b(?:saat|sart\w*|kosul\w*|gerek\w*)\b/.test(s))return answer(9);
   if(/\b(?:turkce|dil\w*|ingilizce)\b/.test(s))return answer(36);
   if(/\b(?:soru sayisi|kac soru|dakika|kac saat|sinav sure\w*|sinav format\w*)\b/.test(s)||duration.test(s)&&!/\b(?:deneyim\w*|egitim\w*|yil)\b/.test(s))return answer(131);
   if(price.test(s))return answer(14);
   if(/\b(?:online|uzaktan|merkez\w*|lokasyon\w*|nerede)\b/.test(s))return answer(71);
   if(/\b(?:basvur\w*|kayit\w*)\b/.test(s)&&!/\b(?:sart\w*|kosul\w*|gerek\w*)\b/.test(s))return answer(35);
   if(/\b(?:sart\w*|kosul\w*|gerek\w*|deneyim\w*|almak|nasil al\w*)\b/.test(s))return answer(9);
   if(s.split(" ").length<=3)return choices(topics.pmp,"PMP hakkında hangi bilgiyi arıyorsunuz?");
  }
  if(topic==="capm"){
   if(/\b(?:egitim\w*|kurs\w*)\b/.test(s)&&price.test(s))return {kind:"none"};
   if(/\b(?:turkce|dil\w*)\b/.test(s))return answer(134);
   if(/\b(?:kac soru|soru sayisi|dakika|kac saat|sinav sure\w*)\b/.test(s)&&!/\b(?:egitim\w*|kurs\w*)\b/.test(s))return answer(133);
   if(/\b(?:online|sinav merkezi|sinav yeri|sinav nerede)\b/.test(s))return answer(136);
   if(price.test(s))return answer(137);
   if(/\b(?:basvur\w*|kayit\w*)\b/.test(s)&&!/\b(?:sart\w*|kosul\w*|egitim\w*|gerek\w*)\b/.test(s))return answer(135);
   if(/\b(?:yenile\w*|pdu\w*|gecerlilik)\b/.test(s))return answer(56);
   if(/\b(?:ne zaman|tarih\w*|takvim\w*)\b/.test(s))return answer(12);
   if(/\b(?:sart\w*|kosul\w*|deneyim\w*|tecrube\w*|egitim\w*|almak|nasil al\w*|gerek\w*)\b/.test(s)||signup.test(s))return answer(11);
   if(short)return choices(topics.capm,"CAPM hakkında hangi bilgiyi arıyorsunuz?");
  }
  if(topic==="membership"){
   if(price.test(s))return answer(132);
   if(benefit.test(s))return answer(/\b(?:chapter|turkiye|yerel)\b/.test(s)?19:18);
   if(/\b(?:ogrenci|yuksek lisans|master)\b/.test(s))return answer(20);
   if(/\b(?:tur\w*|tip\w*|secenek\w*)\b/.test(s))return answer(17);
   if(signup.test(s)||/\b(?:nasil uye|nasil al\w*)\b/.test(s))return answer(16);
   if(short)return choices(topics.membership,"Üyelik hakkında hangi bilgiyi arıyorsunuz?");
  }
  if(topic==="corporate"){
   if(/\b(?:grup|toplu|coklu|indirim)\b/.test(s)&&price.test(s))return answer(21);
   if(price.test(s))return {kind:"none"};
   if(benefit.test(s))return answer(8);if(signup.test(s))return answer(6);if(/\b(?:amac\w*|nedir)\b/.test(s))return answer(5);if(short)return choices(topics.corporate);
  }
  if(topic==="volunteer"){
   if(/\bpdu\w*\b/.test(s)){if(/\b(?:bildir\w*|gir\w*|beyan\w*)\b/.test(s))return answer(29);if(/\b(?:kac|limit\w*|en fazla|maksimum)\b/.test(s))return answer(30);return answer(28);}
   if(/\b(?:uzaktan|online|fiziksel)\b/.test(s))return answer(32);
   if(/\b(?:sehir\w*|nerede|il\w*)\b/.test(s))return answer(31);
   if(benefit.test(s))return answer(26);if(/\b(?:rol\w*|isler|ne tur)\b/.test(s))return answer(27);if(signup.test(s)||/\bilan\w*\b/.test(s))return answer(25);if(/\bnedir\b/.test(s))return answer(24);if(short)return choices(topics.volunteer,"Gönüllülük hakkında hangi bilgiyi arıyorsunuz?");
  }
  if(topic==="mentor"){
   if(price.test(s)&&!/\b(?:sur\w*|ay|hafta)\b/.test(s))return answer(75);
   if(duration.test(s))return answer(76);
   if(/\b(?:esles\w*)\b/.test(s))return answer(84);
   if(/\b(?:etik|gizlilik)\b/.test(s))return answer(79);
   if(/\b(?:kurum\w*|sirket\w*)\b/.test(s)&&signup.test(s))return answer(82);
   if(/\b(?:mentor|menti|mentee)\b/.test(s)&&/\b(?:kimler|kim|sart\w*|kosul\w*)\b/.test(s))return answer(/\b(?:menti|mentee)\b/.test(s)?74:73);
   if(signup.test(s)||/\b(?:olmak|almak)\b/.test(s))return answer(/\bmentor\b/.test(s)&&!/\bmenti\b/.test(s)?80:81);
   if(/\b(?:nerede|nerelerde)\b/.test(s))return answer(83);if(/\b(?:konu\w*|kapsam\w*)\b/.test(s))return answer(77);
   if(/\bnedir\b/.test(s))return answer(72);if(short)return choices(topics.mentor,"Mentorluk hakkında hangi bilgiyi arıyorsunuz?");
  }
  if(topic==="magazine"){if(/\b(?:reklam\w*|sponsor\w*)\b/.test(s))return answer(3);if(/\b(?:abone\w*|basili)\b/.test(s))return answer(4);if(/\b(?:eski|onceki|arsiv)\b/.test(s))return answer(2);if(/\b(?:pdf|indir\w*|oku\w*|ulas\w*)\b/.test(s))return answer(1);if(short)return choices(topics.magazine);}
  if(topic==="sponsor"&&short)return answer(123);
  if(topic==="event"){if(/\b(?:takvim\w*|nereden|kayit\w*)\b/.test(s))return answer(139);if(/\b(?:haberdar|duyuru\w*|takip)\b/.test(s))return answer(51);return {kind:"none"};}
  if(topic==="audit"){
   if(/\b(?:tercume|ceviri|ingilizce)\b/.test(s))return answer(46);
   if(/\b(?:imzala\w*|imza)\b/.test(s)&&/\bkim\b/.test(s))return answer(45);
   if(/\b(?:belge\w*)\b/.test(s)&&/\b(?:kac gun|ne kadar|sure\w*)\b/.test(s))return answer(49);
   if(duration.test(s))return answer(48);
   if(/\b(?:rastgele|random)\b/.test(s))return answer(40);
   if(/\b(?:surec\w*|secil\w*|nedir)\b/.test(s))return answer(63);
   if(short)return choices(topics.audit);
  }
  if(!topic)return {kind:"none"};
  const fallback=legacy(query);
  if(fallback.kind==="answer"||fallback.kind==="choices"){
   const items=(fallback.kind==="answer"?[fallback.item]:fallback.items).filter(d=>topicOf(Number(d.id.split("-")[1]))===topic);
   if(items.length)return {kind:"choices",items,prompt:"Tam olarak neyi sorduğunuzdan emin olamadım. Bunlardan biri mi?"};
  }
  return {kind:"none"};
 };
};
const makeMatcher=data=>improveMatcher(data,makeLegacyMatcher(data));
const messages=document.getElementById("messages"),input=document.getElementById("query"),form=document.getElementById("form"),send=form.querySelector(".cw-send");
let pending=null,context=null,matcher=typeof faqData!=="undefined"?makeMatcher(faqData):null;
function el(tag,cls,text){const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x;}
function scroll(){messages.scrollTop=messages.scrollHeight;}
function say(role,text,source){const row=el("div","msg "+(role==="user"?"msg-usr":"msg-bot"));if(role==="bot"){const avatar=el("div","pmind-mini");avatar.setAttribute("aria-hidden","true");avatar.innerHTML="<svg viewBox=\"0 0 40 40\" width=\"34\" height=\"34\" fill=\"none\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 16a9 9 0 0 1 9-9h10a9 9 0 0 1 9 9v6a9 9 0 0 1-9 9h-8l-7 4v-6a9 9 0 0 1-4-7z\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linejoin=\"round\"/><path d=\"M12 20h5l3-6 4 12 3-6h2\" stroke=\"#FFC181\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>";row.append(avatar);}const body=el("div","msg-body");body.append(el("div","bbl "+(role==="user"?"bbl-usr":"bbl-bot"),text));if(source){try{const u=new URL(source);if(u.protocol==="https:"&&["www.pmi.org","pmi.org","www.pmi.org.tr","pmi.org.tr"].includes(u.hostname)){const a=el("a","pmind-source","↗  Resmî kaynağı incele");a.href=u.href;a.target="_blank";a.rel="noopener noreferrer";body.append(a);}}catch(e){}}row.append(body);messages.append(row);scroll();return row;}
function button(label,fn){const b=el("button","sug-btn",label);b.type="button";b.addEventListener("click",fn);return b;}
function choices(items){const box=el("div","suggestions");items.forEach(d=>box.append(button(d.question,()=>{box.remove();ask(d.question)})));messages.append(box);scroll();}
function contact(question=""){
 const box=el("div","pmind-contact");box.append(el("p","","PMI Türkiye ekibine ulaşabilirsiniz:"));
 const a=el("a","pmind-mail","info@pmi.org.tr ↗");a.href="mailto:info@pmi.org.tr";box.append(a);
 const label=el("label","pmind-support-optin"), opt=el("input");opt.type="checkbox";opt.checked=false;
 if(question){label.append(opt,el("span","","İlgili sorumu e-posta taslağına ekle"));box.append(label);}
 const draft=button("Destek e-postası hazırla",()=>{
  const include=Boolean(question&&opt.checked);
  const body="Merhaba,\n\nPMind üzerinden destek almak istiyorum."+(include?"\n\nİlgili sorum:\n"+question:"")+"\n\nİyi çalışmalar.";
  const note=el("p","","E-posta otomatik gönderilmez. "+(include?"İlgili sorunuz taslağa eklendi. ":"Sorunuz taslağa eklenmedi. ")+"Göndermeden önce içeriğini kontrol edin.");
  const link=el("a","pmind-mail","E-posta taslağını aç ↗");link.href="mailto:info@pmi.org.tr?subject="+encodeURIComponent("PMind destek talebi")+"&body="+encodeURIComponent(body);
  box.append(note,link);draft.disabled=true;opt.disabled=true;scroll();
 });box.append(draft);messages.append(box);scroll();
}
let turnstileLoader=null;
const activeChecks=new Set();
function loadTurnstile(){
 if(window.turnstile?.render)return Promise.resolve(window.turnstile);
 if(turnstileLoader)return turnstileLoader;
 turnstileLoader=new Promise((resolve,reject)=>{
  const script=document.createElement("script");script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";script.async=true;
  const timer=setTimeout(()=>fail(),15000);
  function fail(){clearTimeout(timer);script.remove();turnstileLoader=null;reject(Error("verification unavailable"));}
  script.onerror=fail;script.onload=()=>{clearTimeout(timer);if(window.turnstile?.render)resolve(window.turnstile);else fail();};
  document.head.append(script);
 });return turnstileLoader;
}
function verifyFeedback(container,eventId){
 return new Promise((resolve,reject)=>{
  let widget=null,api=null,ended=false;
  const timer=setTimeout(()=>finish(null),120000);
  const cancel=()=>finish(null);activeChecks.add(cancel);
  function finish(token){if(ended)return;ended=true;clearTimeout(timer);activeChecks.delete(cancel);if(widget!==null&&api){try{api.remove(widget)}catch(e){}}container.replaceChildren();if(token)resolve(token);else reject(Error("verification unavailable"));}
  loadTurnstile().then(ts=>{if(ended)return;api=ts;if(!container.isConnected){finish(null);return;}try{widget=ts.render(container,{sitekey:"0x4AAAAAAGnjfphpkY2mlsnq",action:"feedback",cData:eventId,size:"flexible",appearance:"interaction-only",execution:"execute",callback:token=>finish(token),"error-callback":()=>{finish(null);return true;},"expired-callback":()=>finish(null),"timeout-callback":()=>finish(null),retry:"never"});if(!ended)ts.execute(widget);else ts.remove(widget);}catch(e){finish(null);}}).catch(()=>finish(null));
 });
}
function feedback(question,faqId){
 const box=el("div","fb-card");box.append(el("p","card-q","Bu yanıt yardımcı oldu mu?"));
 let helpful=null,score=null,busy=false,done=false,locked=false;const eventId=crypto.randomUUID();
 const btns=el("div","fb-btns"),status=el("p","fb-thanks","Yanıt değerlendirmeleri hizmet kalitesini artırmak amacıyla kaydedilir. Yazdığınız soru metni kaydedilmez.");
 const yes=button("Evet",()=>choose(true)),no=button("Hayır",()=>choose(false));btns.append(yes,no);box.append(btns);
 const check=el("div","pmind-turnstile"),stars=[],rating=el("div","star-row");rating.setAttribute("role","group");rating.setAttribute("aria-label","Yanıtı 1–5 yıldızla değerlendir");
 const submit=button("Değerlendirmeyi gönder",save);submit.className="sug-btn pmind-feedback-submit";submit.disabled=true;
 function refresh(){yes.setAttribute("aria-pressed",String(helpful===true));no.setAttribute("aria-pressed",String(helpful===false));stars.forEach((s,j)=>{s.textContent=score!==null&&j<score?"★":"☆";s.setAttribute("aria-pressed",String(j+1===score));s.classList.toggle("star-filled",score!==null&&j<score);s.disabled=busy||done||locked;});yes.disabled=no.disabled=busy||done||locked;submit.disabled=busy||done||(helpful===null&&score===null);}
 function choose(value){if(busy||done||locked)return;helpful=value;refresh();}
 for(let i=1;i<=5;i++){const b=button("☆",()=>{if(!busy&&!done&&!locked){score=i;refresh();}});b.className="star";b.setAttribute("aria-label",i+" yıldız");stars.push(b);rating.append(b);}
 async function save(){
  if(busy||done||(helpful===null&&score===null))return;
  busy=true;refresh();status.textContent="Güvenlik doğrulaması yapılıyor…";
  try{
   const token=await verifyFeedback(check,eventId);
   if(!box.isConnected)return;
   locked=true;status.textContent="Değerlendirmeniz gönderiliyor…";
   const response=await fetch("/api/feedback",{method:"POST",headers:{"Content-Type":"application/json"},credentials:location.hostname==="pmi-chatbot.pages.dev"?"omit":"same-origin",cache:"no-store",body:JSON.stringify({eventId,faqId,helpful,rating:score,token})});
   const result=await response.json();
   if(!response.ok||result.ok!==true){console.warn("PMind feedback:",response.status,typeof result.code==="string"?result.code:"not_confirmed");throw Error("Feedback unavailable");}
   if(!box.isConnected)return;done=true;status.textContent="Değerlendirmeniz kaydedildi. Teşekkür ederiz!";if(helpful===false)contact(question);
  }catch(e){if(box.isConnected)status.textContent=locked?"Değerlendirmenin kaydedildiği doğrulanamadı. Aynı değerlendirmeyi tekrar gönderebilirsiniz.":"Güvenlik doğrulaması tamamlanamadı. Tekrar deneyebilirsiniz.";}
  finally{busy=false;refresh();scroll();}
 }
 box.append(rating,check,submit,status);const support=button("PMI Türkiye ekibine ulaş",()=>{contact(question);support.disabled=true;});box.append(support);messages.append(box);refresh();scroll();
}
function topicForItem(item){const id=Number(item.id.split("-")[1]);if(id>=133&&id<=137)return "capm";if(id===138)return "pmp";if(id===139)return "event";if(id===56||id===107)return null;if([11,12,57,58,108,109].includes(id))return "capm";if([9,10,13,14,15,33,34,35,36,37,38,39,55,60,61,89,90,91,92,93,94,106,111,112,122,130,131].includes(id))return "pmp";if([16,17,18,19,20,132].includes(id))return "membership";if([5,6,7,8,21,22,23].includes(id))return "corporate";if([24,25,26,27,28,29,30,31,32,52,53,54].includes(id))return "volunteer";if(id>=72&&id<=87)return "mentor";if([1,2,3,4,125,126,127,128].includes(id))return "magazine";if([123,124].includes(id))return "sponsor";if([40,41,42,43,44,45,46,47,48,49,50,62,63,64,65,66,67,68,69,70,95,96,97,98,99,100,101,102,103,104,105,113,114,115,116,117,118,119,120,121].includes(id))return "audit";return null;}
function ask(q){q=String(q||"").trim().slice(0,500);if(!q||pending!==null)return;input.value="";say("user",q);const home=document.getElementById("pmind-home");if(home)home.remove();const typing=el("div","pmind-typing");typing.setAttribute("role","status");typing.append(el("span","pmind-typing-label","PMind yanıt hazırlıyor"),el("i"),el("i"),el("i"));messages.append(typing);send.disabled=true;scroll();pending=setTimeout(()=>{pending=null;typing.remove();send.disabled=false;if(!matcher){say("bot","Bilgi kaynağı şu anda yüklenemedi.");contact(q);return;}const r=matcher(q,context);if(r.kind==="answer"){context=topicForItem(r.item);say("bot",r.item.answer,r.item.source);feedback(q,r.item.id);}else if(r.kind==="choices"){context=null;say("bot",r.prompt||"Sorunuzu doğru yanıtlamak için aşağıdakilerden hangisini kastediyorsunuz?");choices(r.items);}else if(r.kind==="greeting"){say("bot","Merhaba! Üyelik, sertifikasyon, gönüllülük ve PMI Türkiye hakkında size nasıl yardımcı olabilirim?");}else if(r.kind==="thanks"){say("bot","Rica ederim! Başka bir sorunuz olursa buradayım.");}else{context=null;say("bot","Bu konuda güvenilir bir yanıt bulamadım. Sorunuzu farklı şekilde yazabilir veya PMI Türkiye ekibine danışabilirsiniz.");contact(q);}},320);}
function reset(){for(const cancel of [...activeChecks])cancel();if(pending!==null){clearTimeout(pending);pending=null;}send.disabled=false;messages.replaceChildren();context=null;input.value="";const privacy=document.querySelector(".pmind-privacy");if(privacy)privacy.open=false;say("bot","Merhaba! Ben PMind. PMI Türkiye hakkında nasıl yardımcı olabilirim?");if(!matcher){contact();return;}const home=el("div","pmind-home");home.id="pmind-home";home.append(el("p","pmind-section-title","Bir konu seçin"));const grid=el("div","pmind-category-grid");const categories=[["Üyelik","Üyelik ve avantajlar","◉"],["Sertifikasyon","PMP, CAPM ve sınavlar","◇"],["Gönüllülük","Topluluğa katılın","✦"],["Mentorluk","Kariyer ve gelişim","↗"],["Eğitim","Eğitim fırsatları","▤"],["Dergi","Yayınlar ve içerikler","▥"]];categories.forEach(([cat,desc,symbol])=>{const b=el("button","pmind-category");b.type="button";b.append(el("span","pmind-category-icon",symbol),el("strong","",cat),el("small","",desc));b.addEventListener("click",()=>{if(pending!==null)return;const options=faqData.filter(d=>d.category===cat);const seen=new Set();const list=options.filter(d=>{if(seen.has(d.question))return false;seen.add(d.question);return true;}).slice(0,5);home.remove();say("bot",cat+" hakkında aşağıdaki sorulardan birini seçebilir veya kendi sorunuzu yazabilirsiniz.");choices(list);});grid.append(b)});home.append(grid);home.append(el("p","pmind-home-note","Dilerseniz sorunuzu doğrudan aşağıya yazabilirsiniz."));messages.append(home);scroll();}
form.addEventListener("submit",e=>{e.preventDefault();ask(input.value)});document.getElementById("reset").addEventListener("click",reset);const close=document.getElementById("close");if(window.parent===window)close.hidden=true;else close.addEventListener("click",()=>window.parent.postMessage({type:"pmind:close"},"*"));document.addEventListener("keydown",e=>{if(e.key==="Escape"&&window.parent!==window)window.parent.postMessage({type:"pmind:close"},"*")});reset();
