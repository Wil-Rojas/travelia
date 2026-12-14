import {Router} from 'express';
import {showAvailability} from './auth.controller.js';

export const router=Router();
router.get('/',showAvailability);
