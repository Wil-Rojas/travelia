import {Router} from 'express';
import {showAvailability} from './categories.controller.js';

export const router=Router();
router.get('/',showAvailability);
