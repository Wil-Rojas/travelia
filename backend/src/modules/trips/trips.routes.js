import {Router} from 'express';
import {showAvailability} from './trips.controller.js';

export const router=Router();
router.get('/',showAvailability);
