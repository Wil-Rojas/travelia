import {integrationStatus} from '../integrations.js';
import swaggerUi from 'swagger-ui-express';
import {openApi} from '../openapi.js';
import {router as auth} from '../modules/auth/auth.routes.js';
import {router as users} from '../modules/users/users.routes.js';
import {router as countries} from '../modules/countries/countries.routes.js';
import {router as cities} from '../modules/cities/cities.routes.js';
import {crudRouter as citiesCrud} from '../modules/cities/cities.routes.js';
import {router as categories} from '../modules/categories/categories.routes.js';
import {router as attractions} from '../modules/attractions/attractions.routes.js';
import {crudRouter as attractionsCrud} from '../modules/attractions/attractions.routes.js';
import {router as experiences} from '../modules/experiences/experiences.routes.js';
import {router as dishes} from '../modules/dishes/dishes.routes.js';
import {router as weather} from '../modules/weather/weather.routes.js';
import {router as trips} from '../modules/trips/trips.routes.js';
import {router as itineraries} from '../modules/itineraries/itineraries.routes.js';
import {router as favorites} from '../modules/favorites/favorites.routes.js';
import {router as admin} from '../modules/admin/admin.routes.js';

const academicRouters={auth,users,countries,cities,categories,attractions,experiences,dishes,weather,trips,itineraries,favorites,admin};

export function registerRoutes(app, registerBusinessRoutes = () => {}, {databaseReady = false} = {}) {
  app.get('/', (_req, res) => res.json({ success: true, message: 'API REST de TRAVELIA funcionando correctamente' }));
  app.get('/api/health', (_req, res) => res.json({ ok:true, name:'TRAVELIA API', database:databaseReady?'MySQL/MariaDB · phpMyAdmin':'No inicializada (solo HTTP)', integrations:integrationStatus() }));
  app.get('/api/openapi.json',(_req,res)=>res.json(openApi));
  app.use('/api/docs',swaggerUi.serve,swaggerUi.setup(openApi,{customSiteTitle:'TRAVELIA | API',explorer:false}));
  if (process.env.NODE_ENV !== 'production') {
    for(const [module,router] of Object.entries(academicRouters))app.use(`/api/test/${module}`,router);
  }
  // Escrituras exclusivamente en la práctica HTTP aislada; jamás en el arranque normal.
  if (process.env.NODE_ENV !== 'production' && process.env.TRAVELIA_HTTP_ONLY === 'true' && process.env.TRAVELIA_SESSION04 === 'true') {
    app.use('/api/attractions', attractionsCrud);
    app.use('/api/cities', citiesCrud);
  }
  // El callback se carga solo en el arranque completo, nunca en el modo HTTP aislado.
  registerBusinessRoutes(app);
}
