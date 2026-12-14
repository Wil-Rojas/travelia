// Agrupación visual de códigos ISO de /api/countries, sin registros turísticos nuevos.
// Las ubicaciones no incluidas quedan sin continente en lugar de clasificarse al azar.
const groups = {
  'América del Sur': 'AR BO BR CL CO EC FK GF GY PE PY SR UY VE',
  'América del Norte': 'CA GL PM US',
  'América Central y el Caribe': 'AG AI AW BB BL BM BQ BS BZ CR CU CW DM DO GD GP GT HN HT JM KN KY LC MF MQ MS MX NI PA PR SV SX TC TT VC VG VI',
  Europa: 'AD AL AT AX BA BE BG BY CH CY CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SJ SK SM UA VA',
  Asia: 'AE AF AM AZ BD BH BN BT CN GE HK ID IL IN IQ IR JO JP KG KH KP KR KW KZ LA LB LK MM MN MO MV MY NP OM PH PK PS QA SA SG SY TH TJ TL TM TR TW UZ VN YE',
  África: 'AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EG EH ER ET GA GH GM GN GQ GW KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RW SC SD SH SL SN SO SS ST SZ TD TG TN TZ UG ZA ZM ZW',
  Oceanía: 'AS AU CK FJ FM GU KI MH MP NC NF NR NU NZ PF PG PN PW SB TK TO TV UM VU WF WS'
};

export const continentNames=Object.keys(groups);
const byCode=Object.fromEntries(Object.entries(groups).flatMap(([name,codes])=>codes.split(' ').map(code=>[code,name])));
export const continentFor=code=>byCode[code]||null;
