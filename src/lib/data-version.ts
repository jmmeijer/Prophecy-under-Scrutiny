// Server/build-only. Hash the exact JSON representation emitted by the API routes.
import {createHash} from 'node:crypto';
export function dataVersion(value:unknown):string{
 return createHash('sha256').update(JSON.stringify(value),'utf8').digest('hex');
}
