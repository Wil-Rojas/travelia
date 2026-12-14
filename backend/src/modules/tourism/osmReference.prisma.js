import {prisma} from '../../config/prisma.js';

const invalid=()=>Object.assign(new Error('Referencia OSM no verificada.'),{status:422});
const conflict=()=>Object.assign(new Error('Objeto OSM vinculado a otra ciudad; requiere revisión.'),{status:409});
export function osmKey(key){
 const match=/^(node|way|relation)\/([1-9]\d{0,18})$/.exec(key||'');
 if(!match)return null;
 const id=BigInt(match[2]);
 return id<=18446744073709551615n?{type:match[1],id}:null;
}
// El servicio solo guarda referencias de elementos presentes en la respuesta
// reciente de Overpass, sin duplicar etiquetas ODbL en el catálogo editorial.
export async function saveOsmReference(cityId,key,verified){
 const object=osmKey(key);
 if(!Number.isSafeInteger(cityId)||cityId<=0||!object||verified?.places?.find(place=>place.id===key)?.sourceUrl!==
   `https://www.openstreetmap.org/${key}`||!Number.isFinite(Date.parse(verified.consultedAt)))throw invalid();
 return prisma.$transaction(async tx=>{
   const city=await tx.city.findFirst({where:{id:cityId,active:true,country:{active:true}},select:{id:true}});
   if(!city)throw invalid();
   const where={osmType_osmId:{osmType:object.type,osmId:object.id}};
   const old=await tx.cityOsmReference.findUnique({where});
   if(old&&old.cityId!==cityId)throw conflict();
   const updated=verified.sourceUpdatedAt&&Number.isFinite(Date.parse(verified.sourceUpdatedAt))?new Date(verified.sourceUpdatedAt):null;
   const data={sourceUrl:`https://www.openstreetmap.org/${key}`,consultedAt:new Date(verified.consultedAt),sourceUpdatedAt:updated};
   try{return await tx.cityOsmReference.upsert({where,create:{cityId,osmType:object.type,osmId:object.id,...data},update:data});}
   catch(error){if(error.code==='P2002')throw conflict();throw error;}
 });
}
export async function listOsmReferences(cityId){
 if(!Number.isSafeInteger(cityId)||cityId<=0)return [];
 const rows=await prisma.cityOsmReference.findMany({where:{cityId,city:{active:true,country:{active:true}}},orderBy:{id:'asc'},take:50});
 return rows.map(row=>({osmId:`${row.osmType}/${row.osmId}`,sourceUrl:row.sourceUrl,license:row.license,
   consultedAt:row.consultedAt.toISOString(),sourceUpdatedAt:row.sourceUpdatedAt?.toISOString()||null}));
}
