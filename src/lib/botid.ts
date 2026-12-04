// Vercel BotID — gates abuse-prone server actions / routes. Falls back to
// allow when the `botid` package isn't installed (local dev) or BotID isn't
// enabled on the project. The import is kept opaque to the bundler via a
// variable path so builds succeed without the optional dep.

type BotIdServer = { checkBotId?: () => Promise<{ isBot: boolean }> };

let cached: BotIdServer | null | undefined;

async function load(): Promise<BotIdServer | null> {
  if (cached !== undefined) return cached;
  const pkg = ["botid", "server"].join("/");
  try {
    const mod = (await import(/* @vite-ignore */ /* webpackIgnore: true */ pkg)) as BotIdServer;
    cached = mod ?? null;
  } catch {
    cached = null;
  }
  return cached;
}

export async function checkBot(): Promise<{ isBot: boolean }> {
  const mod = await load();
  if (!mod?.checkBotId) return { isBot: false };
  try {
    return await mod.checkBotId();
  } catch {
    return { isBot: false };
  }
}

export async function hasBotId(): Promise<boolean> {
  return Boolean(await load());
}
