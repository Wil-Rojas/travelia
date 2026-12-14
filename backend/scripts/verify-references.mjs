// Solo lectura: comprueba que las claves foráneas declaradas no tengan huérfanos.
import 'dotenv/config';
import mysql from 'mysql2/promise';

const db=process.env.DB_NAME;
if(db!=='travelia_bd'&&!/^travelia_s03_[a-f0-9]{16}$/.test(db||''))
  throw new Error('Selecciona travelia_bd o una base de prueba aislada.');
const conn=await mysql.createConnection({host:process.env.DB_HOST||'127.0.0.1',port:Number(process.env.DB_PORT||3306),
  user:process.env.DB_USER||'root',password:process.env.DB_PASSWORD||'',database:db});
try{
  const [keys]=await conn.execute(`SELECT TABLE_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
    FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=? AND REFERENCED_TABLE_NAME IS NOT NULL`,[db]);
  let orphans=0;
  for(const key of keys){
    const safe=value=>`\`${value.replaceAll('`','``')}\``;
    const child=safe(key.TABLE_NAME),parent=safe(key.REFERENCED_TABLE_NAME);
    const column=safe(key.COLUMN_NAME),target=safe(key.REFERENCED_COLUMN_NAME);
    const [rows]=await conn.query(`SELECT COUNT(*) AS count FROM ${child} c LEFT JOIN ${parent} p ON c.${column}=p.${target} WHERE c.${column} IS NOT NULL AND p.${target} IS NULL`);
    orphans+=Number(rows[0].count);
  }
  console.log(JSON.stringify({database:db,foreignKeysChecked:keys.length,orphanReferences:orphans}));
  if(orphans)process.exitCode=1;
}finally{await conn.end();}
