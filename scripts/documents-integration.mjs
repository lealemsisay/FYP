// Phase 10B end-to-end document API test.
// Usage: npm run dev (in another terminal), then: npm run documents:e2e
// Creates documents for the demo student, verifies isolation and deletion
// consistency, and deletes every document it created. Additive only.
import { existsSync, readdirSync, unlinkSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.SMOKE_BASE_URL ?? "http://localhost:3000";
const STORAGE_DIR = process.env.DOCUMENT_STORAGE_DIR ?? join(process.cwd(), "storage", "documents");

const STUDENT_A = { email: "demo@edlegna.com", password: "Student@12345" };
const STUDENT_B = { email: "documents.b@edlegna.test", password: "DocumentsB123" };
const ADMIN = { email: "admin@edlegna.com", password: "Admin@12345" };

let passed = 0;
function check(label, condition, detail = "") {
  if (!condition) throw new Error(`${label}${detail ? ` — ${detail}` : ""}`);
  passed += 1;
  console.log(`  ok  ${label}`);
}

/* ------------------------------ cookie jar ------------------------------ */
function makeJar() {
  const jar = new Map();
  return {
    apply(headers) {
      for (const raw of headers) {
        const [pair, ...attrs] = raw.split(";");
        const eq = pair.indexOf("=");
        const name = pair.slice(0, eq).trim();
        const value = pair.slice(eq + 1).trim();
        if (attrs.some((a) => a.trim().toLowerCase() === "max-age=0") || !value) jar.delete(name);
        else jar.set(name, value);
      }
    },
    header() {
      return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
    },
    csrf() {
      const token = jar.get("edlegna_csrf");
      return token ? decodeURIComponent(token) : "";
    },
  };
}

async function request(jar, path, { method = "GET", body, form, csrf = true } = {}) {
  const headers = { Origin: BASE };
  if (jar) headers.Cookie = jar.header();
  if (body) headers["Content-Type"] = "application/json";
  if (jar && csrf && method !== "GET" && jar.csrf()) headers["x-csrf-token"] = jar.csrf();
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: form ?? (body ? JSON.stringify(body) : undefined),
    redirect: "manual",
  });
  if (jar) jar.apply(response.headers.getSetCookie?.() ?? []);
  const type = response.headers.get("content-type") ?? "";
  const data = type.includes("application/json")
    ? await response.json().catch(() => null)
    : await response.arrayBuffer();
  return { status: response.status, data, headers: response.headers };
}

async function login(jar, credentials) {
  const result = await request(jar, "/api/auth/login", { method: "POST", body: credentials });
  return result;
}

function formWith(buffer, filename, type, category = "transcript") {
  const form = new FormData();
  form.set("file", new File([buffer], filename, { type }));
  form.set("category", category);
  return form;
}

/* ------------------------------ fixtures ------------------------------ */
const PDF_BYTES = Buffer.from("%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<<>>\n%%EOF");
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

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();
function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name);
    const dataBuf = Buffer.from(data);
    const crc = crc32(dataBuf);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(dataBuf.length, 18);
    local.writeUInt32LE(dataBuf.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(dataBuf.length, 20);
    central.writeUInt32LE(dataBuf.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, nameBuf, dataBuf);
    centrals.push(central, nameBuf);
    offset += local.length + nameBuf.length + dataBuf.length;
  }
  const centralBuf = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, centralBuf, eocd]);
}

const DOCX_BYTES = buildZip([
  { name: "[Content_Types].xml", data: '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>' },
  { name: "word/document.xml", data: '<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body/></w:document>' },
]);
const DOCM_BYTES = buildZip([
  { name: "[Content_Types].xml", data: "<Types/>" },
  { name: "word/document.xml", data: "<w:document/>" },
  { name: "word/vbaProject.bin", data: Buffer.from([0x00, 0x01, 0x02, 0x03]) },
]);

function storedFilesFor(documentId) {
  if (!existsSync(STORAGE_DIR)) return [];
  return readdirSync(STORAGE_DIR).filter((name) => name.startsWith(documentId));
}

/* -------------------------------- run -------------------------------- */
async function main() {
  const created = [];
  const a = makeJar();
  const b = makeJar();
  const admin = makeJar();
  const anonymous = null;

  console.log("Authentication and CSRF");
  let r = await request(anonymous, "/api/documents", { method: "POST", form: formWith(PDF_BYTES, "anon.pdf", "application/pdf") });
  check("unauthenticated upload rejected (401)", r.status === 401, String(r.status));
  r = await request(anonymous, "/api/documents");
  check("unauthenticated list rejected (401)", r.status === 401, String(r.status));

  r = await login(a, STUDENT_A);
  check("student A login", r.status === 200, JSON.stringify(r.data));
  r = await request(a, "/api/documents", { method: "POST", form: formWith(PDF_BYTES, "no-csrf.pdf", "application/pdf"), csrf: false });
  check("upload without CSRF header rejected (403)", r.status === 403, `${r.status} ${JSON.stringify(r.data)}`);

  console.log("\nValid uploads");
  const uploads = {};
  for (const [key, buffer, filename, type, expectedMime] of [
    ["pdf", PDF_BYTES, "transcript.pdf", "application/pdf", "application/pdf"],
    ["docx", DOCX_BYTES, "cv.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
    ["jpeg", JPEG_BYTES, "certificate.jpg", "image/jpeg", "image/jpeg"],
    ["png", PNG_BYTES, "certificate.png", "image/png", "image/png"],
  ]) {
    r = await request(a, "/api/documents", { method: "POST", form: formWith(buffer, filename, type) });
    check(
      `${key.toUpperCase()} upload accepted (201 or existing duplicate)`,
      (r.status === 201 || (r.status === 200 && r.data?.duplicate === true)) && Boolean(r.data?.document?.id),
      `${r.status} ${JSON.stringify(r.data)}`,
    );
    check(`${key.toUpperCase()} MIME detected from magic bytes`, r.data?.document?.mimeType === expectedMime, r.data?.document?.mimeType);
    uploads[key] = r.data.document;
    created.push(r.data.document.id);
  }

  console.log("\nRejections");
  r = await request(a, "/api/documents", { method: "POST", form: formWith(Buffer.from("not really a pdf"), "fake.pdf", "application/pdf") });
  check("invalid magic bytes rejected (415)", r.status === 415, `${r.status} ${JSON.stringify(r.data)}`);
  r = await request(a, "/api/documents", { method: "POST", form: formWith(Buffer.from("GIF89a...."), "anim.gif", "image/gif") });
  check("unsupported format rejected (415)", r.status === 415, String(r.status));
  r = await request(a, "/api/documents", {
    method: "POST",
    form: formWith(Buffer.concat([PDF_BYTES, Buffer.alloc(10 * 1024 * 1024)]), "big.pdf", "application/pdf"),
  });
  check("oversized file rejected (413)", r.status === 413, String(r.status));
  r = await request(a, "/api/documents", { method: "POST", form: formWith(Buffer.alloc(0), "empty.pdf", "application/pdf") });
  check("empty file rejected (400)", r.status === 400, String(r.status));
  r = await request(a, "/api/documents", { method: "POST", form: formWith(DOCM_BYTES, "macro.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document") });
  check("macro-enabled DOCM rejected (415)", r.status === 415, String(r.status));

  console.log("\nDuplicates and filenames");
  r = await request(a, "/api/documents", { method: "POST", form: formWith(PDF_BYTES, "transcript-copy.pdf", "application/pdf") });
  check("duplicate upload returns the existing document", r.status === 200 && r.data?.duplicate === true && r.data?.document?.id === uploads.pdf.id, JSON.stringify({ status: r.status, duplicate: r.data?.duplicate }));

  const evilName = "..\\..\\..\\etc\\passwd <script>.pdf";
  r = await request(a, "/api/documents", { method: "POST", form: formWith(PDF_BYTES, evilName, "application/pdf"), csrf: true });
  // Same content as the PDF already uploaded, so it dedupes; its name is never stored.
  check("path-traversal filename is handled safely", r.status === 200 || r.status === 201, String(r.status));

  const uniqueEvil = Buffer.concat([PDF_BYTES, Buffer.from("\n% unique-evil-name")]);
  r = await request(a, "/api/documents", { method: "POST", form: formWith(uniqueEvil, evilName, "application/pdf") });
  const storedName = r.data?.document?.originalFilename ?? "";
  check("malicious filename sanitized", r.status === 201 && !/[/\\<>:|?*\u0000-\u001f]/.test(storedName) && storedName.length <= 200, JSON.stringify(storedName));
  check("sanitized name keeps the basename", storedName.includes("passwd"), storedName);
  created.push(r.data.document.id);

  console.log("\nListing and isolation");
  r = await request(a, "/api/documents");
  const aIds = (r.data?.documents ?? []).map((d) => d.id);
  check("student A lists own documents", created.every((id) => aIds.includes(id)), JSON.stringify(aIds.length));

  r = await login(b, STUDENT_B);
  if (r.status !== 200) {
    r = await request(b, "/api/auth/register", { method: "POST", body: { ...STUDENT_B, fullName: "Documents Student B" } });
    check("student B registered", r.status === 201 || r.status === 409, JSON.stringify(r.data));
    r = await login(b, STUDENT_B);
  }
  check("student B login", r.status === 200, String(r.status));

  r = await request(b, "/api/documents");
  check("student B cannot list A's documents", !(r.data?.documents ?? []).some((d) => created.includes(d.id)));

  r = await request(b, `/api/documents/${uploads.pdf.id}/download`);
  check("student B cannot download A's document (404)", r.status === 404, String(r.status));
  r = await request(b, `/api/documents/${uploads.pdf.id}`, { method: "DELETE" });
  check("student B cannot delete A's document (404)", r.status === 404, String(r.status));
  r = await request(b, `/api/documents/${uploads.pdf.id}/extract`, { method: "POST" });
  check("student B cannot extract A's document (404)", r.status === 404, String(r.status));
  r = await request(b, "/api/documents", { method: "POST", form: formWith(Buffer.concat([PDF_BYTES, Buffer.from("B")]), "b.pdf", "application/pdf") });
  check("student B can upload their own document", r.status === 201, String(r.status));
  const bDocId = r.data.document.id;

  console.log("\nDownload");
  r = await request(a, `/api/documents/${uploads.pdf.id}/download`);
  check("student A downloads own document (200)", r.status === 200, String(r.status));
  check("download content-type is the stored type", r.headers.get("content-type") === "application/pdf", r.headers.get("content-type"));
  check("download uses attachment disposition", (r.headers.get("content-disposition") ?? "").startsWith("attachment;"), r.headers.get("content-disposition"));
  check("download sets nosniff + private cache", r.headers.get("x-content-type-options") === "nosniff" && (r.headers.get("cache-control") ?? "").includes("no-store"));
  check("download body matches the uploaded bytes", Buffer.from(r.data).equals(PDF_BYTES));
  r = await request(a, `/api/documents/${uploads.pdf.id}/extract`, { method: "POST" });
  check(
    "student A extracts own PDF text (200)",
    r.status === 200 && ["extracted", "partial"].includes(r.data?.extraction?.status),
    `${r.status} ${JSON.stringify(r.data)}`,
  );
  check("extraction response exposes no private storage path", !(JSON.stringify(r.data).includes(STORAGE_DIR)));
  r = await request(a, "/api/documents/..%2F..%2Fetc/download");
  check("path traversal document id rejected (400/404)", r.status === 400 || r.status === 404, String(r.status));

  console.log("\nRole checks");
  r = await login(admin, ADMIN);
  check("admin login", r.status === 200, String(r.status));
  r = await request(admin, "/api/documents", { method: "POST", form: formWith(PDF_BYTES, "admin.pdf", "application/pdf") });
  check("admin cannot use the student upload endpoint (403)", r.status === 403, String(r.status));

  console.log("\nDeletion consistency");
  const target = uploads.docx.id;
  check("file exists on disk before delete", storedFilesFor(target).length === 1, JSON.stringify(storedFilesFor(target)));
  r = await request(a, `/api/documents/${target}`, { method: "DELETE" });
  check("student A deletes own document (200)", r.status === 200, `${r.status} ${JSON.stringify(r.data)}`);
  r = await request(a, "/api/documents");
  check("deleted document no longer listed", !(r.data?.documents ?? []).some((d) => d.id === target));
  r = await request(a, `/api/documents/${target}/download`);
  check("deleted document cannot be downloaded (404)", r.status === 404, String(r.status));
  check("file removed from disk", storedFilesFor(target).length === 0, JSON.stringify(storedFilesFor(target)));
  created.splice(created.indexOf(target), 1);

  r = await request(a, "/api/documents", { method: "POST", form: formWith(Buffer.concat([PDF_BYTES, Buffer.from("\nmissing-file-test")]), "missing-file.pdf", "application/pdf") });
  check("missing-file fixture uploaded (201)", r.status === 201, `${r.status} ${JSON.stringify(r.data)}`);
  const missingId = r.data?.document?.id;
  created.push(missingId);
  const missingFiles = storedFilesFor(missingId);
  check("missing-file fixture exists before removal", missingFiles.length === 1);
  if (missingFiles[0]) unlinkSync(join(STORAGE_DIR, missingFiles[0]));
  r = await request(a, `/api/documents/${missingId}`, { method: "DELETE" });
  check("missing file still cleans database record (200)", r.status === 200, `${r.status} ${JSON.stringify(r.data)}`);
  r = await request(a, `/api/documents/${missingId}/download`);
  check("missing-file database record cannot be downloaded (404)", r.status === 404, String(r.status));
  created.splice(created.indexOf(missingId), 1);

  console.log("\nCleanup");
  for (const id of [...created, bDocId]) {
    const jar = created.includes(id) ? a : b;
    await request(jar, `/api/documents/${id}`, { method: "DELETE" });
  }
  const leftovers = created.flatMap((id) => storedFilesFor(id)).concat(storedFilesFor(bDocId));
  check("no test files left on disk", leftovers.length === 0, JSON.stringify(leftovers));

  console.log(`\nAll ${passed} document integration checks passed.`);
}

main().catch((error) => {
  console.error(`\nDocument integration test failed: ${error.message}`);
  process.exitCode = 1;
});
