import {moduleAvailability} from '../diagnostics/diagnostics.service.js';
import {countries} from '../../places.js';
import {fetchCountries} from '../../providers/firstCountries.js';

export const availability = () => moduleAvailability('countries');
export const listCountries = () => countries;

export async function liveCountries(){
  const directory=await fetchCountries().catch(()=>null);
  if(directory){
    if(process.env.TRAVELIA_PRISMA_BACKEND!=='true')return {countries:directory,source:'FIRST.org',stale:false};
    const {prisma}=await import('../../config/prisma.js');
    const saved=await prisma.country.findMany({select:{isoCode:true,active:true,name:true,continent:true}});
    const byCode=new Map(saved.map(item=>[item.isoCode,item]));
    return {countries:directory.filter(item=>byCode.get(item.code)?.active!==false).map(item=>{
      const existing=byCode.get(item.code);
      return existing?{...item,name:existing.name,continent:existing.continent==='No especificado'?item.continent:existing.continent}:item;
    }),source:'FIRST.org',stale:false};
  } else {
    if(process.env.TRAVELIA_PRISMA_BACKEND==='true'){
      const {prisma}=await import('../../config/prisma.js');
      const saved=await prisma.country.findMany({where:{active:true},orderBy:{name:'asc'}});
      return {countries:saved.map(item=>({code:item.isoCode,name:item.name,continent:item.continent==='No especificado'?null:item.continent,
        flagUrl:/^[A-Z]{2}$/.test(item.isoCode)?`https://flagcdn.com/w40/${item.isoCode.toLowerCase()}.png`:null})),
        source:'travelia_bd',stale:true,message:'El directorio externo no está disponible; se muestran los últimos países guardados, que podrían estar desactualizados.'};
    }
    return {countries,source:'directorio ISO de compatibilidad',stale:true,message:'Proveedor no disponible; directorio ISO de compatibilidad, sin actualización en tiempo real.'};
  }
}
