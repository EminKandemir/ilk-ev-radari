export const SOURCES=['Sahibinden','Hepsiemlak','Emlakjet'];
export const TTL=24*60*60*1000;
export const normalize=s=>String(s??'').toLocaleLowerCase('tr-TR').replace(/ı/g,'i').replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c').replace(/\s+/g,' ').trim();
export function safeURL(s){try{let u=new URL(s);return u.protocol==='https:'?u.href:''}catch{return ''}}
export function isRental(r){
 // Sale search pages can contain miscategorized rental cards. Check the listing itself.
 let path='';try{path=decodeURIComponent(new URL(r.url).pathname);}catch{}
 return /\bkiralik\b/.test(normalize(r.title))||/(?:^|[\s/-])kiralik(?:$|[\s/-])/.test(normalize(path))||/^(?:kiralik|rent|rental)$/.test(normalize(r.transactionType));
}
export function excluded(r){return isRental(r)||/hisseli|arsa tapu|tapu kaydi yok|tapusuz|tapuda.{0,15}(dukkan|depo|ofis)|borclu devir|kooperatif|ilk odeme|pesinat|ofis\s*\/\s*daire/.test(normalize([r.title,r.deed,r.description].join(' ')))||r.removed===true||r.hardRisk===true||/uygun degil/.test(normalize(r.credit));}
export function freshness(r,now=Date.now()){
 const age=now-Date.parse(r.observedAt);
 if(!Number.isFinite(age)||age< -300000)return 'unknown';
 if(age>TTL)return 'stale';
 return r.evidenceKind==='list'?'fresh':'imported';
}
export function isDuplex(r){
 const label=normalize([r.title,r.floor].join(' '));
 if(/\b(?:dubleks|dublex|duplex)\s+(?:degil(?:dir)?|olmayan)\b/.test(label))return false;
 return !!(r.isDuplex||r.isRoofDuplex||r.isReverseDuplex||/\b(?:dubleks|dublex|duplex)\b/.test(label));
}
export function floorPreference(r){
 const floor=normalize(r.floor).replace(/[().]/g,' ').replace(/\s+/g,' ').trim();
 const label=normalize([r.title,r.floor].join(' '));
 if(isDuplex(r)&&(r.isReverseDuplex||/\bters\b.{0,30}\b(?:dubleks|dublex|duplex)\b/.test(label)))return {kind:'reverse',label:'Ters dubleks',points:-5};
 if(isDuplex(r)&&(r.isRoofDuplex||/\bcati\b.{0,30}\b(?:dubleks|dublex|duplex)\b|\b(?:dubleks|dublex|duplex)\b.{0,30}\bcati\b/.test(label)))return {kind:'roof',label:'Çatı dubleksi',points:5};
 if(/\bbodrum\b|\bgiris alti\b|^kot\s*-?\d+\b|^-\d+(?: kat)?$/.test(floor))return {kind:'basement',label:'Bodrum / kot altı',points:-25};
 const entrance=/^(?:(?:duz |yuksek )?giris(?: kati?)?(?: zemin)?|zemin(?: kati?)?|0(?: kat)?)$/.test(floor);
 if(entrance)return {kind:'ground',label:'Giriş / zemin kat',points:-15};
 if(/\bara kat\b/.test(floor)||/^[1-9]\d*(?: kati?)?$/.test(floor))return {kind:'middle',label:'Ara / normal kat',points:5};
 return {kind:'unknown',label:'Kat türü belirsiz',points:0};
}
export function score(r){
 const p=r.price<=3500000?30:r.price<=4500000?27:r.price<=5250000?24:r.price<=6250000?18:10;
 const n=normalize(r.neighborhood); const loc=['yayla','evliya celebi','cami','postane'].includes(n)?30:['istasyon','icmeler','aydintepe','mimar sinan'].includes(n)?24:['guzelyali','esenyali','fatih','orhangazi','ahmet yesevi','kaynarca'].includes(n)?18:12;
 const rooms=r.rooms==='2+1'?20:r.rooms==='2,5+1'?18:r.rooms==='3+1'?16:10;
 const floor=floorPreference(r);
 // Unknown age is neutral; known ages add preference points. No document/net/tenant penalties.
 const age=r.age===null||r.age===undefined?10:r.age<=5?15:r.age<=10?13:r.age<20?10:r.age<25?4:r.age<30?3:2;
 const parts=[['Fiyat',p,30],['Konum',loc,30],['Oda tipi',rooms,20],['Bina yaşı',age,15],['Kat tercihi',Math.max(floor.points,0),5]];
 const adjustments=floor.points<0?[{label:floor.label+' tercihi',points:floor.points}]:[];
 return {total:parts.reduce((s,x)=>s+x[1],0)+Math.min(floor.points,0),parts,adjustments,floorPreference:floor};
}
export function completeness(r){return ['price','rooms','grossM2','netM2','ageLabel','floor','credit','deed'].filter(k=>r[k]!==null&&r[k]!==undefined&&r[k]!==''&&!/belirsiz|bilinmiyor/i.test(r[k])).length;}
export function moduleFor(price){return price<4500000?'economic':price<=6250000?'main':'expanded';}
export function validObservation(r){return SOURCES.includes(r.source)&&r.sourceId&&safeURL(r.url)&&Number.isFinite(r.price)&&r.price>0&&/^\d+(?:[,.]\d+)?\s*\+\s*[1-9]\d*$/.test(r.rooms)&&r.neighborhood;}
export function validRow(r){return validObservation(r)&&r.price<=7500000&&!excluded(r);}
export function mergeScan(data,scan){
 const seen=new Set(); const old=new Map(data.listings.map(r=>[r.id,r]));
 const rows=scan.status==='ok'?[...new Map(scan.rows.filter(r=>r.source===scan.source&&validObservation(r)).map(r=>[r.source+':'+r.sourceId,r])).values()]:[];
 const incoming=rows.map(r=>{const id=r.source+':'+r.sourceId;seen.add(id);const prior=old.get(id)||{};const observedAt=r.observedAt||scan.checkedAt;
  if(prior.observedAt&&Date.parse(observedAt)<Date.parse(prior.observedAt))return prior;
  const history=[...(prior.priceHistory||[])];if(!history.length&&prior.price)history.push({price:prior.price,observedAt:prior.observedAt||observedAt,kind:prior.evidenceKind||'legacy'});
  if(!history.length||history.at(-1).price!==r.price)history.push({price:r.price,observedAt,kind:scan.transport||r.transport||'list'});
  const merged={...prior,...r,id,evidenceKind:'list',observedAt,firstSeen:prior.firstSeen||observedAt,previousPrice:prior.price&&prior.price!==r.price?prior.price:prior.previousPrice,missingFromLatest:false,priceHistory:history.slice(-100),fieldEvidence:{...(prior.fieldEvidence||{}),...(r.fieldEvidence||{})},transport:scan.transport||r.transport||'http-structured'};
  const keys=['title','price','rooms','grossM2','netM2','ageLabel','floor','deed','credit','occupancy'];const fingerprint=JSON.stringify(keys.map(k=>merged[k]??null));merged.contentFingerprint=fingerprint;merged.contentChangedAt=prior.contentFingerprint===fingerprint?prior.contentChangedAt:observedAt;merged.eligibility=validRow(merged)?'eligible':'excluded';return merged;
 });
 // A successful partial search controls visibility too. Absence is not a removal claim.
 const retained=data.listings.filter(r=>!seen.has(r.id)).map(r=>r.source===scan.source&&scan.status==='ok'?{...r,missingFromLatest:true}:r);
 const health={source:scan.source,status:scan.status,attemptedAt:scan.checkedAt,checkedAt:scan.status==='ok'?scan.checkedAt:(data.sources.find(x=>x.source===scan.source)?.checkedAt||null),coverage:scan.coverage||'Tarama tamamlanmadı',note:scan.note||'',count:incoming.filter(validRow).length,transport:scan.transport||'http-structured'};
 return {...data,listings:[...incoming,...retained],sources:[...data.sources.filter(s=>s.source!==scan.source),health],publishedAt:new Date().toISOString()};
}
