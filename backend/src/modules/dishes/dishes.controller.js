import {availability} from './dishes.service.js';

export function showAvailability(_req,res){res.json(availability());}
