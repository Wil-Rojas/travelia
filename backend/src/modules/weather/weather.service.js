import {moduleAvailability} from '../diagnostics/diagnostics.service.js';
import {getWeather as fetchWeather,isValidCoordinate} from '../../integrations.js';

export const availability = () => moduleAvailability('weather');
export const validCoordinates = point => isValidCoordinate(point);
export async function weatherAt(point){
  const lat=Number(point.lat),lon=Number(point.lon);
  const live=await fetchWeather({lat,lon});
  if(process.env.TRAVELIA_PRISMA_BACKEND!=='true'||process.env.TRAVELIA_READ_ONLY==='true')return live;
  const {prisma}=await import('../../config/prisma.js');
  const cities=await prisma.city.findMany({where:{active:true,latitude:{not:null},longitude:{not:null}},
    select:{id:true,latitude:true,longitude:true,weather:true}});
  const city=cities.find(item=>Math.abs(Number(item.latitude)-lat)<0.005&&Math.abs(Number(item.longitude)-lon)<0.005);
  if(!city)return live;
  const current=live.current;
  if(live.source==='openweather'&&current&&Number.isFinite(current.minimumC)&&Number.isFinite(current.maximumC)){
    const data={condition:String(current.description||'Sin descripción').slice(0,80),
      currentTemperature:current.temperatureC,minimumTemperature:current.minimumC,maximumTemperature:current.maximumC,
      humidity:Number.isFinite(current.humidity)?current.humidity:null};
    // Una lectura externa real actualiza el caché, sin sustituir notas administrativas.
    try{await prisma.weather.upsert({where:{cityId:city.id},create:{cityId:city.id,...data},update:data});}
    catch(error){console.error('No se pudo guardar el clima de OpenWeather:',error.code||error.name);}
    return live;
  }
  if(!city.weather)return live;
  const saved=city.weather;
  return {source:'openweather-cache',stale:true,updatedAt:saved.updatedAt.toISOString(),demo:false,
    current:{temperatureC:Number(saved.currentTemperature),minimumC:Number(saved.minimumTemperature),maximumC:Number(saved.maximumTemperature),
      description:saved.condition,humidity:saved.humidity,feelsLikeC:null,windKph:null,iconUrl:null},forecast:[],
    message:'OpenWeather no respondió. Se muestra la última lectura guardada; no es información en tiempo real.'};
}
