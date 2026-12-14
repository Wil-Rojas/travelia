import {cache} from '../integrations.js';
import {tourismUserAgent} from './tourismContact.js';
import {normalizeCommons} from './wikimedia.js';

const WD = 'https://www.wikidata.org/w/api.php';
const COMMONS = 'https://commons.wikimedia.org/w/api.php';
const TTL = 24 * 60 * 60 * 1000;

let busy = false;
let cooldownUntil = 0;

const validQid = value =>
    typeof value === 'string' && /^Q[1-9]\d{0,11}$/.test(value);

function claims(entity,property) {
    const entries = (entity.claims?.[property] || [])
        .filter(item=>item.rank!=='deprecated');

    const preferred = entries.filter(item=>item.rank==='preferred');

    return (preferred.length?preferred:entries)
        .map(item=>item.mainsnak?.datavalue?.value)
        .filter(value=>value!=null);
}

async function api(endpoint,params) {
    if(Date.now()<cooldownUntil) {
        throw new Error('Wikimedia temporalmente limitado');
    }

    const agent = tourismUserAgent();

    if(!agent) {
        throw new Error('Contacto Wikimedia no configurado');
    }

    const response = await fetch(
        `${endpoint}?${new URLSearchParams({
            ...params,format:'json'
        })}`,
        {
            headers:{
                'User-Agent':agent,
                'Accept':'application/json'
            },
            signal:AbortSignal.timeout(10000)
        }
    );

    if(response.status===429 || response.status===503) {
        const retry=response.headers.get('retry-after');
        const delay=retry && /^\d+$/.test(retry)
            ? Number(retry)*1000
            : Date.parse(retry || '')-Date.now();

        cooldownUntil=Date.now()+Math.max(
            60000,Number.isFinite(delay)?delay:0
        );
    }

    if(!response.ok) {
        throw new Error(`Wikimedia HTTP ${response.status}`);
    }

    const data=await response.json();

    if(data.error) {
        throw new Error('Wikimedia no pudo completar la consulta');
    }

    return data;
}

export async function getGastronomyDetail(qid,countryQid) {
    if(!validQid(qid) || !validQid(countryQid)) {
        throw new Error('Identificador invalido');
    }

    return cache(
        `gastronomy-detail:v2:${countryQid}:${qid}`,
        TTL,
        async()=>{
            if(busy) {
                throw new Error('Consulta gastronomica en curso');
            }

            busy=true;

            try {
                const result=await api(WD,{
                    action:'wbgetentities',
                    ids:qid,
                    props:'labels|descriptions|claims|sitelinks',
                    languages:'es|en',
                    sitefilter:'eswiki|enwiki'
                });

                const item=result.entities?.[qid];

                if(!item || item.missing!==undefined || item.id!==qid) {
                    return null;
                }

                const origins=claims(item,'P495')
                    .map(value=>value.id);

                if(!origins.includes(countryQid)) {
                    return null;
                }

                 const relatedIds=[...new Set(
                    [...claims(item,'P186'),...claims(item,'P527')]
                    .map(value=>value.id)
                    .filter(validQid)
                )].slice(0,15);

                 let related=[];

                 if(relatedIds.length) {
                     const entities=await api(WD,{
                        action:'wbgetentities',
                         ids:relatedIds.join('|'),
                        props:'labels',
                        languages:'es|en'
                    });

                     related=relatedIds.map(id=>{
                         const entity=entities.entities?.[id];
                        const label=entity?.labels?.es
                            ||entity?.labels?.en;

                        return {
                            qid:id,
                            name:label?.value||null,
                            language:label?.language||null,
                            properties:['P186','P527'].filter(property=>
    claims(item,property).some(value=>value.id===id)
),
sourceUrl:`https://www.wikidata.org/wiki/${id}`
                        };
                    }).filter(value=>value.name);
                }

                let photo=null;

                const file=claims(item,'P18').find(
                    value=>typeof value==='string'
                    && /^.{1,160}\.(jpe?g|png|webp)$/i.test(value)
                );

                if(file) {
                    const image=await api(COMMONS,{
                        action:'query',
                        prop:'imageinfo',
                        iiprop:'url|extmetadata',
                        iiurlwidth:'640',
                        titles:`File:${file}`
                    });

                    photo=normalizeCommons(image,file);
                }

                const label=item.labels?.es||item.labels?.en;
                const description=item.descriptions?.es
                    ||item.descriptions?.en;

                const wiki=item.sitelinks?.eswiki
                    ||item.sitelinks?.enwiki;

                const language=item.sitelinks?.eswiki?'es':'en';

                return {
                    qid,
                    countryQid,
                    name:label?.value||null,
                    description:description?.value||null,
                    descriptionLanguage:description?.language||null,
                    types:claims(item,'P31')
                        .map(value=>value.id)
                        .filter(validQid),
                     // P186 = material de fabricación y P527 = contiene partes;
                     // ninguna de las dos garantiza ingredientes o una receta.
                     related,
                    photo,
                    wikipedia:wiki?.title
                        ? `https://${language}.wikipedia.org/wiki/${encodeURIComponent(wiki.title.replace(/ /g,'_'))}`
                        : null,
                    sourceUrl:`https://www.wikidata.org/wiki/${qid}`,
                    source:'Wikidata / Wikimedia Commons',
                    license:'CC0',
                    consultedAt:new Date().toISOString()
                };

            } finally {
                busy=false;
            }
        }
    );
}
