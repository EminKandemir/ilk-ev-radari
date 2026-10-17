export const SATELLITE={url:'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2025_3857/default/g/{z}/{y}/{x}.jpg',maxzoom:14,attribution:'<a href="https://cloudless.eox.at/" target="_blank" rel="noopener">EOxCloudless / EOX</a> · Contains modified Copernicus Sentinel data 2025 · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a>'};
let stylePromise;
export function lightStyle(){return stylePromise??=fetch('./vendor/openfreemap-positron.json').then(response=>{if(!response.ok)throw Error('Açık harita stili yüklenemedi.');return response.json();}).catch(error=>{stylePromise=null;throw error;});}
export function selectBasemap(map,layers,view){
 const satellite=view==='satellite';
 if(satellite&&!map.getSource('satellite')){map.addSource('satellite',{type:'raster',tiles:[SATELLITE.url],tileSize:256,maxzoom:SATELLITE.maxzoom,attribution:SATELLITE.attribution});map.addLayer({id:'satellite-imagery',type:'raster',source:'satellite',paint:{'raster-fade-duration':200}},layers[0]?.id);}
 if(map.getLayer('satellite-imagery'))map.setLayoutProperty('satellite-imagery','visibility',satellite?'visible':'none');
 for(const layer of layers){const labels=layer.type==='symbol';map.setLayoutProperty(layer.id,'visibility',satellite&&!labels?'none':layer.layout?.visibility||'visible');if(labels&&layer.layout?.['text-field']){map.setPaintProperty(layer.id,'text-color',satellite?'#ffffff':layer.paint?.['text-color']??null);map.setPaintProperty(layer.id,'text-halo-color',satellite?'#293c32':layer.paint?.['text-halo-color']??null);map.setPaintProperty(layer.id,'text-halo-width',satellite?1.2:layer.paint?.['text-halo-width']??null);}}
}
