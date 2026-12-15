import robotsParser from 'robots-parser';

export interface RobotsRules {
  isAllowed(url: string): boolean;
  crawlDelayMs?: number;
}

/** Sitenin robots.txt dosyasını okur; erişilemezse her şeye izin verir */
export async function loadRobots(origin: string, userAgent: string): Promise<RobotsRules> {
  const robotsUrl = `${origin}/robots.txt`;
  try {
    const res = await fetch(robotsUrl, {
      headers: { 'User-Agent': userAgent },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return { isAllowed: () => true };

    const robots = robotsParser(robotsUrl, await res.text());
    const delay = robots.getCrawlDelay(userAgent);
    return {
      isAllowed: (url) => robots.isAllowed(url, userAgent) !== false,
      crawlDelayMs: delay ? delay * 1000 : undefined,
    };
  } catch {
    return { isAllowed: () => true };
  }
}
