// Search engine for the library: understands Urdu, Roman Urdu, Hindi script, Arabic and English.
// Word index (BM25) + sound matching + a small meaning model (LSA) trained on this library's own text.
const Engine=(()=>{
const MAP={'أ':'ا','إ':'ا','آ':'ا','ٱ':'ا','ى':'ي','ئ':'ي','ی':'ي','ے':'ي','ؤ':'و','ة':'ه','ۃ':'ه','ہ':'ه','ھ':'ه','ۂ':'ه','ۀ':'ه','ک':'ك','ں':'ن','ء':''};
const stem=w=>{if(/^[a-z]/.test(w)){
 if(w.length>4&&w.endsWith('ies'))w=w.slice(0,-3)+'y';else if(w.length>3&&w.endsWith('s')&&!w.endsWith('ss'))w=w.slice(0,-1);
 if(w.length>6&&w.endsWith('ing'))w=w.slice(0,-3);else if(w.length>5&&w.endsWith('ed'))w=w.slice(0,-2);return w}
 if(w.length>5&&w.startsWith('وال')&&!w.startsWith('والد'))w=w.slice(3);else if(w.length>4&&w.startsWith('ال'))w=w.slice(2);
 if(w.length>=5&&w.endsWith('ون'))w=w.slice(0,-2);else if(w.length>=6&&w.endsWith('ين'))w=w.slice(0,-2);return w};
const clean=t=>t.toLowerCase().replace(/[\u064b-\u065f\u0670\u0640\u200b-\u200f\u0610-\u061a]/g,'').replace(/[أإآٱىئیےؤةۃہھۂۀکںء]/g,c=>MAP[c]);
const NUM={1:'ایک',2:'دو',3:'تین',4:'چار',5:'پانچ',6:'چھ',7:'سات',8:'آٹھ',9:'نو',10:'دس',40:'چالیس',70:'ستر',99:'ننانوے',100:'سو',1000:'ہزار'};
const split=t=>clean(t.replace(/'s\b/g,'').replace(/[۰-۹٠-٩०-९]/g,c=>'۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩०१२३४५६७८९'.indexOf(c)%10).replace(/\d+/g,n=>' '+(NUM[n]||'')+' ')).match(/[a-z]+|[\u0621-\u064a\u0679-\u06d3]+|[\u0900-\u0963]+/g)||[];
// --- sounds ---
const UR={'ا':'a','ع':'a','ب':'b','پ':'p','ت':'t','ط':'t','ٹ':'t','ث':'s','س':'s','ص':'s','ج':'j','چ':'c','ح':'h','ه':'h','خ':'kh','د':'d','ڈ':'d','ذ':'z','ز':'z','ض':'z','ظ':'z','ژ':'z','ر':'r','ڑ':'r','ش':'S','غ':'gh','ف':'f','ق':'k','ك':'k','گ':'g','ل':'l','م':'m','ن':'n','و':'o','ي':'i'};
const HI={'क':'k','ख':'kh','ग':'g','घ':'gh','ङ':'n','च':'c','छ':'ch','ज':'j','झ':'jh','ञ':'n','ट':'t','ठ':'th','ड':'d','ढ':'dh','ण':'n','त':'t','थ':'th','द':'d','ध':'dh','न':'n','प':'p','फ':'ph','ब':'b','भ':'bh','म':'m','य':'i','र':'r','ल':'l','व':'o','श':'S','ष':'S','स':'s','ह':'h','अ':'a','आ':'a','इ':'i','ई':'i','उ':'o','ऊ':'o','ए':'i','ऐ':'i','ओ':'o','औ':'o','ऑ':'o','ा':'a','ि':'i','ी':'i','ु':'o','ू':'o','े':'i','ै':'i','ो':'o','ौ':'o','ॉ':'o','ं':'n','ँ':'n'};
const rom=w=>{let r;
 if(/[\u0900-\u097f]/.test(w))r=[...w.normalize('NFD').replace(/ज़/g,'\u0001').replace(/फ़/g,'\u0002').replace(/ड़/g,'र').replace(/ढ़/g,'र').replace(/\u093c/g,'')].map(c=>c=='\u0001'?'z':c=='\u0002'?'f':HI[c]||'').join('');
 else if(/[a-z]/.test(w))r=w.replace(/sh/g,'S').replace(/chh/g,'C').replace(/ch/g,'c').replace(/C/g,'ch').replace(/q/g,'k').replace(/x/g,'ks').replace(/[wv]/g,'o').replace(/y/g,'i').replace(/ee|e/g,'i').replace(/oo|u/g,'o');
 else r=[...w].map(c=>UR[c]||'').join('');
 return r.replace(/(.)\1+/g,'$1').replace(/(.)h$/,'$1')};
const key=r=>r.replace(/[aio]/g,'').replace(/(.)\1+/g,'$1');
const dist=(q,v)=>{const a=q.length,b=v.length,c=x=>'aio'.includes(x)?.35:1.2;let p=[0];for(let j=1;j<=b;j++)p[j]=p[j-1]+c(v[j-1])*1.3;
 for(let i=1;i<=a;i++){const n=[p[0]+c(q[i-1])];for(let j=1;j<=b;j++)n[j]=Math.min(p[j]+c(q[i-1]),n[j-1]+c(v[j-1])*1.3,p[j-1]+(q[i-1]==v[j-1]?0:'aio'.includes(q[i-1])&&'aio'.includes(v[j-1])?.5:2));p=n}return p[b]};
// --- topics: words people say for the same thing ---
const TOP=`صبر,sabr,sabar,patience,patient,सब्र
نماز,صلاة,namaz,namaaz,salah,salat,prayer,pray,नमाज़,नमाज
روزه,روزے,صوم,صيام,roza,rozay,roze,fasting,fast,रोज़ा,रोजा,रोज़े
زكات,زكوة,زكاة,zakat,zakaat,ज़कात,जकात
حج,hajj,haj,pilgrimage,हज
عمره,umrah,umra,उमरा
ماں,والدہ,امي,maa,maan,ammi,walida,mother,माँ,मां,वालिदा
باپ,والد,baap,walid,father,बाप,वालिद
والدين,والدہ,والد,walidain,waldain,waalidain,parents,वालिदैन
ٹکڑے,ٹکڑا,tukre,tukray,tukra,tukde,टुकड़े
غار,gaar,ghaar,cave,गार,ग़ार
پتھر,چٹان,patthar,pathar,stone,rock,पत्थर
تیری,تمہاری,teri,tumhari,तेरी,तुम्हारी
تین,teen,three,तीन
جنازہ,جنائز,janaza,janazah,funeral,जनाज़ा,जनाजा
حیض,ماہواری,haiz,haidh,menses,menstruation,हैज़
وتر,witr,witar,वित्र
تراویح,taraweeh,tarawih,तरावीह
سجدہ,سجود,sajda,sajdah,prostration,सजदा
امام,جماعت,jamaat,imamat,congregation,जमात
خرید,فروخت,بیع,بیوع,kharid,farokht,sale,sell,ख़रीद
گواہی,شہادت,شہود,gawahi,testimony,गवाही
قسم,یمین,qasam,kasam,oath,क़सम,कसम
نذر,منت,mannat,vow,मन्नत
وصیت,وصیۃ,وصایا,wasiyat,bequest,वसीयत
مہر,صداق,mehr,mahr,haq,dower,मेहर
عدت,عدۃ,iddat,iddah,इद्दत
خلع,khula,khul,ख़ुला
رضاعت,رضاع,doodh,suckling,रज़ाअत
ذبیحہ,ذبح,ذبائح,zabiha,zibah,slaughter,ज़बीहा
ناپاکی,نجاست,نجاسۃ,najasat,napaki,impurity,नजासत
خون,دم,khoon,khun,blood,ख़ून,खून
قے,قیء,qay,ulti,vomit,उल्टी
ریح,ہوا,reeh,wind,रीह
مسح,موزے,خفین,masah,mozay,wiping,मसह
قراءت,فاتحہ,qirat,fatiha,recitation,क़िराअत
مزارعت,مزارعۃ,bataai,sharecropping,बटाई
کرایہ,اجارہ,اجارۃ,kiraya,rent,hire,किराया
رہن,گروی,rahan,girvi,mortgage,pledge,गिरवी
امانت,ودیعت,ودیعۃ,amanat,अमानत
ہبہ,تحفہ,ہدیہ,tohfa,hadiya,gift,तोहफ़ा
وقف,waqf,वक़्फ़
شکار,صید,shikar,hunting,शिकार
سونا,ذہب,sona,gold,सोना
چاندی,فضہ,chandi,silver,चांदी
ریشم,حریر,resham,silk,रेशम
قبلہ,qibla,क़िब्ला
مسافر,قصر,musafir,traveler,traveller,मुसाफ़िर
قاضی,قضاء,qazi,judge,क़ाज़ी
ہاتھ,ید,hath,haath,hand,हाथ
کاٹنا,کاٹ,کاٹا,قطع,تقطع,kaatna,katna,cut,काटना
ٹوٹنا,ٹوٹتا,ٹوٹ,نقض,ینقض,تنقض,نواقض,ینقضہ,tootna,tutna,toot,totta,tootta,tut,nullify,invalidate,टूटता,टूटना,टूट
بھول,بھولا,نسی,ناسیا,ناسی,bhool,bhul,bhoolkar,forget,forgot,भूल
پیچھے,خلف,peeche,peechay,behind,पीछे
سو,sou,hundred,सौ
ننانوے,ninety,ninanway,निन्यानवे
پیاسا,پیاس,عطش,pyasa,piyasa,pyaas,thirst,thirsty,प्यासा,प्यास
اچھا,بہتر,بہترین,acha,achha,behtar,behtareen,best,अच्छा,बेहतर,बेहतरीन
بہن,behan,behen,sister,बहन
بھائی,bhai,brother,भाई
کھیتی,کاشت,زراعت,kheti,crops,खेती
پڑوسی,ہمسایہ,جار,parosi,padosi,hamsaya,neighbor,neighbour,पड़ोसी,हमसाया
سود,ربا,sood,sud,riba,usury,interest,सूद
رشوت,رشوة,rishwat,bribe,bribery,रिश्वत
جھوٹ,كذب,jhoot,jhut,lie,lying,falsehood,झूठ
غیبت,غيبة,gheebat,geebat,ghibat,backbiting,ग़ीबत,गीबत
چغلی,نميمة,chughli,tale-bearer,चुगली
غصہ,غضب,gussa,ghussa,anger,angry,ग़ुस्सा,गुस्सा
حسد,hasad,envy,jealousy,हसद
تکبر,كبر,takabbur,takabur,ghuroor,pride,arrogance,तकब्बुर,घमंड
توبہ,استغفار,tauba,toba,taubah,maafi,repentance,repent,forgiveness,तौबा,माफ़ी,माफी
دعا,dua,duaa,supplication,invocation,दुआ
نکاح,شادی,nikah,shaadi,shadi,marriage,marry,निकाह,शादी
طلاق,talaq,divorc,divorce,तलाक़,तलाक
بیوی,زوجة,biwi,wife,wives,बीवी
یتیم,yateem,yatim,orphan,यतीम
صدقہ,خیرات,sadqa,sadqah,sadaqa,khairat,charity,alms,सदक़ा,सदका,ख़ैरात
جنت,jannat,paradise,जन्नत
جہنم,دوزخ,نار,jahannam,dozakh,hellfire,hell,जहन्नम,दोज़ख
قیامت,qayamat,qiyamat,resurrection,क़यामत,कयामत
دجال,dajjal,dajjaal,दज्जाल
قبر,عذاب قبر,qabar,kabar,qabr,grave,क़ब्र,कब्र
موت,maut,mout,death,मौत
شراب,خمر,sharab,sharaab,wine,alcohol,intoxicant,शराब
زنا,zina,adultery,fornication,ज़िना,जिना
پردہ,حجاب,parda,pardah,hijab,veil,पर्दा,हिजाब
وضو,wuzu,wudu,wazu,ablution,वुज़ू,वुजू,वज़ू
غسل,نہانا,ghusl,gusal,bath,ग़ुस्ल,गुस्ल
تیمم,tayammum,तयम्मुम
اذان,azan,azaan,adhan,अज़ान,अजान
مسجد,masjid,mosque,मस्जिद
جمعہ,juma,jumma,friday,जुमा
عید,eid,ईद
قربانی,اضحية,qurbani,sacrifice,क़ुर्बानी,कुर्बानी
رمضان,ramzan,ramadan,रमज़ान,रमजान
شب قدر,لیلۃ القدر,shab-e-qadr,qadr,शबे क़द्र
معراج,اسراء,meraj,miraj,mairaj,ascension,मेराज,मैराज
ہجرت,hijrat,hijrah,emigration,migration,हिजरत
جہاد,jihad,जिहाद
شہید,shaheed,shahid,martyr,शहीद
علم,ilm,knowledge,इल्म
نیت,niyat,niyyat,neeyat,intention,नीयत,नियत
ایمان,iman,imaan,eeman,faith,belief,ईमान
اخلاق,akhlaq,ikhlaq,manners,character,अख़लाक़,अखलाक
امانت,amanat,trust,अमानत
وعدہ,wada,waada,promise,वादा
مہمان,mehman,mehmaan,guest,मेहमान
سلام,salam,salaam,greeting,सलाम
بیماری,مریض,bimari,beemari,mareez,bimar,sick,illness,disease,बीमारी,बीमार,मरीज़
نظر بد,نظر,nazar,evil eye,नज़र
جادو,سحر,jadu,jaadu,magic,sorcery,जादू
قرض,qarz,karz,debt,loan,क़र्ज़,कर्ज़,कर्ज
تجارت,کاروبار,بیع,tijarat,karobar,trade,business,तिजारत,कारोबार
مزدور,mazdoor,mazdur,laborer,wages,मज़दूर
رحم,رحمت,reham,rahem,rehmat,mercy,रहम,रहमत
بچے,bachay,bache,bachon,children,child,बच्चे
بیٹی,beti,betiyan,daughter,बेटी
رشتہ داری,صلہ رحمی,rishtedar,rishtay,kinship,रिश्तेदार
کھانا,طعام,khana,food,eating,खाना
پانی,pani,water,पानी
کتا,کلب,kutta,kuttay,dog,कुत्ता
بلی,ہرہ,billi,cat,बिल्ली
سفر,safar,travel,journey,सफ़र,सफर
قتل,qatal,qatl,murder,kill,क़त्ल,कत्ल
چور,چوری,chor,chori,thief,theft,steal,चोरी,चोर
تصویر,tasveer,tasweer,image,picture,तस्वीर
موسیقی,mosiqi,singing,musical,मौसीक़ी
شیطان,shaitan,shetan,satan,devil,शैतान
فرشتہ,farishta,farishtay,angel,फ़रिश्ता,फरिश्ता,फ़रिश्ते
جن,jinnat,jinn,जिन्नात
خواب,khwab,khwaab,dream,ख़्वाब,ख्वाब
شرک,shirk,polytheism,शिर्क
عورت,aurat,auraton,woman,women,औरत
خوشبو,khushbu,perfume,ख़ुशबू,खुशबू
مسواک,miswak,siwak,मिसवाक
داڑھی,dadhi,darhi,beard,दाढ़ी
سچ,صدق,sach,truth,truthful,सच
شکر,shukar,shukr,grateful,thankful,शुक्र
ظلم,zulm,oppression,wrong,ज़ुल्म,जुल्म
حلال,halal,lawful,हलाल
حرام,haram,unlawful,हराम
وراثت,میراث,virasat,meeras,inheritance,विरासत
حوض کوثر,kausar,kawthar,कौसर
مہدی,mahdi,mehdi,महदी
شفاعت,shafaat,intercession,शफ़ाअत
درود,darood,durood,blessings,दुरूद`.split('\n').map(l=>l.split(','));
const STOP=new Set(split(`kab kaise kese kitna kitni kitne kyun kahan کب کیسے کتنا کتنی کتنے کیوں کہاں कब कैसे कितना कितनी कितने क्यों कहाँ ka ki ke kay ko ne nay se say mein main me hai hain he tha thi the wo woh wala wali vo ye yeh aur or jo jab to ek aik koi kisi kuch par pe bhi hi na nahi nahin kya kia kaha kehte tha farmaya aap ap apne hazrat nabi rasool rasul allah sallallahu alaihi wasallam saw pbuh hadith hadees hadis hadeeth ayat aayat waqia waqiya wakia bare baare bary bat baat wali batao bata do dikhao mujhe muje mera chahiye dhundo search topic liye the a an and or of in on at to is was were are be about when what which who he she his her him it that this said says say for with from as by there if then prophet messenger muhammad ho hota karna karne karte kar
کا کی کے کو نے سے میں ہے ہیں تھا تھی تھے وہ یہ اور جو جب تو ایک کوئی کسی کچھ پر پہ بھی ہی نہ نہیں کیا کہا کہ کہتے فرمایا آپ اپنے حضرت نبی رسول اللہ صلی علیہ وسلم حدیث احادیث حدیثیں آیت آیات واقعہ واقعے بارے بات باتیں والی والا بتاؤ دکھاؤ مجھے میرا چاہیے متعلق لیے ہو ہوتا کرنا کرنے کرتے کر من في عن على ما قال رسول هل يا
की के का को ने से में है हैं था थी थे वो वह ये यह और जो जब तो एक कोई किसी कुछ पर पे भी ही न ना नहीं क्या कहा कि कहते फरमाया फ़रमाया आप अपने हज़रत नबी रसूल अल्लाह सल्लल्लाहु अलैहि वसल्लम हदीस हदीसें आयत आयतें वाकया वाक़या वाक्या बारे बात वाली वाला बताओ दिखाओ मुझे मेरा चाहिए लिए मुताल्लिक हो होता करना करने करते कर`));
const URF=/^(ka|ki|ke|kay|ko|ne|nay|se|mein|hai|hain|tha|thi|wo|woh|ye|yeh|aur|jo|jab|koi|kisi|par|bhi|nahi|kya|farmaya|aap|hazrat|wali|wala|bare|baare|liye|karna|karne)$/;
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
let get,G,vm,keys,topIx,DV,TV,TS;const shards=new Map();
const lazy={};
const loadVocab=()=>lazy.v=lazy.v||get('vocab.json').then(j=>{G=j;G.v=j.v.split(' ');G.dl=b64(j.dl);vm=new Map(G.v.map((w,i)=>[w,i]));keys=new Map();
 G.v.forEach((w,i)=>{if(w<'\u0600'||G.df[i]<3)return;const r=rom(w),k=key(r);keys.has(k)||keys.set(k,[]);keys.get(k).push([r,i])});
 topIx=new Map();TOP.forEach((g,i)=>g.forEach(p=>{const s=split(p);if(s.length==1)for(const w of[s[0],stem(s[0])])topIx.has(w)||topIx.set(w,i)}))}).catch(e=>{lazy.v=null;throw e});
const loadVec=()=>lazy.m=lazy.m||Promise.all([get('vec-d.json'),get('vec-t.json')]).then(([d,t])=>{const i=s=>new Int8Array(b64(s).buffer);DV=i(d[0]);TV=i(t[0]);TS=b64(t[1])}).catch(e=>{lazy.m=null;throw e});
const shard=n=>{if(!shards.has(n)){const p=get(`si-${n}.json`).then(a=>new Map(a));p.catch(()=>shards.delete(n));shards.set(n,p)}return shards.get(n)};
const sound=w=>{const q=rom(w),k=key(q);if(!k&&q.length<2)return[];
 return(keys.get(k)||(/ch/.test(w)&&!/chh/.test(w)?keys.get(key(rom(w.replace(/ch/g,'chh')))):0)||[]).map(([r,i])=>[i,dist(q,r)-(q==r?.25:0)-.13*Math.log(G.df[i])]).sort((a,b)=>a[1]-b[1]).slice(0,4).filter((x,_,a)=>x[1]<a[0][1]+.45&&x[1]<1.1).map(([i,s],n)=>[i,n?.6:.95])};
const near=w=>{const o=[];if(w.length<4)return o;G.v.forEach((v,i)=>{if(Math.abs(v.length-w.length)>1||v[0]!=w[0]&&v[1]!=w[1]||G.df[i]<3)return;
 let a=0,b=w.length-1,c=v.length-1;while(a<=b&&a<=c&&w[a]==v[a])a++;while(b>=a&&c>=a&&w[b]==v[c]){b--;c--}if(b-a<1&&c-a<1)o.push([i,.55,G.df[i]])});return o.sort((x,y)=>y[2]-x[2]).slice(0,3)};
const parse=q=>{let raw=split(q),t=raw.filter(w=>!STOP.has(w)&&w.length>1);if(!t.length)t=raw;t=[...new Set(t)].slice(0,14);
 const lat=t.filter(w=>/^[a-z]/.test(w)),known=lat.filter(w=>(G.df[vm.get(stem(w))]||0)>=8).length;
 const urdu=raw.some(w=>URF.test(w))||known<lat.length*.6;
 return t.map(w=>{const m=new Map(),add=(i,x)=>{if(i!==undefined&&!(m.get(i)>=x))m.set(i,x)},L=/^[a-z]/.test(w),D=/^[\u0900-\u097f]/.test(w),s=stem(w),e=vm.get(s);
  const g=topIx.get(w)??topIx.get(s);
  if(g!==undefined)TOP[g].forEach(p=>{const y=split(p);if(y.length==1&&!/[\u0900-\u097f]/.test(y[0]))add(vm.get(stem(y[0])),.85)});
  if(e!==undefined&&!D)add(e,L&&urdu&&g===undefined?.5:1);
  if(g===undefined&&(D||L&&(urdu||e===undefined)))sound(w).forEach(([i,x])=>add(i,x));
  if(!L&&!D&&(e===undefined||G.df[e]<3))sound(s).forEach(([i,x])=>add(i,x*.7));
  if(!m.size)near(s).forEach(([i,x])=>add(i,x));
  return{w,m}})};
const run=async(q,keep=()=>true)=>{await loadVocab();const T=parse(q),N=G.N,ok=T.filter(t=>t.m.size),B=G.G,ng=B.length-1;if(!ok.length)return{g:Array(ng).fill([]),words:[],T};
 let cos=null;
 try{await loadVec();const K=G.dim,qv=new Float32Array(K);G.fv=G.fv||b64(G.fl);
  for(const t of ok){const c=new Float32Array(K);let any=0;for(const[i,x]of t.m)if(i<G.t){const w=x*idf(i)*TS[i]/255/Math.sqrt(t.m.size);any=1;for(let k=0;k<K;k++){qv[k]+=w*TV[i*K+k];c[k]+=x*TV[i*K+k]}}
   // Arabic words of the fiqh books that this library uses with the same meaning
   t.x=[];if(any){const n=Math.hypot(...c)||1;const o=[];for(let i=0;i<G.t;i++){if(!G.fv[i]||t.m.has(i))continue;let s=0,m=0;for(let k=0;k<K;k++){const y=TV[i*K+k];s+=c[k]*y;m+=y*y}s/=n*Math.sqrt(m||1);if(s>.8)o.push([i,s])}t.x=o.sort((a,b)=>b[1]-a[1]).slice(0,3).map(([i,s])=>[i,.45*s])}}
  const n=Math.hypot(...qv)||1;cos=new Float32Array(N);for(let d=0;d<N;d++){let s=0,m=0;for(let k=0;k<K;k++){const y=DV[d*K+k];s+=qv[k]*y;m+=y*y}cos[d]=s/n/Math.sqrt(m||1)}}catch{ok.forEach(t=>t.x=[])}
 const need=[...new Set(ok.flatMap(t=>[...t.m.keys(),...t.x.map(x=>x[0])].map(i=>i%G.S)))];const S=new Map(await Promise.all(need.map(async n=>[n,await shard(n)])));
 const tot=new Float32Array(N),cov=new Float32Array(N);let full=0;
 for(const t of ok){const b=new Float32Array(N);let mx=0;
  for(const[i,x,far]of[...t.m,...t.x.map(y=>[y[0],y[1],1])]){const u=b64(S.get(i%G.S).get(G.v[i])||''),I=idf(i);if(!far)mx=Math.max(mx,x*I);
   for(let p=0,d=-1;p<u.length;){let v=0,s=0,c;do{c=u[p++];v|=(c&127)<<s;s+=7}while(c&128);d+=(v>>3)+1;if(far&&(d<B[1]||d>=B[3]))continue;const f=v&7,l=(G.dl[d]*8+4)/160,z=x*I*f*2.2/(f+1.2*(.45+.55*l));if(z>b[d])b[d]=z}}
  full+=mx;for(let d=0;d<N;d++)if(b[d]){tot[d]+=b[d];cov[d]+=mx}}
 const min=ok.length>3?.4:.3,rank=(a,b,cap,m0)=>{let mx=0;const use=d=>d>=G.H||keep(d);for(let d=a;d<b;d++)if(tot[d]&&use(d)){tot[d]*=.35+.65*Math.pow(cov[d]/full,1.5);mx=Math.max(mx,tot[d])}
  const o=[];for(let d=a;d<b;d++){if(!use(d))continue;const s=(mx?tot[d]/mx:0)+(cos?(ok.length<3?.45:.3)*Math.max(0,cos[d]):0);if(tot[d]&&cov[d]/full>m0||cos&&ok.length<3&&cos[d]>.8)o.push([d,s,cov[d]/full])}return o.sort((x,y)=>y[1]-x[1]).slice(0,cap)};
 return{g:B.slice(0,-1).map((a,i)=>rank(a,B[i+1],i==3?40:300,i==2&&ok.length>1?.5:min).map(x=>i==3?[x[0]-G.H,x[1],x[2]]:x)),words:ok.flatMap(t=>[...[...t.m].filter(x=>x[1]>=.5),...t.x].map(x=>G.v[x[0]])),T}};
const idf=i=>Math.log(1+(G.N-G.df[i]+.5)/(G.df[i]+.5));
return{voc:i=>G.v[i],init:f=>{get=f},run,warm:()=>loadVocab().catch(()=>{}),norm:w=>stem(clean(w)),dbg:T=>T.map(t=>t.w+'→'+[...t.m].map(([i,x])=>G.v[i]+':'+x).join(' '))}})();
if(typeof module!='undefined')module.exports=Engine;
