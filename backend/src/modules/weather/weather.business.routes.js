import {Router} from 'express';
import {getWeather} from './weather.controller.js';

export function weatherBusinessRouter(route){
 const router=Router();
 router.get('/',route(getWeather));
 return router;
}
