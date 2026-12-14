import {availability,validCoordinates,weatherAt} from './weather.service.js';

export function showAvailability(_req,res){res.json(availability());}
export async function getWeather(req,res){
 const point={lat:req.query.lat,lon:req.query.lon};
 if(!validCoordinates(point))return res.status(400).json({error:'Envía una latitud y longitud válidas.'});
 return res.json(await weatherAt(point));
}
