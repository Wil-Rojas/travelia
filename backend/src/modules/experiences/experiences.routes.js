import {Router} from 'express';
import {showAvailability} from './experiences.controller.js';

export const router=Router();
router.get('/',showAvailability);
