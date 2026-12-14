import {useEffect,useState} from 'react';
import {request} from '../api';
import GastronomyInfo from '../components/GastronomyInfo';

const displayNames=new Intl.DisplayNames(['es'],{type:'region'});
function label(country){
 try{return displayNames.of(country.code)||country.name}catch{return country.name}
}

export default function Gastronomy(){
 const [countries,setCountries]=useState([]);
 const [code,setCode]=useState('');
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 const [retry,setRetry]=useState(0);

 useEffect(()=>{
  const controller=new AbortController();
  request('/countries',{signal:controller.signal})
   .then(result=>{if(!controller.signal.aborted){setCountries(result.countries||[]);setError('')}})
   .catch(err=>{if(!controller.signal.aborted)setError(err.message)})
   .finally(()=>{if(!controller.signal.aborted)setLoading(false)});
  return()=>controller.abort();
 },[retry]);

 const country=countries.find(item=>item.code===code);
 return <>
  <section className="page-intro"><div className="container"><span className="kicker">Consulta por país</span><h1>Gastronomía del mundo</h1><p>Explora una muestra limitada de registros de Wikidata. La procedencia nacional y las categorías dependen de lo documentado por esa fuente; no son una guía de recetas ni de alérgenos.</p></div></section>
  <div className="container gastronomy-page">
   <div className="gastronomy-selector">
    <label htmlFor="gastronomy-country">País de consulta</label>
    <select id="gastronomy-country" className="field-input" value={code} disabled={loading||!!error} onChange={event=>setCode(event.target.value)}>
     <option value="">Selecciona un país</option>
     {countries.map(item=><option key={item.code} value={item.code}>{label(item)}</option>)}
    </select>
    <p>Los países provienen del catálogo visible. Solo se consulta Wikidata al elegir «Descubrir gastronomía»; puede no haber resultados para el país seleccionado.</p>
   </div>
   {loading&&<p role="status">Cargando países disponibles…</p>}
   {error&&<div role="alert" className="gastronomy-error"><p>{error}</p><button className="btn btn-outline" type="button" onClick={()=>{setLoading(true);setError('');setRetry(value=>value+1)}}>Reintentar países</button></div>}
   {country&&<GastronomyInfo key={code} countryCode={code} countryName={label(country)}/>}
  </div>
 </>;
}
