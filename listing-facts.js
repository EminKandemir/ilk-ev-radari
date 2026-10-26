import {normalize} from './engine.js';
export const knownFact=value=>value!==null&&value!==undefined&&String(value).trim()!==''&&!/belirsiz|bilinmiyor|belirtilme/.test(normalize(value));
const missing=(r,key,label)=>r[key+'CheckStatus']==='not-specified'?`${label} kaynakta belirtilmemiş`:['Sahibinden','Emlakjet'].includes(r.source)?`${label}: detay kontrolü bekliyor`:`${label} kaynak listesinde belirtilmemiş`;
export const ageText=r=>knownFact(r.ageLabel)?(/^0(?:\s|$)/.test(String(r.ageLabel))?'Sıfır bina'+String(r.ageLabel).slice(1):/sifir|yeni/.test(normalize(r.ageLabel))?'Sıfır bina':String(r.ageLabel).replace(/\s+arası$/i,'')+' yaş'):missing(r,'age','Yaş');
export const floorText=r=>knownFact(r.floor)?(/^\d+$/.test(String(r.floor))?r.floor+'. Kat':String(r.floor)):missing(r,'floor','Kat');
