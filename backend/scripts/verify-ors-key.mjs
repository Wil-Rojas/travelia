import 'dotenv/config';
import {getRoute} from '../src/integrations.js';

if(!process.env.OPENROUTESERVICE_API_KEY){
  console.error('Configura OPENROUTESERVICE_API_KEY en backend/.env (no pegues la clave en la terminal).');
  process.exitCode=1;
}else{
  // Tramo corto sobre vía pública; tres solicitudes como máximo, sin datos de viajeros.
  for(const mode of ['driving','walking','cycling']){
    const result=await getRoute({mode,coordinates:[[-77.0428,-12.0464],[-77.0365,-12.0478]]});
    console.log(JSON.stringify({mode,source:result.source,valid:result.source==='openrouteservice'&&result.geometry?.length>1,
      distanceKm:result.source==='openrouteservice'?result.totalKm:null,
      minutes:result.source==='openrouteservice'?result.totalMinutes:null}));
    if(result.source!=='openrouteservice')process.exitCode=1;
  }
}
