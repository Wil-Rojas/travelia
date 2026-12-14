import {useEffect,useRef,useState} from 'react';
import {request} from '../api';
import {Utensils,Coffee,Search,BookOpen} from 'lucide-react';
import './gastronomy.css';

const normalize=value=>String(value||'')
    .normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();

export default function GastronomyInfo({countryCode,countryName}){
    const [kind,setKind]=useState('dish');
    const [search,setSearch]=useState('');
    const [data,setData]=useState(null);
    const [loading,setLoading]=useState(false);
    const [error,setError]=useState('');
    const [selected,setSelected]=useState(null);
    const [detail,setDetail]=useState(null);
    const [detailLoading,setDetailLoading]=useState(false);
    const [detailError,setDetailError]=useState('');
    const listRequest=useRef(null);
    const detailRequest=useRef(null);

    useEffect(()=>()=>{
        listRequest.current?.abort();
        detailRequest.current?.abort();
    },[]);

    function closeDetail(){
        detailRequest.current?.abort();
        setSelected(null);
        setDetail(null);
        setDetailLoading(false);
        setDetailError('');
    }

    async function load(nextKind=kind){
        listRequest.current?.abort();
        closeDetail();

        const controller=new AbortController();
        listRequest.current=controller;

        setKind(nextKind);
        setSearch('');
        setData(null);
        setError('');
        setLoading(true);

        try{
            const params=new URLSearchParams({
                country:countryCode,kind:nextKind
            });
            const result=await request(
                `/tourism/gastronomy?${params}`,
                {signal:controller.signal}
            );
            if(!controller.signal.aborted)setData(result);
        }catch(err){
            if(!controller.signal.aborted)setError(err.message);
        }finally{
            if(!controller.signal.aborted)setLoading(false);
        }
    }

    async function inspect(item){
        if(selected===item.qid){closeDetail();return;}

        closeDetail();
        const controller=new AbortController();
        detailRequest.current=controller;

        setSelected(item.qid);
        setDetailLoading(true);

        try{
            const params=new URLSearchParams({
                country:countryCode,kind,qid:item.qid
            });
            const result=await request(
                `/tourism/gastronomy?${params}`,
                {signal:controller.signal}
            );
            if(!controller.signal.aborted)setDetail(result.detail);
        }catch(err){
            if(!controller.signal.aborted)setDetailError(err.message);
        }finally{
            if(!controller.signal.aborted)setDetailLoading(false);
        }
    }

    const items=(data?.items||[]).filter(item=>
        normalize(item.name).includes(normalize(search))
    );

    return <section className="detail-section gastro"
        aria-label="Gastronomía">

        <header className="gastro-header">
            <Utensils size={30} aria-hidden="true"/>
            <div>
                <span className="kicker">Cultura y gastronomía</span>
                <h3>Sabores de {countryName||countryCode}</h3>
                <p>Conoce las preparaciones y bebidas
                asociadas a este país.</p>
            </div>
        </header>

        <div className="gastro-tabs"
            role="group" aria-label="Categoría gastronómica">
            <button type="button"
                aria-pressed={kind==='dish'}
                disabled={loading}
                onClick={()=>load('dish')}>
                <Utensils size={18}/> Preparaciones
            </button>
            <button type="button"
                aria-pressed={kind==='drink'}
                disabled={loading}
                onClick={()=>load('drink')}>
                <Coffee size={18}/> Bebidas
            </button>
        </div>

        {!data&&!loading&&!error&&
            <button className="btn btn-primary" type="button"
                onClick={()=>load()}>
                Descubrir gastronomía
            </button>}

        {loading&&<p role="status">Consultando Wikidata...</p>}

        {error&&<>
            <p role="alert">{error}</p>
            <button className="btn btn-outline" type="button" onClick={()=>load()}>
                Volver a intentar
            </button>
        </>}

        {data&&<>
            <label className="gastro-search">
                <Search size={18} aria-hidden="true"/>
                <input type="search"
                    aria-label="Buscar alimento"
                    placeholder="Buscar por nombre"
                    value={search}
                    onChange={event=>setSearch(event.target.value)}/>
            </label>

            <p role="status">{items.length} resultados de esta muestra.</p>

            <div className="gastro-grid">
                {items.map(item=><article className="gastro-card"
                    key={item.qid}>

                    <div className="gastro-card-symbol">
                        {kind==='drink'?
                            <Coffee size={30} aria-hidden="true"/>:
                            <Utensils size={30} aria-hidden="true"/>}
                    </div>

                    <div className="gastro-card-body">
                        <span className="gastro-category">
                            {kind==='drink'?'Bebida':'Preparación'}
                        </span>
                        <h4>{item.name}</h4>

                        <button type="button"
                            className="gastro-action"
                            aria-expanded={selected===item.qid}
                            disabled={detailLoading}
                            onClick={()=>inspect(item)}>
                            {selected===item.qid?
                            'Ocultar ficha':'Ver ficha gastronómica'}
                        </button>

                        <a href={item.sourceUrl}
                            target="_blank" rel="noreferrer">
                            Fuente Wikidata
                        </a>
                    </div>
                </article>)}
            </div>

            {!items.length&&<p role="status">
                {data.items?.length?'No se encontraron coincidencias en esta muestra.':'Wikidata no devolvió registros para estos criterios. Esto no implica que el país carezca de gastronomía documentada.'}
            </p>}

            {selected&&<div className="gastro-detail"
                aria-live="polite" aria-busy={detailLoading}>
                {detailLoading&&<p>Consultando ficha...</p>}
                {detailError&&<p role="alert">{detailError}</p>}
                {detail&&<>
                    <h4>{detail.name||selected}</h4>

                    {detail.photo&&<figure>
                        <img loading="lazy"
                            src={detail.photo.url}
                            alt={`Imagen asociada a ${detail.name||selected}`}
                            referrerPolicy="no-referrer"/>
                        <figcaption>
                            Autor: {detail.photo.author} ·
                            <a href={detail.photo.licenseUrl}
                                target="_blank" rel="noreferrer">
                                {detail.photo.license}
                            </a> ·
                            <a href={detail.photo.fileUrl}
                                target="_blank" rel="noreferrer">
                                Archivo original
                            </a>
                        </figcaption>
                    </figure>}

                    {!detail.photo&&<p>
                        Fotografía con licencia verificada no disponible.
                    </p>}

                    <p>{detail.description||'Descripción no disponible.'}</p>

                     <h5>Materiales y partes registrados en Wikidata</h5>

                    <div className="gastro-ingredients">
                         {(detail.related||detail.ingredients||[]).map(item=><a
                            key={item.qid}
                            href={item.sourceUrl}
                            target="_blank"
                            rel="noreferrer">
                            {item.name}
                             <small>{item.properties?.map(property=>property==='P186'?'material (P186)':'parte (P527)').join(' / ')}</small>
                        </a>)}
                    </div>

                     {!(detail.related||detail.ingredients||[]).length&&
                         <p>Sin relaciones de composición registradas disponibles.</p>}

                    <p className="page-note">
                         P186 identifica materiales; P527, partes de una entidad.
                         Estas relaciones no confirman ingredientes culinarios ni cantidades.
                         No son una receta ni una guía de alérgenos.
                    </p>

                    {detail.wikipedia&&<a className="gastro-wiki"
                        href={detail.wikipedia}
                        target="_blank" rel="noreferrer">
                        <BookOpen size={18}/> Leer más en Wikipedia
                    </a>}

                    <p className="page-note">
                        Consultado: {new Date(detail.consultedAt)
                            .toLocaleString('es-PE')}
                    </p>

                    <button type="button"
                        onClick={closeDetail}>Cerrar ficha</button>
                </>}
            </div>}

            <p className="page-note">
                Datos: <a href="https://www.wikidata.org/"
                    target="_blank" rel="noreferrer">Wikidata</a> ·
                <a href={data.licenseUrl} target="_blank"
                    rel="noreferrer"> CC0</a>.
                Muestra no exhaustiva; el origen nacional no acredita
                una tradición exclusiva de esta ciudad.
            </p>
        </>}
    </section>;
}
