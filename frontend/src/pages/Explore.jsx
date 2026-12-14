import {useEffect,useMemo,useState} from 'react';
import {useSearchParams} from 'react-router-dom';
import {Search,SlidersHorizontal,Compass} from 'lucide-react';
import {request} from '../api';
import {DestinationCard,EmptyState} from '../components/Common';
import {continentNames,continentFor} from '../data/continents';
import CountryInfo from '../components/CountryInfo';

const PAGE_SIZE=9;

export default function Explore(){
 const [cats,setCats]=useState(['Todos']);
 const [params,setParams]=useSearchParams();
 const q=params.get('buscar')||'';
 const category=cats.includes(params.get('categoria'))?params.get('categoria'):'Todos';
 const country=params.get('pais')||'Todos';
  const city=params.get('ciudad')||'Todos';
  const continent=continentNames.includes(params.get('continente'))?params.get('continente'):'Todos';
  const page=Math.max(1,Number.parseInt(params.get('pagina')||'1',10)||1);
  const [countryList,setCountryList]=useState([]);
  const [citySearch,setCitySearch]=useState(''),[cityDirectory,setCityDirectory]=useState([]),[citySuggestions,setCitySuggestions]=useState([]);
  const [cityAvailability,setCityAvailability]=useState(''),[cityTotal,setCityTotal]=useState(0);
 const [data,setData]=useState([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const selectedCode=countryList.find(item=>item.name===country)?.code||'';
  const countries=useMemo(()=>['Todos',...new Set([...countryList.filter(item=>continent==='Todos'||(item.continent||continentFor(item.code))===continent).map(item=>item.name),...(country!=='Todos'?[country]:[])])],[countryList,country,continent]);
  const cities=useMemo(()=>['Todos',...new Set([...cityDirectory.map(item=>item.name),...data.map(d=>d.city||(d.category==='Ciudad'?d.name:!d.external?d.region:null)).filter(Boolean),...(city!=='Todos'?[city]:[])])],[cityDirectory,data,city]);
  const visible=useMemo(()=>data.filter(d=>(city==='Todos'||[d.city,d.name,d.region].includes(city))&&(continent==='Todos'||(countryList.find(item=>item.code===(d.country_code||d.countryCode)||item.name===d.country)?.continent||continentFor(d.country_code||d.countryCode))===continent)),[city,data,continent,countryList]);
  const pages=Math.max(1,Math.ceil(visible.length/PAGE_SIZE));
  const sync=(nextQ=q,nextCategory=category,nextCountry=country,nextCity='Todos',nextContinent=continent,nextPage=1)=>{
  const next={};
  if(nextQ)next.buscar=nextQ;
  if(nextCategory!=='Todos')next.categoria=nextCategory;
   if(nextCountry!=='Todos')next.pais=nextCountry;
    if(nextCity!=='Todos')next.ciudad=nextCity;
   if(nextContinent!=='Todos')next.continente=nextContinent;
   if(nextPage>1)next.pagina=String(nextPage);
  setParams(next,{replace:true});
 };

 useEffect(()=>{request('/countries').then(response=>setCountryList(response.countries)).catch(()=>{});},[]);
  useEffect(()=>{request('/categories').then(response=>setCats(['Todos',...response.categories])).catch(()=>{});},[]);

  useEffect(()=>{
   const controller=new AbortController();
   setCityDirectory([]);setCitySuggestions([]);setCityAvailability('');setCityTotal(0);
   if(!selectedCode)return()=>controller.abort();
   const timer=setTimeout(()=>{
    request(`/cities?${new URLSearchParams({country:selectedCode,search:citySearch.trim().slice(0,80)})}`,{signal:controller.signal})
     .then(result=>{setCityDirectory(result.cities||[]);setCitySuggestions(result.suggestions||[]);setCityTotal(result.total||0);
      setCityAvailability(result.message||(!result.total&&!result.suggestions?.length?'No hay ciudades disponibles para este país en el catálogo; escribe una ciudad para consultar la geocodificación.':''));})
     .catch(err=>{if(!controller.signal.aborted)setCityAvailability(err.message||'No se pudo consultar la lista de ciudades.');});
   },citySearch?400:0);
   return()=>{clearTimeout(timer);controller.abort()};
  },[selectedCode,citySearch]);

 useEffect(()=>{
  const controller=new AbortController();
  const timer=setTimeout(()=>{
   setLoading(true);
    request(`/destinations?search=${encodeURIComponent(q)}&category=${encodeURIComponent(category)}&country=${encodeURIComponent(country==='Todos'?'':country)}`,{signal:controller.signal})
     .then(response=>{setData(response.destinations||[]);setMessage(response.message||'');setError('')})
    .catch(requestError=>{
     if(requestError.name==='AbortError')return;
      setData([]);setMessage('');setError(requestError.message);
    })
    .finally(()=>{if(!controller.signal.aborted)setLoading(false)});
  },500);
  return()=>{clearTimeout(timer);controller.abort()};
 },[q,category,country]);

 return <>
  <section className="page-intro explore-intro">
   <div className="container">
    <span className="kicker">Catálogo de destinos</span>
     <h1>Explora destinos sin fronteras.</h1>
      <p>Continente, país, ciudad y lugar: encuentra la información que realmente está disponible para planificar tu próximo viaje.</p>
   </div>
  </section>

  <section className="container explore-content">
   <div className="explore-toolbar">
    <label className="explore-search">
     <Search size={19} aria-hidden="true"/>
      <input aria-label="Buscar país, ciudad o lugar turístico" placeholder="País, ciudad o lugar turístico" maxLength={80} value={q} onChange={event=>sync(event.target.value)}/>
    </label>
     <div className="destination-filters">
       <label className="country-filter"><span>Continente</span><select aria-label="Continente" value={continent} onChange={event=>{setCitySearch('');sync(q,category,'Todos','Todos',event.target.value)}}>{['Todos',...continentNames].map(item=><option key={item}>{item}</option>)}</select></label>
     <div className="category-tabs" role="group" aria-label="Filtrar por categoría">
       {cats.map(item=><button type="button" aria-pressed={category===item} className={category===item?'selected':''} key={item} onClick={()=>sync(q,item)}>{item}</button>)}
     </div>
     <label className="country-filter">
      <span><SlidersHorizontal size={14}/> País</span>
        <select aria-label="País" value={country} onChange={event=>{setCitySearch('');sync(q,category,event.target.value)}}>
       {countries.map(item=><option key={item}>{item}</option>)}
      </select>
      </label>
       <label className="country-filter"><span>Ciudad / región disponible</span><select aria-label="Ciudad o región disponible" value={city} onChange={event=>sync(q,category,country,event.target.value)}>{cities.map(item=><option key={item}>{item}</option>)}</select></label>
       {selectedCode&&<label className="country-filter"><span>Consultar ciudades de {country}</span><input className="field-input" aria-label="Buscar ciudades disponibles" type="search" maxLength={80} value={citySearch} placeholder="Escribe una ciudad" onChange={event=>setCitySearch(event.target.value)}/></label>}
       {selectedCode&&citySuggestions.length>0&&<div className="city-suggestions" role="group" aria-label="Ciudades encontradas mediante geocodificación">{citySuggestions.map(suggestion=><button type="button" key={`${suggestion.countryCode}-${suggestion.name}-${suggestion.latitude}`} onClick={()=>{setCitySearch('');sync(suggestion.name,'Todos',country,'Todos')}}>{suggestion.name} <small>{suggestion.region} · {suggestion.provider==='openweather'?'OpenWeather Geocoding':'Photon / OpenStreetMap'}</small></button>)}</div>}
       {selectedCode&&cityDirectory.length>0&&<p className="api-notice">{cityTotal} ciudades guardadas para esta búsqueda; se muestran hasta 20. Selecciónalas en el filtro de ciudad.</p>}
       {cityAvailability&&<p className="api-notice" role="status">{cityAvailability}</p>}
       {(q||category!=='Todos'||country!=='Todos'||city!=='Todos'||continent!=='Todos')&&<button type="button" className="btn btn-outline" onClick={()=>sync('','Todos','Todos','Todos','Todos')}>Limpiar filtros</button>}
    </div>
   </div>

     {selectedCode&&<CountryInfo key={selectedCode} code={selectedCode} showCities/>}
     <div className="results-header">
    <div>
      <h2>{category==='Todos'?'Todos los destinos':category}</h2>
       <p role="status" aria-live="polite">{loading?'Buscando destinos…':`${visible.length} ${visible.length===1?'resultado disponible':'resultados disponibles'}${visible.length>PAGE_SIZE?` · página ${Math.min(page,pages)} de ${pages}`:''}`}</p>
    </div>
   </div>

   {error?<EmptyState title="No se pudieron cargar los destinos" desc={error}/>:
    loading?<div className="skeleton-grid">{Array.from({length:6}).map((_,index)=><div className="skeleton" key={index}/>)}</div>:
     visible.length?<><div className="explore-grid">{visible.slice((Math.min(page,pages)-1)*PAGE_SIZE,Math.min(page,pages)*PAGE_SIZE).map(destination=><DestinationCard destination={destination} key={destination.id}/>)}</div>{pages>1&&<nav className="explore-pagination" aria-label="Páginas de resultados"><button type="button" disabled={page<=1} onClick={()=>sync(q,category,country,city,continent,page-1)}>Anterior</button><span>Página {Math.min(page,pages)} de {pages}</span><button type="button" disabled={page>=pages} onClick={()=>sync(q,category,country,city,continent,page+1)}>Siguiente</button></nav>}</>:
      <EmptyState icon={Compass} title="No hay lugares disponibles con estos filtros." desc={message||'La agrupación por continente no crea destinos. Elige un país o busca el nombre de una ciudad para consultar los proveedores geográficos.'}/>}

    {message&&<p className="api-notice" role="status">{message}</p>}
     <p className="page-note">Búsqueda mundial: Photon / <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>; respaldo de ciudades: OpenWeather Geocoding. El continente es una agrupación visual de códigos de país, no un registro de catálogo. Las categorías disponibles son las que devuelve la API; gastronomía, selva, playa y otros temas no se filtran como datos si aún no existen. Solo se muestran fotos identificadas; cuando no están disponibles aparece un marcador neutro.</p>
  </section>
 </>;
}
