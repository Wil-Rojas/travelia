import {availability} from './users.service.js';

export function showAvailability(_req,res){res.json(availability());}
