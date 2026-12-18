"""
PowerPoint (.pptx) Presentation Generator for LGOA 2074 Progress Reports.

Generates an editable 16:9 widescreen presentation deck tailored to the selected
report type (1_year Current FY annual presentation, 5_year, 10_year, best_practice)
with municipality branding, KPI cards, native PowerPoint bar chart, LGOA sector
summaries, and top project/achievement highlights.
"""
from __future__ import annotations

import io
from typing import Any, Dict, List

from pptx import Presentation
from pptx.chart.data import CategoryChartData
from pptx.dml.color import RGBColor
from pptx.enum.chart import XL_CHART_TYPE
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN
from pptx.util import Inches, Pt


NAVY = RGBColor(10, 37, 64)
PRIMARY = RGBColor(15, 76, 129)
CRIMSON = RGBColor(185, 28, 28)
EMERALD = RGBColor(5, 150, 105)
AMBER = RGBColor(217, 119, 6)
SLATE_DARK = RGBColor(15, 23, 42)
SLATE_MUTED = RGBColor(71, 85, 105)
BORDER_LIGHT = RGBColor(203, 213, 225)
BG_SOFT = RGBColor(248, 250, 252)
BLUE_SOFT = RGBColor(239, 246, 255)
WHITE = RGBColor(255, 255, 255)
FONT_NAME = "Noto Sans Devanagari"


def _fmt_npr_short(amount: Any) -> str:
    try:
        val = float(amount or 0)
    except (TypeError, ValueError):
        val = 0.0
    if val >= 1e7:
        return f"रु. {val / 1e7:.2f} करोड"
    if val >= 1e5:
        return f"रु. {val / 1e5:.2f} लाख"
    return f"रु. {val:,.0f}"


def _style_run(run, size_pt: float, bold: bool = False, color: RGBColor = SLATE_DARK) -> None:
    run.font.name = FONT_NAME
    run.font.size = Pt(size_pt)
    run.font.bold = bold
    run.font.color.rgb = color


def _add_slide_header(slide, title: str, subtitle: str, palika_name: str, fy_label: str) -> None:
    # Top accent bar
    bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(0.95))
    bar.fill.solid()
    bar.fill.fore_color.rgb = PRIMARY
    bar.line.fill.background()

    # Crimson thin stripe
    stripe = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0.95), Inches(13.333), Inches(0.06))
    stripe.fill.solid()
    stripe.fill.fore_color.rgb = CRIMSON
    stripe.line.fill.background()

    tb = slide.shapes.add_textbox(Inches(0.55), Inches(0.12), Inches(9.2), Inches(0.75))
    tf = tb.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    r = p.add_run()
    r.text = title
    _style_run(r, 20, bold=True, color=WHITE)

    if subtitle:
        p2 = tf.add_paragraph()
        r2 = p2.add_run()
        r2.text = subtitle
        _style_run(r2, 10.5, bold=False, color=RGBColor(219, 234, 254))

    # Right tag
    rt = slide.shapes.add_textbox(Inches(9.8), Inches(0.22), Inches(3.1), Inches(0.55))
    rtf = rt.text_frame
    rtf.word_wrap = True
    rp = rtf.paragraphs[0]
    rp.alignment = PP_ALIGN.RIGHT
    rr = rp.add_run()
    rr.text = f"{palika_name}\nआ.व. {fy_label}"
    _style_run(rr, 9.5, bold=True, color=RGBColor(226, 232, 240))


def _add_slide_footer(slide, page_no: int, office_name: str) -> None:
    tb = slide.shapes.add_textbox(Inches(0.55), Inches(7.1), Inches(12.2), Inches(0.3))
    tf = tb.text_frame
    p = tf.paragraphs[0]
    r = p.add_run()
    r.text = f"{office_name}  •  डिजिटल प्रगति प्रस्तुतीकरण  •  स्लाइड {page_no}"
    _style_run(r, 9, bold=False, color=SLATE_MUTED)


def _add_kpi_card(
    slide,
    left: float,
    top: float,
    width: float,
    height: float,
    label: str,
    value: str,
    sub: str,
    accent: RGBColor,
) -> None:
    card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(left), Inches(top), Inches(width), Inches(height))
    card.fill.solid()
    card.fill.fore_color.rgb = BG_SOFT
    card.line.color.rgb = BORDER_LIGHT
    card.line.width = Pt(1)

    top_bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(left), Inches(top), Inches(width), Inches(0.08))
    top_bar.fill.solid()
    top_bar.fill.fore_color.rgb = accent
    top_bar.line.fill.background()

    tb = slide.shapes.add_textbox(Inches(left + 0.16), Inches(top + 0.16), Inches(width - 0.32), Inches(height - 0.24))
    tf = tb.text_frame
    tf.word_wrap = True

    p1 = tf.paragraphs[0]
    r1 = p1.add_run()
    r1.text = label
    _style_run(r1, 10.5, bold=True, color=SLATE_MUTED)

    p2 = tf.add_paragraph()
    p2.space_before = Pt(4)
    r2 = p2.add_run()
    r2.text = value
    _style_run(r2, 20, bold=True, color=accent)

    p3 = tf.add_paragraph()
    p3.space_before = Pt(3)
    r3 = p3.add_run()
    r3.text = sub
    _style_run(r3, 9.5, bold=False, color=SLATE_DARK)


def build_progress_presentation_pptx(report: Dict[str, Any]) -> bytes:
    """Builds a 16:9 PowerPoint presentation (.pptx) bytes buffer from generated report dict."""
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank_layout = prs.slide_layouts[6]

    meta = report.get("metadata") or {}
    kpis = report.get("kpis") or {}
    sectors: List[Dict[str, Any]] = list(report.get("sectorSummaries") or [])
    highlights: List[Dict[str, Any]] = list(report.get("topAchievements") or report.get("records") or [])
    best_practices: List[Dict[str, Any]] = list(report.get("bestPractices") or [])

    palika_name = meta.get("municipalityName") or "स्थानीय तह"
    office_name = meta.get("officeName") or f"{palika_name} कार्यपालिकाको कार्यालय"
    fy_label = meta.get("fiscalYear") or "चालु आ.व."
    ward_no = int(meta.get("wardNumber") or 0)
    ward_label = f"वडा नं. {ward_no}" if ward_no > 0 else "समग्र पालिका"
    report_title = meta.get("title") or "वार्षिक प्रगति प्रस्तुतीकरण"
    report_type = meta.get("reportType") or "1_year"

    slide_num = 1

    # ── SLIDE 1: COVER SLIDE ────────────────────────────────────────────────────
    s1 = prs.slides.add_slide(blank_layout)
    bg = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(7.5))
    bg.fill.solid()
    bg.fill.fore_color.rgb = NAVY
    bg.line.fill.background()

    accent_band = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(0.28), Inches(7.5))
    accent_band.fill.solid()
    accent_band.fill.fore_color.rgb = CRIMSON
    accent_band.line.fill.background()

    gold_line = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.28), Inches(0), Inches(0.08), Inches(7.5))
    gold_line.fill.solid()
    gold_line.fill.fore_color.rgb = AMBER
    gold_line.line.fill.background()

    cover_tb = s1.shapes.add_textbox(Inches(1.1), Inches(1.25), Inches(11.2), Inches(4.5))
    ctf = cover_tb.text_frame
    ctf.word_wrap = True

    p_top = ctf.paragraphs[0]
    r_top = p_top.add_run()
    r_top.text = f"नेपाल सरकार • स्थानीय तह प्रगति प्रस्तुतीकरण  |  {ward_label}"
    _style_run(r_top, 13, bold=True, color=RGBColor(147, 197, 253))

    p_muni = ctf.add_paragraph()
    p_muni.space_before = Pt(14)
    r_muni = p_muni.add_run()
    r_muni.text = palika_name
    _style_run(r_muni, 30, bold=True, color=WHITE)

    p_off = ctf.add_paragraph()
    p_off.space_before = Pt(4)
    r_off = p_off.add_run()
    district = meta.get("district") or ""
    province = meta.get("province") or ""
    loc_suffix = f" ({', '.join([x for x in (district, province) if x])})" if (district or province) else ""
    r_off.text = f"{office_name}{loc_suffix}"
    _style_run(r_off, 14, bold=False, color=RGBColor(203, 213, 225))

    p_title = ctf.add_paragraph()
    p_title.space_before = Pt(24)
    r_title = p_title.add_run()
    r_title.text = report_title
    _style_run(r_title, 34, bold=True, color=RGBColor(253, 224, 71))

    p_sub = ctf.add_paragraph()
    p_sub.space_before = Pt(10)
    r_sub = p_sub.add_run()
    r_sub.text = (
        f"आर्थिक वर्ष {fy_label} को वास्तविक बजेट, योजना तथा विषयगत कार्यसम्पादन सारांश"
        if report_type == "1_year"
        else (meta.get("subtitle") or f"आ.व. {fy_label}")
    )
    _style_run(r_sub, 15, bold=False, color=RGBColor(226, 232, 240))

    # Bottom summary pills on Cover
    cover_stats = [
        ("विनियोजित बजेट", _fmt_npr_short(kpis.get("allocatedBudgetTotal", 0))),
        ("वित्तीय प्रगति", f"{kpis.get('budgetUtilizationPercent', 0)}% ({_fmt_npr_short(kpis.get('spentBudgetTotal', 0))})"),
        ("आयोजना (सम्पन्न / चालु)", f"{kpis.get('completedProjectsCount', 0)} / {kpis.get('ongoingProjectsCount', 0)}"),
        ("विषयगत उपलब्धि", f"{kpis.get('thematicRecordsCount', len(highlights))} अभिलेख"),
    ]
    for idx, (lbl, val) in enumerate(cover_stats):
        bx = 1.1 + idx * 2.88
        box = s1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(bx), Inches(5.75), Inches(2.68), Inches(1.05))
        box.fill.solid()
        box.fill.fore_color.rgb = RGBColor(23, 55, 94)
        box.line.color.rgb = RGBColor(59, 130, 246)
        box.line.width = Pt(1)
        btf = s1.shapes.add_textbox(Inches(bx + 0.14), Inches(5.86), Inches(2.4), Inches(0.85)).text_frame
        btf.word_wrap = True
        bp1 = btf.paragraphs[0]
        br1 = bp1.add_run()
        br1.text = lbl
        _style_run(br1, 9.5, bold=False, color=RGBColor(191, 219, 254))
        bp2 = btf.add_paragraph()
        bp2.space_before = Pt(4)
        br2 = bp2.add_run()
        br2.text = val
        _style_run(br2, 13.5, bold=True, color=WHITE)

    slide_num += 1

    # ── SLIDE 2: EXECUTIVE KPI & SECTOR CHART ──────────────────────────────────
    s2 = prs.slides.add_slide(blank_layout)
    _add_slide_header(
        s2,
        f"कार्यकारी सारांश तथा वित्तीय-भौतिक प्रगति (आ.व. {fy_label})",
        f"{ward_label} • वास्तविक डाटाबेस सारांश",
        palika_name,
        fy_label,
    )

    _add_kpi_card(
        s2, 0.55, 1.25, 2.9, 1.45,
        "कुल विनियोजित बजेट",
        _fmt_npr_short(kpis.get("allocatedBudgetTotal", 0)),
        f"पुँजीगत: {kpis.get('capitalExpenditurePercent', 0)}% • चालु: {kpis.get('recurrentExpenditurePercent', 0)}%",
        PRIMARY,
    )
    _add_kpi_card(
        s2, 3.65, 1.25, 2.9, 1.45,
        "यथार्थ खर्च र वित्तीय प्रगति",
        f"{kpis.get('budgetUtilizationPercent', 0)}%",
        f"कुल खर्च: {_fmt_npr_short(kpis.get('spentBudgetTotal', 0))}",
        EMERALD,
    )
    _add_kpi_card(
        s2, 6.75, 1.25, 2.9, 1.45,
        "योजना कार्यान्वयन स्थिति",
        f"{kpis.get('completedProjectsCount', 0)} सम्पन्न",
        f"चालु: {kpis.get('ongoingProjectsCount', 0)} • लाभग्राही: {int(kpis.get('totalBeneficiaries', 0)):,}",
        AMBER,
    )
    _add_kpi_card(
        s2, 9.85, 1.25, 2.9, 1.45,
        "आन्तरिक राजस्व तथा न्यायिक/ई-सेवा",
        _fmt_npr_short(kpis.get("totalRevenueCollected", 0)),
        f"न्यायिक: {kpis.get('judicialCasesResolved', 0)}/{kpis.get('judicialCasesTotal', 0)} • ई-सेवा: {kpis.get('eServicesIssuedCount', 0)}",
        CRIMSON,
    )

    # Chart on left + domain summary box on right
    if sectors:
        chart_data = CategoryChartData()
        top_sectors = sectors[:8]
        chart_data.categories = [str(s.get("title", ""))[:26] for s in top_sectors]
        chart_data.add_series("कुल अभिलेख/योजना", [int(s.get("targetCount") or 0) for s in top_sectors])
        chart_data.add_series("सम्पन्न / सफल", [int(s.get("completedCount") or 0) for s in top_sectors])

        chart_shape = s2.shapes.add_chart(
            XL_CHART_TYPE.COLUMN_CLUSTERED,
            Inches(0.55),
            Inches(2.95),
            Inches(7.65),
            Inches(3.95),
            chart_data,
        )
        chart = chart_shape.chart
        chart.has_legend = True
        chart.has_title = True
        chart.chart_title.text_frame.text = "क्षेत्रगत अभिलेख तथा सम्पन्न अवस्था"
        _style_run(chart.chart_title.text_frame.paragraphs[0].runs[0], 11.5, bold=True, color=SLATE_DARK)
    else:
        empty_box = s2.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.55), Inches(2.95), Inches(7.65), Inches(3.95))
        empty_box.fill.solid()
        empty_box.fill.fore_color.rgb = BG_SOFT
        empty_box.line.color.rgb = BORDER_LIGHT
        etf = empty_box.text_frame
        ep = etf.paragraphs[0]
        ep.alignment = PP_ALIGN.CENTER
        er = ep.add_run()
        er.text = f"आ.व. {fy_label} का लागि विषयगत चार्ट डेटा प्रविष्ट भएपछि यहाँ स्वतः देखिनेछ।"
        _style_run(er, 12, bold=False, color=SLATE_MUTED)

    # Right Insight Box
    insight_box = s2.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(8.4), Inches(2.95), Inches(4.35), Inches(3.95))
    insight_box.fill.solid()
    insight_box.fill.fore_color.rgb = BLUE_SOFT
    insight_box.line.color.rgb = RGBColor(147, 197, 253)
    itf = s2.shapes.add_textbox(Inches(8.62), Inches(3.12), Inches(3.95), Inches(3.65)).text_frame
    itf.word_wrap = True
    ip0 = itf.paragraphs[0]
    ir0 = ip0.add_run()
    ir0.text = "मुख्य झलक र सूचकाङ्क"
    _style_run(ir0, 13, bold=True, color=PRIMARY)

    bullet_lines = [
        f"जनसंख्या / घरधुरी: {int(kpis.get('totalPopulation', 0)):,} जना / {int(kpis.get('totalHouseholds', 0)):,} घर",
        f"विद्यालय / स्वास्थ्य संस्था: {kpis.get('schoolCount', 0)} / {kpis.get('healthFacilityCount', 0)}",
        f"गुनासो समाधान दर: {kpis.get('citizenSatisfactionIndex', 0)}%",
        f"औसत भौतिक प्रगति: {kpis.get('representativePerformanceIndex', 0)}%",
        f"असल अभ्यास संख्या: {kpis.get('bestPracticesCount', len(best_practices))} वटा",
        f"सहकारी / व्यवसाय दर्ता: {kpis.get('cooperativesCount', 0)} / {kpis.get('businessesCount', 0)}",
    ]
    for line in bullet_lines:
        bp = itf.add_paragraph()
        bp.space_before = Pt(8)
        br = bp.add_run()
        br.text = f"•  {line}"
        _style_run(br, 10.5, bold=False, color=SLATE_DARK)

    _add_slide_footer(s2, slide_num, office_name)
    slide_num += 1

    # ── SLIDE 3: LGOA SECTOR SUMMARY TABLE ────────────────────────────────────
    if sectors:
        chunk_size = 9
        for chunk_idx in range(0, len(sectors), chunk_size):
            chunk = sectors[chunk_idx : chunk_idx + chunk_size]
            s_tbl = prs.slides.add_slide(blank_layout)
            _add_slide_header(
                s_tbl,
                f"विषयगत प्रगति सारांश (LGOA २०७४) — आ.व. {fy_label}",
                "भौतिक सम्पन्नता, यथार्थ खर्च र प्रमुख उपलब्धि",
                palika_name,
                fy_label,
            )

            rows_cnt = len(chunk) + 1
            table_shape = s_tbl.shapes.add_table(
                rows_cnt, 5, Inches(0.55), Inches(1.25), Inches(12.23), Inches(min(5.55, 0.55 + len(chunk) * 0.52))
            )
            tbl = table_shape.table
            col_widths = [Inches(4.3), Inches(1.2), Inches(1.2), Inches(1.85), Inches(3.68)]
            for ci, cw in enumerate(col_widths):
                tbl.columns[ci].width = cw

            headers = ["विषयगत क्षेत्र", "अभिलेख", "सम्पन्न", "खर्च र प्रगति %", "मुख्य उपलब्धि"]
            for ci, htext in enumerate(headers):
                cell = tbl.cell(0, ci)
                cell.fill.solid()
                cell.fill.fore_color.rgb = PRIMARY
                cp = cell.text_frame.paragraphs[0]
                cp.alignment = PP_ALIGN.CENTER if ci in (1, 2) else PP_ALIGN.LEFT
                cr = cp.add_run()
                cr.text = htext
                _style_run(cr, 10.5, bold=True, color=WHITE)

            for ri, sec in enumerate(chunk, start=1):
                vals = [
                    str(sec.get("title") or ""),
                    str(sec.get("targetCount") or 0),
                    str(sec.get("completedCount") or 0),
                    f"{sec.get('expenditure', '-')} ({sec.get('utilization', '0%')})",
                    str(sec.get("achievementNote") or "-")[:95],
                ]
                for ci, val in enumerate(vals):
                    cell = tbl.cell(ri, ci)
                    cell.fill.solid()
                    cell.fill.fore_color.rgb = BG_SOFT if ri % 2 == 0 else WHITE
                    cp = cell.text_frame.paragraphs[0]
                    cp.alignment = PP_ALIGN.CENTER if ci in (1, 2) else PP_ALIGN.LEFT
                    cr = cp.add_run()
                    cr.text = val
                    _style_run(cr, 9.5, bold=(ci == 0), color=EMERALD if ci == 2 else SLATE_DARK)

            _add_slide_footer(s_tbl, slide_num, office_name)
            slide_num += 1

    # ── SLIDE 4+: TOP ACHIEVEMENTS / PROJECTS / BEST PRACTICES ─────────────────
    featured_items = (best_practices[:6] if report_type == "best_practice" else highlights[:12])
    if featured_items:
        cards_per_slide = 6
        for start in range(0, len(featured_items), cards_per_slide):
            batch = featured_items[start : start + cards_per_slide]
            s_hl = prs.slides.add_slide(blank_layout)
            _add_slide_header(
                s_hl,
                f"प्रमुख सम्पन्न कार्य, आयोजना तथा असल अभ्यास — आ.व. {fy_label}",
                f"{ward_label} • छनोट गरिएका प्रमुख उपलब्धिहरू",
                palika_name,
                fy_label,
            )

            for idx, item in enumerate(batch):
                col = idx % 2
                row = idx // 2
                bx = 0.55 + col * 6.22
                by = 1.25 + row * 1.9
                box = s_hl.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(bx), Inches(by), Inches(5.98), Inches(1.72))
                box.fill.solid()
                box.fill.fore_color.rgb = BG_SOFT
                box.line.color.rgb = BORDER_LIGHT

                strip = s_hl.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(bx), Inches(by), Inches(0.1), Inches(1.72))
                strip.fill.solid()
                strip.fill.fore_color.rgb = EMERALD if float(item.get("physicalProgressPercent") or 0) >= 85 else PRIMARY
                strip.line.fill.background()

                tb = s_hl.shapes.add_textbox(Inches(bx + 0.22), Inches(by + 0.12), Inches(5.6), Inches(1.5))
                tf = tb.text_frame
                tf.word_wrap = True

                p1 = tf.paragraphs[0]
                r1 = p1.add_run()
                r1.text = str(item.get("assetName") or "आयोजना / उपलब्धि")[:85]
                _style_run(r1, 11.5, bold=True, color=SLATE_DARK)

                p2 = tf.add_paragraph()
                p2.space_before = Pt(4)
                r2 = p2.add_run()
                wno = int(item.get("wardNumber") or 0)
                wtxt = f"वडा नं. {wno}" if wno > 0 else "पालिकास्तर"
                prog = int(float(item.get("physicalProgressPercent") or 0))
                spent_str = _fmt_npr_short(item.get("expenditureAmount") or item.get("constructionCost") or 0)
                r2.text = f"{wtxt}  •  प्रगति: {prog}%  •  खर्च/लागत: {spent_str}"
                _style_run(r2, 9.5, bold=True, color=PRIMARY)

                td = item.get("thematicData") or {}
                note = td.get("achievedMilestone") or td.get("narrativeHighlight") or item.get("moduleTitleNepali") or ""
                if note:
                    p3 = tf.add_paragraph()
                    p3.space_before = Pt(4)
                    r3 = p3.add_run()
                    r3.text = str(note)[:120]
                    _style_run(r3, 9, bold=False, color=SLATE_MUTED)

            _add_slide_footer(s_hl, slide_num, office_name)
            slide_num += 1

    # ── CLOSING SLIDE ───────────────────────────────────────────────────────────
    s_end = prs.slides.add_slide(blank_layout)
    end_bg = s_end.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(7.5))
    end_bg.fill.solid()
    end_bg.fill.fore_color.rgb = NAVY
    end_bg.line.fill.background()

    etb = s_end.shapes.add_textbox(Inches(1.5), Inches(2.4), Inches(10.333), Inches(2.6))
    etf = etb.text_frame
    etf.word_wrap = True
    ep1 = etf.paragraphs[0]
    ep1.alignment = PP_ALIGN.CENTER
    er1 = ep1.add_run()
    er1.text = "धन्यवाद !"
    _style_run(er1, 44, bold=True, color=RGBColor(253, 224, 71))

    ep2 = etf.add_paragraph()
    ep2.alignment = PP_ALIGN.CENTER
    ep2.space_before = Pt(14)
    er2 = ep2.add_run()
    er2.text = f"{palika_name} — {office_name}\nआ.व. {fy_label} • डिजिटल ट्विन तथा पारदर्शी प्रगति प्रतिवेदन प्रणाली"
    _style_run(er2, 15, bold=False, color=RGBColor(226, 232, 240))

    buf = io.BytesIO()
    prs.save(buf)
    return buf.getvalue()
