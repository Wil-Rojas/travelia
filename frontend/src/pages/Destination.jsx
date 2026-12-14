import {useEffect,useState} from 'react';
import {Link,useNavigate,useParams} from 'react-router-dom';
import {ArrowLeft,ArrowRight,MapPin,Clock3,Mountain,CloudSun,Check,Thermometer,Droplets,Wind,Camera} from 'lucide-react';
import {request} from '../api';
import {ApiNotice,DestinationCard,DestinationImage,placeLabel} from '../components/Common';
import {useDestinationPhotos} from '../data/destinationPhotos';
import CountryInfo from '../components/CountryInfo';
import TourismInfo from '../components/TourismInfo';
import GastronomyInfo from '../components/GastronomyInfo';
import CityWikiInfo from '../components/CityWikiInfo';
import {FavoriteButton} from './Favorites';

export default function Destination(){
 const {id}=useParams();
 const navigate=useNavigate();
 const [d,setD]=useState(null);
 const [related,setRelated]=useState([]);
 const [error,setError]=useState('');
  const [weather,setWeather]=useState(null);
  const [cityWikiPhoto,setCityWikiPhoto]=useState(null);
  const [cityGeoLocation,setCityGeoLocation]=useState(null);
  const [nearbyRequested,setNearbyRequested]=useState(false);
  const [savingPreview,setSavingPreview]=useState(false);
  const [previewError,setPreviewError]=useState('');
  const resolvedLat=d?.lat??cityGeoLocation?.lat,resolvedLon=d?.lon??cityGeoLocation?.lon;
  const photoState=useDestinationPhotos(d);

  useEffect(()=>{
    if(!d)return;
    document.title=`${d.name}${d.country?`, ${d.country}`:''} | TRAVELIA`;
    const meta=document.querySelector('meta[name="description"]');
    if(meta)meta.content=`Consulta información disponible y fuentes de ${d.name}${d.country?`, ${d.country}`:''} en TRAVELIA. Planifica tu visita sin precios ni disponibilidad inventados.`;
  },[d?.id,d?.name,d?.country]);

 useEffect(()=>{
  window.scrollTo(0,0);
  let active=true;
   setD(null);setRelated([]);setError('');setWeather(null);setCityWikiPhoto(null);setCityGeoLocation(null);setNearbyRequested(false);setPreviewError('');
  Promise.all([request(`/destinations/${id}`),request('/destinations').catch(()=>({destinations:[]}))])
   .then(([one,all])=>{
    if(!active)return;
    const current=one.destination;
    setD(current);
    const others=all.destinations.filter(destination=>destination.id!==current.id);
    const sameRegion=others.filter(destination=>destination.region===current.region);
    const sameCategory=others.filter(destination=>destination.category===current.category&&!sameRegion.some(item=>item.id===destination.id));
    const picked=[...sameRegion,...sameCategory];
    for(const item of others){
     if(picked.length>=3)break;
     if(!picked.some(pickedItem=>pickedItem.id===item.id))picked.push(item);
    }
    setRelated(picked.slice(0,3));
   })
   .catch(requestError=>{if(active)setError(requestError.message)});
  return()=>{active=false};
 },[id]);

 useEffect(()=>{
   if(!d||resolvedLat==null||resolvedLon==null)return;
  const controller=new AbortController();
  setWeather(null);
   request(`/weather?lat=${encodeURIComponent(resolvedLat)}&lon=${encodeURIComponent(resolvedLon)}`,{signal:controller.signal})
   .then(setWeather)
   .catch(()=>{if(!controller.signal.aborted)setWeather({source:'unavailable',message:'No se pudo consultar el clima en este momento.'})});
  return()=>controller.abort();
  },[d?.id,resolvedLat,resolvedLon]);

 if(error)return <section className="container page-message">
  <span className="kicker">Destino no disponible</span>
  <h1>No pudimos abrir esta ficha.</h1>
  <p>{error}</p>
  <Link className="btn btn-primary" to="/explorar">Volver a explorar</Link>
 </section>;

 if(!d)return <div className="container page-loading"><span>Cargando destino…</span></div>;

 const heroMedia=photoState.hero;
  const gallery=photoState.gallery.length?photoState.gallery:cityWikiPhoto?[{
   src:cityWikiPhoto.url,alt:`Imagen vinculada a ${d.name} en Wikidata`,author:cityWikiPhoto.author,
   photoUrl:cityWikiPhoto.fileUrl,license:cityWikiPhoto.license,licenseUrl:cityWikiPhoto.licenseUrl
  }]:[];
 const forecast=weather?.forecast||[];

 return <>
  <section className="detail-hero">
     <DestinationImage key={d.id} destination={d} priority showNote={false}
       verifiedMedia={photoState.status==='empty'&&cityWikiPhoto?{src:cityWikiPhoto.url,alt:`Imagen vinculada a ${d.name} en Wikidata`}:null}/>
   <div className="detail-shade" aria-hidden="true"/>
   <div className="container detail-hero-inner">
    <Link className="back-link light" to="/explorar"><ArrowLeft size={17}/> Volver a destinos</Link>
    <span className="detail-tag">{d.category}</span>
    <h1>{d.name}</h1>
    <p className="detail-location"><MapPin size={17}/>{placeLabel(d)}</p>
   </div>
     {cityWikiPhoto&&photoState.status==='empty'?<a className="detail-credit" href={cityWikiPhoto.fileUrl} target="_blank" rel="noreferrer">Foto: {cityWikiPhoto.author} · {cityWikiPhoto.license} · Commons</a>:heroMedia?.author
     ?<a className="detail-credit" href={heroMedia.photoUrl||heroMedia.authorUrl} target="_blank" rel="noreferrer">Foto: {heroMedia.author} · {heroMedia.license||'Unsplash'}</a>
      :photoState.status==='empty'?<span className="detail-credit">Imagen del destino pendiente de verificación</span>:null}
  </section>

  <section className="container destination-content">
   <div className="destination-main">
    <div className="destination-intro">
     <span className="kicker">Sobre el destino</span>
      <h2>{d.name}{d.region&&d.region!==d.name?`, ${d.region}`:''}.</h2>
      <p className="detail-desc">{d.description||'Solo se dispone de la ubicación de este lugar; no hay descripción turística verificada.'}</p>
    </div>

    <div className="destination-facts">
      <div><Clock3 size={19}/><span>Tiempo recomendado</span><strong>{d.duration&&d.duration!=='Por definir'?d.duration:'No disponible'}</strong></div>
      <div><Mountain size={19}/><span>Altitud aproximada</span><strong>{d.altitude||(cityGeoLocation?.elevation!=null?`${cityGeoLocation.elevation} m (GeoNames)`:'—')}</strong></div>
      <div><MapPin size={19}/><span>Ubicación</span><strong>{placeLabel(d)}</strong></div>
     </div>
     {cityGeoLocation&&<p className="page-note">Coordenadas GeoNames: {cityGeoLocation.lat}, {cityGeoLocation.lon}{cityGeoLocation.population!=null?` · población: ${cityGeoLocation.population.toLocaleString('es-PE')}`:''}. <a href={cityGeoLocation.sourceUrl} target="_blank" rel="noreferrer">Fuente GeoNames</a> · CC BY 4.0 · consultado: {new Date(cityGeoLocation.consultedAt).toLocaleString('es-PE')}. No se modificó el catálogo almacenado.</p>}
     {d.country_code&&<CountryInfo code={d.country_code}/>}
     {d.country_code&&<GastronomyInfo key={d.id} countryCode={d.country_code} countryName={d.country}/>}
     <CityWikiInfo key={d.id} destination={d} onVerified={({photo,location})=>{setCityWikiPhoto(photo);setCityGeoLocation(location);}}/>
     {d.country_code&&resolvedLat!=null&&resolvedLon!=null&&(d.lat!=null||nearbyRequested?<TourismInfo key={d.id} destination={{...d,lat:resolvedLat,lon:resolvedLon}}/>:
       <section className="detail-section"><h3>Lugares cercanos</h3><p>Consulta OpenStreetMap solo si deseas conocer los puntos identificados junto a esta ciudad.</p><button type="button" onClick={()=>setNearbyRequested(true)}>Consultar lugares cercanos OSM</button></section>)}

    {d.highlights?.length>0&&<section className="detail-section destination-highlights">
     <span className="kicker">Para tu visita</span>
     <h3>Lugares y experiencias</h3>
     <ul className="highlights">
      {d.highlights.map(highlight=><li key={highlight}><Check size={15}/>{highlight}</li>)}
     </ul>
    </section>}

     <section className="detail-section weather-section" aria-label="Clima">
     <div className="detail-section-head">
      <div>
       <span className="kicker">Clima</span>
       <h3>Qué esperar en {d.name}</h3>
       <p>Consulta las condiciones actuales antes de visitar.</p>
      </div>
      <CloudSun size={24} aria-hidden="true"/>
     </div>
     {(weather?.source==='openweather'||weather?.source==='openweather-cache')&&weather.current?<>
      {weather.stale&&<p role="status">{weather.message} Última actualización: {new Date(weather.updatedAt).toLocaleString('es-PE')}.</p>}
      <div className="weather-live">
       <div className="weather-current">
        {weather.current.iconUrl&&<img src={weather.current.iconUrl} alt={weather.current.description}/>}
        <div>
          <span>{weather.stale?'Última lectura guardada':'En este momento'}</span>
         <strong>{weather.current.temperatureC} °C</strong>
         <p>{weather.current.description}</p>
        </div>
       </div>
       <div className="weather-metrics">
          <div><Thermometer size={18}/><span>Sensación térmica</span><strong>{weather.current.feelsLikeC==null?'No disponible':`${weather.current.feelsLikeC} °C`}</strong></div>
          <div><Droplets size={18}/><span>Humedad</span><strong>{weather.current.humidity==null?'No disponible':`${weather.current.humidity}%`}</strong></div>
           <div><Wind size={18}/><span>Viento</span><strong>{weather.current.windKph==null?'No disponible':`${weather.current.windKph} km/h`}</strong></div>
           {weather.current.visibilityKm!=null&&<div><span>Visibilidad informada</span><strong>{weather.current.visibilityKm} km</strong></div>}
        </div>
        {(weather.current.sunriseUtc||weather.current.sunsetUtc)&&<p>Referencias solares del proveedor: {weather.current.sunriseUtc&&`amanecer ${new Date(weather.current.sunriseUtc).toLocaleTimeString('es-PE',{timeZone:'UTC',hour:'2-digit',minute:'2-digit'})} UTC`}{weather.current.sunriseUtc&&weather.current.sunsetUtc?' · ':''}{weather.current.sunsetUtc&&`atardecer ${new Date(weather.current.sunsetUtc).toLocaleTimeString('es-PE',{timeZone:'UTC',hour:'2-digit',minute:'2-digit'})} UTC`}. Verificar para la fecha y ubicación de la consulta.</p>}
       </div>
       {weather.hourly?.length>0&&<><h4>Próximos intervalos de 3 horas (hasta 24 h)</h4><div className="weather-forecast">
         {weather.hourly.map(slot=><div key={slot.utcTime}><strong>{slot.date} · {slot.localTime} (hora local indicada por OpenWeather)</strong>
           <span>{slot.temperatureC} °C</span><small>{slot.description}</small>
           {slot.precipitationProbabilityPercent!=null&&<small>Probabilidad de precipitación: {slot.precipitationProbabilityPercent}%</small>}
           {slot.precipitationMm3h!=null&&<small>Precipitación prevista en 3 h: {slot.precipitationMm3h} mm</small>}</div>)}
       </div></>}
       {forecast.length>0&&<><h4>Muestra cercana al mediodía local; no son máximas ni mínimas diarias</h4><div className="weather-forecast">
       {forecast.map(day=><div key={day.date}>
        <img src={day.iconUrl} alt=""/>
        <strong>{new Date(`${day.date}T12:00:00`).toLocaleDateString('es-PE',{weekday:'long'})}</strong>
         <span>{day.temperatureC??'—'} °C</span>
        <small>{day.description}</small>
       </div>)}
       </div></>}
     </>:<div className="weather-unavailable">
      <CloudSun size={24}/>
      <div><strong>Clima no disponible</strong><p>{weather?.message||'Consultando información meteorológica…'}</p></div>
     </div>}
     <ApiNotice kind="weather" source={weather?.source}/>
    </section>

    <section className="detail-section gallery-section">
     <div className="detail-section-head">
      <div>
       <span className="kicker">Fotografías</span>
       <h3>{d.name} en imágenes</h3>
      </div>
      <Camera size={22} aria-hidden="true"/>
     </div>
     {gallery.length?<div className="photo-gallery">
      {gallery.map((photo,index)=><figure key={`${photo.photoUrl||photo.src}-${index}`}>
       <img src={photo.src} alt={photo.alt||`Fotografía de referencia de ${d.name}`} loading="lazy"/>
       <figcaption>
         {photo.author?'Foto: ':''}
        {photo.authorUrl?<a href={photo.authorUrl} target="_blank" rel="noreferrer">{photo.author}</a>:photo.author}
          {photo.author?' · ':''}<a href={photo.licenseUrl||photo.photoUrl} target="_blank" rel="noreferrer">{photo.license||'Unsplash'}</a>
          {photo.licenseUrl&&<> · <a href={photo.photoUrl} target="_blank" rel="noreferrer">Archivo original Commons</a></>}
       </figcaption>
      </figure>)}
      </div>:<div className="gallery-empty"><span>Este destino no tiene una galería de fotografías identificadas disponible.</span></div>}
       {photoState.source==='unavailable'&&!gallery.length&&<p className="photo-source">No se publican resultados fotográficos no verificados para este lugar.</p>}
     {photoState.source==='local'&&<p className="photo-source">Fotografías del catálogo local con sus créditos correspondientes.</p>}
    </section>
   </div>

   <aside className="destination-aside">
    <div className="aside-block">
     <span className="kicker">Planifica tu visita</span>
     <h2>Incluye {d.name} en tu recorrido.</h2>
     <p>Agrega este destino al planificador y revisa cómo se conecta con el resto de tus paradas.</p>
      <div className="aside-actions">
       <FavoriteButton destination={d}/>
       {d.preview?<div><p>Previsualización: consulta sin guardado automático. Al seleccionar este destino se creará una referencia persistente con la procedencia del proveedor, si está identificada.</p>
        <button className="btn btn-primary full" type="button" disabled={savingPreview} onClick={async()=>{setSavingPreview(true);setPreviewError('');
          try{const {destination}=await request('/destinations/ensure',{method:'POST',body:{proof:d.proof}});navigate(`/planificar?add=${encodeURIComponent(destination.id)}`)}
          catch(e){setPreviewError(e.message)}finally{setSavingPreview(false)}}}> {savingPreview?'Verificando destino…':'Agregar a mi viaje'} <ArrowRight size={16}/></button>
        {previewError&&<p role="alert">{previewError}</p>}</div>:
        <button className="btn btn-primary full" onClick={()=>navigate(`/planificar?add=${d.id}`)}>Agregar a mi viaje <ArrowRight size={16}/></button>}
       {resolvedLat!=null&&resolvedLon!=null?<a className="btn btn-outline full" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${encodeURIComponent(resolvedLat)}&mlon=${encodeURIComponent(resolvedLon)}#map=11/${encodeURIComponent(resolvedLat)}/${encodeURIComponent(resolvedLon)}`}>Ver ubicación</a>:<span>Mapa pendiente de coordenadas verificadas.</span>}
     </div>
    </div>

    <div className="aside-block aside-facts">
     <span className="kicker">Datos prácticos</span>
     <div><span>Categoría</span><strong>{d.category}</strong></div>
     <div><span>Región</span><strong>{d.region}</strong></div>
      <div><span>Tiempo recomendado</span><strong>{d.duration&&d.duration!=='Por definir'?d.duration:'No disponible'}</strong></div>
     <div><span>Altitud</span><strong>{d.altitude||'—'}</strong></div>
    </div>

      <p className="aside-note">{d.external?`Lugar identificado con ${d.provider==='photon'?'Photon / OpenStreetMap':'OpenWeather Geocoding'}. No incluye horarios, precios ni datos turísticos verificados. `:''}El clima se consulta con OpenWeather. Las rutas terrestres usan OpenRouteService o una estimación DEMO; las conexiones aéreas son ilustrativas.</p>
   </aside>
  </section>

  {related.length>0&&<section className="container related-destinations">
   <div className="section-head">
    <div className="section-head-copy">
     <span className="kicker">Sigue explorando</span>
     <h2>Otros lugares del catálogo.</h2>
    </div>
    <Link className="inline-link" to="/explorar">Ver todos los destinos <ArrowRight size={16}/></Link>
   </div>
   <div className="related-grid">
    {related.map(destination=><DestinationCard key={destination.id} destination={destination} compact/>)}
   </div>
  </section>}
 </>;
}
