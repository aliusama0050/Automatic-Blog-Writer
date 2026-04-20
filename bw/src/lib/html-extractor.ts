import * as cheerio from "cheerio";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { join, basename, extname, dirname } from "path";
import { URL } from "url";
import { createReadStream } from "fs";

/** ===================== Config ===================== */
// If true, saved JSON will be only the publish payload.
// Set to false to include { payload, debug } for troubleshooting.
const SAVE_PUBLISH_ONLY = true;

/** ===================== Types ===================== */

export interface LinkOut {
  href: string;
  text: string;
  title?: string;
  rel?: string;
  target?: string;
  internal: boolean;
}

export interface ImageOut {
  src: string;
  alt: string;
  title?: string;
  width?: number;
  height?: number;
}

export type Block =
  | { type: "heading"; level: number; text: string; id?: string }
  | { type: "paragraph"; text: string }
  | { type: "image"; image: ImageOut; caption?: string }
  | { type: "list"; ordered: boolean; start?: number; items: string[] }
  | { type: "quote"; text: string }
  | { type: "code"; language?: string; code: string }
  | { type: "table"; caption?: string; headers: string[]; rows: string[][] }
  | { type: "hr" };

export interface PublishPayload {
  title: string;
  slug: string;
  excerpt: string;
  canonicalUrl?: string;
  tags: string[];
  categories: string[];
  author?: { name?: string; url?: string };
  publishedAt?: string; // ISO
  updatedAt?: string; // ISO
  coverImage?: ImageOut;
  images: ImageOut[]; // gallery
  readingTimeMinutes: number;
  wordCount: number;
  links: LinkOut[]; // useful for downstream validations
  html: string; // sanitized main content HTML
  blocks: Block[]; // typed content
}

export interface ExtractedContentDebug {
  title: string;
  description: string;
  lang?: string;
  baseUrl?: string;
  canonicalUrl?: string;
  metadata: Record<string, string>;
  structuredData: Array<{ type: string | string[]; content: any }>;
  timeTags: Array<{ text: string; datetime?: string }>;
  extractedAt: string;
  source?: { filePath?: string; url?: string };
}

export type SavedJson =
  | PublishPayload
  | { payload: PublishPayload; debug: ExtractedContentDebug };

/** ===================== Helpers ===================== */

const collapse = (s: string) => (s || "").replace(/\s+/g, " ").trim();

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 100) || "post";

const safeResolve = (u: string | undefined, base?: string) => {
  if (!u) return "";
  try {
    return new URL(u, base).toString();
  } catch {
    if (u.startsWith("//")) return `https:${u}`;
    return u;
  }
};

// Helper function to convert image to base64
const imageToBase64 = async (imagePath: string): Promise<string | null> => {
  try {
    // Check if it's a local file
    if (
      imagePath.startsWith("file://") ||
      (!imagePath.startsWith("http") && !imagePath.startsWith("data:"))
    ) {
      const localPath = imagePath.startsWith("file://")
        ? imagePath.replace("file://", "")
        : imagePath;

      if (existsSync(localPath)) {
        const imageBuffer = readFileSync(localPath);
        const ext = extname(localPath).toLowerCase();
        const mimeType =
          ext === ".png"
            ? "image/png"
            : ext === ".jpg" || ext === ".jpeg"
            ? "image/jpeg"
            : ext === ".gif"
            ? "image/gif"
            : ext === ".webp"
            ? "image/webp"
            : ext === ".svg"
            ? "image/svg+xml"
            : "image/jpeg";

        return `data:${mimeType};base64,${imageBuffer.toString("base64")}`;
      }
    }

    // For remote URLs, we'll keep them as-is for now
    // In a production environment, you might want to fetch and convert them
    return imagePath;
  } catch (error) {
    console.warn(`Failed to convert image to base64: ${imagePath}`, error);
    return imagePath; // Return original URL as fallback
  }
};

const isExternal = (u: string, base?: string) => {
  try {
    const url = new URL(u, base);
    return base ? url.origin !== new URL(base).origin : /^https?:\/\//i.test(u);
  } catch {
    return false;
  }
};

const pickExcerpt = (paras: string[], maxLen = 160) => {
  const p = paras.find((t) => t && t.length > 40) || paras[0] || "";
  if (p.length <= maxLen) return p;
  const cutoff = p.slice(0, maxLen + 1);
  const lastSpace = cutoff.lastIndexOf(" ");
  return cutoff.slice(0, Math.max(0, lastSpace)).trim() + "…";
};

const wordCountOf = (text: string) =>
  text ? text.trim().split(/\s+/).filter(Boolean).length : 0;

/** Remove scripts/styles/noscript and inline event handlers */
const sanitizeFragment = (
  $: cheerio.CheerioAPI,
  $container: cheerio.Cheerio<any>
) => {
  $container.find("script, style, noscript").remove();
  // strip on* attributes and javascript: urls
  $container.find("*").each((_: number, el: any) => {
    const $el = $(el);
    const attrs = el.attribs || {};
    Object.keys(attrs).forEach((name) => {
      if (/^on[a-z]+/i.test(name)) {
        $el.removeAttr(name);
      }
      if (
        (name === "href" || name === "src") &&
        /^javascript:/i.test(String(attrs[name]))
      ) {
        $el.removeAttr(name);
      }
    });
  });
};

const firstNonEmpty = (...vals: (string | undefined)[]) =>
  vals.find((v) => v && collapse(v).length > 0);

/** ===================== Core Extractor ===================== */

export class HtmlExtractor {
  /**
   * Extract content from HTML file and save as JSON for publishing
   */
  static async extractAndSave(
    htmlFilePath: string,
    savePublishOnly: boolean = SAVE_PUBLISH_ONLY
  ): Promise<string | null> {
    try {
      console.log(`📄 Extracting content from: ${htmlFilePath}`);
      const htmlContent = readFileSync(htmlFilePath, "utf-8");
      const fileBase = `file://${dirname(htmlFilePath)}/`;
      const { payload, debug } = await this.extractForPublishing(htmlContent, {
        filePath: htmlFilePath,
        url: fileBase,
      });

      const jsonDir = "./json";
      if (!existsSync(jsonDir)) mkdirSync(jsonDir, { recursive: true });

      const htmlFilename = basename(htmlFilePath, extname(htmlFilePath));
      const jsonFilePath = join(jsonDir, `${htmlFilename}.json`);

      const toSave: SavedJson = savePublishOnly ? payload : { payload, debug };
      writeFileSync(jsonFilePath, JSON.stringify(toSave, null, 2));
      console.log(`✅ Publish JSON saved: ${jsonFilePath}`);
      return jsonFilePath;
    } catch (error) {
      console.error("❌ HTML extraction failed:", error);
      return null;
    }
  }

  /**
   * Main method: returns a publish-ready payload AND a small debug struct.
   */
  static async extractForPublishing(
    htmlContent: string,
    source?: { filePath?: string; url?: string }
  ): Promise<{ payload: PublishPayload; debug: ExtractedContentDebug }> {
    const $ = cheerio.load(htmlContent);

    // Base + canonical + lang
    const baseHref = $("base[href]").attr("href");
    const canonical = $('link[rel="canonical"]').attr("href");
    const lang = $("html").attr("lang") || undefined;
    const baseUrl = baseHref || canonical || source?.url;

    // Title & description
    const title =
      collapse($("title").text()) ||
      $('meta[property="og:title"]').attr("content") ||
      "Untitled";
    const description =
      $('meta[name="description"]').attr("content") ||
      $('meta[property="og:description"]').attr("content") ||
      "";

    // Prefer a main article container
    const main = $("article").first().length
      ? $("article").first()
      : $("main").first().length
      ? $("main").first()
      : $(".post, .post-content, .article, .content, #content").first().length
      ? $(".post, .post-content, .article, .content, #content").first()
      : $("body").first();

    // Normalize links & images inside main and collect paragraphs for excerpt
    const paragraphs: string[] = [];
    main.find("p").each((_, el) => {
      const t = collapse($(el).text());
      if (t) paragraphs.push(t);
    });

    // Resolve relative URLs for <a> and <img>
    main.find("a[href]").each((_, a) => {
      const $a = $(a);
      $a.attr("href", safeResolve($a.attr("href") || "", baseUrl));
    });
    main.find("img[src]").each((_, im) => {
      const $im = $(im);
      $im.attr("src", safeResolve($im.attr("src") || "", baseUrl));
    });

    // Sanitize a cloned main container for HTML output
    const $clone = cheerio.load("<div id='__root__'></div>");
    const $root = $clone("#__root__");
    $root.append(main.clone());
    sanitizeFragment($clone, $root);
    const htmlSanitized = $root.html() || "";

    // Links (dedicated list)
    const links: LinkOut[] = [];
    main.find("a[href]").each((_, a) => {
      const $a = $(a);
      const href = $a.attr("href") || "";
      const text = collapse($a.text());
      if (!href || !text) return;
      links.push({
        href,
        text,
        title: $a.attr("title") || undefined,
        rel: $a.attr("rel") || undefined,
        target: $a.attr("target") || undefined,
        internal: !isExternal(href, baseUrl),
      });
    });

    // Images (gallery) + cover image heuristic
    const images: ImageOut[] = [];
    const imagePromises: Promise<void>[] = [];

    main.find("img").each((_, el) => {
      const $el = $(el);
      const src = $el.attr("src") ? safeResolve($el.attr("src"), baseUrl) : "";
      if (!src) return;
      const alt = $el.attr("alt") || "";
      const title = $el.attr("title") || undefined;
      const width = parseInt($el.attr("width") || "", 10) || undefined;
      const height = parseInt($el.attr("height") || "", 10) || undefined;

      const imagePromise = imageToBase64(src).then((base64Src) => {
        images.push({ src: base64Src || src, alt, title, width, height });
      });
      imagePromises.push(imagePromise);
    });

    // Wait for all image conversions to complete
    await Promise.all(imagePromises);

    let coverImage: ImageOut | undefined;
    const ogImg = $('meta[property="og:image"]').attr("content");
    if (ogImg) {
      const ogImgSrc = safeResolve(ogImg, baseUrl);
      const base64OgImg = await imageToBase64(ogImgSrc);
      coverImage = {
        src: base64OgImg || ogImgSrc,
        alt: "",
        title: "cover",
      };
    } else if (images.length) {
      coverImage = images[0];
    }

    // Tags & categories
    const metaKeywords = $('meta[name="keywords"]').attr("content") || "";
    const tagsSet = new Set(
      metaKeywords
        .split(",")
        .map((t) => collapse(t))
        .filter(Boolean)
    );
    // article:tag
    $('meta[property="article:tag"]').each((_, m) => {
      const v = $(m).attr("content");
      if (v) tagsSet.add(collapse(v));
    });

    // Breadcrumb → categories (best-effort)
    const categoriesSet = new Set<string>();
    const crumb = $(
      'nav[aria-label="breadcrumb"], .breadcrumb, [role="navigation"][aria-label="breadcrumb"]'
    ).first();
    if (crumb.length) {
      crumb.find("a").each((_, a) => {
        const name = collapse($(a).text());
        if (name) categoriesSet.add(name);
      });
    }

    // Author & dates (meta + time + JSON-LD)
    const authorMeta =
      $('meta[name="author"]').attr("content") ||
      $('meta[property="article:author"]').attr("content") ||
      undefined;

    const publishedMeta =
      $('meta[property="article:published_time"]').attr("content") ||
      $('meta[name="date"]').attr("content") ||
      undefined;

    const updatedMeta =
      $('meta[property="article:modified_time"]').attr("content") ||
      $('meta[name="last-modified"]').attr("content") ||
      undefined;

    const timeTags: Array<{ text: string; datetime?: string }> = [];
    $("time").each((_, el) => {
      const $el = $(el);
      const text = collapse($el.text());
      const datetime = $el.attr("datetime") || undefined;
      if (text || datetime) timeTags.push({ text, datetime });
    });

    // JSON-LD (only to enrich author/dates/categories/keywords if present)
    const structuredData: Array<{ type: string | string[]; content: any }> = [];
    const tryParse = (raw: string) => {
      try {
        return JSON.parse(raw);
      } catch {
        const cleaned = raw
          .replace(/^\uFEFF/, "")
          .replace(/,\s*}/g, "}")
          .replace(/,\s*]/g, "]");
        return JSON.parse(cleaned);
      }
    };
    $('script[type="application/ld+json"]').each((_, s) => {
      const raw = $(s).contents().text();
      if (!raw) return;
      try {
        const parsed = tryParse(raw);
        const push = (it: any) =>
          structuredData.push({
            type: it?.["@type"] || "Unknown",
            content: it,
          });
        Array.isArray(parsed) ? parsed.forEach(push) : push(parsed);
      } catch {}
    });

    // Enrich from Article/BlogPosting JSON-LD
    let authorFromLd: string | undefined;
    let publishedFromLd: string | undefined;
    let modifiedFromLd: string | undefined;
    let keywordsFromLd: string[] = [];
    let sectionFromLd: string | undefined;

    structuredData.forEach((sd) => {
      const t = Array.isArray(sd.type)
        ? sd.type.join(",")
        : String(sd.type || "");
      if (/Article|BlogPosting/i.test(t)) {
        const a = sd.content?.author;
        if (typeof a === "string") authorFromLd = a;
        else if (Array.isArray(a) && a[0]?.name) authorFromLd = a[0].name;
        else if (a?.name) authorFromLd = a.name;

        publishedFromLd = sd.content?.datePublished || publishedFromLd;
        modifiedFromLd = sd.content?.dateModified || modifiedFromLd;

        const kw = sd.content?.keywords;
        if (typeof kw === "string")
          keywordsFromLd = kw
            .split(",")
            .map((x: string) => collapse(x))
            .filter(Boolean);
        if (Array.isArray(kw))
          keywordsFromLd = kw.map((x: string) => collapse(x)).filter(Boolean);

        if (sd.content?.articleSection) {
          sectionFromLd = String(sd.content.articleSection);
        }
      }
    });

    keywordsFromLd.forEach((k) => tagsSet.add(k));
    if (sectionFromLd) categoriesSet.add(sectionFromLd);

    // Canonical
    const canonicalUrl = firstNonEmpty(canonical);

    // Excerpt, word count, reading time
    const excerpt = pickExcerpt(paragraphs, 160);
    const wc = wordCountOf(main.text());
    const reading = wc ? Math.max(1, Math.round(wc / 200)) : 0;

    // Blocks
    const blocks: Block[] = [];
    const pushParagraph = (text: string) =>
      text && blocks.push({ type: "paragraph", text });

    // Traverse direct children and capture primary blocks
    const top = main.children();
    for (let i = 0; i < top.length; i++) {
      const node = top[i];
      const $n = $(node);
      const tag = ($n.prop("tagName") || "").toLowerCase();
      if (!tag) continue;

      if (/^h[1-6]$/.test(tag)) {
        const level = parseInt(tag.slice(1), 10);
        const text = collapse($n.text());
        const id = $n.attr("id");
        if (text) blocks.push({ type: "heading", level, text, id });
      } else if (tag === "p") {
        const text = collapse($n.text());
        pushParagraph(text);
      } else if (tag === "img" || tag === "figure") {
        const imgs = tag === "img" ? $n : $n.find("img").first();
        if (imgs.length) {
          const $im = imgs.first();
          const src = safeResolve($im.attr("src") || "", baseUrl);
          if (src) {
            const alt = $im.attr("alt") || "";
            const titleAttr = $im.attr("title") || undefined;
            const width = parseInt($im.attr("width") || "", 10) || undefined;
            const height = parseInt($im.attr("height") || "", 10) || undefined;
            const cap =
              tag === "figure"
                ? collapse($n.find("figcaption").first().text()) || undefined
                : undefined;

            // Convert to base64
            const base64Src = await imageToBase64(src);

            blocks.push({
              type: "image",
              image: {
                src: base64Src || src,
                alt,
                title: titleAttr,
                width,
                height,
              },
              caption: cap,
            });
          }
        }
      } else if (tag === "ul" || tag === "ol") {
        const ordered = tag === "ol";
        const start = ordered
          ? parseInt($n.attr("start") || "1", 10)
          : undefined;
        const items = $n
          .find("> li")
          .toArray()
          .map((li) => collapse($(li).text()))
          .filter(Boolean);
        if (items.length) blocks.push({ type: "list", ordered, start, items });
      } else if (tag === "blockquote") {
        const text = collapse($n.text());
        if (text) blocks.push({ type: "quote", text });
      } else if (tag === "pre" && $n.find("> code").length) {
        const $code = $n.find("> code").first();
        const cls = $code.attr("class") || "";
        const language =
          cls.match(/language-([a-z0-9+#]+)/i)?.[1] ||
          cls.match(/lang-([a-z0-9+#]+)/i)?.[1] ||
          undefined;
        blocks.push({ type: "code", language, code: $code.text() });
      } else if (tag === "table") {
        const $t = $n;
        const caption = collapse($t.find("caption").text() || "") || undefined;
        let headers: string[] = [];
        const thead = $t.find("thead");
        if (thead.length) {
          headers = thead
            .find("th")
            .toArray()
            .map((th) => collapse($(th).text()));
        } else {
          const firstRow = $t.find("tr").first();
          if (firstRow.length) {
            headers = firstRow
              .find("th, td")
              .toArray()
              .map((cell) => collapse($(cell).text()));
          }
        }
        const rows: string[][] = [];
        $t.find("tbody tr").each((__, tr) => {
          const row = $(tr)
            .find("th, td")
            .toArray()
            .map((td) => collapse($(td).text()));
          if (row.some(Boolean)) rows.push(row);
        });
        blocks.push({ type: "table", caption, headers, rows });
      } else if (tag === "hr") {
        blocks.push({ type: "hr" });
      }
      // ignore other decorative containers; content inside is captured via p/img/etc when top-level
    }

    // Compose payload
    const payload: PublishPayload = {
      title,
      slug: slugify(
        // Prefer canonical path last segment when available
        canonicalUrl
          ? new URL(canonicalUrl).pathname.split("/").filter(Boolean).pop() ||
              title
          : title
      ),
      excerpt,
      canonicalUrl: canonicalUrl
        ? safeResolve(canonicalUrl, baseUrl)
        : undefined,
      tags: Array.from(tagsSet),
      categories: Array.from(categoriesSet),
      author:
        authorMeta || authorFromLd
          ? { name: authorMeta || authorFromLd }
          : undefined,
      publishedAt:
        publishedMeta ||
        publishedFromLd ||
        timeTags.find((t) => t.datetime)?.datetime,
      updatedAt: updatedMeta || modifiedFromLd,
      coverImage,
      images,
      readingTimeMinutes: Math.max(1, reading),
      wordCount: wc,
      links,
      html: htmlSanitized,
      blocks,
    };

    const debug: ExtractedContentDebug = {
      title,
      description,
      lang,
      baseUrl: baseUrl || undefined,
      canonicalUrl: canonicalUrl || undefined,
      metadata: (() => {
        const res: Record<string, string> = {};
        $("meta").each((_, m) => {
          const $m = $(m);
          const name = $m.attr("name") || $m.attr("property");
          const content = $m.attr("content");
          if (name && content) res[name] = content;
        });
        return res;
      })(),
      structuredData,
      timeTags,
      extractedAt: new Date().toISOString(),
      source,
    };

    return { payload, debug };
  }

  /** Backwards-compat facade if you still call the old name */
  static async extractContent(htmlContent: string) {
    const { payload } = await this.extractForPublishing(htmlContent);
    // For legacy callers that expected an object: return payload directly
    return payload;
  }

  /** Check if JSON file exists for given HTML file */
  static hasJsonFile(htmlFilePath: string): boolean {
    const htmlFilename = basename(htmlFilePath, extname(htmlFilePath));
    const jsonFilePath = join("./json", `${htmlFilename}.json`);
    return existsSync(jsonFilePath);
  }

  /** Get JSON file path for given HTML file */
  static getJsonFilePath(htmlFilePath: string): string {
    const htmlFilename = basename(htmlFilePath, extname(htmlFilePath));
    return join("./json", `${htmlFilename}.json`);
  }
}
