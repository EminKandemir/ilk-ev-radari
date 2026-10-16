export const SOURCES=['Sahibinden','Hepsiemlak','Emlakjet'];
export const TTL=24*60*60*1000;
export const normalize=s=>String(s??'').toLocaleLowerCase('tr-TR').replace(/ı/g,'i').replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c').replace(/\s+/g,' ').trim();
export function safeURL(s){try{let u=new URL(s);return u.protocol==='https:'?u.href:''}catch{return ''}}
export function excluded(r){return /hisseli|arsa tapu|tapuda.{0,15}(dukkan|depo|ofis)|borclu devir|kooperatif|ilk odeme|pesinat|ofis\s*\/\s*daire/.test(normalize([r.title,r.deed,r.description].join(' ')))||r.removed===true||r.hardRisk===true||/uygun degil/.test(normalize(r.credit));}
export function freshness(r,now=Date.now()){
 const age=now-Date.parse(r.observedAt);
 if(!Number.isFinite(age)||age< -300000)return 'unknown';
 if(age>TTL)return 'stale';
 return r.evidenceKind==='list'?'fresh':'imported';
}
export function score(r){
 const p=r.price<=3500000?30:r.price<=4500000?27:r.price<=5250000?24:r.price<=6250000?18:10;
 const n=normalize(r.neighborhood); const loc=['yayla','evliya celebi','cami','postane'].includes(n)?30:['istasyon','icmeler','aydintepe','mimar sinan'].includes(n)?24:['guzelyali','esenyali','fatih','orhangazi','ahmet yesevi','kaynarca'].includes(n)?18:12;
 const rooms=r.rooms==='2+1'?20:r.rooms==='2,5+1'?18:r.rooms==='3+1'?16:10;
 const duplex=r.isRoofDuplex?5:0;
 // Unknown age is neutral; known ages add preference points. No document/net/tenant penalties.
 const age=r.age===null||r.age===undefined?10:r.age<=5?15:r.age<=10?13:r.age<=20?10:6;
 const parts=[['Fiyat',p,30],['Konum',loc,30],['Oda tipi',rooms,20],['Bina yaşı',age,15],['Çatı dubleksi',duplex,5]];
 return {total:parts.reduce((s,x)=>s+x[1],0),parts};
}
export function completeness(r){return ['price','rooms','grossM2','netM2','ageLabel','floor','credit','deed'].filter(k=>r[k]!==null&&r[k]!==undefined&&r[k]!==''&&!/belirsiz|bilinmiyor/i.test(r[k])).length;}
export function moduleFor(price){return price<4500000?'economic':price<=6250000?'main':'expanded';}
export function validRow(r){return SOURCES.includes(r.source)&&r.sourceId&&safeURL(r.url)&&Number.isFinite(r.price)&&r.price>0&&r.price<=7500000&&/^\d+(?:[,.]\d+)?\s*\+\s*[1-9]\d*$/.test(r.rooms)&&r.neighborhood&&!excluded(r);}
export function mergeScan(data,scan){
 const seen=new Set(); const old=new Map(data.listings.map(r=>[r.id,r]));
 const incoming=scan.rows.filter(validRow).map(r=>{let id=r.source+':'+r.sourceId;seen.add(id);const prior=old.get(id)||{};return {...prior,...r,id,evidenceKind:'list',observedAt:scan.checkedAt,firstSeen:prior.firstSeen||scan.checkedAt,previousPrice:prior.price&&prior.price!==r.price?prior.price:prior.previousPrice,missingFromLatest:false};});
 // A successful partial search controls visibility too. Absence is not a removal claim.
 const retained=data.listings.filter(r=>!seen.has(r.id)).map(r=>r.source===scan.source&&scan.status==='ok'?{...r,missingFromLatest:true}:r);
 const health={source:scan.source,status:scan.status,attemptedAt:scan.checkedAt,checkedAt:scan.status==='ok'?scan.checkedAt:(data.sources.find(x=>x.source===scan.source)?.checkedAt||null),coverage:scan.coverage||'Tarama tamamlanmadı',note:scan.note||'',count:incoming.length};
 return {...data,listings:[...incoming,...retained],sources:[...data.sources.filter(s=>s.source!==scan.source),health],publishedAt:new Date().toISOString()};
}
