/**
 * Reads, and rewrites the document information of, the PDFs Chromium prints (Skia's PDF backend).
 * The résumé build (scripts/build-resume.mjs) sets the metadata with it and checks what it wrote;
 * the test (test/resume.test.ts) reads the pages, metadata, fonts and text back.
 *
 * Only what Chromium writes is supported: one revision with a classic cross-reference table, no
 * object or cross-reference streams, no encryption, Flate-compressed streams, and text in Type0
 * (Identity-H) or simple fonts mapped to Unicode by ToUnicode CMaps. Anything else throws instead
 * of reading half a document, so an empty text layer can never pass a check by accident.
 *
 * Runs in Node directly (node:test and the build script), so imports carry explicit extensions.
 */
import { inflateSync } from "node:zlib";

export class PdfError extends Error {
  name = "PdfError";
}

export interface PdfName {
  kind: "name";
  name: string;
}
export interface PdfString {
  kind: "string";
  bytes: Uint8Array;
}
export interface PdfRef {
  kind: "ref";
  num: number;
  gen: number;
}
export type PdfDict = Map<string, PdfValue>;
export type PdfValue = null | boolean | number | PdfName | PdfString | PdfRef | PdfValue[] | PdfDict;

interface Operator {
  kind: "op";
  op: string;
}
type Token = PdfValue | Operator | { kind: "end"; close: "]" | ">>" };

const isObject = (value: unknown, kind: string): boolean =>
  typeof value === "object" && value !== null && !Array.isArray(value) && !(value instanceof Map) && (value as { kind?: string }).kind === kind;
export const isName = (value: unknown): value is PdfName => isObject(value, "name");
export const isString = (value: unknown): value is PdfString => isObject(value, "string");
export const isRef = (value: unknown): value is PdfRef => isObject(value, "ref");
export const isDict = (value: unknown): value is PdfDict => value instanceof Map;
const isOperator = (value: unknown): value is Operator => isObject(value, "op");

/* ---------------------------------------------------------------------------------------------- */
/* Lexer                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

const WHITESPACE = new Set([0x00, 0x09, 0x0a, 0x0c, 0x0d, 0x20]);
const DELIMITERS = new Set([0x28, 0x29, 0x3c, 0x3e, 0x5b, 0x5d, 0x7b, 0x7d, 0x2f, 0x25]);
const NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)$/u;

/** Tokens of a PDF file or content stream, over its bytes read as Latin-1 (one char per byte). */
class Lexer {
  text: string;
  pos: number;

  constructor(text: string, pos = 0) {
    this.text = text;
    this.pos = pos;
  }

  skipSpace(): void {
    const { text } = this;
    while (this.pos < text.length) {
      const c = text.charCodeAt(this.pos);
      if (WHITESPACE.has(c)) {
        this.pos += 1;
      } else if (c === 0x25) {
        while (this.pos < text.length && text[this.pos] !== "\n" && text[this.pos] !== "\r") this.pos += 1;
      } else {
        break;
      }
    }
  }

  atEnd(): boolean {
    this.skipSpace();
    return this.pos >= this.text.length;
  }

  private regular(): string {
    const start = this.pos;
    while (this.pos < this.text.length) {
      const c = this.text.charCodeAt(this.pos);
      if (WHITESPACE.has(c) || DELIMITERS.has(c)) break;
      this.pos += 1;
    }
    return this.text.slice(start, this.pos);
  }

  private literalString(): PdfString {
    const out: number[] = [];
    let depth = 1;
    const { text } = this;
    this.pos += 1;
    while (this.pos < text.length) {
      const ch = text[this.pos];
      this.pos += 1;
      if (ch === "(") {
        depth += 1;
      } else if (ch === ")") {
        depth -= 1;
        if (depth === 0) return { kind: "string", bytes: Uint8Array.from(out) };
      } else if (ch === "\\") {
        if (this.pos >= text.length) break;
        const next = text[this.pos];
        this.pos += 1;
        const escapes: Record<string, number> = { n: 10, r: 13, t: 9, b: 8, f: 12, "(": 40, ")": 41, "\\": 92 };
        if (next in escapes) {
          out.push(escapes[next]);
        } else if (next >= "0" && next <= "7") {
          let octal = next;
          while (octal.length < 3 && text[this.pos] >= "0" && text[this.pos] <= "7") {
            octal += text[this.pos];
            this.pos += 1;
          }
          out.push(Number.parseInt(octal, 8) & 0xff);
        } else if (next === "\r") {
          if (text[this.pos] === "\n") this.pos += 1;
        } else if (next !== "\n") {
          out.push(next.charCodeAt(0));
        }
        continue;
      }
      out.push(ch.charCodeAt(0));
    }
    throw new PdfError("unterminated string");
  }

  private hexString(): PdfString {
    const end = this.text.indexOf(">", this.pos);
    if (end < 0) throw new PdfError("unterminated hex string");
    let hex = this.text.slice(this.pos + 1, end).replace(/\s+/gu, "");
    if (!/^[0-9A-Fa-f]*$/u.test(hex)) throw new PdfError("bad hex string");
    if (hex.length % 2 === 1) hex += "0";
    this.pos = end + 1;
    return { kind: "string", bytes: Uint8Array.from(Buffer.from(hex, "hex")) };
  }

  /** The next token: a value, an operator (any other bare word), or the end of an array or dictionary. */
  next(): Token {
    this.skipSpace();
    const { text } = this;
    if (this.pos >= text.length) throw new PdfError("unexpected end of data");
    const ch = text[this.pos];
    if (ch === "[") {
      this.pos += 1;
      const array: PdfValue[] = [];
      for (;;) {
        const token = this.value();
        if (token === "]") return array;
        if (token === ">>") throw new PdfError("unexpected >> in an array");
        array.push(token);
      }
    }
    if (ch === "]") {
      this.pos += 1;
      return { kind: "end", close: "]" };
    }
    if (ch === "<" && text[this.pos + 1] === "<") {
      this.pos += 2;
      const dict: PdfDict = new Map();
      for (;;) {
        const key = this.value();
        if (key === ">>") return dict;
        if (!isName(key)) throw new PdfError("dictionary key is not a name");
        const value = this.value();
        if (value === ">>" || value === "]") throw new PdfError("dictionary value missing");
        dict.set(key.name, value);
      }
    }
    if (ch === ">" && text[this.pos + 1] === ">") {
      this.pos += 2;
      return { kind: "end", close: ">>" };
    }
    if (ch === "<") return this.hexString();
    if (ch === "(") return this.literalString();
    if (ch === "/") {
      this.pos += 1;
      const raw = this.regular();
      return { kind: "name", name: raw.replace(/#([0-9A-Fa-f]{2})/gu, (_, hex: string) => String.fromCharCode(Number.parseInt(hex, 16))) };
    }
    if (ch === ")" || ch === "{" || ch === "}") throw new PdfError(`unexpected ${ch}`);
    const word = this.regular();
    if (word === "") throw new PdfError(`unexpected byte ${text.charCodeAt(this.pos)}`);
    if (NUMBER.test(word)) {
      const number = Number(word);
      // "num gen R" is a reference.
      if (/^\d+$/u.test(word)) {
        const save = this.pos;
        this.skipSpace();
        const gen = this.regular();
        this.skipSpace();
        if (/^\d+$/u.test(gen) && this.text[this.pos] === "R" && this.isWordEnd(this.pos + 1)) {
          this.pos += 1;
          return { kind: "ref", num: number, gen: Number(gen) };
        }
        this.pos = save;
      }
      return number;
    }
    if (word === "true") return true;
    if (word === "false") return false;
    if (word === "null") return null;
    return { kind: "op", op: word };
  }

  private isWordEnd(pos: number): boolean {
    if (pos >= this.text.length) return true;
    const c = this.text.charCodeAt(pos);
    return WHITESPACE.has(c) || DELIMITERS.has(c);
  }

  /** A value inside an array or dictionary ("]" / ">>" when it ends). */
  private value(): PdfValue | "]" | ">>" {
    const token = this.next();
    if (isObject(token, "end")) return (token as { close: "]" | ">>" }).close;
    if (isOperator(token)) throw new PdfError(`unexpected ${token.op} in an array or dictionary`);
    return token as PdfValue;
  }

  /** The next keyword, which must be `word`. */
  expect(word: string): void {
    const token = this.next();
    if (!isOperator(token) || token.op !== word) throw new PdfError(`expected ${word}`);
  }
}

/* ---------------------------------------------------------------------------------------------- */
/* Strings                                                                                        */
/* ---------------------------------------------------------------------------------------------- */

const latin1 = (bytes: Uint8Array): string => Buffer.from(bytes).toString("latin1");

/** A PDF text string: UTF-16BE with a byte order mark, or (here) Latin-1. */
export function textString(value: PdfString): string {
  const { bytes } = value;
  if (bytes[0] === 0xfe && bytes[1] === 0xff) {
    let out = "";
    for (let i = 2; i + 1 < bytes.length; i += 2) out += String.fromCharCode((bytes[i] << 8) | bytes[i + 1]);
    return out;
  }
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) return Buffer.from(bytes.subarray(3)).toString("utf8");
  return latin1(bytes);
}

/** `text` as a PDF text string: a literal string when it is printable ASCII, else UTF-16BE hex. */
export function encodeTextString(text: string): string {
  if (/^[\x20-\x7e]*$/u.test(text)) return `(${text.replace(/[\\()]/gu, (c) => `\\${c}`)})`;
  let hex = "FEFF";
  for (let i = 0; i < text.length; i += 1) hex += text.charCodeAt(i).toString(16).toUpperCase().padStart(4, "0");
  return `<${hex}>`;
}

/* ---------------------------------------------------------------------------------------------- */
/* The document                                                                                   */
/* ---------------------------------------------------------------------------------------------- */

interface ParsedObject {
  value: PdfValue;
  /** The raw (still encoded) stream data, for a stream object. */
  stream?: Uint8Array;
  /** Byte offset just after `endobj`. */
  end: number;
}

export class PdfDocument {
  bytes: Uint8Array;
  text: string;
  /** "1.4" for %PDF-1.4. */
  version: string;
  /** In-use objects (generation 0): number -> byte offset. */
  offsets: Map<number, number>;
  trailer: PdfDict;
  private parsed = new Map<number, ParsedObject>();

  constructor(bytes: Uint8Array) {
    this.bytes = bytes;
    this.text = latin1(bytes);
    const header = /^%PDF-(\d\.\d)/u.exec(this.text);
    if (!header) throw new PdfError("not a PDF");
    this.version = header[1];

    const startxref = this.text.lastIndexOf("startxref");
    if (startxref < 0) throw new PdfError("no startxref");
    if (this.text.indexOf("startxref") !== startxref) throw new PdfError("more than one revision (incremental updates are not supported)");
    const at = new Lexer(this.text, startxref + "startxref".length).next();
    if (typeof at !== "number") throw new PdfError("bad startxref");

    const lexer = new Lexer(this.text, at);
    const keyword = lexer.next();
    if (!isOperator(keyword) || keyword.op !== "xref") throw new PdfError("cross-reference streams are not supported");
    this.offsets = new Map();
    for (;;) {
      const first = lexer.next();
      if (isOperator(first) && first.op === "trailer") break;
      const count = lexer.next();
      if (typeof first !== "number" || typeof count !== "number") throw new PdfError("bad cross-reference subsection");
      lexer.skipSpace();
      for (let i = 0; i < count; i += 1) {
        const entry = /^(\d{10}) (\d{5}) ([nf])/u.exec(this.text.slice(lexer.pos, lexer.pos + 20));
        if (!entry) throw new PdfError("bad cross-reference entry");
        if (entry[3] === "n") {
          if (Number(entry[2]) !== 0) throw new PdfError("object generations above 0 are not supported");
          this.offsets.set(first + i, Number(entry[1]));
        }
        lexer.pos += 20;
      }
    }
    const trailer = lexer.next();
    if (!isDict(trailer)) throw new PdfError("bad trailer");
    for (const key of ["Prev", "Encrypt", "XRefStm"]) {
      if (trailer.has(key)) throw new PdfError(`trailer /${key} is not supported`);
    }
    this.trailer = trailer;
  }

  /** The object `num`, parsed once. */
  object(num: number): ParsedObject {
    const cached = this.parsed.get(num);
    if (cached) return cached;
    const offset = this.offsets.get(num);
    if (offset === undefined) throw new PdfError(`object ${num} is not in the cross-reference table`);
    const lexer = new Lexer(this.text, offset);
    const [n, gen] = [lexer.next(), lexer.next()];
    if (n !== num || gen !== 0) throw new PdfError(`object ${num} is not at its offset`);
    lexer.expect("obj");
    const value = lexer.next();
    if (isOperator(value) || isObject(value, "end")) throw new PdfError(`object ${num} has no value`);
    let stream: Uint8Array | undefined;
    const after = lexer.next();
    if (isOperator(after) && after.op === "stream") {
      if (!isDict(value)) throw new PdfError(`stream ${num} has no dictionary`);
      let start = lexer.pos;
      if (this.text[start] === "\r") start += 1;
      if (this.text[start] === "\n") start += 1;
      const length = this.resolve(value.get("Length") ?? null);
      if (typeof length !== "number") throw new PdfError(`stream ${num} has no length`);
      stream = this.bytes.subarray(start, start + length);
      lexer.pos = start + length;
      lexer.expect("endstream");
      lexer.expect("endobj");
    } else if (!isOperator(after) || after.op !== "endobj") {
      throw new PdfError(`object ${num} is not closed`);
    }
    const parsed: ParsedObject = { value: value as PdfValue, stream, end: lexer.pos };
    this.parsed.set(num, parsed);
    return parsed;
  }

  /** Follows references. */
  resolve(value: PdfValue): PdfValue {
    let current = value;
    for (let depth = 0; isRef(current); depth += 1) {
      if (depth > 32) throw new PdfError("reference loop");
      current = this.object(current.num).value;
    }
    return current;
  }

  dict(value: PdfValue | undefined): PdfDict | undefined {
    const resolved = this.resolve(value ?? null);
    return isDict(resolved) ? resolved : undefined;
  }

  /** The decoded data of a stream object (reached by reference). */
  streamData(value: PdfValue | undefined): Uint8Array {
    if (!isRef(value)) throw new PdfError("a stream must be an indirect object");
    const { value: dict, stream } = this.object(value.num);
    if (!stream || !isDict(dict)) throw new PdfError(`object ${value.num} is not a stream`);
    if (dict.has("DecodeParms")) throw new PdfError("stream decode parameters are not supported");
    const filter = this.resolve(dict.get("Filter") ?? null);
    const filters = filter === null ? [] : Array.isArray(filter) ? filter : [filter];
    let data = stream;
    for (const item of filters) {
      if (!isName(item) || item.name !== "FlateDecode") throw new PdfError(`filter ${isName(item) ? item.name : "?"} is not supported`);
      data = new Uint8Array(inflateSync(data));
    }
    return data;
  }

  /** The pages in order, with the attributes they inherit from the page tree. */
  pages(): PdfDict[] {
    const root = this.dict(this.trailer.get("Root"));
    const pages: PdfDict[] = [];
    const walk = (node: PdfDict | undefined, inherited: PdfDict, depth: number): void => {
      if (!node || depth > 32) throw new PdfError("bad page tree");
      const attributes: PdfDict = new Map(inherited);
      for (const key of ["Resources", "MediaBox", "CropBox", "Rotate"]) {
        if (node.has(key)) attributes.set(key, node.get(key) ?? null);
      }
      const type = node.get("Type");
      if (isName(type) && type.name === "Page") {
        pages.push(new Map([...attributes, ...node]));
        return;
      }
      const kids = this.resolve(node.get("Kids") ?? null);
      if (!Array.isArray(kids)) throw new PdfError("page tree node without kids");
      for (const kid of kids) walk(this.dict(kid), attributes, depth + 1);
    };
    walk(this.dict(root?.get("Pages")), new Map(), 0);
    return pages;
  }

  /** The document information dictionary, as text. */
  info(): Record<string, string> {
    const dict = this.dict(this.trailer.get("Info"));
    const out: Record<string, string> = {};
    for (const [key, raw] of dict ?? []) {
      const value = this.resolve(raw);
      out[key] = isString(value) ? textString(value) : isName(value) ? value.name : String(value);
    }
    return out;
  }

  /** Each page's MediaBox, [x0, y0, x1, y1] in points. */
  mediaBoxes(): number[][] {
    return this.pages().map((page) => {
      const box = this.resolve(page.get("MediaBox") ?? null);
      if (!Array.isArray(box) || box.length !== 4) throw new PdfError("page without a MediaBox");
      return box.map((item) => {
        const n = this.resolve(item);
        if (typeof n !== "number") throw new PdfError("bad MediaBox");
        return n;
      });
    });
  }
}

/* ---------------------------------------------------------------------------------------------- */
/* Fonts                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

export interface FontInfo {
  /** /BaseFont, with its subset tag (AAAAAA+Inter-Regular). */
  baseFont: string;
  /** Type0, TrueType, Type1, Type3... */
  subtype: string;
  /** For a Type0 font: its CIDFont's subtype (CIDFontType2 for an embedded TrueType subset). */
  descendant?: string;
}

interface Font extends FontInfo {
  bytesPerCode: 1 | 2;
  toUnicode: Map<number, string>;
  /** A code's advance in text space (ems: /W and /Widths are in thousandths, Type3 in its FontMatrix). */
  width(code: number): number;
}

function codeUnits(bytes: Uint8Array): number[] {
  const units: number[] = [];
  for (let i = 0; i + 1 < bytes.length; i += 2) units.push((bytes[i] << 8) | bytes[i + 1]);
  return units;
}

const bytesToCode = (bytes: Uint8Array): number => bytes.reduce((code, byte) => code * 256 + byte, 0);

/** A ToUnicode CMap: code -> text, and how many bytes a code takes. */
export function parseToUnicode(data: Uint8Array): { map: Map<number, string>; bytesPerCode: number } {
  const lexer = new Lexer(latin1(data));
  const map = new Map<number, string>();
  let bytesPerCode = 0;
  const strings = (end: string): PdfValue[] => {
    const items: PdfValue[] = [];
    for (;;) {
      const token = lexer.next();
      if (isOperator(token)) {
        if (token.op !== end) throw new PdfError(`ToUnicode: unexpected ${token.op}`);
        return items;
      }
      items.push(token as PdfValue);
    }
  };
  while (!lexer.atEnd()) {
    const token = lexer.next();
    if (!isOperator(token)) continue;
    if (token.op === "begincodespacerange") {
      const items = strings("endcodespacerange");
      for (const item of items) {
        if (!isString(item)) throw new PdfError("ToUnicode: bad codespace range");
        if (bytesPerCode && bytesPerCode !== item.bytes.length) throw new PdfError("ToUnicode: mixed code lengths are not supported");
        bytesPerCode = item.bytes.length;
      }
    } else if (token.op === "beginbfchar") {
      const items = strings("endbfchar");
      for (let i = 0; i + 1 < items.length; i += 2) {
        const [src, dst] = [items[i], items[i + 1]];
        if (!isString(src) || !isString(dst)) throw new PdfError("ToUnicode: bad bfchar");
        map.set(bytesToCode(src.bytes), String.fromCharCode(...codeUnits(dst.bytes)));
      }
    } else if (token.op === "beginbfrange") {
      const items = strings("endbfrange");
      for (let i = 0; i + 2 < items.length; i += 3) {
        const [lo, hi, dst] = [items[i], items[i + 1], items[i + 2]];
        if (!isString(lo) || !isString(hi)) throw new PdfError("ToUnicode: bad bfrange");
        const [first, last] = [bytesToCode(lo.bytes), bytesToCode(hi.bytes)];
        if (last < first || last - first > 0xffff) throw new PdfError("ToUnicode: bad bfrange");
        for (let code = first; code <= last; code += 1) {
          if (Array.isArray(dst)) {
            const item = dst[code - first];
            if (!isString(item)) throw new PdfError("ToUnicode: bad bfrange array");
            map.set(code, String.fromCharCode(...codeUnits(item.bytes)));
          } else if (isString(dst)) {
            const units = codeUnits(dst.bytes);
            units[units.length - 1] += code - first;
            map.set(code, String.fromCharCode(...units));
          } else {
            throw new PdfError("ToUnicode: bad bfrange destination");
          }
        }
      }
    }
  }
  if (bytesPerCode !== 1 && bytesPerCode !== 2) throw new PdfError("ToUnicode: no codespace range");
  return { map, bytesPerCode };
}

function nameOf(doc: PdfDocument, value: PdfValue | undefined): string {
  const resolved = doc.resolve(value ?? null);
  return isName(resolved) ? resolved.name : "";
}

function numbers(doc: PdfDocument, value: PdfValue | undefined): number[] {
  const resolved = doc.resolve(value ?? null);
  if (!Array.isArray(resolved)) return [];
  return resolved.map((item) => {
    const n = doc.resolve(item);
    if (typeof n !== "number") throw new PdfError("expected a number");
    return n;
  });
}

function loadFont(doc: PdfDocument, dict: PdfDict): Font {
  const subtype = nameOf(doc, dict.get("Subtype"));
  const baseFont = nameOf(doc, dict.get("BaseFont"));
  if (!dict.has("ToUnicode")) throw new PdfError(`font ${baseFont || subtype} has no ToUnicode map: its text cannot be read`);
  const { map, bytesPerCode } = parseToUnicode(doc.streamData(dict.get("ToUnicode")));
  if (subtype === "Type0") {
    if (nameOf(doc, dict.get("Encoding")) !== "Identity-H") throw new PdfError(`font ${baseFont}: only Identity-H is supported`);
    if (bytesPerCode !== 2) throw new PdfError(`font ${baseFont}: Identity-H codes take two bytes`);
    const descendants = doc.resolve(dict.get("DescendantFonts") ?? null);
    const cidFont = Array.isArray(descendants) ? doc.dict(descendants[0]) : undefined;
    if (!cidFont) throw new PdfError(`font ${baseFont} has no CIDFont`);
    const widths = new Map<number, number>();
    const w = doc.resolve(cidFont.get("W") ?? null);
    if (Array.isArray(w)) {
      for (let i = 0; i < w.length; ) {
        const first = doc.resolve(w[i]);
        const next = doc.resolve(w[i + 1]);
        if (typeof first !== "number") throw new PdfError("bad /W");
        if (Array.isArray(next)) {
          next.forEach((item, index) => {
            const width = doc.resolve(item);
            if (typeof width === "number") widths.set(first + index, width);
          });
          i += 2;
        } else {
          const [last, width] = [next, doc.resolve(w[i + 2])];
          if (typeof last !== "number" || typeof width !== "number") throw new PdfError("bad /W");
          for (let cid = first; cid <= last; cid += 1) widths.set(cid, width);
          i += 3;
        }
      }
    }
    const dw = doc.resolve(cidFont.get("DW") ?? null);
    const fallback = typeof dw === "number" ? dw : 1000;
    return {
      baseFont,
      subtype,
      descendant: nameOf(doc, cidFont.get("Subtype")),
      bytesPerCode: 2,
      toUnicode: map,
      width: (code) => (widths.get(code) ?? fallback) / 1000,
    };
  }
  if (bytesPerCode !== 1) throw new PdfError(`font ${baseFont || subtype}: a simple font has one-byte codes`);
  const firstChar = doc.resolve(dict.get("FirstChar") ?? null);
  const widths = numbers(doc, dict.get("Widths"));
  const matrix = numbers(doc, dict.get("FontMatrix"));
  const scale = subtype === "Type3" ? (matrix[0] ?? 0.001) : 0.001;
  return {
    baseFont,
    subtype,
    bytesPerCode: 1,
    toUnicode: map,
    width: (code) => (widths[code - (typeof firstChar === "number" ? firstChar : 0)] ?? 0) * scale,
  };
}

/* ---------------------------------------------------------------------------------------------- */
/* Text                                                                                           */
/* ---------------------------------------------------------------------------------------------- */

type Matrix = [number, number, number, number, number, number];
const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

/** m1 x m2 (PDF matrices transform row vectors: p' = p x M). */
function multiply(m1: Matrix, m2: Matrix): Matrix {
  return [
    m1[0] * m2[0] + m1[1] * m2[2],
    m1[0] * m2[1] + m1[1] * m2[3],
    m1[2] * m2[0] + m1[3] * m2[2],
    m1[2] * m2[1] + m1[3] * m2[3],
    m1[4] * m2[0] + m1[5] * m2[2] + m2[4],
    m1[4] * m2[1] + m1[5] * m2[3] + m2[5],
  ];
}

interface Glyph {
  text: string;
  /** Origin and end of the glyph's advance, and its size, in user space (points). */
  x: number;
  y: number;
  endX: number;
  size: number;
}

interface GraphicsState {
  ctm: Matrix;
  font?: Font;
  fontSize: number;
  charSpacing: number;
  wordSpacing: number;
  hScale: number;
  leading: number;
  rise: number;
}

const INITIAL_STATE: GraphicsState = { ctm: IDENTITY, fontSize: 0, charSpacing: 0, wordSpacing: 0, hScale: 1, leading: 0, rise: 0 };

/** The glyphs a content stream shows, in order, with ActualText applied (recursing into forms). */
function collectGlyphs(
  doc: PdfDocument,
  content: Uint8Array,
  resources: PdfDict | undefined,
  start: GraphicsState,
  fonts: Map<PdfDict, Font>,
  glyphs: Glyph[],
  depth = 0
): void {
  if (depth > 8) throw new PdfError("forms nest too deeply");
  const lexer = new Lexer(latin1(content));
  const stack: GraphicsState[] = [];
  let gs: GraphicsState = { ...start };
  let tm: Matrix = IDENTITY;
  let tlm: Matrix = IDENTITY;
  /** Marked content: the ActualText that replaces the glyphs inside, and whether it was shown. */
  const marked: { actual?: string; shown: boolean }[] = [];
  let operands: PdfValue[] = [];

  const num = (i: number): number => {
    const value = operands[i];
    if (typeof value !== "number") throw new PdfError("expected a number operand");
    return value;
  };
  const moveLine = (tx: number, ty: number): void => {
    tlm = multiply([1, 0, 0, 1, tx, ty], tlm);
    tm = tlm;
  };
  const show = (bytes: Uint8Array): void => {
    const font = gs.font;
    if (!font) throw new PdfError("text shown without a font");
    for (let i = 0; i + font.bytesPerCode <= bytes.length; i += font.bytesPerCode) {
      const code = font.bytesPerCode === 2 ? (bytes[i] << 8) | bytes[i + 1] : bytes[i];
      const trm = multiply(multiply([gs.fontSize * gs.hScale, 0, 0, gs.fontSize, 0, gs.rise], tm), gs.ctm);
      const wordSpacing = font.bytesPerCode === 1 && code === 32 ? gs.wordSpacing : 0;
      const tx = (font.width(code) * gs.fontSize + gs.charSpacing + wordSpacing) * gs.hScale;
      tm = multiply([1, 0, 0, 1, tx, 0], tm);
      const after = multiply(multiply([gs.fontSize * gs.hScale, 0, 0, gs.fontSize, 0, gs.rise], tm), gs.ctm);
      const span = [...marked].reverse().find((item) => item.actual !== undefined);
      let text = font.toUnicode.get(code) ?? "\uFFFD";
      if (span) {
        text = span.shown ? "" : (span.actual ?? "");
        span.shown = true;
      }
      glyphs.push({ text, x: trm[4], y: trm[5], endX: after[4], size: Math.hypot(trm[2], trm[3]) });
    }
  };
  const fontFor = (name: PdfValue): Font => {
    const fontDicts = doc.dict(resources?.get("Font"));
    const dict = isName(name) ? doc.dict(fontDicts?.get(name.name)) : undefined;
    if (!dict) throw new PdfError(`font ${isName(name) ? name.name : "?"} is not in the resources`);
    let font = fonts.get(dict);
    if (!font) {
      font = loadFont(doc, dict);
      fonts.set(dict, font);
    }
    return font;
  };

  while (!lexer.atEnd()) {
    const token = lexer.next();
    if (!isOperator(token)) {
      operands.push(token as PdfValue);
      continue;
    }
    switch (token.op) {
      case "q":
        stack.push({ ...gs });
        break;
      case "Q":
        gs = stack.pop() ?? gs;
        break;
      case "cm":
        gs.ctm = multiply([num(0), num(1), num(2), num(3), num(4), num(5)], gs.ctm);
        break;
      case "BT":
        tm = IDENTITY;
        tlm = IDENTITY;
        break;
      case "Tf":
        gs.font = fontFor(operands[0]);
        gs.fontSize = num(1);
        break;
      case "Tc":
        gs.charSpacing = num(0);
        break;
      case "Tw":
        gs.wordSpacing = num(0);
        break;
      case "Tz":
        gs.hScale = num(0) / 100;
        break;
      case "TL":
        gs.leading = num(0);
        break;
      case "Ts":
        gs.rise = num(0);
        break;
      case "Td":
        moveLine(num(0), num(1));
        break;
      case "TD":
        gs.leading = -num(1);
        moveLine(num(0), num(1));
        break;
      case "Tm":
        tlm = [num(0), num(1), num(2), num(3), num(4), num(5)];
        tm = tlm;
        break;
      case "T*":
        moveLine(0, -gs.leading);
        break;
      case "Tj":
      case "'":
      case '"': {
        if (token.op !== "Tj") moveLine(0, -gs.leading);
        if (token.op === '"') {
          gs.wordSpacing = num(0);
          gs.charSpacing = num(1);
        }
        const string = operands[operands.length - 1];
        if (!isString(string)) throw new PdfError(`${token.op} without a string`);
        show(string.bytes);
        break;
      }
      case "TJ": {
        const array = operands[0];
        if (!Array.isArray(array)) throw new PdfError("TJ without an array");
        for (const item of array) {
          if (isString(item)) show(item.bytes);
          else if (typeof item === "number") tm = multiply([1, 0, 0, 1, (-item / 1000) * gs.fontSize * gs.hScale, 0], tm);
        }
        break;
      }
      case "BMC":
        marked.push({ shown: false });
        break;
      case "BDC": {
        const properties = operands[1];
        const actual = isDict(properties) ? properties.get("ActualText") : undefined;
        marked.push({ actual: isString(actual) ? textString(actual) : undefined, shown: false });
        break;
      }
      case "EMC":
        marked.pop();
        break;
      case "Do": {
        // A form can hold text (an image cannot).
        const name = operands[0];
        const ref = isName(name) ? doc.dict(resources?.get("XObject"))?.get(name.name) : undefined;
        const form = doc.dict(ref);
        if (form && nameOf(doc, form.get("Subtype")) === "Form") {
          const matrix = numbers(doc, form.get("Matrix"));
          const ctm = matrix.length === 6 ? multiply(matrix as Matrix, gs.ctm) : gs.ctm;
          const formResources = doc.dict(form.get("Resources")) ?? resources;
          collectGlyphs(doc, doc.streamData(ref), formResources, { ...gs, ctm }, fonts, glyphs, depth + 1);
        }
        break;
      }
      case "BI":
        throw new PdfError("inline images are not supported");
      default:
        break;
    }
    operands = [];
  }
}

/** Glyphs as lines of text: a new line where the baseline moves, a space where a gap opens. */
function assemble(glyphs: Glyph[]): string {
  let out = "";
  let previous: Glyph | undefined;
  for (const glyph of glyphs) {
    if (previous) {
      const size = Math.max(glyph.size, previous.size);
      if (Math.abs(glyph.y - previous.y) > size * 0.5) {
        out = out.replace(/ +$/u, "");
        out += "\n";
      } else if (glyph.x - previous.endX > size * 0.2 || glyph.x < previous.x - size * 0.5) {
        if (!/\s$/u.test(out) && !/^\s/u.test(glyph.text)) out += " ";
      }
    }
    out += glyph.text;
    previous = glyph;
  }
  return out.replace(/ +$/gmu, "");
}

function pageContent(doc: PdfDocument, page: PdfDict): Uint8Array {
  const contents = page.get("Contents") ?? null;
  if (contents === null) return new Uint8Array();
  const resolved = doc.resolve(contents);
  const parts = (Array.isArray(resolved) ? resolved : [contents]).map((ref) => doc.streamData(ref));
  return Buffer.concat(parts.flatMap((part) => [part, Buffer.from("\n")]));
}

/** The text of each page, in reading order as Chromium paints it. */
export function pageTexts(doc: PdfDocument): string[] {
  const fonts = new Map<PdfDict, Font>();
  return doc.pages().map((page) => {
    const glyphs: Glyph[] = [];
    collectGlyphs(doc, pageContent(doc, page), doc.dict(page.get("Resources")), INITIAL_STATE, fonts, glyphs);
    return assemble(glyphs);
  });
}

/** The targets of the pages' link annotations (URI actions), in order. */
export function pageLinks(doc: PdfDocument): string[] {
  const links: string[] = [];
  for (const page of doc.pages()) {
    const annots = doc.resolve(page.get("Annots") ?? null);
    for (const annot of Array.isArray(annots) ? annots : []) {
      const action = doc.dict(doc.dict(annot)?.get("A"));
      const uri = doc.resolve(action?.get("URI") ?? null);
      if (isString(uri)) links.push(textString(uri));
    }
  }
  return links;
}

/** Every font the pages use (directly or in forms), once each. */
export function pageFonts(doc: PdfDocument): FontInfo[] {
  const fonts = new Map<PdfDict, Font>();
  for (const page of doc.pages()) {
    collectGlyphs(doc, pageContent(doc, page), doc.dict(page.get("Resources")), INITIAL_STATE, fonts, []);
  }
  return [...fonts.values()].map(({ baseFont, subtype, descendant }) => ({ baseFont, subtype, ...(descendant ? { descendant } : {}) }));
}

/* ---------------------------------------------------------------------------------------------- */
/* Document information                                                                           */
/* ---------------------------------------------------------------------------------------------- */

/** A PDF date for a UTC instant: D:YYYYMMDDHHmmSSZ. */
export function pdfDate(date: Date): string {
  return `D:${date.toISOString().replace(/[-:T]/gu, "").slice(0, 14)}Z`;
}

/**
 * The same PDF with its document information replaced by exactly `info` (Chromium's /Creator,
 * /Producer and dates go). Every other object is copied byte for byte; the cross-reference table
 * and trailer are written again (without /ID, which Chromium does not write either).
 */
export function withInfo(bytes: Uint8Array, info: Record<string, string>): Uint8Array {
  const doc = new PdfDocument(bytes);
  for (const key of doc.trailer.keys()) {
    if (!["Size", "Root", "Info", "ID"].includes(key)) throw new PdfError(`trailer /${key} is not supported`);
  }
  const size = doc.trailer.get("Size");
  const root = doc.trailer.get("Root");
  const oldInfo = doc.trailer.get("Info");
  if (typeof size !== "number" || !isRef(root)) throw new PdfError("bad trailer");
  for (let num = 1; num < size; num += 1) {
    if (!doc.offsets.has(num)) throw new PdfError(`object ${num} is free: only gapless numbering is supported`);
  }
  const infoNum = isRef(oldInfo) ? oldInfo.num : size;
  const newSize = isRef(oldInfo) ? size : size + 1;
  const entries = Object.entries(info).map(([key, value]) => {
    if (!/^[A-Za-z]+$/u.test(key)) throw new PdfError(`bad information key ${key}`);
    return `/${key} ${encodeTextString(value)}`;
  });
  const infoObject = Buffer.from(`${infoNum} 0 obj\n<<${entries.join("\n")}>>\nendobj\n`, "latin1");

  const order = [...doc.offsets.entries()].sort((a, b) => a[1] - b[1]);
  const chunks: Uint8Array[] = [bytes.subarray(0, order[0][1])];
  let length = order[0][1];
  const offsets = new Map<number, number>();
  const push = (chunk: Uint8Array): void => {
    chunks.push(chunk);
    length += chunk.length;
  };
  for (const [num, offset] of order) {
    offsets.set(num, length);
    if (num === infoNum) {
      push(infoObject);
    } else {
      push(bytes.subarray(offset, doc.object(num).end));
      push(Buffer.from("\n"));
    }
  }
  if (!offsets.has(infoNum)) {
    offsets.set(infoNum, length);
    push(infoObject);
  }
  const xref = [`xref\n0 ${newSize}\n0000000000 65535 f \n`];
  for (let num = 1; num < newSize; num += 1) xref.push(`${String(offsets.get(num)).padStart(10, "0")} 00000 n \n`);
  const startxref = length;
  push(
    Buffer.from(
      `${xref.join("")}trailer\n<</Size ${newSize}\n/Root ${root.num} ${root.gen} R\n/Info ${infoNum} 0 R>>\nstartxref\n${startxref}\n%%EOF\n`,
      "latin1"
    )
  );
  return new Uint8Array(Buffer.concat(chunks));
}
