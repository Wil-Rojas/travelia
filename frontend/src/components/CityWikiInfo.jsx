import {useState} from 'react';
import {request} from '../api';
import {useAuth} from '../context/AuthContext';

export default function CityWikiInfo({destination,onVerified}){
  const {user,token}=useAuth();
  const [data,setData]=useState(null),[loading,setLoading]=useState(false);
  const [identity,setIdentity]=useState(null),[saveError,setSaveError]=useState(''),[saving,setSaving]=useState(false);
  if(destination.category!=='Ciudad'||!destination.country_code)return null;
  async function load(){
    setLoading(true);
    try{const result=await request(`/tourism/destination-city/${encodeURIComponent(destination.id)}`);
      setData(result);if(result.article){onVerified?.({photo:result.article.photo,location:result.location});
        if(/^c-[1-9]\d*$/.test(destination.id))request(`/tourism/identity/city/${destination.id}`)
          .then(saved=>setIdentity(saved.identity)).catch(()=>{});}}
    catch{setData({article:null,unavailable:true,message:'Información editorial no disponible.'});}
    finally{setLoading(false);}
  }
  const article=data?.article;
  return <section className="detail-section tourism-article" aria-label="Artículo verificado de la ciudad">
    <span className="kicker">Historia y cultura · fuente editorial</span><h3>Conoce {destination.name}</h3>
    {!data?<button type="button" onClick={load} disabled={loading}>{loading?'Verificando identificadores…':'Consultar Wikipedia y Commons'}</button>:
      article?<>
        <p>{article.summary||'El artículo no ofrece un extracto reutilizable.'}</p>
        <p>{article.verifiedBy} · <a href={article.wikidataUrl} target="_blank" rel="noreferrer">Wikidata {article.qid}</a> · <a href={article.articleUrl} target="_blank" rel="noreferrer">Wikipedia ({article.language})</a>. Texto <a href={article.textLicenseUrl} target="_blank" rel="noreferrer">{article.textLicense}</a>; <a href={article.historyUrl} target="_blank" rel="noreferrer">historial y autores</a>. Consulta: {new Date(article.consultedAt).toLocaleString('es-PE')}.</p>
         {article.photo&&<figure><img loading="lazy" src={article.photo.url} alt={`Imagen vinculada a ${destination.name} por Wikidata ${article.qid}`}/><figcaption>{article.photo.author} · <a href={article.photo.fileUrl} target="_blank" rel="noreferrer">Archivo original Commons</a> · <a href={article.photo.licenseUrl} target="_blank" rel="noreferrer">{article.photo.license}</a></figcaption></figure>}
         {user&&/^c-[1-9]\d*$/.test(destination.id)&&<div><button type="button" disabled={saving} onClick={async()=>{setSaving(true);setSaveError('');
           try{const saved=await request(`/tourism/identity/city/${destination.id}`,{method:'POST',token});setIdentity(saved.identity)}
           catch(error){setSaveError(error.message)}finally{setSaving(false)}}}>{saving?'Verificando antes de guardar…':'Guardar identidad GeoNames/Wikidata verificada'}</button>
           {identity&&<p role="status">Identidad GeoNames #{identity.geonamesId} · Wikidata {identity.wikidataId} guardada. <a href={identity.sourceUrl} target="_blank" rel="noreferrer">GeoNames</a> · {identity.license} · consultado: {new Date(identity.consultedAt).toLocaleString('es-PE')}. La ficha editorial y la fotografía no se almacenaron.</p>}
           {saveError&&<p role="alert">{saveError}</p>}</div>}
      </>:<p role="status">{data.message||'No hay un artículo con identificador externo y geografía verificables para esta ciudad.'}</p>}
  </section>;
}
