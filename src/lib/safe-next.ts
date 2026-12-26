/** Accepts only paths inside this site, so sign-in links cannot redirect away. */
export function safeNext(next: string | undefined, locale: string) {
  return next && /^\/(id|en)\/[\w\-/?=&%]*$/.test(next) && next.startsWith(`/${locale}/`) ? next : null;
}
