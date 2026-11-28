/**
 * IndexNow key file: https://www.indexnow.org/documentation. When INDEXNOW_KEY is set, the site
 * serves the key as text at /<key>.txt (next.config.ts rewrites /<name>.txt to
 * /indexnow/<name>, src/app/indexnow/[key]/route.ts), so search engines can check that whoever
 * pings them for this host holds the key. The site never pings: Blog Writer does, on publish.
 */

/** IndexNow keys: 8 to 128 characters, letters, digits and dashes. */
export const INDEXNOW_KEY_PATTERN = /^[A-Za-z0-9-]{8,128}$/u;

/** The configured key, or undefined when it is unset or not a valid key. */
export function indexNowKey(env: Readonly<Record<string, string | undefined>> = process.env): string | undefined {
  const key = env.INDEXNOW_KEY?.trim();
  return key && INDEXNOW_KEY_PATTERN.test(key) ? key : undefined;
}

/** The key file's body for the requested name: the key itself, or undefined (a 404) for any other name. */
export function indexNowKeyFile(
  requested: string,
  env: Readonly<Record<string, string | undefined>> = process.env,
): string | undefined {
  const key = indexNowKey(env);
  return key !== undefined && requested === key ? key : undefined;
}
