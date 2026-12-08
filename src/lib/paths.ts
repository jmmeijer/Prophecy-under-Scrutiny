export function sitePath(path = ''): string {
  return import.meta.env.BASE_URL.replace(/\/$/, '') + '/' + path.replace(/^\/+/, '');
}
export function bibleGateway(reference: string): string {
  return 'https://www.biblegateway.com/passage/?' + new URLSearchParams({search: reference, version: 'NRSVUE'});
}
