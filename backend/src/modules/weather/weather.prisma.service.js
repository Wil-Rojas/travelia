import {prisma} from '../../config/prisma.js';
import {InputError} from '../attractions/attractions.prisma.service.js';

export async function getByCityId(value){
  if(!/^[1-9]\d*$/.test(String(value)))throw new InputError('ID de ciudad inválido');
  // No confundir registros anteriores con clima actual: leer fecha_actualizacion.
  return prisma.weather.findUnique({where:{cityId:Number(value)},include:{city:true}});
}
// Exclusivo de un proceso que haya consultado un proveedor meteorológico real;
// nunca se monta como escritura pública ni se ejecuta desde la semilla.
export async function recordProviderReading(cityId,reading){
  if(!Number.isSafeInteger(cityId)||cityId<=0||!reading||typeof reading.condition!=='string'||!reading.condition.trim()||reading.condition.length>80||
    ![reading.currentTemperature,reading.minimumTemperature,reading.maximumTemperature].every(value=>typeof value==='number'&&Number.isFinite(value)&&value>=-100&&value<=100)||
    reading.humidity!==undefined&&(!Number.isInteger(reading.humidity)||reading.humidity<0||reading.humidity>100))throw new InputError('Lectura meteorológica inválida');
  if(!await prisma.city.findFirst({where:{id:cityId,active:true}}))throw new InputError('Ciudad inexistente');
  const data={condition:reading.condition.trim(),currentTemperature:reading.currentTemperature,
    minimumTemperature:reading.minimumTemperature,maximumTemperature:reading.maximumTemperature,
    ...(reading.humidity===undefined?{}:{humidity:reading.humidity})};
  return prisma.weather.upsert({where:{cityId},create:{cityId,...data},update:data,include:{city:true}});
}
