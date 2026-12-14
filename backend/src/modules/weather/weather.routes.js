import {Router} from 'express';
import {showAvailability} from './weather.controller.js';

export const router=Router();
router.get('/',showAvailability);
