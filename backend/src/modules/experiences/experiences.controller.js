import {availability} from './experiences.service.js';

export function showAvailability(_req,res){res.json(availability());}
