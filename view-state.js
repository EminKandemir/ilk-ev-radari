import {freshness} from './engine.js';
export function temporalSignature(data,now=Date.now()){return JSON.stringify([data.listings.map(r=>freshness(r,now)),data.sources.map(s=>s.status==='ok'&&now-Date.parse(s.checkedAt)<86400000)]);}
export function mapGroups(rows){const groups=new Map();for(const r of rows){const p=r.location?.point;if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite))continue;const key=p.join(',');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}return groups;}
