import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {request} from '../api';
import {CountryFavoriteButton} from '../pages/Favorites';

const regionNames=new Intl.DisplayNames(['es'],{type:'region'});
const currencyNames=new Intl.DisplayNames(['es'],{type:'currency'});
const languageNames=new Intl.DisplayNames(['es'],{type:'language'});
const localized=(display,code,fallback)=>{try{return code&&display.of(code)||fallback}catch{return fallback}};

export default function CountryInfo({code,showCities=false}){
   const [info,setInfo]=useState(null),[error,setError]=useState(''),[query,setQuery]=useState(''),[page,setPage]=useState(1),[geo,setGeo]=useState(null),[detail,setDetail]=useState(null),[wiki,setWiki]=useState(null);
   useEffect(()=>{setQuery('');setPage(1);setGeo(null);setDetail(null);setWiki(null)},[code]);
   async function showDetails(city){
     setWiki(null);setDetail({id:city.id,loading:true});
     try{setDetail({id:city.id,...await request(`/geonames/city/${city.id}?country=${encodeURIComponent(code)}`)});}
     catch{setDetail({id:city.id,unavailable:true,message:'Detalle no disponible.'});}
   }
   async function showArticle(city){
     setWiki({id:city.id,loading:true});
     try{setWiki({id:city.id,...await request(`/tourism/geonames-city/${city.id}?country=${encodeURIComponent(code)}`)});}
     catch{setWiki({id:city.id,unavailable:true,message:'Wikipedia no disponible temporalmente.'});}
   }
  useEffect(()=>{
    if(!code){setInfo(null);return;}
    const controller=new AbortController();
    const timer=setTimeout(()=>{
      if(!showCities)setInfo(null);
      request(`/country-info/${encodeURIComponent(code)}${showCities?`?${new URLSearchParams({cities:'1',...(query.trim()?{city:query.trim()}:{})})}`:''}`,
        {signal:controller.signal})
        .then(data=>{setInfo(data);setError('')})
        .catch(err=>{if(!controller.signal.aborted){setInfo(null);setError(err.message)}});
    },query?450:0);
    return()=>{clearTimeout(timer);controller.abort()};
   },[code,query,showCities]);
   useEffect(()=>{
     if(!showCities||query.trim().length<2){setGeo(null);return;}
     const controller=new AbortController();
     setGeo(null);
     const timer=setTimeout(()=>request(`/geonames/cities?${new URLSearchParams({country:code,q:query.trim(),page:String(page)})}`,{signal:controller.signal})
       .then(setGeo).catch(()=>{if(!controller.signal.aborted)setGeo({cities:[],unavailable:true,message:'GeoNames no disponible temporalmente.'})}),450);
     return()=>{clearTimeout(timer);controller.abort()};
   },[code,query,page,showCities]);
  if(!code)return null;
   const item=info?.country;
   const countryName=item?localized(regionNames,code,item.name):'';
   const languages=item?.languageCodes?.length?item.languageCodes.map(({name,code:language})=>localized(languageNames,language,name)):item?.languages||[];
   return <section className="detail-section country-info" aria-label="Información del país">
    <span className="kicker">Datos del país · fuente externa</span>
      <h3>{item?.flag&&<span aria-hidden="true">{item.flag} </span>}{countryName||'Información del país'}</h3>
     {item&&<CountryFavoriteButton code={code}/>}
    {error?<p role="status">Información del país no disponible temporalmente. {error}</p>:!item?<p role="status">Consultando datos del país…</p>:<>
      <dl className="country-info-grid">
        {item.capital&&<div><dt>Capital</dt><dd>{item.capital}</dd></div>}
         {languages.length>0&&<div><dt>Idiomas</dt><dd>{languages.join(', ')}</dd></div>}
         {item.currencies.length>0&&<div><dt>Monedas</dt><dd>{item.currencies.map(m=>`${localized(currencyNames,m.code,m.name)} (${m.code})`).join(', ')} · <Link to="/monedas">Consultar conversor</Link></dd></div>}
         {item.timezones.length>0&&<div><dt>Zonas horarias</dt><dd>{item.timezones.slice(0,2).join(', ')}{item.timezones.length>2&&<details className="country-timezones"><summary>Ver las {item.timezones.length} zonas informadas</summary><ul>{item.timezones.map((zone,index)=><li key={`${zone}-${index}`}>{zone}</li>)}</ul></details>}</dd></div>}
        {item.population!=null&&<div><dt>Población informada</dt><dd>{item.population.toLocaleString('es-PE')}</dd></div>}
        {item.coordinates&&<div><dt>Coordenadas del país</dt><dd>{item.coordinates.lat}, {item.coordinates.lon}</dd></div>}
      </dl>
      {showCities&&<>
          <label className="country-city-search">Buscar ciudades de {countryName} <input className="field-input" type="search" maxLength={80} value={query} onChange={event=>{setPage(1);setGeo(null);setDetail(null);setWiki(null);setInfo(previous=>previous?{...previous,cities:[],cityMessage:'Buscando ciudades…'}:previous);setQuery(event.target.value)}} placeholder="Nombre de ciudad"/></label>
        {info.cityMessage&&<p role="status">{info.cityMessage}</p>}
        {!info.cityMessage?.startsWith('Buscando')&&<ul className="country-city-list">{(info.cities||[]).map(city=><li key={city.id}>
          <strong>{city.name}</strong>{city.population!=null&&<span> · {city.population.toLocaleString('es-PE')} habitantes</span>}
          {city.timezone&&<span> · {city.timezone}</span>}
          {city.region&&<span> · {city.region}</span>}{city.elevation!=null&&<span> · elevación GeoNames: {city.elevation} m</span>}
          {city.source==='GeoNames'&&<span> · GeoNames (resultado alternativo)</span>}
          <span> · <Link to={`/explorar?${new URLSearchParams({pais:new Intl.DisplayNames(['es'],{type:'region'}).of(code),buscar:city.name})}`}>Buscar destino</Link> · <a href={`https://www.openstreetmap.org/?mlat=${city.lat}&mlon=${city.lon}#map=12/${city.lat}/${city.lon}`} target="_blank" rel="noreferrer">Mapa</a></span>
        </li>)}</ul>}
         {!info.cityMessage&&!info.cities?.length&&<p>{query.trim().length===1?'Escribe al menos dos caracteres para buscar.':'No se encontraron ciudades verificadas para esta búsqueda.'}</p>}
         {query.trim().length>=2&&<div aria-label="Ciudades GeoNames">
           <h4>Localidades de GeoNames {geo&&!geo.unavailable?`· página ${page}`:''}</h4>
           {!geo?<p role="status">Consultando GeoNames…</p>:geo.unavailable?<p role="status">{geo.message}</p>:<>
              <ul className="country-city-list">{geo.cities.map(city=><li key={city.id}><strong>{city.name}</strong> · {city.region||code}{city.population!=null?` · ${city.population.toLocaleString('es-PE')} habitantes`:''}{city.elevation!=null?` · ${city.elevation} m`:''} · <a href={city.sourceUrl} target="_blank" rel="noreferrer">GeoNames #{city.id}</a> · <a href={`https://www.openstreetmap.org/?mlat=${city.lat}&mlon=${city.lon}#map=12/${city.lat}/${city.lon}`} target="_blank" rel="noreferrer">Mapa</a> · <Link to={`/explorar?${new URLSearchParams({pais:countryName,buscar:city.name})}`}>Buscar destino</Link> · <button type="button" onClick={()=>showDetails(city)}>Zona horaria y nombres</button> · <button type="button" onClick={()=>showArticle(city)}>Wikipedia verificada</button></li>)}</ul>
             {detail&&<div role="status">{detail.loading?'Consultando detalle…':detail.unavailable?detail.message:<p>{detail.city.name} · {detail.timezone?.id?`Zona horaria: ${detail.timezone.id}`:'Zona horaria no disponible'}{detail.alternateNames?.length?` · Nombres alternativos: ${detail.alternateNames.map(name=>`${name.name} (${name.language})`).join(', ')}`:''}. Datos GeoNames · CC BY 4.0 · consultado: {new Date(detail.consultedAt).toLocaleString('es-PE')}.</p>}</div>}
             {wiki&&<div className="tourism-article" role="status">{wiki.loading?'Verificando identidad y licencia…':wiki.article?<>
               <h4>{wiki.article.title}</h4>{wiki.article.summary&&<p>{wiki.article.summary}</p>}
               <p>Relación {wiki.article.verifiedBy}. Artículo en {wiki.article.language==='es'?'español':'inglés'}: <a href={wiki.article.articleUrl} target="_blank" rel="noreferrer">Wikipedia</a> · <a href={wiki.article.wikidataUrl} target="_blank" rel="noreferrer">Wikidata {wiki.article.qid}</a>. Texto <a href={wiki.article.textLicenseUrl} target="_blank" rel="noreferrer">{wiki.article.textLicense}</a>; autores en <a href={wiki.article.historyUrl} target="_blank" rel="noreferrer">historial de Wikipedia</a>. Consultado: {new Date(wiki.article.consultedAt).toLocaleString('es-PE')}.</p>
               {wiki.article.photo&&<figure><img src={wiki.article.photo.url} loading="lazy" alt={`Imagen asociada en Wikidata con ${wiki.article.title}`}/><figcaption>{wiki.article.photo.author} · <a href={wiki.article.photo.fileUrl} target="_blank" rel="noreferrer">Commons: archivo original</a> · <a href={wiki.article.photo.licenseUrl} target="_blank" rel="noreferrer">{wiki.article.photo.license}</a></figcaption></figure>}
             </>:<p>{wiki.message||'No hay artículo verificable para esta localidad.'}</p>}</div>}
             {!geo.cities.length&&<p>No se encontraron localidades en esta página.</p>}
             <nav className="explore-pagination" aria-label="Páginas GeoNames"><button type="button" disabled={page===1} onClick={()=>setPage(page-1)}>Anterior</button><span>Página {page} · {geo.total} coincidencias comunicadas por GeoNames</span><button type="button" disabled={page>=50||page*10>=geo.total||geo.cities.length===0} onClick={()=>setPage(page+1)}>Siguiente</button></nav>
             <p className="page-note">GeoNames · CC BY 4.0 · consulta: {new Date(geo.consultedAt).toLocaleString('es-PE')}. No se guardan estas ciudades automáticamente.</p>
           </>}
         </div>}
      </>}
      <p className="page-note">Fuente: <a href={item.sourceUrl} target="_blank" rel="noreferrer">countries.dev</a> / <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a> · datos CC BY 4.0 · consulta: {new Date(item.consultedAt).toLocaleString('es-PE')}. La consulta no indica cuándo se actualizó el conjunto de origen. Ciudades y cifras no se guardan automáticamente en TRAVELIA.</p>
    </>}
  </section>;
}
