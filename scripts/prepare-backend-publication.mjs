import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,rm,rmdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

// Crea una rama raíz independiente sin cambiar HEAD, árbol de trabajo ni índice habitual.
// No realiza ninguna operación de red ni incluye historial previo de la aplicación.
const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const backend=join(root,'backend');
const branch='sesion03-backend-only';
const preferredTemp='C:\\Users\\UsuarioRed\\AppData\\Local\\Temp\\opencode';
const git=(args,{cwd=root,env=process.env}={})=>execFileSync('git',args,{cwd,env,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
if(resolve(git(['rev-parse','--show-toplevel']))!==root)throw new Error('No se encontró el repositorio de desarrollo esperado.');
try{git(['show-ref','--verify',`refs/heads/${branch}`]);throw new Error(`La rama ${branch} ya existe; no se sobrescribe.`)}catch(error){
 if(!String(error.message).includes('show-ref')&&error.message.includes('ya existe'))throw error;
}
const temp=await mkdtemp(join(preferredTemp,'travelia-git-index-'));
const index=join(temp,'index');
const env={...process.env,GIT_DIR:join(root,'.git'),GIT_WORK_TREE:backend,GIT_INDEX_FILE:index};
const isolated=args=>git(args,{cwd:backend,env});
try{
 isolated(['read-tree','--empty']);
 // Lista blanca: el SQL heredado sql/phpmyadmin.sql no se incluye.
 isolated(['add','--','.gitignore','.env.example','README.md','package.json','package-lock.json',
  'database/ecoturismo.sql','database/migrations/20261028_admin_recovery.sql','src','scripts','test']);
 const collection=git(['hash-object','-w','--','TRAVELIA_SESION_03.postman_collection.json']);
 isolated(['update-index','--add','--cacheinfo',`100644,${collection},TRAVELIA_SESION_03.postman_collection.json`]);
 const paths=isolated(['ls-files']).split('\n');
 const allowed=path=>['.gitignore','.env.example','README.md','package.json','package-lock.json','TRAVELIA_SESION_03.postman_collection.json',
  'database/ecoturismo.sql','database/migrations/20261028_admin_recovery.sql'].includes(path)||/^(src|scripts|test)\/[\w./-]+\.(js|mjs)$/.test(path);
 if(paths.some(path=>!allowed(path)))throw new Error(`Archivo inesperado en índice temporal: ${paths.filter(path=>!allowed(path)).join(', ')}`);
 if(paths.some(path=>/frontend|\.env$|phpmyadmin|node_modules|REFERENCIA_VISUAL|backups|\.pem|\.key/i.test(path)))throw new Error('Hay rutas privadas o ajenas al backend en el índice temporal.');
 const moduleFolders=new Set(paths.filter(path=>path.startsWith('src/modules/')).map(path=>path.split('/')[2]));
 for(const folder of ['auth','users','countries','cities','categories','attractions','experiences','dishes','weather','trips','itineraries','favorites','admin']){
  if(!moduleFolders.has(folder)||!['routes','controller','service'].every(part=>paths.includes(`src/modules/${folder}/${folder}.${part}.js`)))throw new Error(`Módulo incompleto: ${folder}`);
 }
 for(const sqlPath of ['database/ecoturismo.sql','database/migrations/20261028_admin_recovery.sql']){
  const sql=await readFile(join(backend,sqlPath),'utf8');
  if(/@admin_email|@uandina|@gmail|INSERT\s+(?:IGNORE\s+)?INTO\s+[`"]?users|UPDATE\s+users\s+SET\s+role\s*=/i.test(sql))throw new Error(`Posible dato privado en ${sqlPath}`);
 }
 const tree=isolated(['write-tree']);
 const commit=isolated(['commit-tree',tree,'-m','TRAVELIA: backend independiente de sesion 3']);
 // Actualiza únicamente una referencia nueva; no toca main, HEAD ni su índice.
 git(['update-ref',`refs/heads/${branch}`,commit,'0000000000000000000000000000000000000000']);
 console.log(`Rama local ${branch}: ${commit}`);
 console.log(`${paths.length} archivos seleccionados. Raíz: README.md, package*.json, src/, scripts/, test/, database/, colección Postman.`);
 console.log('No se hizo push ni se modificó el estado de la rama de desarrollo.');
}finally{
 await rm(index,{force:true});
 await rmdir(temp);
}
