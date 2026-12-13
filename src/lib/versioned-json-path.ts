// Shared by the Vue islands; development retains the ordinary Astro endpoint.
export function versionedJsonPath(path:string,version:string):string{
 if(!version)return path;
 if(!/^[a-f0-9]{64}$/.test(version)||!path.endsWith('.json'))throw Error('Invalid data version');
 return path.slice(0,-5)+'.'+version+'.json';
}
