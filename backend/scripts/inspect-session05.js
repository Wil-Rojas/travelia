// Inspección exclusivamente de metadatos y conteos; nunca muestra filas privadas.
import 'dotenv/config';
import mysql from 'mysql2/promise';
import {readFile} from 'node:fs/promises';

const database=process.env.DB_NAME || 'travelia_bd';
if (!['ecoturismo_db','travelia_bd'].includes(database) && !/^travelia_(test|temp)_/.test(database)) throw new Error('Nombre de base no autorizado para inspección.');
const ssl=process.env.DB_SSL_CA_PATH?.trim()
  ? {ca:await readFile(process.env.DB_SSL_CA_PATH.trim()),rejectUnauthorized:true,verifyIdentity:true} : undefined;
let conn;
try {
  conn=await mysql.createConnection({host:process.env.DB_HOST||'127.0.0.1',port:Number(process.env.DB_PORT||3306),
    user:process.env.DB_USER||'root',password:process.env.DB_PASSWORD||'',database,
    ...(ssl?{ssl}:{})});
  const [[db]]=await conn.execute('SELECT DATABASE() AS nombre,@@character_set_database AS codificacion,@@collation_database AS intercalacion,VERSION() AS version');
  const [tables]=await conn.execute('SELECT TABLE_NAME,ENGINE,TABLE_COLLATION FROM information_schema.TABLES WHERE TABLE_SCHEMA=? AND TABLE_TYPE=? ORDER BY TABLE_NAME',[database,'BASE TABLE']);
  const [columns]=await conn.execute('SELECT TABLE_NAME,COLUMN_NAME,COLUMN_TYPE,IS_NULLABLE,COLUMN_KEY,EXTRA FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=? ORDER BY TABLE_NAME,ORDINAL_POSITION',[database]);
  const [keys]=await conn.execute('SELECT TABLE_NAME,INDEX_NAME,COLUMN_NAME,NON_UNIQUE,SEQ_IN_INDEX FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=? ORDER BY TABLE_NAME,INDEX_NAME,SEQ_IN_INDEX',[database]);
  const [relations]=await conn.execute(`SELECT k.TABLE_NAME,k.COLUMN_NAME,k.REFERENCED_TABLE_NAME,k.REFERENCED_COLUMN_NAME,r.DELETE_RULE,r.UPDATE_RULE
    FROM information_schema.KEY_COLUMN_USAGE k JOIN information_schema.REFERENTIAL_CONSTRAINTS r
    ON r.CONSTRAINT_SCHEMA=k.CONSTRAINT_SCHEMA AND r.CONSTRAINT_NAME=k.CONSTRAINT_NAME AND r.TABLE_NAME=k.TABLE_NAME
    WHERE k.TABLE_SCHEMA=? AND k.REFERENCED_TABLE_NAME IS NOT NULL ORDER BY k.TABLE_NAME,k.COLUMN_NAME`,[database]);
  const [constraints]=await conn.execute('SELECT TABLE_NAME,CONSTRAINT_NAME,CONSTRAINT_TYPE FROM information_schema.TABLE_CONSTRAINTS WHERE CONSTRAINT_SCHEMA=? ORDER BY TABLE_NAME,CONSTRAINT_NAME',[database]);
  const counts=[];
  for (const {TABLE_NAME:table} of tables) {
    // Identificadores verificados contra information_schema, nunca del usuario.
    const [[row]]=await conn.query(`SELECT COUNT(*) AS total FROM \`${table.replaceAll('`','``')}\``);
    counts.push({tabla:table,registros:row.total});
  }
  console.log(JSON.stringify({database:db,tables,columns,keys,relations,constraints,counts},null,2));
} catch (error) {
  console.error('Inspección no disponible:',error.code||error.name);
  process.exitCode=1;
} finally {if(conn)await conn.end();}
