import test from "node:test";
import assert from "node:assert/strict";
import { sep } from "node:path";
import {
  contentDisposition,
  documentStorageDir,
  isSafeStorageFilename,
  resolveStoredPath,
  sanitizeOriginalFilename,
  sniffDocumentType,
  validateDocumentBuffer,
} from "../lib/documents";

const PDF_BYTES = Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF");
const PNG_BYTES = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from([0, 0, 0, 13]),
  Buffer.from("IHDR"),
  Buffer.alloc(13),
]);
const JPEG_BYTES = Buffer.concat([
  Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]),
  Buffer.from("JFIF"),
  Buffer.from([0x00, 0xff, 0xc0, 0x00, 0x11]),
  Buffer.from([0xff, 0xd9]),
]);

function crc32(buffer: Buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let index = 0; index < 8; index += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildDocx(entries: Array<{ name: string; data: string }>) {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const entry of entries) {
    const name = Buffer.from(entry.name);
    const data = Buffer.from(entry.data);
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, name, data);
    centrals.push(central, name);
    offset += local.length + name.length + data.length;
  }
  const centralData = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralData.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, centralData, eocd]);
}

function docxBuffer({ macro = false } = {}) {
  const entries = [
    { name: "[Content_Types].xml", data: "<Types/>" },
    { name: "word/document.xml", data: "<w:document/>" },
  ];
  if (macro) entries.push({ name: "word/vbaProject.bin", data: "macro" });
  return buildDocx(entries);
}

test("sniffDocumentType detects PDF, PNG, JPEG and DOCX from magic bytes", () => {
  assert.equal(sniffDocumentType(PDF_BYTES)?.extension, "pdf");
  assert.equal(sniffDocumentType(PNG_BYTES)?.extension, "png");
  assert.equal(sniffDocumentType(JPEG_BYTES)?.extension, "jpg");
  const docx = sniffDocumentType(docxBuffer());
  assert.equal(docx?.extension, "docx");
  assert.equal(docx?.mimeType, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
});

test("sniffDocumentType rejects empty, plain text, legacy .doc and macro-enabled DOCM", () => {
  assert.equal(sniffDocumentType(new Uint8Array()), null);
  assert.equal(sniffDocumentType(Buffer.from("just some text pretending to be a pdf")), null);
  assert.equal(sniffDocumentType(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0x00])), null);
  assert.equal(sniffDocumentType(docxBuffer({ macro: true })), null);
  // A zip that is not a Word document is not accepted as DOCX.
  assert.equal(sniffDocumentType(Buffer.concat([Buffer.from("PK\u0003\u0004", "latin1"), Buffer.from("readme.txt")])), null);
});

test("sniffDocumentType rejects malformed PDF and truncated PNG/JPEG", () => {
  assert.equal(sniffDocumentType(Buffer.from("%PDF-1.4 missing EOF marker")), null);
  assert.equal(sniffDocumentType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), null);
  assert.equal(sniffDocumentType(Buffer.from([0xff, 0xd8, 0xff])), null);
});

test("validateDocumentBuffer rejects empty, oversized and unsupported files", () => {
  assert.equal(validateDocumentBuffer(new Uint8Array()).ok, false);
  assert.equal(validateDocumentBuffer(Buffer.alloc(0)).ok, false);
  const oversized = validateDocumentBuffer(Buffer.concat([PDF_BYTES, Buffer.alloc(1024)]), 100);
  assert.equal(oversized.ok, false);
  if (!oversized.ok) assert.match(oversized.error, /MB or smaller|smaller/);
  assert.equal(validateDocumentBuffer(Buffer.from("GIF89a not allowed")).ok, false);
});

test("validateDocumentBuffer accepts valid files and returns the detected type", () => {
  for (const [buffer, extension] of [
    [PDF_BYTES, "pdf"],
    [PNG_BYTES, "png"],
    [JPEG_BYTES, "jpg"],
    [docxBuffer(), "docx"],
  ] as const) {
    const result = validateDocumentBuffer(buffer);
    assert.equal(result.ok, true);
    if (result.ok) assert.equal(result.type.extension, extension);
  }
});

test("sanitizeOriginalFilename removes paths, control characters and excess length", () => {
  assert.equal(sanitizeOriginalFilename("../../etc/passwd.pdf"), "passwd.pdf");
  assert.equal(sanitizeOriginalFilename("C:\\Windows\\system32\\evil.exe"), "evil.exe");
  assert.equal(sanitizeOriginalFilename("my\u0000doc\u001f.pdf"), "mydoc.pdf");
  assert.equal(sanitizeOriginalFilename('bad<>:"|?*name.pdf'), "bad_______name.pdf");
  assert.equal(sanitizeOriginalFilename(""), "document");
  assert.equal(sanitizeOriginalFilename("..."), "document");
  assert.equal(sanitizeOriginalFilename("résumé final.docx"), "résumé final.docx");
  assert.ok(sanitizeOriginalFilename("x".repeat(500)).length <= 200);
});

test("isSafeStorageFilename only accepts generated uuid filenames", () => {
  assert.equal(isSafeStorageFilename("11111111-1111-4111-8111-111111111111.pdf"), true);
  assert.equal(isSafeStorageFilename("11111111-1111-4111-8111-111111111111.exe"), false);
  assert.equal(isSafeStorageFilename("../11111111-1111-4111-8111-111111111111.pdf"), false);
  assert.equal(isSafeStorageFilename("evil.pdf"), false);
  assert.equal(isSafeStorageFilename("11111111-1111-4111-8111-111111111111.pdf.deleting"), false);
});

test("resolveStoredPath stays inside the private storage root", () => {
  const previous = process.env.DOCUMENT_STORAGE_DIR;
  process.env.DOCUMENT_STORAGE_DIR = "C:\\Users\\user\\FYP\\storage\\documents";
  try {
    const base = documentStorageDir();
    const resolved = resolveStoredPath("11111111-1111-4111-8111-111111111111.pdf");
    assert.ok(resolved.startsWith(base + sep));
    assert.throws(() => resolveStoredPath("..\\..\\secret.pdf"));
    assert.throws(() => resolveStoredPath("C:\\Windows\\evil.pdf"));
    assert.throws(() => resolveStoredPath("subdir/11111111-1111-4111-8111-111111111111.pdf"));
  } finally {
    if (previous === undefined) delete process.env.DOCUMENT_STORAGE_DIR;
    else process.env.DOCUMENT_STORAGE_DIR = previous;
  }
});

test("documentStorageDir refuses a location inside public/", () => {
  const previous = process.env.DOCUMENT_STORAGE_DIR;
  process.env.DOCUMENT_STORAGE_DIR = "C:\\Users\\user\\FYP\\public\\uploads";
  try {
    assert.throws(() => documentStorageDir(), /public/);
  } finally {
    if (previous === undefined) delete process.env.DOCUMENT_STORAGE_DIR;
    else process.env.DOCUMENT_STORAGE_DIR = previous;
  }
});

test("contentDisposition is an attachment with an ASCII fallback and UTF-8 name", () => {
  const plain = contentDisposition("transcript.pdf");
  assert.match(plain, /^attachment; filename="transcript\.pdf"; filename\*=UTF-8''transcript\.pdf$/);
  const unicode = contentDisposition("résumé \"final\".docx");
  assert.match(unicode, /^attachment; filename="r_sum_ _final_.docx"/);
  assert.match(unicode, /filename\*=UTF-8''r%C3%A9sum%C3%A9%20%22final%22\.docx/);
});
