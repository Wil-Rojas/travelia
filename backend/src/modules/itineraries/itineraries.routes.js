import {Router} from 'express';
import {showAvailability} from './itineraries.controller.js';

export const router=Router();
router.get('/',showAvailability);
