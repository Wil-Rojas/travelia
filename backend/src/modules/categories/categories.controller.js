import {availability} from './categories.service.js';

export function showAvailability(_req,res){res.json(availability());}
