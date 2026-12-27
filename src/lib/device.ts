/** "Chrome, Windows" from a browser's long description. Null when neither part is known. */
export function deviceOf(agent: string | null | undefined) {
  if (!agent) return null;
  const find = (list: [RegExp, string][]) => list.find(([r]) => r.test(agent))?.[1];
  const browser = find([[/Edg/, "Edge"], [/OPR|Opera/, "Opera"], [/SamsungBrowser/, "Samsung Internet"], [/Firefox|FxiOS/, "Firefox"], [/Chrome|CriOS/, "Chrome"], [/Safari/, "Safari"]]);
  const system = find([[/iPhone/, "iPhone"], [/iPad/, "iPad"], [/Android/, "Android"], [/Windows/, "Windows"], [/Mac OS/, "Mac"], [/CrOS/, "ChromeOS"], [/Linux/, "Linux"]]);
  return [browser, system].filter(Boolean).join(", ") || null;
}
