import 'dotenv/config';

if (!/^travelia_s03_[a-f0-9]{16}$/.test(process.env.DB_NAME||'') ||
    !['127.0.0.1','localhost','::1'].includes(process.env.DB_HOST||'127.0.0.1') ||
    process.env.TRAVELIA_TEST_DB_CONFIRMED!=='true' ||
    process.env.TRAVELIA_READ_ONLY==='true' || process.env.TRAVELIA_HTTP_ONLY==='true') {
  throw new Error('Pruebas de escritura bloqueadas: ejecuta npm run test:isolated desde backend; crea una base MySQL temporal aislada.');
}
