import {availability} from './favorites.service.js';

export function showAvailability(_req,res){res.json(availability());}
