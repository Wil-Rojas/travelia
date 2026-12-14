import {defineConfig} from '@playwright/test';
import functional from './playwright.config.js';

// El guard de playwright.config.js impide usar una base real por accidente.
export default defineConfig({...functional,testDir:'./tests/evidence'});
