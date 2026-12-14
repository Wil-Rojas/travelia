import {availability} from './auth.service.js';

export function showAvailability(_req,res){res.json(availability());}
