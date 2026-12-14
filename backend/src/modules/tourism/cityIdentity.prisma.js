import {prisma} from '../../config/prisma.js';

const conflict=()=>Object.assign(new Error('Identidad geográfica ya vinculada a otra ciudad; se requiere revisión administrativa.'),{status:409});
const invalid=()=>Object.assign(new Error('Identidad externa incompleta o no verificada.'),{status:400});

// Solo acepta el resultado de wikiGeoNamesCity tras validar P1566/P17/P31/P625.
// No copia extractos CC BY-SA, fotos Commons ni información ODbL.
export async function persistCityIdentity(cityId,geo,article,consultedAt){
 if(!Number.isSafeInteger(cityId)||cityId<=0||!Number.isSafeInteger(geo?.id)||geo.id<=0||
    !/^[A-Z]{2}$/.test(geo.countryCode||'')||
    !Number.isFinite(geo.lat)||!Number.isFinite(geo.lon)||Math.abs(geo.lat)>90||Math.abs(geo.lon)>180||
    geo.sourceUrl!==`https://www.geonames.org/${geo.id}/`||
    !/^Q[1-9]\d{0,11}$/.test(article?.qid||'')||
    article.verifiedBy!==`GeoNames ${geo.id} / Wikidata P1566`||
    !Number.isFinite(Date.parse(consultedAt)))throw invalid();
 return prisma.$transaction(async tx=>{
   const local=await tx.city.findFirst({where:{id:cityId,active:true,country:{active:true}}});
   const country=await tx.country.findUnique({where:{id:local?.countryId||0}});
   if(!local||country?.isoCode!==geo.countryCode)throw invalid();
   const current=await tx.cityGeoIdentity.findUnique({where:{cityId}});
   if(current&&(current.geonamesId!==geo.id||current.wikidataId!==article.qid))throw conflict();
   const duplicate=await tx.cityGeoIdentity.findFirst({where:{OR:[{geonamesId:geo.id},{wikidataId:article.qid}]}});
   if(duplicate&&duplicate.cityId!==cityId)throw conflict();
   const data={geonamesId:geo.id,wikidataId:article.qid,latitude:geo.lat,longitude:geo.lon,
     sourceUrl:geo.sourceUrl,consultedAt:new Date(consultedAt)};
   try{return await tx.cityGeoIdentity.upsert({where:{cityId},create:{cityId,...data},update:data});}
   catch(error){if(error.code==='P2002')throw conflict();throw error;}
 });
}
export async function readCityIdentity(cityId){
 if(!Number.isSafeInteger(cityId)||cityId<=0)return null;
 const item=await prisma.cityGeoIdentity.findUnique({where:{cityId}});
 return item?{geonamesId:item.geonamesId,wikidataId:item.wikidataId,lat:Number(item.latitude),lon:Number(item.longitude),
   sourceUrl:item.sourceUrl,license:item.license,consultedAt:item.consultedAt.toISOString()}:null;
}
