import type { StudioData } from '@contentskills/api-schema';
import { json, type Db } from '@contentskills/db';
import type { CatalogIndex } from '@contentskills/library';
import type { ObjectStorage } from '@contentskills/storage';

type Post = StudioData['weeks'][number]['posts'][number];
type CarouselStyle = StudioData['carouselStyles']['custom'][number];
type VideoStyle = StudioData['videoStyles']['themes'][number];
/* Authored JSON from the workspace (a style.json): anything may be missing or the wrong shape. */
/* eslint-disable-next-line @typescript-eslint/no-explicit-any */
type Loose = Record<string, any>;

export interface StudioService {
  data(userId: string): Promise<StudioData>;
  /** Makes a style the default. A video style also becomes the user's style profile for the video editor. */
  setDefault(userId: string, kind: 'carousel' | 'video', id: string): Promise<{ carousel: string; video: string } | 'unknown'>;
}

// Ported from the open-source Brand Studio (skills/personal-brand-os/scripts/open-viewer.mjs): the same reading of
// a brand workspace, on files kept in storage instead of a folder. Names and defaults are the open-source ones.
const BUILTIN_CAROUSELS: Record<string, { label: string; accent: string }> = {
  'editorial-paper': { label: 'Editorial Paper', accent: '#D95D39' },
  'dark-neon': { label: 'Dark Neon', accent: '#38BDF8' },
  'bold-creator': { label: 'Bold Creator', accent: '#FFD23F' },
};
const SLUG = /^[a-z0-9][a-z0-9-_]{0,60}$/i;
// Colours and font names from workspace files end up in style attributes on the page: plain values only.
const COLOR = /^(#[0-9a-f]{3,8}|(rgb|hsl)a?\(\s*[\d.]+%?(\s*[,\s/]\s*[\d.]+%?){2,3}\s*\))$/i;
const FONT = /^[a-z0-9][a-z0-9 ._-]{0,47}$/i;
const LOOK_DEFAULTS: Record<string, string> = { paper: '#FAF7F2', ink: '#18181B', accent: '#F29356', accent2: '#F29356' };
const plain = (pattern: RegExp, value: unknown, fallback: string) => (typeof value === 'string' && pattern.test(value.trim()) ? value.trim() : fallback);
const IMAGE = /\.(png|jpg|jpeg|webp)$/i;
const VIDEO = /\.(mp4|mov|webm)$/i;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_OFFSET: Record<string, number> = { mon: 0, tue: 1, wed: 2, thu: 3, fri: 4, sat: 5, sun: 6 };

const humanize = (slug: string) => slug.replace(/[-_]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
const field = (md: string, label: string) => new RegExp(`\\*\\*${label}:\\*\\*\\s*(.+)`, 'i').exec(md)?.[1]?.trim() ?? '';

/** The brand's name, handle and keyword, from the brief's `**Label:** value` lines. */
export function parseBrandBrief(md: string) {
  const get = (label: string) => field(md, label).replace(/`/g, '').trim();
  return { displayName: get('Display Name') || 'Your Brand', handle: get('Locked Handle') || '@yourhandle', keyword: get('Keyword') || 'GUIDE' };
}

/** A post card (`post.md`): its title, its `**Label:** value` lines and its `## Hook`, `## Caption`, `## Script` sections. */
export function parsePostMd(md: string) {
  const sections: Record<string, string> = {};
  for (const part of md.split(/^##\s+/m).slice(1)) {
    const line = part.indexOf('\n');
    if (line !== -1) sections[part.slice(0, line).trim().toLowerCase()] = part.slice(line + 1).trim();
  }
  return {
    title: /^#\s+(.+)$/m.exec(md)?.[1]?.trim() ?? 'Post',
    day: field(md, 'Day'),
    date: field(md, 'Date'),
    platform: field(md, 'Platform'),
    format: field(md, 'Format'),
    pillar: field(md, 'Pillar'),
    goal: field(md, 'Goal'),
    keyword: field(md, 'DM Keyword').replace(/`/g, ''),
    status: field(md, 'Status') || 'Draft',
    hook: sections.hook ?? sections['hook / title'] ?? '',
    caption: sections.caption ?? sections['post copy'] ?? sections.thread ?? '',
    script: sections.script ?? sections['spoken script'] ?? '',
  };
}

// Calendar days, without a time zone: a week is the same seven days wherever the service runs.
const isoDay = (text: string): Date | null => {
  const match = /(\d{4})-(\d{2})-(\d{2})/.exec(text);
  return match ? new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))) : null;
};
const addDays = (date: Date, days: number) => new Date(date.getTime() + days * 86_400_000);
const toIso = (date: Date) => date.toISOString().slice(0, 10);
const dayLabel = (date: Date) => `${DAYS[date.getUTCDay()]}, ${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`;
function weekLabel(start: Date): string {
  const end = addDays(start, 6);
  const [m1, m2] = [MONTHS[start.getUTCMonth()], MONTHS[end.getUTCMonth()]];
  if (start.getUTCFullYear() !== end.getUTCFullYear()) return `${m1} ${start.getUTCDate()}, ${start.getUTCFullYear()} – ${m2} ${end.getUTCDate()}, ${end.getUTCFullYear()}`;
  return start.getUTCMonth() === end.getUTCMonth() ? `${m1} ${start.getUTCDate()} – ${end.getUTCDate()}, ${end.getUTCFullYear()}` : `${m1} ${start.getUTCDate()} – ${m2} ${end.getUTCDate()}, ${end.getUTCFullYear()}`;
}

export function makeStudioService(deps: { db: Db; storage: ObjectStorage; catalog: CatalogIndex; assetsUrl?: string | null; now?: () => Date }): StudioService {
  const { db, storage, catalog } = deps;
  const now = deps.now ?? (() => new Date());

  /** The workspace as the open-source Studio sees its folder: every file by path, text read on demand, media as links. */
  async function workspace(userId: string) {
    const rows = await db.selectFrom('brand_files').select(['path', 'storage_key']).where('owner_id', '=', userId).where('status', '=', 'ready').orderBy('path').limit(3000).execute();
    const keys = new Map(rows.map((row) => [row.path, row.storage_key]));
    const paths = rows.map((row) => row.path);
    const text = async (path: string) => (keys.has(path) ? ((await storage.readText(keys.get(path)!)) ?? '') : '');
    const object = async (path: string): Promise<Loose | null> => {
      try {
        const parsed = JSON.parse(await text(path)) as unknown;
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Loose) : null;
      } catch {
        return null;
      }
    };
    const link = (path: string) => storage.createDownloadUrl(keys.get(path)!, 3600);
    /** The names directly inside a folder, and the files directly in it. */
    const folders = (dir: string) => [...new Set(paths.filter((path) => path.startsWith(`${dir}/`)).map((path) => path.slice(dir.length + 1).split('/')).filter((parts) => parts.length > 1).map((parts) => parts[0]!))].sort();
    const filesIn = (dir: string) => paths.filter((path) => path.startsWith(`${dir}/`) && !path.slice(dir.length + 1).includes('/')).map((path) => path.slice(dir.length + 1)).sort();
    return { text, object, link, folders, filesIn };
  }

  async function read(userId: string): Promise<StudioData & { styles: Map<string, Loose> }> {
    const [space, user] = await Promise.all([workspace(userId), db.selectFrom('users').select('brand_brief').where('id', '=', userId).executeTakeFirst()]);
    const brief = parseBrandBrief(user?.brand_brief ?? '');
    const activeJson = (await space.object('style/active.json')) ?? {};
    const active = { carousel: typeof activeJson.carousel === 'string' ? activeJson.carousel : 'editorial-paper', video: typeof activeJson.video === 'string' ? activeJson.video : 'editorial' };
    const avatarFile = space.filesIn('style/assets').find((name) => IMAGE.test(name));

    // --- Weeks: weeks/<monday>/calendar.md and one folder per post
    const weeks = await Promise.all(
      space.folders('weeks').map(async (week) => {
        const calendar = await space.text(`weeks/${week}/calendar.md`);
        const start = isoDay(week) ?? isoDay(/\*\*(?:Start Date|Week of):\*\*\s*(\d{4}-\d{2}-\d{2})/i.exec(calendar)?.[1] ?? '') ?? isoDay(toIso(now()))!;
        const posts = await Promise.all(
          space
            .folders(`weeks/${week}`)
            .filter((name) => /^\d{2}-/.test(name))
            .map(async (folder, index): Promise<Post> => {
              const dir = `weeks/${week}/${folder}`;
              const parsed = parsePostMd((await space.text(`${dir}/post.md`)) || `# ${folder}`);
              const key = (parsed.day || folder.split('-')[1] || '').slice(0, 3).toLowerCase();
              const date = isoDay(parsed.date) ?? addDays(start, DAY_OFFSET[key] ?? index);
              const files = space.filesIn(dir);
              const video = files.find((name) => VIDEO.test(name));
              const { date: _written, ...rest } = parsed;
              return {
                folder,
                ...rest,
                dateIso: toIso(date),
                dateLabel: dayLabel(date),
                slides: await Promise.all(files.filter((name) => /^slide-\d+\.(png|jpg|jpeg|webp)$/i.test(name)).map((name) => space.link(`${dir}/${name}`))),
                video: video ? await space.link(`${dir}/${video}`) : null,
                // An X thread is written as "**1/5:** …" paragraphs.
                tweets: parsed.platform.toLowerCase() === 'x' && parsed.caption ? parsed.caption.split(/\n(?=\*\*\d+\/\d+:?\*\*)/).map((tweet) => tweet.replace(/^\*\*\d+\/\d+:?\*\*\s*/, '').trim()).filter(Boolean) : [],
              };
            }),
        );
        return { id: week, startDate: toIso(start), label: weekLabel(start), posts };
      }),
    );
    const allPosts = weeks.flatMap((week) => week.posts);

    // --- Carousel styles: style/carousels/<slug>/ with style.json, instructions.md and sample slides
    const custom: CarouselStyle[] = [];
    for (const id of space.folders('style/carousels')) {
      const dir = `style/carousels/${id}`;
      const [style, instructions] = [(await space.object(`${dir}/style.json`)) ?? {}, (await space.text(`${dir}/instructions.md`)).trim()];
      // A folder named after a starter template counts only once it has instructions of its own.
      if (!SLUG.test(id) || (id in BUILTIN_CAROUSELS && !instructions)) continue;
      let slides = await Promise.all(space.filesIn(dir).filter((name) => IMAGE.test(name) && !/^avatar/i.test(name)).map((name) => space.link(`${dir}/${name}`)));
      // The default style with no samples of its own is shown by the first carousel made in it.
      if (slides.length === 0 && id === active.carousel) slides = allPosts.find((post) => post.slides.length > 0)?.slides ?? [];
      const notes: string[] = Array.isArray(style.notes) ? style.notes.map(String) : [];
      custom.push({
        id,
        label: typeof style.name === 'string' ? style.name : humanize(id),
        desc: String(style.description ?? style.carousel?.graphicStyle ?? notes[0] ?? 'Custom carousel style saved in style/carousels/'),
        isDefault: id === active.carousel,
        slides,
        colors: { paper: plain(COLOR, style.colors?.paper, '#FAF7F2'), ink: plain(COLOR, style.colors?.ink, '#18181B'), accent: plain(COLOR, style.colors?.accent, '#F29356') },
        fonts: { display: plain(FONT, style.fonts?.display, 'Georgia'), text: plain(FONT, style.fonts?.text, 'Inter') },
        instructions: instructions || notes.map((note) => `- ${note}`).join('\n') || `No instructions written yet. Ask your agent to write instructions for the ${id} carousel style.`,
      });
    }
    const activeCustom = custom.find((style) => style.id === active.carousel);
    const accent = plain(COLOR, activeCustom?.colors.accent ?? BUILTIN_CAROUSELS[active.carousel]?.accent, LOOK_DEFAULTS.accent!);

    // --- Video styles: the library's themes, each with the brand's own adjustments (style/videos/<theme>/), and
    // styles of the brand's own (style/videos/<anything else>/), such as one cloned from a reference reel.
    const builtin = catalog.all().filter((collection) => collection.kind === 'theme');
    const themeIds = new Set(builtin.map((theme) => theme.slug));
    const overrides = new Map<string, VideoStyle>();
    const customVideos: VideoStyle[] = [];
    const styles = new Map<string, Loose>();
    for (const id of space.folders('style/videos')) {
      if (!SLUG.test(id)) continue;
      const dir = `style/videos/${id}`;
      const [style, instructions, files] = [(await space.object(`${dir}/style.json`)) ?? {}, (await space.text(`${dir}/instructions.md`)).trim(), space.filesIn(dir)];
      const [video, image] = [files.find((name) => VIDEO.test(name)), files.find((name) => IMAGE.test(name))];
      const base = String(style.video?.baseTheme ?? style.baseTheme ?? (themeIds.has(id) ? id : 'editorial'));
      const record: VideoStyle = {
        id,
        label: typeof style.name === 'string' ? style.name : humanize(id),
        baseTheme: themeIds.has(base) ? base : 'editorial',
        desc: typeof style.description === 'string' ? style.description : 'Custom video style saved in style/videos/',
        colors: { paper: plain(COLOR, style.colors?.paper, '#141414'), ink: plain(COLOR, style.colors?.ink, '#F5EFEA'), accent: plain(COLOR, style.colors?.accent, accent), accent2: plain(COLOR, style.colors?.accent2, accent) },
        fonts: { display: plain(FONT, style.fonts?.display, 'Montserrat'), text: plain(FONT, style.fonts?.text, 'Inter') },
        instructions,
        previewVideo: video ? await space.link(`${dir}/${video}`) : null,
        previewImage: image ? await space.link(`${dir}/${image}`) : null,
        isDefault: id === active.video,
      };
      styles.set(id, style);
      (themeIds.has(id) ? overrides : new Map([[id, record]])).set(id, record);
      if (!themeIds.has(id)) customVideos.push(record);
    }
    const themes = builtin.map((theme): VideoStyle => {
      const look = (theme.manifest.look ?? {}) as Loose;
      const own = overrides.get(theme.slug);
      const thumb = theme.thumb && deps.assetsUrl ? `${deps.assetsUrl}/${theme.thumb}` : null;
      return {
        id: theme.slug,
        label: own?.label ?? theme.title,
        baseTheme: theme.slug,
        desc: own?.desc ?? (theme.summary ?? `The ${theme.title} theme.`).slice(0, 160),
        colors: own?.colors ?? { paper: plain(COLOR, look.surface, '#120c2e'), ink: plain(COLOR, look.ink, '#efeaff'), accent: plain(COLOR, look.accent, '#3dffa8'), accent2: plain(COLOR, look.accent2 ?? look.line, '#ff4fd8') },
        fonts: own?.fonts ?? { display: plain(FONT, look.head, 'Inter'), text: plain(FONT, look.body, 'Inter') },
        instructions: own?.instructions || `# ${theme.title} — Video Style Instructions\n- Base theme: the built-in \`${theme.slug}\` theme.\n- Summary: ${theme.summary ?? 'A built-in video theme.'}`,
        isCustomized: Boolean(own),
        thumbUrl: thumb ?? own?.previewImage ?? null,
        isDefault: theme.slug === active.video,
      };
    });
    const activeVideo = customVideos.find((style) => style.id === active.video) ?? themes.find((style) => style.id === active.video) ?? themes[0];

    return {
      brand: { displayName: brief.displayName, handle: brief.handle, avatar: avatarFile ? await space.link(`style/assets/${avatarFile}`) : null, accent },
      active: {
        carousel: active.carousel,
        carouselLabel: activeCustom?.label ?? BUILTIN_CAROUSELS[active.carousel]?.label ?? humanize(active.carousel),
        video: active.video,
        videoLabel: activeVideo?.label ?? humanize(active.video),
      },
      weeks,
      carouselStyles: { builtin: Object.entries(BUILTIN_CAROUSELS).map(([id, style]) => ({ id, ...style, isDefault: id === active.carousel })), custom },
      videoStyles: { custom: customVideos, themes },
      styles,
    };
  }

  return {
    async data(userId) {
      const { styles: _styles, ...data } = await read(userId);
      return data;
    },

    async setDefault(userId, kind, id) {
      if (!SLUG.test(id)) return 'unknown';
      const data = await read(userId);
      const known = kind === 'carousel' ? [...Object.keys(BUILTIN_CAROUSELS), ...data.carouselStyles.custom.map((style) => style.id)] : [...data.videoStyles.custom, ...data.videoStyles.themes].map((style) => style.id);
      if (!known.includes(id)) return 'unknown';
      const current = { carousel: data.active.carousel, video: data.active.video, [kind]: id };
      const body = `${JSON.stringify(current, null, 2)}\n`;
      const key = `users/${userId}/brand/style/active.json`;
      await storage.putText(key, body, 'application/json; charset=utf-8');
      const values = { status: 'ready' as const, bytes: Buffer.byteLength(body) };
      await db
        .insertInto('brand_files')
        .values({ owner_id: userId, path: 'style/active.json', storage_key: key, content_type: 'application/json; charset=utf-8', ...values })
        .onConflict((conflict) => conflict.columns(['owner_id', 'path']).doUpdateSet(values))
        .execute();

      // A default video style is carried to the video editor, as the open-source Studio does (syncContentskillsProfile):
      // the user's name and handle where they have none yet, and their style profile.
      const chosen = kind === 'video' ? (data.videoStyles.custom.find((style) => style.id === id) ?? data.videoStyles.themes.find((style) => style.id === id)) : undefined;
      const user = chosen ? await db.selectFrom('users').select(['settings', 'style', 'brand_brief']).where('id', '=', userId).executeTakeFirst() : undefined;
      if (chosen && user) {
        const brief = parseBrandBrief(user.brand_brief ?? '');
        const settings = { ...user.settings } as Loose;
        const me = { ...(settings.me ?? {}) } as Record<string, unknown>;
        if (!me.name && brief.displayName !== 'Your Brand') me.name = brief.displayName;
        if (!me.handle && brief.handle !== '@yourhandle') me.handle = brief.handle.replace(/^@/, '');
        if (!me.keyword && brief.keyword !== 'GUIDE') me.keyword = brief.keyword;
        settings.me = me;
        const existing = (user.style ?? {}) as Loose;
        const authored = data.styles.get(id) ?? {};
        const cap = (authored.captions && typeof authored.captions === 'object' ? authored.captions : {}) as Loose;
        const { colors, fonts } = chosen;
        const profile = {
          ...existing,
          name: `${brief.displayName} — ${chosen.label}`,
          theme: chosen.baseTheme,
          made: toIso(now()),
          colors: { accent: colors.accent ?? '#F29356', accent2: colors.accent2 ?? colors.accent ?? '#D97438', accent3: colors.paper ?? '#FAF7F2', ink: colors.ink ?? '#141414', paper: colors.paper ?? '#FAF7F2' },
          fonts: { display: fonts.display ?? 'Georgia', text: fonts.text ?? 'Inter' },
          captions: {
            font: plain(FONT, cap.font, fonts.display ?? 'Montserrat'),
            weight: Number(cap.weight) || 700,
            size: Number(cap.size) || 6.2,
            case: typeof cap.case === 'string' ? cap.case : 'none',
            color: plain(COLOR, cap.color, '#FAF7F2'),
            tracking: -0.01,
            highlight: cap.highlight ?? { mode: 'color', color: colors.accent ?? '#F29356' },
            background: cap.background ?? { mode: 'box', color: plain(COLOR, cap.bg, colors.ink ?? '#141414'), opacity: 0.94, radius: 0.06 },
            future: 'show',
            words: Number(cap.words) || 3,
            shadow: false,
          },
          pace: authored.pace && typeof authored.pace === 'object' ? authored.pace : { cutsPerSecond: 0.4, medianShot: 2.0, textOnScreen: 0.5 },
          prefs: Array.isArray(existing.prefs) ? existing.prefs : [],
          notes: [`Synced from Personal Brand OS (${brief.displayName} / ${brief.handle}).`, `Active video style: ${chosen.label} (base theme: ${chosen.baseTheme}).`],
        };
        await db.updateTable('users').set({ settings: json(settings), style: json(profile) }).where('id', '=', userId).execute();
      }
      return { carousel: current.carousel, video: current.video };
    },
  };
}
