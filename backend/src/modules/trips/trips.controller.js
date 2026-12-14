import {availability} from './trips.service.js';

export function showAvailability(_req,res){res.json(availability());}
