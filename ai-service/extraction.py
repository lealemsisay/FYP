from __future__ import annotations

import io
import os
import zipfile
from typing import Any

import pytesseract
from PIL import Image, ImageEnhance, ImageOps

MAX_BYTES = int(os.getenv("EXTRACTION_MAX_BYTES", str(10 * 1024 * 1024)))
MAX_PAGES = int(os.getenv("EXTRACTION_MAX_PAGES", "20"))
OCR_DPI = int(os.getenv("EXTRACTION_OCR_DPI", "180"))


def configure_tesseract() -> None:
    configured = os.getenv("TESSERACT_CMD", "").strip()
    if configured:
        pytesseract.pytesseract.tesseract_cmd = configured


def tesseract_available() -> bool:
    configure_tesseract()
    try:
        pytesseract.get_tesseract_version()
        return True
    except Exception:
        return False


def detect_type(data: bytes) -> str:
    if data.startswith(b"%PDF-"):
        return "pdf"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if data.startswith(b"\xff\xd8\xff"):
        return "jpeg"
    if data.startswith(b"PK\x03\x04"):
        try:
            with zipfile.ZipFile(io.BytesIO(data), "r") as archive:
                names = {name.replace("\\", "/") for name in archive.namelist()}
                if "vbaProject.bin" in names or any(
                    name.lower().endswith("/vbaproject.bin") for name in names
                ):
                    raise ValueError("DOCM or macro-enabled documents are unsupported")
                if "[Content_Types].xml" in names and "word/document.xml" in names:
                    return "docx"
        except zipfile.BadZipFile as exc:
            raise ValueError("Malformed or corrupt DOCX") from exc
    raise ValueError("Unsupported or malformed file")


def preprocess_image(image: Image.Image) -> Image.Image:
    image = ImageOps.exif_transpose(image).convert("L")
    image = ImageOps.autocontrast(image)
    image = ImageEnhance.Contrast(image).enhance(1.25)
    image = ImageEnhance.Sharpness(image).enhance(1.1)
    return image


def run_ocr(image: Image.Image) -> str:
    if not tesseract_available():
        raise RuntimeError("Tesseract OCR is not installed or is not configured")
    processed = preprocess_image(image)
    return pytesseract.image_to_string(processed, lang="eng", config="--psm 6").strip()


def extract_pdf(data: bytes) -> dict[str, Any]:
    import pymupdf as fitz

    warnings: list[str] = []
    pages: list[dict[str, Any]] = []
    ocr_used = False
    try:
        document = fitz.open(stream=data, filetype="pdf")
    except Exception as exc:
        raise ValueError("Malformed or corrupt PDF") from exc

    try:
        if document.page_count > MAX_PAGES:
            warnings.append(f"Processing stopped after the configured page limit of {MAX_PAGES}.")

        for page_number in range(min(document.page_count, MAX_PAGES)):
            page = document.load_page(page_number)
            extracted = page.get_text("text").strip()
            page_ocr = False
            if len(extracted) < 40:
                try:
                    zoom = OCR_DPI / 72
                    pixmap = page.get_pixmap(
                        matrix=fitz.Matrix(zoom, zoom),
                        alpha=False,
                        colorspace=fitz.csRGB,
                    )
                    if pixmap.width > 2200 or pixmap.height > 2200:
                        scale = min(2200 / pixmap.width, 2200 / pixmap.height)
                        pixmap = page.get_pixmap(
                            matrix=fitz.Matrix(zoom * scale, zoom * scale),
                            alpha=False,
                            colorspace=fitz.csRGB,
                        )
                    with Image.open(io.BytesIO(pixmap.tobytes("png"))) as image:
                        extracted = run_ocr(image)
                    page_ocr = True
                    ocr_used = True
                    if not extracted:
                        warnings.append(f"Page {page_number + 1} produced no readable OCR text.")
                except RuntimeError as exc:
                    warnings.append(f"OCR unavailable on page {page_number + 1}: {exc}.")
                except Exception:
                    warnings.append(f"Could not OCR page {page_number + 1}.")
            pages.append({
                "page": page_number + 1,
                "source_location": f"page {page_number + 1}",
                "text": extracted,
                "ocr_used": page_ocr,
            })
        if not any(page["text"] for page in pages):
            warnings.append("No readable text was found in the document.")
        status = "partial" if warnings else "extracted"
    finally:
        document.close()

    return {
        "status": status,
        "document_type": "pdf",
        "text": "\n\n".join(
            f"[Page {page['page']}]\n{page['text']}" if page["text"] else f"[Page {page['page']}]"
            for page in pages
        ).strip(),
        "pages": pages,
        "ocr_used": ocr_used,
        "warnings": warnings,
    }


def extract_docx(data: bytes) -> dict[str, Any]:
    from docx import Document
    from docx.document import Document as DocumentType
    from docx.table import Table
    from docx.text.paragraph import Paragraph

    warnings: list[str] = []
    locations: list[dict[str, Any]] = []
    output: list[str] = []
    try:
        document: DocumentType = Document(io.BytesIO(data))
    except Exception as exc:
        raise ValueError("Malformed or corrupt DOCX") from exc

    for item in document.element.body:
        if item.tag.endswith("p"):
            paragraph = next((Paragraph(item, document) for _ in (0,)), None)
            text = paragraph.text.strip() if paragraph else ""
            if text:
                location = f"paragraph {len(locations) + 1}"
                locations.append({"source_location": location, "text": text, "ocr_used": False})
                output.append(text)
        elif item.tag.endswith("tbl"):
            table = Table(item, document)
            rows = []
            for row in table.rows:
                rows.append(" | ".join(cell.text.strip().replace("\n", " ") for cell in row.cells))
            text = "\n".join(rows).strip()
            if text:
                location = f"table {sum(1 for item in locations if item['source_location'].startswith('table')) + 1}"
                locations.append({"source_location": location, "text": text, "ocr_used": False})
                output.append(f"[{location}]\n{text}")

    if not output:
        warnings.append("No readable paragraphs or tables were found.")
    return {
        "status": "partial" if warnings else "extracted",
        "document_type": "docx",
        "text": "\n\n".join(output).strip(),
        "pages": locations,
        "ocr_used": False,
        "warnings": warnings,
    }


def extract_image(data: bytes, document_type: str) -> dict[str, Any]:
    warnings: list[str] = []
    try:
        with Image.open(io.BytesIO(data)) as image:
            image.verify()
        with Image.open(io.BytesIO(data)) as image:
            text = run_ocr(image)
    except RuntimeError as exc:
        warnings.append(str(exc))
        text = ""
    except Exception as exc:
        raise ValueError(f"Malformed or corrupt {document_type.upper()} image") from exc

    return {
        "status": "partial" if warnings or not text else "extracted",
        "document_type": document_type,
        "text": text,
        "pages": [{
            "page": 1,
            "source_location": "image",
            "text": text,
            "ocr_used": not not text,
        }],
        "ocr_used": not not text,
        "warnings": warnings if warnings else ([] if text else ["No readable OCR text was found."]),
    }


def extract_document(data: bytes) -> dict[str, Any]:
    if len(data) == 0:
        raise ValueError("The selected file is empty")
    if len(data) > MAX_BYTES:
        raise ValueError("The selected file exceeds the configured size limit")
    document_type = detect_type(data)
    if document_type == "pdf":
        return extract_pdf(data)
    if document_type == "docx":
        return extract_docx(data)
    if document_type in {"jpeg", "png"}:
        return extract_image(data, document_type)
    raise ValueError("Unsupported file type")
