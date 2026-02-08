"""Export utilities for generating Excel and PDF reports."""

import io
from datetime import datetime
from pathlib import Path

from openpyxl import Workbook
from openpyxl.drawing.image import Image as XLImage
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import (
    Image,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from .schemas import (
    ChildrenReport,
    EvaluationsReport,
    OverviewReport,
    UsersReport,
)

ASSETS_PATH = Path(__file__).parent / "assets"
LOGO_PATH = ASSETS_PATH / "logo.png"

PRIMARY_COLOR = "2B8B7B"
PRIMARY_RGB = colors.HexColor("#2B8B7B")


def generate_excel_report(
    overview: OverviewReport,
    evaluations: EvaluationsReport,
    users: UsersReport,
    children: ChildrenReport,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
) -> bytes:
    """Generate Excel report with all statistics."""
    wb = Workbook()

    header_fill = PatternFill(
        start_color=PRIMARY_COLOR, end_color=PRIMARY_COLOR, fill_type="solid"
    )
    header_font = Font(bold=True, color="FFFFFF", size=11)
    cell_font = Font(size=11)
    thin_border = Border(
        left=Side(style="thin", color="CCCCCC"),
        right=Side(style="thin", color="CCCCCC"),
        top=Side(style="thin", color="CCCCCC"),
        bottom=Side(style="thin", color="CCCCCC"),
    )
    center_align = Alignment(horizontal="center", vertical="center")
    left_align = Alignment(horizontal="left", vertical="center")

    def style_header(ws, row: int, cols: int) -> None:
        for col in range(1, cols + 1):
            cell = ws.cell(row=row, column=col)
            cell.fill = header_fill
            cell.font = header_font
            cell.border = thin_border
            cell.alignment = center_align

    def style_data_row(ws, row: int, cols: int) -> None:
        for col in range(1, cols + 1):
            cell = ws.cell(row=row, column=col)
            cell.font = cell_font
            cell.border = thin_border
            cell.alignment = left_align if col == 1 else center_align

    def auto_width(ws) -> None:
        for col_idx, column_cells in enumerate(ws.columns, 1):
            max_length = 0
            for cell in column_cells:
                if cell.value:
                    max_length = max(max_length, len(str(cell.value)))
            ws.column_dimensions[get_column_letter(col_idx)].width = max_length + 4

    # Sheet 1: Resumen
    ws_resumen = wb.active
    ws_resumen.title = "Resumen"

    # Add logo
    if LOGO_PATH.exists():
        try:
            img = XLImage(str(LOGO_PATH))
            img.width = 150
            img.height = 60
            ws_resumen.add_image(img, "A1")
        except Exception:
            pass

    ws_resumen["A4"] = "REPORTE DE ESTADISTICAS - NUTRICRECE"
    ws_resumen["A4"].font = Font(bold=True, size=16, color=PRIMARY_COLOR)
    date_str = datetime.now().strftime("%d/%m/%Y %H:%M")
    ws_resumen["A5"] = f"Fecha de generacion: {date_str}"
    ws_resumen["A5"].font = Font(size=10, color="666666")

    if date_from and date_to:
        from_str = date_from.strftime("%d/%m/%Y")
        to_str = date_to.strftime("%d/%m/%Y")
        period = f"Periodo: {from_str} - {to_str}"
    else:
        period = "Periodo: Todos los datos"
    ws_resumen["A6"] = period
    ws_resumen["A6"].font = Font(size=10, color="666666")

    # Summary table
    ws_resumen["A8"] = "Metrica"
    ws_resumen["B8"] = "Valor"
    style_header(ws_resumen, 8, 2)

    summary_data = [
        ("Total Usuarios", overview.total_users),
        ("Usuarios Activos (30 dias)", overview.active_users_last_30_days),
        ("Total Ninos Registrados", overview.total_children),
        ("Total Evaluaciones", overview.total_evaluations),
        ("Evaluaciones Positivas", overview.positive_evaluations),
        ("Evaluaciones Negativas", overview.negative_evaluations),
        ("Evaluaciones Simuladas", overview.simulation_evaluations),
    ]

    for i, (metric, value) in enumerate(summary_data, start=9):
        ws_resumen[f"A{i}"] = metric
        ws_resumen[f"B{i}"] = value
        style_data_row(ws_resumen, i, 2)

    auto_width(ws_resumen)

    # Sheet 2: Evaluaciones
    ws_eval = wb.create_sheet("Evaluaciones")

    ws_eval["A1"] = "EVALUACIONES POR DIAGNOSTICO"
    ws_eval["A1"].font = Font(bold=True, size=14, color=PRIMARY_COLOR)

    ws_eval["A3"] = "Diagnostico"
    ws_eval["B3"] = "Cantidad"
    ws_eval["C3"] = "Porcentaje"
    style_header(ws_eval, 3, 3)

    total_eval = evaluations.by_diagnosis.positive + evaluations.by_diagnosis.negative
    diag_data = [
        (
            "Positivo",
            evaluations.by_diagnosis.positive,
            f"{(evaluations.by_diagnosis.positive / max(total_eval, 1) * 100):.1f}%",
        ),
        (
            "Negativo",
            evaluations.by_diagnosis.negative,
            f"{(evaluations.by_diagnosis.negative / max(total_eval, 1) * 100):.1f}%",
        ),
    ]

    for i, (diag, count, pct) in enumerate(diag_data, start=4):
        ws_eval[f"A{i}"] = diag
        ws_eval[f"B{i}"] = count
        ws_eval[f"C{i}"] = pct
        style_data_row(ws_eval, i, 3)

    ws_eval["A7"] = "NIVELES DE RIESGO"
    ws_eval["A7"].font = Font(bold=True, size=14, color=PRIMARY_COLOR)

    ws_eval["A9"] = "Nivel"
    ws_eval["B9"] = "Cantidad"
    style_header(ws_eval, 9, 2)

    risk_data = [
        ("Muy Bajo", evaluations.by_risk_level.very_low),
        ("Bajo", evaluations.by_risk_level.low),
        ("Medio", evaluations.by_risk_level.medium),
        ("Alto", evaluations.by_risk_level.high),
    ]

    for i, (level, count) in enumerate(risk_data, start=10):
        ws_eval[f"A{i}"] = level
        ws_eval[f"B{i}"] = count
        style_data_row(ws_eval, i, 2)

    ws_eval["A15"] = f"Probabilidad Promedio: {evaluations.average_probability}%"
    ws_eval["A15"].font = Font(italic=True, color="666666")

    auto_width(ws_eval)

    # Sheet 3: Usuarios
    ws_users = wb.create_sheet("Usuarios")

    ws_users["A1"] = "USUARIOS POR ROL"
    ws_users["A1"].font = Font(bold=True, size=14, color=PRIMARY_COLOR)

    ws_users["A3"] = "Rol"
    ws_users["B3"] = "Cantidad"
    style_header(ws_users, 3, 2)

    role_labels = {
        "parent": "Padres/Madres",
        "health_tech": "Tecnicos de Salud",
        "nutritionist": "Nutricionistas",
        "researcher": "Investigadores",
        "admin": "Administradores",
    }

    role_data = [
        (role_labels["parent"], users.by_role.parent),
        (role_labels["health_tech"], users.by_role.health_tech),
        (role_labels["nutritionist"], users.by_role.nutritionist),
        (role_labels["researcher"], users.by_role.researcher),
        (role_labels["admin"], users.by_role.admin),
    ]

    for i, (role, count) in enumerate(role_data, start=4):
        ws_users[f"A{i}"] = role
        ws_users[f"B{i}"] = count
        style_data_row(ws_users, i, 2)

    ws_users["A10"] = "ESTADO DE USUARIOS"
    ws_users["A10"].font = Font(bold=True, size=14, color=PRIMARY_COLOR)

    ws_users["A12"] = "Estado"
    ws_users["B12"] = "Cantidad"
    style_header(ws_users, 12, 2)

    ws_users["A13"] = "Activos"
    ws_users["B13"] = users.active_count
    style_data_row(ws_users, 13, 2)

    ws_users["A14"] = "Inactivos"
    ws_users["B14"] = users.inactive_count
    style_data_row(ws_users, 14, 2)

    new_users = users.new_users_last_30_days
    new_users_text = f"Nuevos usuarios (ultimos 30 dias): {new_users}"
    ws_users["A16"] = new_users_text
    ws_users["A16"].font = Font(italic=True, color="666666")

    auto_width(ws_users)

    # Sheet 4: Ninos
    ws_children = wb.create_sheet("Ninos")

    ws_children["A1"] = "NINOS POR GENERO"
    ws_children["A1"].font = Font(bold=True, size=14, color=PRIMARY_COLOR)

    ws_children["A3"] = "Genero"
    ws_children["B3"] = "Cantidad"
    style_header(ws_children, 3, 2)

    gender_data = [
        ("Masculino", children.by_gender.male),
        ("Femenino", children.by_gender.female),
        ("Otro", children.by_gender.other),
    ]

    for i, (gender, count) in enumerate(gender_data, start=4):
        ws_children[f"A{i}"] = gender
        ws_children[f"B{i}"] = count
        style_data_row(ws_children, i, 2)

    ws_children["A8"] = "NINOS POR GRUPO DE EDAD"
    ws_children["A8"].font = Font(bold=True, size=14, color=PRIMARY_COLOR)

    ws_children["A10"] = "Rango de Edad"
    ws_children["B10"] = "Cantidad"
    style_header(ws_children, 10, 2)

    for i, group in enumerate(children.by_age_group, start=11):
        ws_children[f"A{i}"] = group.range
        ws_children[f"B{i}"] = group.count
        style_data_row(ws_children, i, 2)

    row_after = 11 + len(children.by_age_group) + 1
    ws_children[f"A{row_after}"] = f"Total: {children.total}"
    ws_children[f"A{row_after}"].font = Font(bold=True)
    ws_children[f"A{row_after + 1}"] = f"Con consentimiento: {children.with_consent}"
    ws_children[f"A{row_after + 1}"].font = Font(italic=True, color="666666")

    auto_width(ws_children)

    # Save to bytes
    output = io.BytesIO()
    wb.save(output)
    output.seek(0)
    return output.getvalue()


def generate_pdf_report(
    overview: OverviewReport,
    evaluations: EvaluationsReport,
    users: UsersReport,
    children: ChildrenReport,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
) -> bytes:
    """Generate PDF report with all statistics."""
    buffer = io.BytesIO()

    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=2 * cm,
        leftMargin=2 * cm,
        topMargin=2 * cm,
        bottomMargin=2 * cm,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "CustomTitle",
        parent=styles["Heading1"],
        fontSize=18,
        textColor=PRIMARY_RGB,
        spaceAfter=12,
        alignment=1,
    )
    subtitle_style = ParagraphStyle(
        "CustomSubtitle",
        parent=styles["Normal"],
        fontSize=10,
        textColor=colors.gray,
        alignment=1,
        spaceAfter=6,
    )
    section_style = ParagraphStyle(
        "SectionTitle",
        parent=styles["Heading2"],
        fontSize=14,
        textColor=PRIMARY_RGB,
        spaceBefore=20,
        spaceAfter=10,
    )
    normal_style = styles["Normal"]

    elements = []

    # Logo
    if LOGO_PATH.exists():
        try:
            logo = Image(str(LOGO_PATH), width=4 * cm, height=1.6 * cm)
            logo.hAlign = "CENTER"
            elements.append(logo)
            elements.append(Spacer(1, 0.5 * cm))
        except Exception:
            pass

    # Title
    elements.append(Paragraph("REPORTE DE ESTADISTICAS", title_style))
    elements.append(Paragraph("Sistema NutriCrece", subtitle_style))
    elements.append(Spacer(1, 0.3 * cm))

    # Date info
    gen_date = f"Fecha de generacion: {datetime.now().strftime('%d/%m/%Y %H:%M')}"
    elements.append(Paragraph(gen_date, subtitle_style))

    if date_from and date_to:
        from_str = date_from.strftime("%d/%m/%Y")
        to_str = date_to.strftime("%d/%m/%Y")
        period = f"Periodo: {from_str} - {to_str}"
    else:
        period = "Periodo: Todos los datos"
    elements.append(Paragraph(period, subtitle_style))
    elements.append(Spacer(1, 1 * cm))

    # Table style
    table_style = TableStyle(
        [
            ("BACKGROUND", (0, 0), (-1, 0), PRIMARY_RGB),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, 0), 11),
            ("BOTTOMPADDING", (0, 0), (-1, 0), 12),
            ("BACKGROUND", (0, 1), (-1, -1), colors.white),
            ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
            ("FONTSIZE", (0, 1), (-1, -1), 10),
            ("ALIGN", (0, 1), (0, -1), "LEFT"),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.lightgrey),
            ("TOPPADDING", (0, 1), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 1), (-1, -1), 8),
        ]
    )

    # Section: Resumen General
    elements.append(Paragraph("RESUMEN GENERAL", section_style))
    summary_data = [
        ["Metrica", "Valor"],
        ["Total Usuarios", str(overview.total_users)],
        ["Usuarios Activos (30 dias)", str(overview.active_users_last_30_days)],
        ["Total Ninos Registrados", str(overview.total_children)],
        ["Total Evaluaciones", str(overview.total_evaluations)],
        ["Evaluaciones Positivas", str(overview.positive_evaluations)],
        ["Evaluaciones Negativas", str(overview.negative_evaluations)],
    ]
    t = Table(summary_data, colWidths=[10 * cm, 5 * cm])
    t.setStyle(table_style)
    elements.append(t)

    # Section: Diagnosticos
    elements.append(Paragraph("EVALUACIONES POR DIAGNOSTICO", section_style))
    total_eval = evaluations.by_diagnosis.positive + evaluations.by_diagnosis.negative
    pos_pct = f"{(evaluations.by_diagnosis.positive / max(total_eval, 1) * 100):.1f}%"
    neg_pct = f"{(evaluations.by_diagnosis.negative / max(total_eval, 1) * 100):.1f}%"
    diag_data = [
        ["Diagnostico", "Cantidad", "Porcentaje"],
        ["Positivo", str(evaluations.by_diagnosis.positive), pos_pct],
        ["Negativo", str(evaluations.by_diagnosis.negative), neg_pct],
    ]
    t = Table(diag_data, colWidths=[6 * cm, 4 * cm, 4 * cm])
    t.setStyle(table_style)
    elements.append(t)

    # Section: Niveles de Riesgo
    elements.append(Paragraph("NIVELES DE RIESGO", section_style))
    risk_data = [
        ["Nivel", "Cantidad"],
        ["Muy Bajo", str(evaluations.by_risk_level.very_low)],
        ["Bajo", str(evaluations.by_risk_level.low)],
        ["Medio", str(evaluations.by_risk_level.medium)],
        ["Alto", str(evaluations.by_risk_level.high)],
    ]
    t = Table(risk_data, colWidths=[10 * cm, 5 * cm])
    t.setStyle(table_style)
    elements.append(t)
    elements.append(
        Paragraph(
            f"Probabilidad Promedio: {evaluations.average_probability}%", normal_style
        )
    )

    # Page break
    elements.append(PageBreak())

    # Section: Usuarios por Rol
    elements.append(Paragraph("USUARIOS POR ROL", section_style))
    role_data = [
        ["Rol", "Cantidad"],
        ["Padres/Madres", str(users.by_role.parent)],
        ["Tecnicos de Salud", str(users.by_role.health_tech)],
        ["Nutricionistas", str(users.by_role.nutritionist)],
        ["Investigadores", str(users.by_role.researcher)],
        ["Administradores", str(users.by_role.admin)],
    ]
    t = Table(role_data, colWidths=[10 * cm, 5 * cm])
    t.setStyle(table_style)
    elements.append(t)

    elements.append(Spacer(1, 0.5 * cm))
    elements.append(
        Paragraph(f"Usuarios activos: {users.active_count}", normal_style)
    )
    elements.append(
        Paragraph(f"Usuarios inactivos: {users.inactive_count}", normal_style)
    )
    elements.append(
        Paragraph(
            f"Nuevos (ultimos 30 dias): {users.new_users_last_30_days}", normal_style
        )
    )

    # Section: Ninos por Genero
    elements.append(Paragraph("NINOS POR GENERO", section_style))
    gender_data = [
        ["Genero", "Cantidad"],
        ["Masculino", str(children.by_gender.male)],
        ["Femenino", str(children.by_gender.female)],
        ["Otro", str(children.by_gender.other)],
    ]
    t = Table(gender_data, colWidths=[10 * cm, 5 * cm])
    t.setStyle(table_style)
    elements.append(t)

    # Section: Ninos por Edad
    elements.append(Paragraph("NINOS POR GRUPO DE EDAD", section_style))
    age_data = [["Rango de Edad", "Cantidad"]]
    for group in children.by_age_group:
        age_data.append([group.range, str(group.count)])
    t = Table(age_data, colWidths=[10 * cm, 5 * cm])
    t.setStyle(table_style)
    elements.append(t)

    elements.append(Spacer(1, 0.5 * cm))
    elements.append(Paragraph(f"Total ninos: {children.total}", normal_style))
    elements.append(
        Paragraph(f"Con consentimiento: {children.with_consent}", normal_style)
    )

    # Build PDF
    doc.build(elements)
    buffer.seek(0)
    return buffer.getvalue()
