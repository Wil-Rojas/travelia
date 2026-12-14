import 'dotenv/config';
import {tourismUserAgent} from '../src/providers/tourismContact.js';
import {wikiPoi} from '../src/providers/wikimedia.js';
if(!tourismUserAgent())throw new Error('Falta contacto identificable.');
const headers={'User-Agent':tourismUserAgent()};
// Q243 (Torre Eiffel) es una entidad elegida explícitamente para la prueba,
// nunca se asigna automáticamente a un resultado sin relación verificada.
const city=process.argv.includes('--cusco');
const qid=city?'Q5582862':'Q243';
const article=await wikiPoi(city?{qid,countryCode:'PE',lat:-13.53188,lon:-71.96701,geonamesId:3941584}:
  {qid,countryCode:'FR',lat:48.85837,lon:2.294481});
console.log(JSON.stringify({wikidata:article?.qid||null,wikipedia:article?.language||null,
  article:article?.articleUrl||null,photoLicensed:!!article?.photo}));
const q=new URLSearchParams({action:'wbgetentities',ids:qid,props:'claims',format:'json'});
const entity=await (await fetch(`https://www.wikidata.org/w/api.php?${q}`,{headers})).json();
const file=entity?.entities?.[qid]?.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
if(typeof file==='string'&&file.length<160){
  const params=new URLSearchParams({action:'query',format:'json',prop:'imageinfo',iiprop:'url|extmetadata',iiurlwidth:'640',titles:`File:${file}`});
  const response=await fetch(`https://commons.wikimedia.org/w/api.php?${params}`,{headers});
  const body=await response.json();
  const page=Object.values(body?.query?.pages||{})[0],info=page?.imageinfo?.[0],metadata=info?.extmetadata||{};
  console.log(JSON.stringify({commonsHttp:response.status,fileFound:!!info,license:metadata.LicenseShortName?.value||null,
    licenseUrl:metadata.LicenseUrl?.value||null,authorPresent:Boolean(metadata.Artist?.value||metadata.Attribution?.value),
    licenseCode:metadata.License?.value||null,usageTerms:metadata.UsageTerms?.value?.slice(0,80)||null,
    restrictions:metadata.Restrictions?.value||null,thumbnailPresent:!!info?.thumburl,commonsError:body?.error?.code||null}));
}
