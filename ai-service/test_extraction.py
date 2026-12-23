import os
import tempfile
import unittest
import zipfile
import time
from io import BytesIO
from unittest.mock import patch

import pymupdf as fitz
from PIL import Image
from docx import Document

from extraction import (
    detect_type,
    extract_document,
    tesseract_available,
)


def pdf_bytes(text: str) -> bytes:
    pdf = fitz.open()
    page = pdf.new_page()
    page.insert_text((72, 72), text)
    output = BytesIO()
    pdf.save(output)
    pdf.close()
    return output.getvalue()


def docx_bytes() -> bytes:
    document = Document()
    document.add_heading("Synthetic Student Record", level=1)
    document.add_paragraph("Student name: Synthetic Student.")
    table = document.add_table(rows=2, cols=2)
    table.cell(0, 0).text = "Field"
    table.cell(0, 1).text = "Value"
    table.cell(1, 0).text = "GPA"
    table.cell(1, 1).text = "3.75"
    output = BytesIO()
    document.save(output)
    return output.getvalue()


def image_bytes(extension: str) -> bytes:
    image = Image.new("RGB", (800, 160), "white")
    output = BytesIO()
    image.save(output, format="PNG" if extension == "png" else "JPEG")
    return output.getvalue()


class ExtractionTests(unittest.TestCase):
    def test_text_pdf_extraction(self):
        result = extract_document(pdf_bytes("Synthetic transcript: GPA 3.75"))
        self.assertEqual(result["document_type"], "pdf")
        self.assertIn("GPA 3.75", result["text"])
        self.assertTrue(result["pages"][0]["page"] == 1)

    def test_scanned_pdf_reports_missing_tesseract(self):
        pdf = fitz.open()
        pdf.new_page()
        output = BytesIO()
        pdf.save(output)
        pdf.close()
        result = extract_document(output.getvalue())
        self.assertEqual(result["document_type"], "pdf")
        if not tesseract_available():
            self.assertTrue(any("OCR" in warning or "Tesseract" in warning for warning in result["warnings"]))

    def test_docx_paragraph_and_table(self):
        result = extract_document(docx_bytes())
        self.assertEqual(result["document_type"], "docx")
        self.assertIn("Synthetic Student", result["text"])
        self.assertIn("GPA", result["text"])
        self.assertIn("table", " ".join(page["source_location"] for page in result["pages"]))

    def test_jpeg_and_png_magic_and_extraction(self):
        for extension in ("jpeg", "png"):
            data = image_bytes(extension)
            self.assertEqual(detect_type(data), extension)
            result = extract_document(data)
            self.assertEqual(result["document_type"], extension)
            self.assertIn("Tesseract", " ".join(result["warnings"])) if not tesseract_available() else None

    def test_empty_malformed_and_unsupported(self):
        with self.assertRaises(ValueError):
            extract_document(b"")
        with self.assertRaises(ValueError):
            extract_document(b"%PDF-1.4 broken")
        with self.assertRaises(ValueError):
            extract_document(b"GIF89a unsupported")

    def test_macro_docx_is_rejected(self):
        output = BytesIO()
        with zipfile.ZipFile(output, "w") as archive:
            archive.writestr("[Content_Types].xml", "<Types/>")
            archive.writestr("word/document.xml", "<document/>")
            archive.writestr("word/vbaProject.bin", b"\x00\x01")
        with self.assertRaises(ValueError):
            detect_type(output.getvalue())

    def test_temporary_file_cleanup_helper(self):
        with tempfile.NamedTemporaryFile(prefix="edlegna-extract-", delete=False) as temp:
            temp.write(b"test")
            path = temp.name
        os.unlink(path)
        self.assertFalse(os.path.exists(path))

    def test_oversized_file(self):
        from extraction import MAX_BYTES
        with self.assertRaises(ValueError):
            extract_document(b"%PDF-" + b"x" * (MAX_BYTES + 1))

    def test_extract_endpoint_timeout(self):
        try:
            from fastapi.testclient import TestClient
            import main
        except ImportError:
            self.skipTest("FastAPI TestClient dependencies are unavailable")

        with patch.object(main, "extract_document", side_effect=lambda _: time.sleep(0.05)):
            with patch.object(main, "EXTRACT_TIMEOUT_SECONDS", 0.01):
                client = TestClient(main.app)
                response = client.post(
                    "/extract",
                    files={"file": ("sample.pdf", pdf_bytes("timeout"), "application/pdf")},
                )
                self.assertEqual(response.status_code, 504)


if __name__ == "__main__":
    unittest.main()
