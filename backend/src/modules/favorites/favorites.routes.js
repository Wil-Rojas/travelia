import {Router} from 'express';
import {showAvailability} from './favorites.controller.js';

export const router=Router();
router.get('/',showAvailability);
