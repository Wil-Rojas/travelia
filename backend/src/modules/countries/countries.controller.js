import {availability,liveCountries} from './countries.service.js';

export function showAvailability(_req,res){res.json(availability());}
export async function getCountries(_req,res,next){try{res.json(await liveCountries());}catch(error){next(error);}}
