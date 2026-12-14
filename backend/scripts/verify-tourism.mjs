import 'dotenv/config';
import {tourismUserAgent} from '../src/providers/tourismContact.js';
import {tourismPois} from '../src/providers/overpass.js';
import {wikiPoi} from '../src/providers/wikimedia.js';

if(!tourismUserAgent()){
  console.error('Configura TRAVELIA_API_CONTACT_EMAIL con un contacto real SOLO en backend/.env; no compartas el valor. No se enviaron solicitudes.');
  process.exitCode=1;
}else{
  const countryCode='PE',lat=-13.5319,lon=-71.9675;
  try{
    const data=await tourismPois(lat,lon);
    console.log(JSON.stringify({provider:'Overpass',status:data.unavailable?'unavailable':'ok',nearby:data.places?.length||0,
      osmBase:data.sourceUpdatedAt||null}));
    const linked=data.places?.find(place=>place.wikidata);
    if(linked){
      const article=await wikiPoi({qid:linked.wikidata,countryCode,lat:linked.lat,lon:linked.lon});
      console.log(JSON.stringify({provider:'Wikimedia',status:article?'verified':'no-verified-article',
        qid:linked.wikidata,language:article?.language||null,photoLicensed:Boolean(article?.photo)}));
    }else console.log('No se encontró un POI con Q de Wikidata en este radio; no se inventó una relación.');
  }catch{
    console.error('Servicio externo temporalmente no disponible; no se imprimieron datos de contacto.');
    process.exitCode=1;
  }
}
