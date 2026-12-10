"""Parsing helpers for bulk child imports."""

import csv
import unicodedata
import uuid
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date, datetime
from io import BytesIO, StringIO

from openpyxl import Workbook, load_workbook

from ..models.child import Gender

MAX_IMPORT_FILE_SIZE_BYTES = 2 * 1024 * 1024


@dataclass(frozen=True)
class ChildImportRow:
    """A validated row from a children import file."""

    row_number: int
    child_id: uuid.UUID | None
    name: str
    birth_date: date
    gender: Gender


@dataclass(frozen=True)
class ChildImportRowError:
    """A validation error found in one import row."""

    row_number: int
    message: str


class ImportFileFormatError(ValueError):
    """Raised when the uploaded file cannot be parsed as a supported import."""


def normalize_header(value: object) -> str:
    """Normalize a spreadsheet header for forgiving matching."""
    text = str(value or "").strip().lower()
    text = unicodedata.normalize("NFKD", text)
    text = "".join(char for char in text if not unicodedata.combining(char))
    for char in (" ", "-", "/", "(", ")"):
        text = text.replace(char, "_")
    while "__" in text:
        text = text.replace("__", "_")
    return text.strip("_")


HEADER_ALIASES = {
    "id": {"id", "child_id", "codigo", "codigo_nino"},
    "name": {"nombre", "name", "nombre_completo", "full_name"},
    "birth_date": {
        "fecha_nacimiento",
        "fecha_de_nacimiento",
        "birth_date",
        "birthdate",
        "fecha_nacimiento_aaaa_mm_dd",
    },
    "gender": {"genero", "gender", "sexo", "sex"},
}


def _canonical_headers(headers: Sequence[object]) -> dict[str, int]:
    canonical: dict[str, int] = {}
    for index, header in enumerate(headers):
        normalized = normalize_header(header)
        for field, aliases in HEADER_ALIASES.items():
            if normalized in aliases and field not in canonical:
                canonical[field] = index
    return canonical


def _validate_age(birth_date: date) -> str | None:
    today = date.today()
    age = today.year - birth_date.year - (
        (today.month, today.day) < (birth_date.month, birth_date.day)
    )
    if age < 2:
        return "el niño debe tener al menos 2 años"
    if age > 18:
        return "el niño debe tener como máximo 18 años"
    return None


def parse_birth_date(value: object) -> date:
    """Parse a birth date from ISO text, DD/MM/YYYY text, or an Excel date."""
    if isinstance(value, datetime):
        parsed = value.date()
    elif isinstance(value, date):
        parsed = value
    else:
        text = str(value or "").strip()
        if not text:
            raise ValueError("la fecha de nacimiento es obligatoria")
        for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y"):
            try:
                parsed = datetime.strptime(text, fmt).date()
                break
            except ValueError:
                continue
        else:
            raise ValueError("fecha de nacimiento inválida; usa AAAA-MM-DD")

    age_error = _validate_age(parsed)
    if age_error:
        raise ValueError(age_error)
    return parsed


def parse_gender(value: object) -> Gender:
    """Parse gender values in English or Spanish."""
    text = str(value or "").strip().lower()
    text = unicodedata.normalize("NFKD", text)
    text = "".join(char for char in text if not unicodedata.combining(char))

    mapping = {
        "male": Gender.male,
        "masculino": Gender.male,
        "nino": Gender.male,
        "m": Gender.male,
        "female": Gender.female,
        "femenino": Gender.female,
        "nina": Gender.female,
        "f": Gender.female,
        "other": Gender.other,
        "otro": Gender.other,
    }
    if text not in mapping:
        raise ValueError("género inválido; usa male, female u other")
    return mapping[text]


def _row_is_empty(values: Sequence[object]) -> bool:
    return all(str(value or "").strip() == "" for value in values)


def _parse_rows(
    rows: Sequence[Sequence[object]],
) -> tuple[list[ChildImportRow], list[ChildImportRowError]]:
    if not rows:
        raise ImportFileFormatError("El archivo está vacío")

    canonical = _canonical_headers(rows[0])
    missing = [
        field
        for field in ("name", "birth_date", "gender")
        if field not in canonical
    ]
    if missing:
        raise ImportFileFormatError(
            "El archivo debe incluir las columnas nombre, fecha_nacimiento y genero"
        )

    parsed_rows: list[ChildImportRow] = []
    errors: list[ChildImportRowError] = []

    for zero_index, values in enumerate(rows[1:], start=1):
        row_number = zero_index + 1
        if _row_is_empty(values):
            continue

        def cell(field: str) -> object:
            index = canonical[field]
            return values[index] if index < len(values) else None

        row_errors: list[str] = []
        child_id: uuid.UUID | None = None
        if "id" in canonical:
            raw_id = str(cell("id") or "").strip()
            if raw_id:
                try:
                    child_id = uuid.UUID(raw_id)
                except ValueError:
                    row_errors.append("id inválido; debe ser un UUID")

        name = str(cell("name") or "").strip()
        if not name:
            row_errors.append("el nombre es obligatorio")
        elif len(name) > 100:
            row_errors.append("el nombre no debe superar 100 caracteres")

        try:
            birth_date = parse_birth_date(cell("birth_date"))
        except ValueError as exc:
            birth_date = date.today()
            row_errors.append(str(exc))

        try:
            gender = parse_gender(cell("gender"))
        except ValueError as exc:
            gender = Gender.other
            row_errors.append(str(exc))

        if row_errors:
            errors.append(
                ChildImportRowError(
                    row_number=row_number,
                    message="; ".join(row_errors),
                )
            )
            continue

        parsed_rows.append(
            ChildImportRow(
                row_number=row_number,
                child_id=child_id,
                name=name,
                birth_date=birth_date,
                gender=gender,
            )
        )

    if not parsed_rows and not errors:
        raise ImportFileFormatError("El archivo no contiene filas de datos")

    return parsed_rows, errors


def _parse_csv(
    content: bytes,
) -> tuple[list[ChildImportRow], list[ChildImportRowError]]:
    try:
        text = content.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise ImportFileFormatError("El CSV debe estar codificado en UTF-8") from exc

    reader = csv.reader(StringIO(text))
    rows = [list(row) for row in reader]
    return _parse_rows(rows)


def _parse_xlsx(
    content: bytes,
) -> tuple[list[ChildImportRow], list[ChildImportRowError]]:
    try:
        workbook = load_workbook(BytesIO(content), read_only=True, data_only=True)
    except Exception as exc:
        raise ImportFileFormatError("No se pudo leer el archivo Excel .xlsx") from exc

    worksheet = workbook.worksheets[0]
    rows = [list(row) for row in worksheet.iter_rows(values_only=True)]
    workbook.close()
    return _parse_rows(rows)


def parse_import_file(
    filename: str,
    content: bytes,
) -> tuple[list[ChildImportRow], list[ChildImportRowError]]:
    """Parse and validate a CSV or XLSX children import file."""
    if not content:
        raise ImportFileFormatError("El archivo está vacío")
    if len(content) > MAX_IMPORT_FILE_SIZE_BYTES:
        raise ImportFileFormatError("El archivo no debe superar 2 MB")

    lower_name = filename.lower()
    if lower_name.endswith(".csv"):
        return _parse_csv(content)
    if lower_name.endswith(".xlsx"):
        return _parse_xlsx(content)

    raise ImportFileFormatError("Formato no soportado; usa un archivo .csv o .xlsx")


def build_template_csv() -> bytes:
    """Build the CSV version of the children import template."""
    output = StringIO()
    writer = csv.writer(output)
    writer.writerow(["id", "nombre", "fecha_nacimiento", "genero"])
    return output.getvalue().encode("utf-8-sig")


def build_template_xlsx() -> bytes:
    """Build an XLSX template with a data sheet and instructions."""
    workbook = Workbook()
    worksheet = workbook.active
    worksheet.title = "plantilla"
    worksheet.append(["id", "nombre", "fecha_nacimiento", "genero"])
    for column, width in {"A": 38, "B": 28, "C": 22, "D": 18}.items():
        worksheet.column_dimensions[column].width = width

    instructions = workbook.create_sheet("instrucciones")
    instructions.append(["Instrucciones para importar niños"])
    instructions.append(
        ["1. Completa la hoja 'plantilla' sin cambiar los encabezados."]
    )
    instructions.append(
        ["2. 'id' es opcional: úsalo solo para actualizar un registro existente."]
    )
    instructions.append(
        [
            "3. Si 'id' está vacío y el nombre coincide con un registro existente, "
            "ese registro se actualiza; si no coincide, se crea uno nuevo."
        ]
    )
    instructions.append(["4. 'fecha_nacimiento' debe usar el formato AAAA-MM-DD."])
    instructions.append(["5. 'genero' acepta male, female u other."])
    instructions.append(["6. La edad debe estar entre 2 y 18 años."])
    instructions.append([])
    instructions.append(["Ejemplo"])
    instructions.append(["id", "nombre", "fecha_nacimiento", "genero"])
    instructions.append(["", "María Pérez", "2019-05-20", "female"])
    instructions.column_dimensions["A"].width = 95

    output = BytesIO()
    workbook.save(output)
    workbook.close()
    return output.getvalue()
