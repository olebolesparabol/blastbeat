import { mkdir, readFile, writeFile } from 'node:fs/promises';
import type { IncomingMessage } from 'node:http';
import path from 'node:path';
import type { Plugin } from 'vite';

type Tree = { [key: string]: number | Tree };

/** Takes over the numbers, and refuses anything that isn't already in the file. */
function merge(saved: Tree, changed: unknown): Tree {
  if (typeof changed !== 'object' || changed === null) throw new Error('Expected an object');
  const values = changed as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(saved).map(([key, old]) => {
      const value = values[key];
      if (typeof old === 'object') return [key, merge(old, value)];
      if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`"${key}" is not a number`);
      return [key, value];
    }),
  );
}

/** One line per group, which is easy to read and gives small diffs. */
const print = (tuning: Tree): string =>
  `{\n${Object.entries(tuning)
    .map(([key, group]) => `  ${JSON.stringify(key)}: ${JSON.stringify(group).replace(/([:,{])/g, '$1 ').replace('}', ' }')}`)
    .join(',\n')}\n}\n`;

async function readJson(request: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > 20_000_000) throw new Error('Too big');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>;
}

const two = (value: number): string => String(value).padStart(2, '0');
function stamp(now = new Date()): string {
  const day = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
  return `${day}_${two(now.getHours())}-${two(now.getMinutes())}-${two(now.getSeconds())}`;
}

/**
 * Lets the game write to the project while `npm run dev` is running: playtest notes into `playtest/`, and the
 * sliders into `src/tuning.json`. It is part of the development server only, never of the published game.
 */
export function playtest(): Plugin {
  let savedAt = 0;
  return {
    name: 'playtest',
    apply: 'serve',
    configureServer({ config, middlewares }) {
      const tuningFile = path.join(config.root, 'src/tuning.json');
      const folder = path.join(config.root, 'playtest');

      const actions: Record<string, (body: Record<string, unknown>) => Promise<string>> = {
        '/__playtest/note': async ({ screenshot, ...note }) => {
          await mkdir(folder, { recursive: true });
          const name = stamp();
          const image = String(screenshot).replace(/^data:image\/png;base64,/, '');
          await writeFile(path.join(folder, `${name}.png`), Buffer.from(image, 'base64'));
          await writeFile(path.join(folder, `${name}.json`), `${JSON.stringify({ status: 'open', ...note }, null, 2)}\n`);
          return name;
        },
        '/__playtest/tuning': async (body) => {
          const saved = JSON.parse(await readFile(tuningFile, 'utf8')) as Tree;
          savedAt = Date.now();
          await writeFile(tuningFile, print(merge(saved, body)));
          return 'saved';
        },
      };

      middlewares.use((request, response, next) => {
        const action = actions[request.url ?? ''];
        // Only from the game's own page. Another website must not be able to write files here.
        const sameSite = request.headers.origin === `http://${request.headers.host}`;
        if (request.method !== 'POST' || !action || !sameSite) return next();
        readJson(request)
          .then(action)
          .then((result) => response.end(result))
          .catch((error: Error) => {
            response.statusCode = 400;
            response.end(error.message);
          });
      });
    },
    // The game already has the numbers it just saved, so don't reload in the middle of a song.
    handleHotUpdate({ file }) {
      if (file.endsWith('tuning.json') && Date.now() - savedAt < 2000) return [];
    },
  };
}
