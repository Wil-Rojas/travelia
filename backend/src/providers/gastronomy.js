import { cache } from '../integrations.js';
import { tourismUserAgent } from './tourismContact.js';

const ENDPOINT = 'https://query.wikidata.org/sparql';
const TTL = 24 * 60 * 60 * 1000;

let activeRequests = 0;
let cooldownUntil = 0;

async function queryWikidata(query, agent, timeout) {
    if (Date.now() < cooldownUntil) {
        throw new Error('Wikidata en periodo de espera');
    }

    const url = new URL(ENDPOINT);

    url.searchParams.set('query', query);
    url.searchParams.set('format', 'json');

    const response = await fetch(url, {
        headers: {
            'Accept': 'application/sparql-results+json',
            'User-Agent': agent
        },
        signal: AbortSignal.timeout(timeout)
    });

    if (response.status === 429 || response.status === 503) {
        const retry = response.headers.get('retry-after');
        const delay = retry && /^\d+$/.test(retry)
            ? Number(retry) * 1000
            : Date.parse(retry || '') - Date.now();

        cooldownUntil = Date.now() + Math.max(
            60000,
            Number.isFinite(delay) ? delay : 0
        );
    }

    if (!response.ok) {
        throw new Error(`Wikidata HTTP ${response.status}`);
    }

    if (!response.headers.get('content-type')?.includes('json')) {
        throw new Error('Respuesta Wikidata no valida');
    }

    const data = await response.json();

    if (!Array.isArray(data?.results?.bindings)) {
        throw new Error('Respuesta SPARQL invalida');
    }

    return data;
}

function extractQid(value) {
    return /^https?:\/\/www\.wikidata\.org\/entity\/(Q[1-9]\d*)$/
        .exec(value || '')?.[1] || null;
}

async function resolveCountry(countryCode, agent) {
    if (!/^[A-Z]{2}$/.test(countryCode)) {
        throw new Error('Codigo ISO invalido');
    }

    return cache(`gastronomy-country:${countryCode}`, 7 * TTL, async () => {
        const query = `
            SELECT DISTINCT ?country WHERE {
                ?country wdt:P297 "${countryCode}" .
            }
            LIMIT 2
        `;

        const data = await queryWikidata(query, agent, 10000);

        const ids = [...new Set(data.results.bindings
            .map(row => extractQid(row.country?.value))
            .filter(Boolean))];

        if (ids.length !== 1) {
            throw new Error('Identidad de pais no verificada');
        }

        return ids[0];
    });
}

export function buildGastronomyQuery(countryQid,kind='dish') {
    if (!/^Q[1-9]\d*$/.test(countryQid)) {
        throw new Error('Identificador Wikidata invalido');
    }

    return `
        SELECT DISTINCT ?dish ?dishLabel WHERE {
            ?dish wdt:P495 wd:${countryQid} .
            ?dish (wdt:P31/wdt:P279*|wdt:P279+) wd:${kind==="drink"?"Q40050":"Q746549"} .
     FILTER NOT EXISTS { ?dish wdt:P1716 ?brand . }
     FILTER NOT EXISTS { ?dish wdt:P176 ?manufacturer . }
     FILTER NOT EXISTS {
         ?dish wdt:P31 ?brandType .
         VALUES ?brandType { wd:Q431289 wd:Q16323605 }
     }

            SERVICE wikibase:label {
                bd:serviceParam wikibase:language "es,en".
            }
        }
        LIMIT 20
    `;
}

export function normalizeGastronomy(data) {
    const rows = data?.results?.bindings;

    if (!Array.isArray(rows)) {
        throw new Error('Respuesta Wikidata invalida');
    }

    const items = new Map();

    for (const row of rows) {
        const qid = extractQid(row.dish?.value);
        const name = String(row.dishLabel?.value || '').trim();

        if (!qid || !name || name === qid) continue;

        items.set(qid, {
            qid,
            name,
            description: null,
            language: row.dishLabel?.['xml:lang'] || null,
            sourceUrl: `https://www.wikidata.org/wiki/${qid}`
        });
    }

    return [...items.values()].slice(0, 20);
}

export async function getGastronomy(countryCode,kind='dish') {
    if (!['dish','drink'].includes(kind)) {
        throw new Error('Categoria invalida');
    }
    if (!/^[A-Z]{2}$/.test(countryCode)) {
        throw new Error('Codigo ISO invalido');
    }

    const agent = tourismUserAgent();

    if (!agent) {
        throw new Error('Wikimedia no configurado');
    }

    return cache(`gastronomy:v3:${countryCode}:${kind}`, TTL, async () => {
        if (activeRequests >= 2 || Date.now() < cooldownUntil) {
            throw new Error('Proveedor temporalmente ocupado');
        }

        activeRequests++;

        try {
            const countryQid = await resolveCountry(countryCode, agent);

            const data = await queryWikidata(
                buildGastronomyQuery(countryQid,kind),
                agent,
                30000
            );

            return {
                countryCode,
                countryQid,
                kind,
     items: normalizeGastronomy(data).map(item=>({...item,kind})),
                source: 'Wikidata',
                license: 'CC0',
                licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
                consultedAt: new Date().toISOString()
            };
        } finally {
            activeRequests--;
        }
    });
}
