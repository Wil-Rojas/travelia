import {cache,fetchJson,isValidCoordinate} from '../integrations.js';
import {tourismUserAgent} from './tourismContact.js';

const wd='https://www.wikidata.org/w/api.php',commons='https://commons.wikimedia.org/w/api.php';
export const wikimediaStatus={requests:0,httpRequests:0,errors:0,lastSuccessAt:null};
const requestJson=(url,options)=>{wikimediaStatus.httpRequests++;return fetchJson(url,options);};
const qid=value=>/^Q[1-9]\d{0,11}$/.test(value||'');
const claim=(entity,property)=>entity?.claims?.[property]?.find(entry=>entry.rank!=='deprecated')?.mainsnak?.datavalue?.value;
const entityId=(entity,property)=>claim(entity,property)?.id||null;
const entityPoint=entity=>{const p=claim(entity,'P625');return p&&isValidCoordinate({lat:p.latitude,lon:p.longitude})?{lat:p.latitude,lon:p.longitude}:null;};
const htmlText=value=>String(value||'').replace(/<[^>]*>/g,' ').replace(/&(?:amp|quot|#39|nbsp);/g,' ').replace(/\s+/g,' ').trim().slice(0,180);
export function normalizeCommons(file,expected){
  const page=Object.values(file?.query?.pages||{})[0],image=page?.imageinfo?.[0],metadata=image?.extmetadata||{};
  const license=metadata.LicenseShortName?.value||'',licenseUrl=metadata.LicenseUrl?.value||'';
  const author=htmlText(metadata.Artist?.value||metadata.Attribution?.value);
   const match=/^CC BY(-SA)? ([234]\.0)$/.exec(license);
  const publicDomain=license==='Public domain'&&metadata.License?.value==='pd'&&
    metadata.UsageTerms?.value==='Public domain'&&!metadata.Restrictions?.value&&!licenseUrl;
  const canonicalLicense=match?`https://creativecommons.org/licenses/by${match[1]?'-sa':''}/${match[2]}`:null;
  if(page?.title!==`File:${expected}`||!author||
     !publicDomain&&(!match||licenseUrl.replace(/\/$/,'')!==canonicalLicense))return null;
  const imageUrl=image.thumburl||'';
  if(!/^https:\/\/(?:upload|thumb)\.wikimedia\.org\//.test(imageUrl)||!/^File:.*\.(?:jpe?g|png|webp)$/i.test(page.title))return null;
  return {url:imageUrl,author,license,licenseUrl:publicDomain?'https://commons.wikimedia.org/wiki/Commons:Licensing#Public_domain':licenseUrl,
    fileUrl:`https://commons.wikimedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g,'_'))}`};
}

export function verifyEntity(entity,country,place,{geonamesId=null}={}){
  if(!qid(entity?.id)||!qid(entityId(entity,'P17'))||!isValidCoordinate(place))return null;
  const types=(entity.claims?.P31||[]).filter(value=>value.rank!=='deprecated')
    .map(value=>value.mainsnak?.datavalue?.value?.id).filter(qid);
  if(!types.length||types.includes('Q5'))return null; // Se exige tipo; nunca vincular personas homónimas.
  // Varias capitales tienen más de un GeoNames ID y se clasifican como
  // metrópolis (Q200250), no Q515; exigir el ID exacto entre P1566 vigentes.
  const geonamesIds=(entity.claims?.P1566||[]).filter(entry=>entry.rank!=='deprecated')
    .map(entry=>entry.mainsnak?.datavalue?.value);
  if(geonamesId!=null&&(!types.some(type=>['Q515','Q200250'].includes(type))||
     !geonamesIds.includes(String(geonamesId))))return null;
  const point=entityPoint(entity);
  if(!point)return null;
  const dLat=(point.lat-Number(place.lat))*111_000,dLon=(point.lon-Number(place.lon))*111_000*Math.cos(Number(place.lat)*Math.PI/180);
  if(Math.hypot(dLat,dLon)>(geonamesId==null?2000:10_000))return null;
  if(entityId(entity,'P17')!==country?.id||claim(country,'P297')!==place.countryCode)return null;
  const sitelink=entity.sitelinks?.eswiki||entity.sitelinks?.enwiki;
  if(!sitelink?.title)return null;
  return {qid:entity.id,title:sitelink.title,language:entity.sitelinks?.eswiki?'es':'en',
    file:typeof claim(entity,'P18')==='string'?claim(entity,'P18'):null,point,types:types.slice(0,8)};
}

async function entity(id,headers){
  const params=new URLSearchParams({action:'wbgetentities',ids:id,props:'claims|sitelinks',format:'json'});
   const body=await requestJson(`${wd}?${params}`,{headers});
  return body?.entities?.[id];
}
export function wikiPoi({qid:linked,countryCode,lat,lon,geonamesId=null}={}){
  if(!qid(linked)||!/^[A-Z]{2}$/.test(countryCode||'')||!isValidCoordinate({lat,lon})||!tourismUserAgent())
    return Promise.resolve(null);
  if(geonamesId!=null&&(!Number.isSafeInteger(geonamesId)||geonamesId<=0))return Promise.resolve(null);
  return cache(`wikimedia:${linked}:${countryCode}:${Number(lat).toFixed(3)}:${Number(lon).toFixed(3)}:${geonamesId||''}`,24*60*60_000,async()=>{
    wikimediaStatus.requests++;
    try{
    const headers={'User-Agent':tourismUserAgent()};
    const item=await entity(linked,headers),countryId=entityId(item,'P17');
    if(!qid(countryId))return null;
    const nation=await entity(countryId,headers),match=verifyEntity(item,nation,{countryCode,lat,lon},{geonamesId});
    if(!match)return null;
    const params=new URLSearchParams({action:'query',format:'json',prop:'extracts|pageprops|revisions',exintro:'1',explaintext:'1',exchars:'900',rvprop:'timestamp',redirects:'1',titles:match.title});
     const wiki=await requestJson(`https://${match.language}.wikipedia.org/w/api.php?${params}`,{headers});
    const page=Object.values(wiki?.query?.pages||{})[0];
    if(!Number.isSafeInteger(page?.pageid)||page.pageid<=0||page.pageprops?.wikibase_item!==linked)return null;
    let photo=null;
    if(match.file&&/^.{1,160}\.(?:jpe?g|png|webp)$/i.test(match.file)){
      const request=new URLSearchParams({action:'query',format:'json',prop:'imageinfo',iiprop:'url|extmetadata',iiurlwidth:'640',titles:`File:${match.file}`});
       try{photo=normalizeCommons(await requestJson(`${commons}?${request}`,{headers}),match.file);}catch{/* Sin licencia verificada, no hay foto. */}
    }
    wikimediaStatus.lastSuccessAt=new Date().toISOString();
    return {qid:linked,types:match.types,language:match.language,title:page.title,summary:typeof page.extract==='string'?page.extract.slice(0,900):'',
      articleUrl:`https://${match.language}.wikipedia.org/?curid=${page.pageid}`,
      historyUrl:`https://${match.language}.wikipedia.org/w/index.php?${new URLSearchParams({title:page.title,action:'history'})}`,
      wikidataUrl:`https://www.wikidata.org/wiki/${linked}`,
      articleUpdatedAt:page.revisions?.[0]?.timestamp||null,consultedAt:new Date().toISOString(),photo,
      source:'Wikipedia / Wikidata / Wikimedia Commons',textLicense:'CC BY-SA 4.0',
      textLicenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/'};
    }catch(error){wikimediaStatus.errors++;throw error;}
  });
}

export function wikiGeoNamesCity(city){
  if(!Number.isSafeInteger(city?.id)||city.id<=0||!/^[A-Z]{2}$/.test(city.countryCode||'')||
     !isValidCoordinate(city)||!tourismUserAgent())return Promise.resolve(null);
  return cache(`wikimedia:geonames:${city.id}:${city.countryCode}`,24*60*60_000,async()=>{
    const params=new URLSearchParams({action:'query',list:'search',srsearch:`haswbstatement:P1566=${city.id}`,
      srlimit:'3',format:'json'});
    const result=await requestJson(`${wd}?${params}`,{headers:{'User-Agent':tourismUserAgent()}});
    for(const hit of result?.query?.search||[]){
      if(!qid(hit.title))continue;
      const article=await wikiPoi({qid:hit.title,countryCode:city.countryCode,lat:city.lat,lon:city.lon,geonamesId:city.id});
      if(article)return {...article,verifiedBy:`GeoNames ${city.id} / Wikidata P1566`};
    }
    return null;
  });
}
