import {useEffect,useRef,useState} from 'react';
import {request} from '../api';
import {useAuth} from '../context/AuthContext';

export default function TourismInfo({destination}){
   const {user,token}=useAuth();
   const [data,setData]=useState(null),[selected,setSelected]=useState(null),[article,setArticle]=useState(null),[message,setMessage]=useState(''),[page,setPage]=useState(1),[category,setCategory]=useState('todos');
   const [saved,setSaved]=useState([]),[saving,setSaving]=useState(null),[saveError,setSaveError]=useState('');
   const pending=useRef(null);
   const {lat,lon,country_code:countryCode}=destination;
   useEffect(()=>{setPage(1);setSaved([]);setSelected(null);setArticle(null);setSaveError('');},[destination.id]);
   useEffect(()=>{if(!/^c-[1-9]\d*$/.test(destination.id))return;
     let active=true;request(`/tourism/osm-references/${destination.id}`).then(result=>{if(active)setSaved(result.references||[])}).catch(()=>{});
     return()=>{active=false};},[destination.id]);
  useEffect(()=>{
    pending.current?.abort();
      setData(null);setSelected(null);setArticle(null);setMessage('');
    if(lat==null||lon==null||!countryCode)return;
    const controller=new AbortController();
      request(`/tourism/pois?${new URLSearchParams({lat,lon,page,category})}`,{signal:controller.signal})
      .then(setData).catch(()=>{if(!controller.signal.aborted)setData({places:[],unavailable:true})});
    return()=>{controller.abort();pending.current?.abort()};
    },[destination.id,lat,lon,countryCode,page,category]);
   async function inspect(place){
    pending.current?.abort();const controller=new AbortController();pending.current=controller;
    setSelected(place.id);setArticle(null);setMessage('Consultando identidad del lugar y licencia…');
    try{
      const result=await request(`/tourism/wiki?${new URLSearchParams({osmId:place.id,countryCode,lat,lon})}`,{signal:controller.signal});
      if(controller.signal.aborted)return;
      setArticle(result.article);
      setMessage(result.message||(!result.article?'No hay una ficha Wikimedia comprobable para este lugar.':''));
    }catch{if(!controller.signal.aborted)setMessage('No se pudo verificar la ficha Wikimedia en este momento.');}
   }
   async function save(place){setSaving(place.id);setSaveError('');
     try{const {reference}=await request(`/tourism/osm-references/${destination.id}`,{method:'POST',token,body:{osmId:place.id}});
       setSaved(previous=>previous.some(item=>item.osmId===reference.osmId)?previous:[...previous,reference]);}
     catch(error){setSaveError(error.message)}finally{setSaving(null)}
   }
  return <section className="detail-section tourism-info" aria-label="Atractivos cercanos de OpenStreetMap">
    <span className="kicker">Cerca de este lugar</span><h3>Atractivos y servicios identificados</h3>
    <label>Filtrar puntos OSM <select value={category} onChange={event=>{setPage(1);setCategory(event.target.value)}}>
      <option value="todos">Todos</option><option value="gastronomia">Restaurantes, cafés y mercados</option>
      <option value="naturaleza">Naturaleza y senderos</option><option value="patrimonio">Patrimonio y museos</option>
    </select></label><p className="page-note">Son establecimientos o lugares identificados, no platos típicos, experiencias reservables ni disponibilidad comprobada.</p>
    {!data?<p>Consultando puntos cercanos…</p>:data.unavailable?<p role="status">{data.message||'Puntos cercanos no disponibles temporalmente.'}</p>:
      data.places.length?<ul className="tourism-list">{data.places.map(place=><li key={place.id}>
        <strong>{place.name}</strong> · {place.category} <small>({place.tag})</small>
        {place.accessibility&&<span> · Accesibilidad indicada: {place.accessibility}</span>}
        {place.openingHours&&<span> · Horario publicado en OSM: {place.openingHours} (verificar antes de ir)</span>}
         {' '}<a href={place.sourceUrl} target="_blank" rel="noreferrer">Objeto OSM</a>
         {user&&/^c-[1-9]\d*$/.test(destination.id)&&<>{' '}<button type="button" disabled={saving===place.id||saved.some(row=>row.osmId===place.id)} onClick={()=>save(place)}>
           {saved.some(row=>row.osmId===place.id)?'Referencia OSM vinculada':saving===place.id?'Verificando…':'Vincular referencia OSM a ciudad'}</button></>}
        {place.website&&<> · <a href={place.website} target="_blank" rel="noreferrer">Web indicada en OSM</a></>}
        {place.wikidata&&countryCode&&<> · <button type="button" onClick={()=>inspect(place)}>Verificar Wikipedia / Commons</button></>}
      </li>)}</ul>:<p>No se encontraron puntos identificados en el radio consultado; esto no significa que no existan.</p>}
     {data&&!data.unavailable&&data.total>10&&<nav className="explore-pagination" aria-label="Páginas de puntos OSM"><button type="button" disabled={page===1} onClick={()=>setPage(page-1)}>Anterior</button><span>Página {page} de {Math.ceil(data.total/10)}{data.truncated?' · muestra limitada a 50 objetos':''}</span><button type="button" disabled={page*10>=data.total} onClick={()=>setPage(page+1)}>Siguiente</button></nav>}
      {saveError&&<p role="alert">{saveError}</p>}
      {saved.length>0&&<p role="status">{saved.length} referencia(s) OSM vinculada(s) a esta ciudad; solo tipo/ID, URL, licencia ODbL y fechas. No se han guardado nombres, etiquetas ni fotos OSM en fichas editoriales.</p>}
      {selected&&<div className="tourism-article" aria-live="polite">{message&&<p role="status">{message}</p>}{article&&<>
      <h4>{article.title}</h4>{article.summary&&<p>{article.summary}</p>}
      <p>Artículo en {article.language==='es'?'español':'inglés'} · <a href={article.articleUrl} target="_blank" rel="noreferrer">Wikipedia</a> · <a href={article.wikidataUrl} target="_blank" rel="noreferrer">Wikidata {article.qid}</a>. Texto: <a href={article.textLicenseUrl} target="_blank" rel="noreferrer">{article.textLicense}</a>, autoría colectiva de <a href={article.historyUrl} target="_blank" rel="noreferrer">colaboradores de Wikipedia (historial)</a>. Última edición del artículo: {article.articleUpdatedAt?new Date(article.articleUpdatedAt).toLocaleString('es-PE'):'no disponible'}. Consultado: {new Date(article.consultedAt).toLocaleString('es-PE')}.</p>
      {article.photo&&<figure><img loading="lazy" src={article.photo.url} alt={`Imagen asociada en Wikidata con ${article.title}`}/><figcaption>Autor: {article.photo.author} · <a href={article.photo.fileUrl} target="_blank" rel="noreferrer">Archivo Wikimedia Commons</a> · <a href={article.photo.licenseUrl} target="_blank" rel="noreferrer">{article.photo.license}</a>. No es una fotografía genérica.</figcaption></figure>}
    </>}</div>}
    {data&&!data.unavailable&&<p className="page-note"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a> · ODbL; consulta: {new Date(data.consultedAt).toLocaleString('es-PE')}; actualización de la base OSM: {data.sourceUpdatedAt?new Date(data.sourceUpdatedAt).toLocaleString('es-PE'):'no indicada'}. Datos bajo demanda, no guardados automáticamente.</p>}
  </section>;
}
