import {availability} from './itineraries.service.js';

export function showAvailability(_req,res){res.json(availability());}
