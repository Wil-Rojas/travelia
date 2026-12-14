import { validateZod } from './middlewares/validateZod.js';
import { registerSchema, loginSchema } from './validators/auth.validator.js';
import 'dotenv/config';
import {createApp} from './app.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID,randomBytes } from 'node:crypto';
import {countries, searchWorld} from './places.js';
import {fetchCountries} from './providers/firstCountries.js';
import {rateLimit} from './rateLimit.js';
import {mountAdmin} from './modules/admin/admin.business.routes.js';
import {adminGuard} from './admin.js';
import {adminSessions} from './adminSessions.js';
import {countriesBusinessRouter} from './modules/countries/countries.business.routes.js';
import {weatherBusinessRouter} from './modules/weather/weather.business.routes.js';
import {newResetToken, resetHash, validResetToken, mailConfigured, sendResetEmail} from './passwordReset.js';
// La implementación Prisma se habilita solo para un ensayo temporal explícito;
// el arranque heredado sigue intacto hasta el cutover autorizado.
const { getDestinations, getDestination, readTrip, listTrips, writeTrip, findUserByEmail, findUserById, createUser, removeTrip, closeDatabase, ensureExternalCity, externalDestinationId, storePasswordReset, discardPasswordReset, consumePasswordReset } =
 await import(process.env.TRAVELIA_PRISMA_BACKEND==='true'?'./database.prisma.js':'./database.js');
const prismaAttractions=process.env.TRAVELIA_PRISMA_BACKEND==='true'
  ?(await import('./modules/attractions/attractions.prisma.routes.js')).prismaRouter:null;
const personal=process.env.TRAVELIA_PRISMA_BACKEND==='true'
  ?await import('./modules/personal/personal.prisma.js'):null;
const tripPdf=process.env.TRAVELIA_PRISMA_BACKEND==='true'
  ?await import('./modules/personal/tripPdf.js'):null;
const cityIdentity=process.env.TRAVELIA_PRISMA_BACKEND==='true'
  ?await import('./modules/tourism/cityIdentity.prisma.js'):null;
const osmReference=process.env.TRAVELIA_PRISMA_BACKEND==='true'
  ?await import('./modules/tourism/osmReference.prisma.js'):null;
const {recommendFromCatalog}=await import('./modules/recommendations/recommendations.js');
import { getRoute, getPhotos, integrationStatus, normalizeCoordinates, trackPhotoDownload, countryDisplayName } from './integrations.js';
import {currencies,conversion} from './providers/frankfurter.js';
import {countryDetails,countryCities} from './providers/countriesDev.js';
import {tourismUserAgent} from './providers/tourismContact.js';
import {tourismPois,overpassStatus,filterOsmPlaces} from './providers/overpass.js';
import {wikiPoi,wikiGeoNamesCity} from './providers/wikimedia.js';
import {geonamesCities,geonamesCityDetails,geonamesConfigured,geonamesActivity} from './providers/geonames.js';

if(process.env.NODE_ENV==='production'&&(!process.env.JWT_SECRET||process.env.JWT_SECRET.length<32))throw new Error('Configura JWT_SECRET privado de al menos 32 caracteres antes de publicar.');
// En desarrollo sin .env se permite trabajar, pero nunca con un secreto conocido.
const SECRET = process.env.JWT_SECRET || randomBytes(32).toString('hex');
const dummyHash=await bcrypt.hash(randomUUID(),10);
export const app = createApp({registerBusinessRoutes: registerBusinessEndpoints,databaseReady:true});
export {closeDatabase};
function registerBusinessEndpoints(app){
if(process.env.TRAVELIA_READ_ONLY==='true')app.use('/api',(req,res,next)=>{
 if(!['GET','HEAD','OPTIONS'].includes(req.method))return res.status(403).json({error:'Modo de verificación de solo lectura.'});
 next();
});
app.use(['/api/auth/login','/api/auth/register'], rateLimit({limit:30}));
 app.use(['/api/places','/api/destinations','/api/photos','/api/weather','/api/routes'], rateLimit({limit:180,windowMs:60_000}));
  app.use('/api/currency',rateLimit({limit:60,windowMs:60_000}));
   app.use('/api/country-info',rateLimit({limit:40,windowMs:60_000}));
   app.use('/api/geonames',rateLimit({limit:20,windowMs:60_000}));
  app.use('/api/tourism',rateLimit({limit:12,windowMs:60_000}));

// Express 4 no captura promesas rechazadas: este envoltorio las envía al
// manejador de errores en lugar de dejar la petición colgada.
const route = handler => (req,res,next) => Promise.resolve(handler(req,res,next)).catch(next);

const fail = (res,status,message) => res.status(status).json({error:message});
 const auth = route(async (req,res,next) => {
 const token=(req.headers.authorization || '').replace(/^Bearer\s+/i,'');
 if(!token) return fail(res,401,'Inicia sesión para continuar.');
 try {req.user=jwt.verify(token,SECRET);}catch{return fail(res,401,'Tu sesión ha expirado. Vuelve a ingresar.');}
 if(req.user.purpose&&req.user.purpose!=='user')return fail(res,401,'Usa una sesión de viajero para este acceso.');
 if(typeof req.user.id!=='string')return fail(res,401,'Sesión inválida.');
 const u=await findUserById(req.user.id);
 if(!u)return fail(res,401,'Tu sesión ha expirado. Vuelve a ingresar.');
 if(Number(u.is_active)!==1)return fail(res,403,'La cuenta está desactivada. Contacta al administrador.');
 if(Number(req.user.version||0)!==Number(u.auth_version))return fail(res,401,'Tu sesión ha expirado. Vuelve a ingresar.');
 req.account=u;next();
});
const safeUser = u => ({id:u.id,name:u.name,email:u.email,role:u.role,is_active:Number(u.is_active),created_at:u.created_at});
 const tokenFor = u => jwt.sign({id:u.id,email:u.email,version:u.auth_version,purpose:'user'},SECRET,{expiresIn:'7d'});
if(process.env.TRAVELIA_PRISMA_BACKEND==='true'){
 const sendError=(res,error)=>fail(res,error.status&&[400,404].includes(error.status)?error.status:502,
   error.status?error.message:'Servicio financiero temporalmente no disponible.');
 app.get('/api/favorites',auth,route(async(req,res)=>{try{res.json(await personal.listFavorites(req.user.id,req.query));}catch(error){sendError(res,error);}}));
 app.get('/api/favorites/status',auth,route(async(req,res)=>{try{res.json(await personal.favoriteStatus(req.user.id,req.query.key));}catch(error){sendError(res,error);}}));
 app.post('/api/favorites',auth,route(async(req,res)=>{try{const item=await personal.saveFavorite(req.user.id,req.body?.key);res.status(201).json({id:item.id,key:item.targetKey});}catch(error){sendError(res,error);}}));
 app.delete('/api/favorites/:id',auth,route(async(req,res)=>{try{await personal.deleteFavorite(req.user.id,req.params.id);res.status(204).end();}catch(error){sendError(res,error);}}));
 app.get('/api/trips/:id/budget',auth,route(async(req,res)=>{try{res.json(await personal.getBudget(req.user.id,req.params.id));}catch(error){sendError(res,error);}}));
 app.put('/api/trips/:id/budget',auth,route(async(req,res)=>{try{await personal.saveBudget(req.user.id,req.params.id,req.body);res.json(await personal.getBudget(req.user.id,req.params.id));}catch(error){sendError(res,error);}}));
 app.post('/api/trips/:id/expenses',auth,route(async(req,res)=>{try{await personal.saveExpense(req.user.id,req.params.id,req.body);res.status(201).json(await personal.getBudget(req.user.id,req.params.id));}catch(error){sendError(res,error);}}));
 app.put('/api/trips/:id/expenses/:expenseId',auth,route(async(req,res)=>{try{await personal.saveExpense(req.user.id,req.params.id,req.body,req.params.expenseId);res.json(await personal.getBudget(req.user.id,req.params.id));}catch(error){sendError(res,error);}}));
 app.delete('/api/trips/:id/expenses/:expenseId',auth,route(async(req,res)=>{try{await personal.deleteExpense(req.user.id,req.params.id,req.params.expenseId);res.status(204).end();}catch(error){sendError(res,error);}}));
 app.get('/api/trips/:id/pdf',auth,route(async(req,res)=>{
   const trip=await readTrip(req.params.id,req.user.id);
   if(!trip)return fail(res,404,'Viaje no disponible.');
   const {budget}=await personal.getBudget(req.user.id,req.params.id);
   tripPdf.renderTripPdf(res,trip,budget);
 }));
}
async function authenticate(email,password) {
 const normalized=String(email||'').trim().toLowerCase();
 const supplied=typeof password==='string'&&password.length<=1000?password:'';
 const account=normalized.length<=254?await findUserByEmail(normalized):null;
 const matches=await bcrypt.compare(supplied,account?.password_hash||dummyHash);
 return account&&matches?account:null;
}
mountAdmin(app,{route,authenticate,safeUser});
if(process.env.TRAVELIA_PRISMA_BACKEND==='true'){
 // Lecturas públicas; las escrituras del CRUD persistente usan la misma sesión
 // administrativa efímera y las mismas reglas de revocación que /api/admin.
 app.use('/api/attractions',(req,res,next)=>['GET','HEAD','OPTIONS'].includes(req.method)?next():adminGuard(route,adminSessions)(req,res,next));
 app.use('/api/attractions',prismaAttractions);
}

function normalizePlaceName(value) {
 return String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/\s+/g, ' ')
  .trim();
}

function localPlaceSuggestion(destination) {
 return {
  id: destination.id, name: destination.name, region: destination.region, country: destination.country,
  category: destination.category, lat: Number(destination.lat), lon: Number(destination.lon),
  external: destination.external, source: destination.provider || 'mysql', saved: true
 };
}

function remotePlaceSuggestion(city) {
 return {
  id: externalDestinationId(city), name: city.name, region: city.region, country: city.country,
  countryCode: city.countryCode, category: 'Ciudad', lat: Number(city.lat), lon: Number(city.lon),
  external: true, source: 'openweather', saved: false
 };
}

function previewDestination(place){
 const proof=jwt.sign({purpose:'destination-preview',place},SECRET,{expiresIn:'30m'});
 return {id:`preview-${proof}`,name:place.name,region:place.region,country:place.country,country_code:place.countryCode,
   category:place.category,city:place.city||place.name,lat:place.lat,lon:place.lon,
   description:'',duration:'Por definir',highlights:[],photo_url:'',featured:false,
   provider:place.provider,external:true,preview:true,place_type:place.placeType,
   proof:jwt.sign({purpose:'place',place},SECRET,{expiresIn:'1h'})};
}
async function previewVisible(place){
 if(process.env.TRAVELIA_PRISMA_BACKEND!=='true')return true;
 const {prisma}=await import('./config/prisma.js');
 const [country,hiddenCity]=await Promise.all([
   prisma.country.findUnique({where:{isoCode:place.countryCode},select:{active:true}}),
   prisma.city.findFirst({where:{country:{isoCode:place.countryCode},active:false,name:place.name},select:{id:true}})
 ]);
 return country?.active!==false&&!hiddenCity;
}

// Ordena primero las coincidencias exactas de nombre y las ciudades cuya
// región coincide (por ejemplo, Cajamarca, Cajamarca). MySQL ordena por nombre,
// así que una búsqueda como “Lima” podía dejar delante una región “Tolima”.
function placeRank(place, term) {
 const name=normalizePlaceName(place.name);
 const region=normalizePlaceName(place.region);
 const country=normalizePlaceName(place.country);
 let score=name===term?0:name.startsWith(term)?10:name.includes(term)?20:30;
 if(region===term)score-=3;
 else if(region.startsWith(term))score+=1;
 if(country===term)score-=2;
 return score;
}

function hasWordMatch(value, term) {
 const text=normalizePlaceName(value);
 if(!text||!term)return false;
 let index=text.indexOf(term);
 while(index!==-1){
  if(index===0||!/[a-z0-9]/.test(text[index-1]))return true;
  index=text.indexOf(term,index+1);
 }
 return false;
}

function localPlaceMatches(place, term) {
 return ['name','region','country'].some(key=>hasWordMatch(place[key],term));
}

function rankLocalPlaces(places, query) {
 const term=normalizePlaceName(query);
 return [...places]
  .filter(place=>localPlaceMatches(place,term))
  .sort((a,b)=>placeRank(a,term)-placeRank(b,term));
}

// Une MySQL con la geocodificación mundial sin persistir sugerencias.
// La firma evita guardar coordenadas o metadatos alterados en el navegador.
function mergePlaceSuggestions(local, remote) {
  const places = local.map(localPlaceSuggestion);
 const seenIds = new Set(places.map(place => place.id));
 for (const city of remote) {
  const suggestion = {...remotePlaceSuggestion(city),category:city.category,source:city.provider,proof:jwt.sign({purpose:'place',place:city},SECRET,{expiresIn:'1h'})};
  if (seenIds.has(suggestion.id)) continue;
  const duplicate = places.some(place =>
   place.country === suggestion.country
   && normalizePlaceName(place.name) === normalizePlaceName(suggestion.name)
   && (
    normalizePlaceName(place.region) === normalizePlaceName(suggestion.region)
    || (Math.abs(Number(place.lat) - suggestion.lat) <= 0.05
     && Math.abs(Number(place.lon) - suggestion.lon) <= 0.05)
   )
  );
  if (duplicate) continue;
  seenIds.add(suggestion.id);
  places.push(suggestion);
 }
 return places.slice(0, 8);
}

 app.get('/api/integrations/status', (_req,res)=>res.json(integrationStatus()));
 app.get('/api/recommendations',route(async(req,res)=>{
   if(process.env.TRAVELIA_PRISMA_BACKEND!=='true')return fail(res,503,'Las sugerencias requieren el catálogo persistente Prisma verificado.');
   const interest=String(req.query.interest||'cultura'),countryCode=String(req.query.countryCode||'').toUpperCase(),days=Number(req.query.days||3);
   if(!['cultura','naturaleza','aventura'].includes(interest)||!Number.isSafeInteger(days)||days<1||days>14||
      (countryCode&&!/^[A-Z]{2}$/.test(countryCode)))return fail(res,400,'Filtros de recomendación inválidos.');
   const places=await getDestinations({includeExternal:false});
   return res.json(recommendFromCatalog(places,{interest,countryCode,days}));
 }));
 app.get('/api/currency/currencies',route(async(_req,res)=>{
  try{return res.json({currencies:await currencies(),source:'frankfurter'});}
  catch{return fail(res,502,'No se pudo consultar el catálogo de monedas en este momento.');}
 }));
 app.get('/api/currency/convert',route(async(req,res)=>{
  try{return res.json(await conversion(req.query));}
  catch(error){if(error.status===400)return fail(res,400,error.message);return fail(res,502,'No se pudo consultar la tasa de referencia en este momento.');}
 }));
 app.use('/api/countries',countriesBusinessRouter);
  app.get('/api/tourism/status',(_req,res)=>res.json({configured:Boolean(tourismUserAgent()),
    overpass:{requests:overpassStatus.requests,errors:overpassStatus.errors,lastSuccessAt:overpassStatus.lastSuccessAt,
      lastProvider:overpassStatus.lastProvider,instances:overpassStatus.instances},
    geonames:{configured:geonamesConfigured(),...geonamesActivity,scope:'proceso actual'}}));
  app.get('/api/geonames/cities',route(async(req,res)=>{
    const iso=String(req.query.country||'').toUpperCase(),query=String(req.query.q||'').trim();
    const page=Number(req.query.page||1);
    if(!/^[A-Z]{2}$/.test(iso)||query.length<2||query.length>80||
       !/^[\p{L}\p{M}\s.'’-]+$/u.test(query)||!Number.isSafeInteger(page)||page<1||page>50)
      return fail(res,400,'Filtro de ciudades inválido.');
    if(!(await fetchCountries().catch(()=>countries)).some(item=>item.code===iso))return fail(res,404,'País no disponible.');
    if(process.env.TRAVELIA_PRISMA_BACKEND==='true'){
      const {prisma}=await import('./config/prisma.js');
      const saved=await prisma.country.findUnique({where:{isoCode:iso},select:{active:true}});
      if(saved&&!saved.active)return fail(res,404,'País no visible.');
    }
    if(!geonamesConfigured())return res.json({cities:[],unavailable:true,message:'GeoNames no configurado.'});
    try{
      let result=await geonamesCities(iso,query,page);
      if(process.env.TRAVELIA_PRISMA_BACKEND==='true'&&result.cities.length){
        const {prisma}=await import('./config/prisma.js');
        const hidden=await prisma.city.findMany({where:{active:false,country:{isoCode:iso}},select:{name:true}});
        const blocked=new Set(hidden.map(item=>normalizePlaceName(item.name)));
        result={...result,cities:result.cities.filter(item=>!blocked.has(normalizePlaceName(item.name)))};
      }
      return res.json({...result,page,pageSize:10,source:'GeoNames',license:'CC BY 4.0'});
    }catch{return res.json({cities:[],unavailable:true,message:'GeoNames no disponible temporalmente.'});}
  }));
  app.get('/api/geonames/city/:id',route(async(req,res)=>{
    const id=Number(req.params.id),iso=String(req.query.country||'').toUpperCase();
    if(!Number.isSafeInteger(id)||id<1||!/^[A-Z]{2}$/.test(iso))return fail(res,400,'Identificador de ciudad inválido.');
    if(!(await fetchCountries().catch(()=>countries)).some(item=>item.code===iso))return fail(res,404,'País no disponible.');
    if(!geonamesConfigured())return res.json({unavailable:true,message:'GeoNames no configurado.'});
    try{
      const detail=await geonamesCityDetails(id,iso);
      if(process.env.TRAVELIA_PRISMA_BACKEND==='true'){
        const {prisma}=await import('./config/prisma.js');
        const [country,hidden]=await Promise.all([
          prisma.country.findUnique({where:{isoCode:iso},select:{active:true}}),
          prisma.city.findMany({where:{active:false,country:{isoCode:iso}},select:{name:true}})
        ]);
        if(country&&!country.active||hidden.some(item=>normalizePlaceName(item.name)===normalizePlaceName(detail.city.name)))
          return fail(res,404,'Ciudad no visible.');
      }
      return res.json(detail);
    }catch{return res.json({unavailable:true,message:'Detalle GeoNames no disponible o identidad no verificada.'});}
  }));
  app.get('/api/tourism/geonames-city/:id',route(async(req,res)=>{
    const id=Number(req.params.id),iso=String(req.query.country||'').toUpperCase();
    if(!Number.isSafeInteger(id)||id<1||!/^[A-Z]{2}$/.test(iso))return fail(res,400,'Identidad de ciudad inválida.');
    if(!tourismUserAgent()||!geonamesConfigured())return res.json({article:null,unavailable:true,message:'Proveedor no configurado.'});
    if(!(await fetchCountries().catch(()=>countries)).some(item=>item.code===iso))return fail(res,404,'País no disponible.');
    if(process.env.TRAVELIA_PRISMA_BACKEND==='true'){
      const {prisma}=await import('./config/prisma.js');
      const country=await prisma.country.findUnique({where:{isoCode:iso},select:{active:true}});
      if(country&&!country.active)return fail(res,404,'País no visible.');
    }
    try{
      const detail=await geonamesCityDetails(id,iso);
      if(process.env.TRAVELIA_PRISMA_BACKEND==='true'){
        const {prisma}=await import('./config/prisma.js');
        const hidden=await prisma.city.findMany({where:{active:false,country:{isoCode:iso}},select:{name:true}});
        if(hidden.some(item=>normalizePlaceName(item.name)===normalizePlaceName(detail.city.name)))
          return fail(res,404,'Ciudad no visible.');
      }
      const article=await wikiGeoNamesCity(detail.city);
      return res.json({article,...(!article?{message:'Sin artículo con identidad GeoNames y geografía verificables.'}:{})});
    }catch{return res.json({article:null,unavailable:true,message:'Artículo de ciudad no disponible temporalmente.'});}
  }));
   async function verifiedDestinationCity(place){
      const result=await geonamesCities(place.country_code,place.name,1);
      const hasPoint=normalizeCoordinates([{lat:place.lat,lon:place.lon},{lat:place.lat,lon:place.lon}]);
      const city=result.cities.find(item=>normalizePlaceName(item.name)===normalizePlaceName(place.name)&&
        (hasPoint?Math.hypot((item.lat-Number(place.lat))*111_000,
          (item.lon-Number(place.lon))*111_000*Math.cos(Number(place.lat)*Math.PI/180))<=10_000:
          item.featureCode==='PPLC'));
      if(!city)return null;
      const article=await wikiGeoNamesCity(city);
      return {result,city,article};
   }
   app.get('/api/tourism/destination-city/:id',route(async(req,res)=>{
    const place=await getDestination(req.params.id);
    if(!place)return fail(res,404,'Destino no disponible.');
    if(place.category!=='Ciudad'||!/^[A-Z]{2}$/.test(place.country_code||''))
      return fail(res,400,'No es una ciudad con país verificable.');
    if(!tourismUserAgent()||!geonamesConfigured())return res.json({article:null,unavailable:true});
    try{
       const checked=await verifiedDestinationCity(place);
       if(!checked)return res.json({article:null,message:'Sin ciudad GeoNames con identidad geográfica verificable.'});
       const {result,city,article}=checked;
      return res.json({article,geonamesId:city.id,
        ...(article?{location:{lat:city.lat,lon:city.lon,population:city.population,elevation:city.elevation,
          sourceUrl:city.sourceUrl,source:'GeoNames',consultedAt:result.consultedAt}}:{}),
        ...(!article?{message:'Sin artículo Wikidata que supere la comprobación de ID, país, tipo y proximidad.'}:{})});
    }catch{return res.json({article:null,unavailable:true,message:'Ficha editorial no disponible temporalmente.'});}
   }));
   app.get('/api/tourism/identity/city/:id',route(async(req,res)=>{
     const place=await getDestination(req.params.id);
     if(!place||place.category!=='Ciudad'||!place.id_ciudad||!cityIdentity)return fail(res,404,'Ciudad no disponible.');
     return res.json({identity:await cityIdentity.readCityIdentity(place.id_ciudad)});
   }));
   app.post('/api/tourism/identity/city/:id',auth,rateLimit({limit:4,windowMs:60_000}),route(async(req,res)=>{
     if(!cityIdentity||!geonamesConfigured()||!tourismUserAgent())return fail(res,503,'Proveedores de identidad no configurados.');
     const place=await getDestination(req.params.id);
     if(!place||place.category!=='Ciudad'||!place.id_ciudad||!/^c-[1-9]\d*$/.test(place.id))return fail(res,404,'Ciudad local no disponible.');
     let phase='proveedor';
     try{
       const checked=await verifiedDestinationCity(place);
       if(!checked?.article)return fail(res,422,'Identidad GeoNames/Wikidata no verificada.');
       phase='persistencia';
       const row=await cityIdentity.persistCityIdentity(place.id_ciudad,checked.city,checked.article,checked.result.consultedAt);
       phase='lectura';
       return res.json({identity:await cityIdentity.readCityIdentity(row.cityId)});
     }catch(error){
       console.error('Identidad ciudad:',phase,String(error.code||error.name||'error').slice(0,80));
       return fail(res,error.status||503,error.status?error.message:'No se pudo completar la verificación o el guardado de identidad.');
     }
   }));
   app.get('/api/tourism/osm-references/:id',route(async(req,res)=>{
     const place=await getDestination(req.params.id);
     if(!osmReference||!place||!/^c-[1-9]\d*$/.test(place.id)||!place.id_ciudad)return fail(res,404,'Ciudad no disponible.');
     return res.json({references:await osmReference.listOsmReferences(place.id_ciudad)});
   }));
   app.post('/api/tourism/osm-references/:id',auth,rateLimit({limit:3,windowMs:60_000}),route(async(req,res)=>{
     const place=await getDestination(req.params.id);
     if(!osmReference||!place||!/^c-[1-9]\d*$/.test(place.id)||!place.id_ciudad)return fail(res,404,'Ciudad local no disponible.');
     const object=osmReference.osmKey(req.body?.osmId);
     if(!object)return fail(res,400,'ID OSM inválido.');
     const coordinates=normalizeCoordinates([{lat:place.lat,lon:place.lon},{lat:place.lat,lon:place.lon}]);
     const identity=!coordinates?await cityIdentity?.readCityIdentity(place.id_ciudad):null;
     if(!coordinates&&!identity)return fail(res,422,'La ciudad no tiene coordenadas verificadas para asociar este objeto.');
     if(!tourismUserAgent())return fail(res,503,'Servicio OSM no configurado.');
     try{
       const result=await tourismPois(coordinates?place.lat:identity.lat,coordinates?place.lon:identity.lon);
       if(!result.places.some(item=>item.id===req.body.osmId))return fail(res,422,'El objeto no aparece en el radio y categoría verificados de esta ciudad.');
       const row=await osmReference.saveOsmReference(place.id_ciudad,req.body.osmId,result);
       return res.json({reference:{osmId:`${row.osmType}/${row.osmId}`,sourceUrl:row.sourceUrl,license:row.license,
         consultedAt:row.consultedAt.toISOString()}});
     }catch(error){return fail(res,error.status||503,error.status?error.message:'No se pudo verificar OSM temporalmente.');}
   }));
  app.get('/api/tourism/gastronomy', route(async(req,res)=>{
    const iso = String(req.query.country || '').toUpperCase();

    if (!/^[A-Z]{2}$/.test(iso)) {
        return fail(res,400,'Codigo de pais invalido.');
    }

    const directory = await fetchCountries().catch(()=>countries);

    if (!directory.some(item=>item.code===iso)) {
        return fail(res,404,'Pais no disponible.');
    }

    if (process.env.TRAVELIA_PRISMA_BACKEND==='true') {
        const {prisma}=await import('./config/prisma.js');

        const country=await prisma.country.findUnique({
            where:{isoCode:iso},
            select:{active:true}
        });

        if (country && !country.active) {
            return fail(res,404,'Pais no visible.');
        }
    }

    try {
        const {getGastronomy}=await import('./providers/gastronomy.js');
        const qid=req.query.qid;

        if(qid!==undefined &&
           (typeof qid!=='string' || !/^Q[1-9]\d{0,11}$/.test(qid))) {
            return fail(res,400,'Identificador gastronomico invalido.');
        }

        const kind=req.query.kind===undefined?'dish':req.query.kind;

        if(!['dish','drink'].includes(kind)) {
            return fail(res,400,'Categoria gastronomica invalida.');
        }

        const result=await getGastronomy(iso,kind);

        if(qid===undefined) {
            return res.json(result);
        }

        if(!result.items.some(item=>item.qid===qid)) {
            return fail(res,404,'Alimento fuera de la consulta verificada.');
        }

        const {getGastronomyDetail}=await import(
            './providers/gastronomyDetails.js'
        );

        const detail=await getGastronomyDetail(qid,result.countryQid);

        if(!detail) {
            return fail(res,404,'Identidad gastronomica no verificada.');
        }

        return res.json({detail});
    } catch {
        return fail(res,503,'Informacion gastronomica no disponible temporalmente.');
    }
}));

app.get('/api/tourism/pois',route(async(req,res)=>{
    if(!tourismUserAgent())return res.json({places:[],unavailable:true,message:'Configura el contacto del proyecto para consultar OpenStreetMap.'});
    if(!normalizeCoordinates([{lat:req.query.lat,lon:req.query.lon},{lat:req.query.lat,lon:req.query.lon}]))return fail(res,400,'Coordenadas inválidas.');
     const page=Number(req.query.page||1);
     if(!Number.isSafeInteger(page)||page<1||page>5)return fail(res,400,'Página inválida.');
     const category=String(req.query.category||'todos');
     if(!['todos','gastronomia','naturaleza','patrimonio'].includes(category))return fail(res,400,'Filtro OSM inválido.');
     try{const result=await tourismPois(req.query.lat,req.query.lon);
       const places=filterOsmPlaces(result.places,category);
       return res.json({...result,places:places.slice((page-1)*10,page*10),page,pageSize:10,total:places.length,category,
        truncated:result.places.length===50});}
   catch{return res.json({places:[],unavailable:true,message:'Puntos turísticos no disponibles temporalmente.'});}
 }));
  app.get('/api/tourism/wiki',route(async(req,res)=>{
    if(!tourismUserAgent())return res.json({article:null,unavailable:true,message:'Configura el contacto del proyecto para consultar Wikimedia.'});
    const {osmId,countryCode,lat,lon}=req.query;
    if(!/^(node|way|relation)\/[1-9]\d{0,15}$/.test(osmId||'')||!/^[A-Z]{2}$/.test(countryCode||'')||!normalizeCoordinates([{lat,lon},{lat,lon}]))
      return fail(res,400,'Identificadores del lugar inválidos.');
    try{
      const nearby=await tourismPois(lat,lon);
      const place=nearby.places?.find(item=>item.id===osmId);
      if(!place?.wikidata)return res.json({article:null,message:'No existe un vínculo Wikidata verificable para este objeto OSM.'});
      return res.json({article:await wikiPoi({qid:place.wikidata,countryCode,lat:place.lat,lon:place.lon})});
    }
    catch{return res.json({article:null,unavailable:true,message:'Información editorial no disponible temporalmente.'});}
  }));
 app.get('/api/country-info/:code',route(async(req,res)=>{
  const iso=String(req.params.code||'').toUpperCase();
  if(!/^[A-Z]{2}$/.test(iso))return fail(res,400,'Código de país inválido.');
  const directory=await fetchCountries().catch(()=>countries);
  if(!directory.some(item=>item.code===iso))return fail(res,404,'País no disponible en el directorio.');
  if(process.env.TRAVELIA_PRISMA_BACKEND==='true'){
   const {prisma}=await import('./config/prisma.js');
   const saved=await prisma.country.findUnique({where:{isoCode:iso},select:{active:true}});
   if(saved&&!saved.active)return fail(res,404,'País no visible.');
  }
  const query=String(req.query.city||'').trim();
  if(query.length>80||query&&!/^[\p{L}\p{M}\s.'’-]+$/u.test(query))return fail(res,400,'Búsqueda de ciudades inválida.');
  try{
   const country=await countryDetails(iso);
   let cities={cities:[],consultedAt:null},cityMessage='';
   if(req.query.cities==='1'){
    try{cities=await countryCities(iso,query);}catch{cityMessage='Ciudades no disponibles temporalmente.';}
    if(query.length>=2&&geonamesConfigured()&&!cities.cities.length){
      try{const backup=await geonamesCities(iso,query,1);if(backup?.cities.length){cities=backup;cityMessage='Resultados alternativos GeoNames; no guardados en el catálogo.';}}
      catch{/* Mantener búsqueda countries.dev; no filtrar nombres de usuario a cliente. */}
    }
   }
   if(process.env.TRAVELIA_PRISMA_BACKEND==='true'&&cities.cities.length){
    const {prisma}=await import('./config/prisma.js');
    const hidden=await prisma.city.findMany({where:{active:false,country:{isoCode:iso}},select:{name:true}});
    const blocked=new Set(hidden.map(item=>normalizePlaceName(item.name)));
    cities={...cities,cities:cities.cities.filter(item=>!blocked.has(normalizePlaceName(item.name)))};
   }
   return res.json({country,cities:cities.cities,citiesConsultedAt:cities.consultedAt,...(cityMessage?{cityMessage}:{})});
  }catch{return fail(res,502,'Ficha del país no disponible temporalmente.');}
 }));
if(process.env.TRAVELIA_PRISMA_BACKEND==='true')app.get('/api/cities',route(async(req,res)=>{
 const countryCode=String(req.query.country||'').toUpperCase(),search=String(req.query.search||'').trim();
 const page=Number(req.query.page||1);
 if(countryCode&&!/^[A-Z]{2}$/.test(countryCode)||search.length>80||!Number.isSafeInteger(page)||page<1||page>10000)
  return fail(res,400,'Filtro de ciudades inválido.');
 const {prisma}=await import('./config/prisma.js');
 const where={active:true,country:{active:true,...(countryCode?{isoCode:countryCode}:{})},...(search?{name:{contains:search}}:{})};
 const [total,saved]=await Promise.all([prisma.city.count({where}),prisma.city.findMany({where,include:{country:true},orderBy:{name:'asc'},skip:(page-1)*20,take:20})]);
 let suggestions=[],message='';
 if(search.length>=2&&page===1){
   const remote=await searchWorld(search,countryCode);
   const [hidden,hiddenCities]=await Promise.all([
    prisma.country.findMany({where:{active:false},select:{isoCode:true}}),
    prisma.city.findMany({where:{active:false,...(countryCode?{country:{isoCode:countryCode}}:{})},select:{name:true,country:{select:{isoCode:true}}}})
   ]);
   const hiddenCodes=new Set(hidden.map(item=>item.isoCode));
  suggestions=remote.places.filter(item=>item.placeType==='city'&&!hiddenCodes.has(item.countryCode)&&(!countryCode||item.countryCode===countryCode))
    .filter(item=>!hiddenCities.some(city=>city.country.isoCode===item.countryCode&&normalizePlaceName(city.name)===normalizePlaceName(item.name)))
   .filter(item=>!saved.some(city=>city.country.isoCode===item.countryCode&&normalizePlaceName(city.name)===normalizePlaceName(item.name)))
   .map(item=>({name:item.name,countryCode:item.countryCode,region:item.region,latitude:item.lat,longitude:item.lon,
     provider:item.provider,saved:false}));
  message=remote.message;
 }
 return res.json({cities:saved.map(item=>({id:item.id,name:item.name,countryCode:item.country.isoCode,country:item.country.name,
   region:item.region,latitude:item.latitude==null?null:Number(item.latitude),longitude:item.longitude==null?null:Number(item.longitude),
   provider:item.provider,saved:true})),suggestions,total,page,pageSize:20,...(message?{message}:{})});
}));
app.get('/api/categories',route(async(_req,res)=>{
 if(process.env.TRAVELIA_PRISMA_BACKEND==='true'){
  const {prisma}=await import('./config/prisma.js');
  const items=await prisma.category.findMany({where:{active:true},orderBy:{name:'asc'},select:{name:true}});
  return res.json({categories:[...new Set([...items.map(item=>item.name),'Ciudad','País','Lugar turístico'])],source:'travelia_bd y tipos Photon'});
 }
 return res.json({categories:['Ciudad','Cultura','Naturaleza','Aventura','País','Lugar turístico'],source:'compatibilidad heredada'});
}));

app.get('/api/places', route(async (req,res)=>{
 const q=String(req.query.search||'').trim().replace(/\s+/g,' ').slice(0,80);
 if(q.length<2) return res.json({places:[],source:'none'});
 const local=await getDestinations({q,includeExternal:true});
   const {places:results,message}=await searchWorld(q);
   let remote=results;
   if(process.env.TRAVELIA_PRISMA_BACKEND==='true'){
    const {prisma}=await import('./config/prisma.js');
    const [hidden,hiddenCities]=await Promise.all([
      prisma.country.findMany({where:{active:false},select:{isoCode:true}}),
      prisma.city.findMany({where:{active:false},select:{name:true,country:{select:{isoCode:true}}}})
    ]);
    const codes=new Set(hidden.map(item=>item.isoCode));
    remote=results.filter(item=>!codes.has(item.countryCode)&&!hiddenCities.some(city=>city.country.isoCode===item.countryCode&&normalizePlaceName(city.name)===normalizePlaceName(item.name)));
   }
 const places=mergePlaceSuggestions(rankLocalPlaces(local,q),remote);
  return res.json({places,source:remote.length?'world+mysql':(places.length?'mysql':'none'),...(message?{message}:{})});
}));

app.post('/api/destinations/ensure', rateLimit({limit:10,windowMs:60_000}), route(async (req,res)=>{
  let verified;
  try {verified=jwt.verify(req.body?.proof,SECRET);} catch {return fail(res,400,'La sugerencia venció. Busca el destino nuevamente.');}
  if(verified.purpose!=='place') return fail(res,400,'Sugerencia inválida.');
   try{return res.json({destination:await ensureExternalCity(verified.place)});}
    catch(error){if(error.code==='PLACE_HIDDEN')return fail(res,404,'Este destino no está visible.');if(error.code==='PLACE_NO_CITY')return fail(res,422,'El proveedor no identificó la ciudad de este atractivo. Busca una ciudad cercana.');throw error;}
}));

 app.get('/api/destinations', route(async (req,res)=>{
  const q=String(req.query.search||'').trim().slice(0,80);
  const category=String(req.query.category||'').slice(0,50);
   const country=String(req.query.country||'').slice(0,80);
   const city=String(req.query.city||'').slice(0,160);
   if(process.env.TRAVELIA_READ_ONLY==='true')return res.json({
    destinations:await getDestinations({q,category,country,city,includeExternal:Boolean(q||country||city||req.query.includeExternal==='1')}),
    source:'catalog',message:'Consulta local de solo lectura; búsqueda mundial desactivada en este modo.'
   });
  const directory=country?await fetchCountries().catch(()=>countries):countries;
  const countryCode=directory.find(item=>item.name===country||item.code===country.toUpperCase())?.code||'';
  const countryName=countryCode?countryDisplayName(countryCode):country;
  let message='';
  const found=[];
   if(q || (countryCode && !city)) {
    const remote=await searchWorld(q||countryName,countryCode);
    message=remote.message;
     for(const place of remote.places){
      if(await previewVisible(place))found.push(previewDestination(place));
     }
  }
  const local=await getDestinations({q,category,country:countryName,city,includeExternal:Boolean(q||country||city||req.query.includeExternal==='1')});
   const duplicates=new Set(local.map(place=>`${place.country_code}:${normalizePlaceName(place.name)}`));
   const combined=[...local,...found.filter(place=>!duplicates.has(`${place.country_code}:${normalizePlaceName(place.name)}`)&&
      (!category||category==='Todos'||place.category===category)&&(!countryName||place.country===countryName)&&(!city||[place.city,place.name,place.region].includes(city)))];
   const destinations=[...new Map(combined.map(place=>[place.id,place])).values()];
  return res.json({destinations,source:q||country?'world':'catalog',message});
}));

 app.get('/api/destinations/:id', route(async (req,res)=>{
  if(String(req.params.id).startsWith('preview-')){
    let preview;
    try{preview=jwt.verify(req.params.id.slice(8),SECRET);}catch{return fail(res,404,'Previsualización vencida; busca el lugar de nuevo.');}
    if(preview.purpose!=='destination-preview'||!preview.place||!await previewVisible(preview.place))return fail(res,404,'Destino no visible.');
    return res.json({destination:previewDestination(preview.place)});
  }
 const destination=await getDestination(req.params.id);
 if(!destination) return fail(res,404,'Destino no encontrado.');
 return res.json({destination});
}));

app.post('/api/auth/register', validateZod({ body: registerSchema }, 400), route(async (req,res)=>{
 const name=String(req.body.name||'').trim();
 const email=String(req.body.email||'').trim().toLowerCase();
 const password=String(req.body.password||'');
 if(name.length<2||name.length>120) return fail(res,400,'Ingresa un nombre de 2 a 120 caracteres.');
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length>254) return fail(res,400,'Ingresa un correo válido.');
 if(password.length<8||password.length>100||Buffer.byteLength(password,'utf8')>72) return fail(res,400,'La contraseña debe tener entre 8 y 100 caracteres, sin superar 72 bytes.');
 if(await findUserByEmail(email)) return fail(res,409,'Este correo ya está registrado.');
 const id=randomUUID();
 try {
  const hash=await bcrypt.hash(password,10);
  const u=await createUser({id,name,email,passwordHash:hash});
  return res.status(201).json({user:safeUser(u),token:tokenFor(u)});
 }catch(e){
   if(e.code==='ER_DUP_ENTRY'||e.code==='P2002') return fail(res,409,'Este correo ya está registrado.');
   console.error('No se pudo crear la cuenta:',e.code||e.name);
  return fail(res,500,'No se pudo crear la cuenta.');
 }
}));
app.post('/api/auth/login', validateZod({ body: loginSchema }, 400), route(async (req,res)=>{
 const u=await authenticate(req.body?.email,req.body?.password);
 if(!u)return fail(res,401,'Correo o contraseña incorrectos.');
 if(Number(u.is_active)!==1)return fail(res,403,'La cuenta está desactivada. Contacta al administrador.');
 return res.json({user:safeUser(u),token:tokenFor(u)});
}));
app.get('/api/auth/me', auth, route(async (req,res)=>{
  return res.json({user:safeUser(req.account),sessionType:'user'});
}));

app.post('/api/auth/forgot-password', rateLimit({limit:5}), route(async (req,res)=>{
 const email=String(req.body?.email||'').trim().toLowerCase();
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254) return fail(res,400,'Ingresa un correo válido.');
 if(!mailConfigured()) return fail(res,503,'El envío de correo no está configurado. Contacta al administrador.');
 const user=await findUserByEmail(email);
 let reset=null;
 if(user&&Number(user.is_active)===1){
  reset=newResetToken();
  if(!await storePasswordReset(user.id,reset.hash,reset.expiresAt))reset=null;
 }
 // No esperar al SMTP para responder: su latencia no debe revelar si existe la cuenta.
 res.status(202).json({message:'Si existe una cuenta con ese correo, recibirás un enlace válido por 30 minutos. Revisa también tu carpeta de spam.'});
 if(reset){
  try {await sendResetEmail(email,reset.token);}
  catch {
   try {await discardPasswordReset(reset.hash);}catch {/* No escribir tokens ni errores SMTP completos en registros. */}
   console.error('Recuperación: SMTP no pudo entregar el mensaje. Revisa su configuración.');
  }
 }
}));

app.post('/api/auth/reset-password', rateLimit({limit:10}), route(async (req,res)=>{
 const {token,password}=req.body||{};
 if(!validResetToken(token)) return fail(res,400,'El enlace no es válido o ha vencido. Solicita uno nuevo.');
 if(typeof password!=='string'||password.length<8||password.length>100||Buffer.byteLength(password,'utf8')>72) return fail(res,400,'Usa entre 8 y 100 caracteres, sin superar 72 bytes.');
 const hash=await bcrypt.hash(password,10);
 if(!await consumePasswordReset(resetHash(token),hash)) return fail(res,400,'El enlace no es válido o ha vencido. Solicita uno nuevo.');
 // auth_version se comprueba en MySQL en cada acceso administrativo; invalida
 // también sesiones que ya estaban abiertas antes de restablecer la contraseña.
 return res.json({message:'Contraseña actualizada. Inicia sesión con tu nueva contraseña.'});
}));

function validDate(value) {
 if(typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
 const [year, month, day] = value.split('-').map(Number);
 const date = new Date(Date.UTC(year, month - 1, day));
 return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}
async function validateTrip(payload){
 const {title,startDate,endDate,mode,stops}=payload||{};
 if(typeof title!=='string'||title.trim().length<3||title.trim().length>160) return 'El título debe tener entre 3 y 160 caracteres.';
  if(!validDate(startDate)||!validDate(endDate)) return 'Selecciona fechas válidas.';
 if(startDate>endDate) return 'La fecha final no puede ser anterior a la inicial.';
  if(!['driving','walking','cycling','flight'].includes(mode)) return 'Selecciona un transporte válido.';
 if(!Array.isArray(stops)||stops.length<1||stops.length>10) return 'El itinerario requiere entre 1 y 10 paradas.';
 for(const stop of stops){
  if(!stop||!stop.destination_id||!await getDestination(stop.destination_id)) return 'Hay un destino que no existe.';
   if(stop.visit_date && (!validDate(stop.visit_date)||stop.visit_date<startDate||stop.visit_date>endDate)) return 'La fecha de una parada está fuera del viaje.';
   if(stop.duration_min != null && (!Number.isInteger(Number(stop.duration_min)) || Number(stop.duration_min) < 1 || Number(stop.duration_min) > 1_440)) return 'La duración de una parada debe estar entre 1 y 1440 minutos.';
   if(stop.notes != null && (typeof stop.notes !== 'string' || stop.notes.length > 500)) return 'Las notas de una parada no pueden superar 500 caracteres.';
 }
  return null;
}
async function calculateTripRoute(stops, mode) {
 if (stops.length < 2) return { source: 'not-required', demo: false, totalKm: 0, totalMinutes: 0, geometry: null, segments: [] };
 const coordinates = [];
  for (const stop of stops) {
   const destination = await getDestination(stop.destination_id);
   if(destination.lat==null||destination.lon==null) return {source:'unavailable',demo:false,totalKm:null,totalMinutes:null,geometry:null,segments:[]};
   coordinates.push([destination.lon, destination.lat]);
 }
 return getRoute({ coordinates, mode });
}
app.get('/api/trips', auth, route(async (req,res)=>res.json({trips:await listTrips(req.user.id)})));
app.post('/api/trips', auth, route(async (req,res)=>{
 const error=await validateTrip(req.body);if(error)return fail(res,400,error);
 try{
   const {title,startDate,endDate,mode,stops}=req.body;
   const route=await calculateTripRoute(stops,mode);
   return res.status(201).json({trip:await writeTrip({userId:req.user.id,title:title.trim(),startDate,endDate,mode,stops,route})});
  }catch(e){console.error(e);return fail(res,500,'No se pudo guardar el itinerario.');}
}));
app.get('/api/trips/:id', auth, route(async (req,res)=>{
 const trip=await readTrip(req.params.id,req.user.id);
 if(!trip)return fail(res,404,'Viaje no encontrado.');
 return res.json({trip});
}));
app.put('/api/trips/:id', auth, route(async (req,res)=>{
 if(!await readTrip(req.params.id,req.user.id))return fail(res,404,'Viaje no encontrado.');
 const error=await validateTrip(req.body);if(error)return fail(res,400,error);
 try{
   const {title,startDate,endDate,mode,stops}=req.body;
   const route=await calculateTripRoute(stops,mode);
   const trip=await writeTrip({id:req.params.id,userId:req.user.id,title:title.trim(),startDate,endDate,mode,stops,route});
   return res.json({trip});
  }catch(e){console.error(e);return fail(res,500,'No se pudo actualizar el itinerario.');}
}));
app.post('/api/trips/:id/duplicate', auth, route(async (req,res)=>{
 const prev=await readTrip(req.params.id,req.user.id);
 if(!prev)return fail(res,404,'Viaje no encontrado.');
  const trip=await writeTrip({userId:req.user.id,title:`Copia de ${prev.title}`.slice(0,160),startDate:prev.start_date,endDate:prev.end_date,mode:prev.transport_mode,
   route:{source:prev.route_source,demo:prev.segments.some(s=>Boolean(s.is_demo)),geometry:prev.route_geometry,totalKm:prev.route_total_km,totalMinutes:prev.route_total_minutes,segments:prev.segments.map(s=>({distanceKm:s.estimated_distance_km,durationMinutes:s.estimated_minutes,demo:Boolean(s.is_demo)}))},
   stops:prev.stops.map(s=>({destination_id:s.destination_id,visit_date:s.visit_date,duration_min:s.duration_min,notes:s.notes}))});
 return res.status(201).json({trip});
}));
app.delete('/api/trips/:id', auth, route(async (req,res)=>{
 const changes=await removeTrip(req.params.id,req.user.id);
 if(!changes)return fail(res,404,'Viaje no encontrado.');
 return res.status(204).end();
}));

app.post('/api/routes', route(async (req,res)=>{
 const mode=String(req.body?.mode||'');const coordinates=normalizeCoordinates(req.body?.coordinates);
  if(!coordinates||!['driving','walking','cycling','flight'].includes(mode)) return fail(res,400,'Envía entre 2 y 10 coordenadas válidas y un transporte compatible.');
 try{return res.json(await getRoute({coordinates,mode}));}
 catch{return fail(res,502,'No se pudo calcular el recorrido.');}
}));
app.use('/api/weather',weatherBusinessRouter(route));
app.get('/api/photos', route(async (req,res)=>{
 const query=String(req.query.query||'').trim().replace(/\s+/g,' ');
 const name=String(req.query.name||'').trim().replace(/\s+/g,' ');
 const region=String(req.query.region||'').trim().replace(/\s+/g,' ');
  const country=String(req.query.country||'').trim().replace(/\s+/g,' ');
  const placeType=['country','city','place','destination'].includes(req.query.type)?req.query.type:'city';
 if(name){
  if(name.length<2||name.length>160||region.length>120||country.length>80)return fail(res,400,'Envía una ciudad de 2 a 160 caracteres con una región y país válidos.');
 }else if(query.length<2||query.length>120){
  return fail(res,400,'Ingresa un destino de 2 a 120 caracteres.');
 }
 const requested=Number(req.query.limit||6);
 const limit=Number.isInteger(requested)?Math.min(Math.max(requested,1),8):6;
  return res.json(await getPhotos({query,name,region,country,placeType,limit}));
}));
app.post('/api/photos/:id/download', route(async (req,res)=>{
 const id=String(req.params.id||'');
 if(!/^[A-Za-z0-9_-]{3,80}$/.test(id))return fail(res,400,'Identificador de foto inválido.');
 try{await trackPhotoDownload(id);return res.status(204).end();}
 catch{return fail(res,502,'No se pudo registrar la descarga en Unsplash.');}
}));

}