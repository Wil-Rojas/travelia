import {defineConfig} from '@playwright/test';

// Solo GET del catálogo real. Nunca ejecutar la suite de escritura de playwright.config.js.
export default defineConfig({
 testDir:'./tests/readonly',workers:1,timeout:60_000,
 reporter:'list',use:{baseURL:'http://127.0.0.1:5176',headless:true,trace:'off'},
 webServer:[
  {command:'npm run start -w backend',url:'http://127.0.0.1:4006/api/health',reuseExistingServer:false,env:{PORT:'4006',CLIENT_URL:'http://127.0.0.1:5176',TRAVELIA_READ_ONLY:'true',DB_SKIP_CREATE:'true'}},
  {command:'npm run dev -w frontend -- --host 127.0.0.1 --port 5176 --strictPort',url:'http://127.0.0.1:5176',reuseExistingServer:false,env:{API_PROXY_TARGET:'http://127.0.0.1:4006'}}
 ]
});
