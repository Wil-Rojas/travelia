import {Router} from 'express';
import {getCountries} from './countries.controller.js';

export const countriesBusinessRouter=Router();
countriesBusinessRouter.get('/',getCountries);
