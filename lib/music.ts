import type { EventType, InvitationTemplate } from "./types";

// Wikimedia кодирует скобки и апостроф в адресах файлов.
const wikiName = (file: string) => encodeURIComponent(file).replace(/[()']/g, c => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

function wikiMp3(dir: string, file: string) {
  const enc = wikiName(file);
  return `https://upload.wikimedia.org/wikipedia/commons/transcoded/${dir}/${enc}/${enc}.mp3`;
}

/** Файл, который на Commons уже загружен как mp3: отдаётся напрямую, без перекодировки. */
function wikiFile(dir: string, file: string) {
  return `https://upload.wikimedia.org/wikipedia/commons/${dir}/${wikiName(file)}`;
}

export const ONLINE_TRACKS: { id: string; ky: string; ru: string; url: string; source?: string; events?: EventType[] }[] = [
  {
    id: "sadyraliev-eki-zhas",
    ky: "Эки жаш · Султан Садыралиев",
    ru: "Эки жаш · Султан Садыралиев",
    // super.kg claims Accept-Ranges but ignores the Range header, which breaks <audio> seeking/loading
    // in most browsers, so this (and the track below) are streamed through /api/music/proxy instead.
    url: "/api/music/proxy?id=sadyraliev-eki-zhas",
    source: "https://www.super.kg/media/download/99449",
    events: ["toi", "wedding"],
  },
  { id: "kyz-uzatuu", ky: "Кыз узатуу · Роза Шакирова", ru: "Кыз узатуу · Роза Шакирова", url: "/api/music/proxy?id=kyz-uzatuu", source: "https://www.super.kg/media/download/152669", events: ["kyz"] },
  { id: "bachelorette-party", ky: "Девочка гуляет · Хабиб", ru: "Девочка гуляет · Хабиб", url: "https://muzem.net/uploads/music/2024/02/Habib_Devochka_gulyaet.mp3", events: ["bachelorette"] },
  { id: "beshik-yry", ky: "Бешик ыры · Салтанат Аширова", ru: "Бешик ыры · Салтанат Аширова", url: "https://kyrgyz-audio.com/wp-content/uploads/mp3/a_153837.mp3", events: ["beshik", "jentek"] },
  { id: "tushoo-kesuu", ky: "Тушоо кесүү · Айпери Кулбаева", ru: "Тушоо кесүү · Айпери Кулбаева", url: "https://kyrgyz-audio.com/wp-content/uploads/mp3/a_275911.mp3", events: ["tushoo"] },
  { id: "tuulgan-kun", ky: "Туулган күн · Урмат Усенов, Неля", ru: "Туулган күн · Урмат Усенов, Неля", url: "/api/music/proxy?id=tuulgan-kun", source: "https://kyrgyz-audio.com/wp-content/uploads/mp3/a_276261.mp3", events: ["birthday", "anniversary", "corporate"] },
  { id: "jaramazan", ky: "Жарамазан · Чубак Сатаев", ru: "Жарамазан · Чубак Сатаев", url: "https://kyrgyz-audio.com/wp-content/uploads/2020/07/chubak_sataev_jaramazan.mp3", events: ["iftar"] },
  {
    id: "canon-gigue",
    ky: "Канон — кылдар",
    ru: "Канон — струнные",
    url: wikiMp3("8/8a", "Canon_and_Gigue_in_D.ogg"),
  },
  {
    id: "canon-piano",
    ky: "Канон — пианино",
    ru: "Канон — пианино",
    url: wikiMp3("6/62", "Pachelbel's_Canon.ogg"),
  },
  {
    id: "wedding-march",
    ky: "Үйлөнүү маршы",
    ru: "Свадебный марш",
    url: wikiMp3("c/cb", "A_Midsummer_Night's_Dream_Op._61_Wedding_March_(Mendelssohn)_European_Archive.ogg"),
  },
  {
    id: "clair",
    ky: "Clair de Lune",
    ru: "Лунный свет",
    url: wikiMp3("b/be", "Clair_de_lune_(Claude_Debussy)_Suite_bergamasque.ogg"),
  },
  {
    id: "gymnopedie",
    ky: "Гимнопедия",
    ru: "Гимнопедия",
    url: wikiMp3("c/ce", "Gymnopédie_no.3.ogg"),
  },
  {
    id: "canon-kmac",
    ky: "Канон (Kevin MacLeod)",
    ru: "Канон (Kevin MacLeod)",
    url: wikiMp3("5/59", "Kevin_MacLeod_-_Canon_in_D_Major.ogg"),
  },
  // Свободные записи Wikimedia Commons: общественное достояние или CC BY (автор указан в названии).
  { id: "bach-air", ky: "Бах · Ария", ru: "Бах · Ария", url: wikiMp3("1/1e", "Air_(Bach).ogg"), events: ["wedding", "toi", "kyz"] },
  { id: "chopin-nocturne", ky: "Шопен · Ноктюрн ми-бемоль мажор", ru: "Шопен · Ноктюрн ми-бемоль мажор", url: wikiFile("8/82", "Nocturne_in_E_flat_major,_Op._9_no._2.mp3"), events: ["wedding", "kyz", "anniversary"] },
  { id: "liszt-liebestraum", ky: "Лист · Махабат кыялдары", ru: "Лист · Грёзы любви", url: wikiMp3("5/59", "PDP-CH_-_Marek_Weber,_piano_-_Liebesträume,_S_541,_R_211_-_Liebestraum_No._3_-_Liszt_-_Hmv-fkx110-2b5802.flac"), events: ["wedding", "kyz"] },
  { id: "tchaikovsky-waltz", ky: "Чайковский · Вальс", ru: "Чайковский · Вальс (Спящая красавица)", url: wikiMp3("9/9e", "PDP-CH_-_Marek_Weber,_piano_-_The_Sleeping_Beauty_Waltz_-_Tchaikovsky_-_Hmv-fkx110-2b4657.flac"), events: ["wedding", "anniversary", "birthday"] },
  { id: "air-strings", ky: "Ария · кылдар", ru: "Ария · струнные", url: wikiFile("e/ec", "Air_-_Air_Force_Strings_-_United_States_Air_Force_Band.mp3"), events: ["wedding", "anniversary"] },
  { id: "ave-maria-band", ky: "Ave Maria · духовой оркестр", ru: "Ave Maria · духовой оркестр", url: wikiFile("3/3a", "Ave_Maria_in_Due_-_Concert_Band_-_United_States_Air_Force_Heritage_of_America_Band.mp3"), events: ["wedding"] },
  { id: "bridal-chorus", ky: "Үйлөнүү хору · Вагнер (Kevin MacLeod)", ru: "Свадебный хор · Вагнер (Kevin MacLeod)", url: wikiMp3("6/67", "Kevin_MacLeod_-_Wagner_Bridal_Chorus_-_piano.ogg"), events: ["wedding"] },
  { id: "schubert-ave-maria", ky: "Ave Maria · Шуберт", ru: "Ave Maria · Шуберт", url: wikiMp3("6/6f", "Franz_Schubert_-_Ellens_dritter_Gesang.oga"), events: ["kyz", "beshik"] },
  { id: "elgar-salut", ky: "Элгар · Махабат салам", ru: "Элгар · Приветствие любви", url: wikiMp3("7/7c", "Edward_Elgar_-_Salut_d'amour,_Op._12_-_Emanuel_Salvador_and_Pau_Casan_(2011).ogg"), events: ["wedding", "anniversary"] },
];

/** Подсказки для поиска: названия песен, файлов у нас нет. Нажатие подставляет название в поиск. */
export const SUGGESTED_SONGS: { group: { ky: string; ru: string }; events: EventType[]; songs: string[] }[] = [
  { group: { ky: "Үйлөнүү тою үчүн", ru: "Для свадьбы" }, events: ["wedding", "toi"], songs: ["Perfect", "A Thousand Years", "All of Me", "Marry You", "Until I Found You", "Пьяное солнце", "Моя любовь", "Сен менин бакытымсың", "Айдай сулуу"] },
  { group: { ky: "Кыз узатуу үчүн", ru: "Для кыз узатуу" }, events: ["kyz"], songs: ["Кыз узатуу", "Кызым", "Апа", "Кызым сага айтам", "Доченька", "Slipping Through My Fingers", "Never Grow Up"] },
];

export const DEFAULT_MUSIC_URL = ONLINE_TRACKS[0].url;

export function defaultMusicForEvent(event: EventType = "wedding") {
  return ONLINE_TRACKS.find(track => track.events?.includes(event))?.url || DEFAULT_MUSIC_URL;
}

export function templateMusicUrl(template: Pick<InvitationTemplate, "format" | "eventTypes" | "canvas">) {
  const saved = template.canvas?.musicUrl;
  return template.format === "photo" ? "" : effectiveMusicUrl(saved === DEFAULT_MUSIC_URL ? "" : saved, true, template.eventTypes[0]);
}

export function effectiveMusicUrl(url?: string, enabled = true, event?: EventType) {
  if (!enabled) return "";
  const value = (url ?? "").trim();
  const fallback = defaultMusicForEvent(event);
  if (youtubeId(value) === "FM3LfQ_urxQ" || /[?&]v=(ozgoche-kun|sadyraliev-eki-zhas)(?:&|$)/.test(value)) return fallback;
  return value || fallback;
}

export type SearchTrack = {
  id: string;
  title: string;
  artist: string;
  url: string;
  cover?: string;
  duration?: number;
};

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function loadAudioDuration(url: string): Promise<number> {
  return new Promise((resolve, reject) => {
    if (!url || youtubeId(url)) {
      reject(new Error("no-duration"));
      return;
    }
    const el = new Audio();
    el.preload = "metadata";
    el.src = url;
    const cleanup = () => {
      el.removeEventListener("loadedmetadata", onLoaded);
      el.removeEventListener("error", onError);
    };
    function onLoaded() {
      cleanup();
      resolve(el.duration);
    }
    function onError() {
      cleanup();
      reject(new Error("duration-failed"));
    }
    el.addEventListener("loadedmetadata", onLoaded);
    el.addEventListener("error", onError);
  });
}

export async function searchOnlineMusic(query: string): Promise<SearchTrack[]> {
  const q = query.trim();
  if (!q || /^https?:\/\//i.test(q)) return [];
  const res = await fetch(`/api/music/search?q=${encodeURIComponent(q)}`);
  if (!res.ok) return [];
  const data = (await res.json()) as { results?: SearchTrack[] };
  return data.results ?? [];
}

export function youtubeId(url: string): string | null {
  if (!url || url.startsWith("data:")) return null;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtu.be") return u.pathname.replace(/^\//, "").split("/")[0] || null;
    if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
      if (u.searchParams.get("v")) return u.searchParams.get("v");
      const parts = u.pathname.split("/").filter(Boolean);
      const i = parts.findIndex((p) => p === "embed" || p === "shorts" || p === "live");
      if (i >= 0) return parts[i + 1] || null;
    }
  } catch {
    return null;
  }
  return null;
}

export function musicLabel(url: string, locale: string): string {
  if (!url) return "";
  url = effectiveMusicUrl(url);
  const track = ONLINE_TRACKS.find((item) => item.url === url || url.includes(item.id));
  if (track) return locale === "ru" ? track.ru : track.ky;
  if (url.includes("Canon_and_Gigue")) return locale === "ru" ? "Канон — струнные" : "Канон — кылдар";
  if (url.includes("Pachelbel")) return locale === "ru" ? "Канон — пианино" : "Канон — пианино";
  if (url.includes("Wedding_March") || url.includes("Midsummer")) {
    return locale === "ru" ? "Свадебный марш" : "Үйлөнүү маршы";
  }
  if (url.includes("Clair_de_lune")) return locale === "ru" ? "Лунный свет" : "Clair de Lune";
  if (url.includes("Gymnop")) return locale === "ru" ? "Гимнопедия" : "Гимнопедия";
  if (url.includes("Kevin_MacLeod") || url.includes("Canon_in_D")) {
    return locale === "ru" ? "Канон (Kevin MacLeod)" : "Канон (Kevin MacLeod)";
  }
  if (url.startsWith("data:")) return locale === "ru" ? "С устройства" : "Түзмөктөн";
  if (youtubeId(url)) return "YouTube";
  return locale === "ru" ? "Ссылка" : "Шилтеме";
}
