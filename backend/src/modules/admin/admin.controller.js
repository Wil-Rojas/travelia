import {availability} from './admin.service.js';

export function showAvailability(_req,res){res.json(availability());}
