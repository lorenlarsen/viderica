"""Generate the Founder's Journey Google Sheets template as .xlsx"""
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

wb = Workbook()

# Shared styles
header_font = Font(bold=True, color="FFFFFF", size=11)
header_fill = PatternFill("solid", fgColor="4338CA")  # indigo-700
label_font = Font(color="6B7280", size=10)
value_font = Font(color="111827", size=11)
hint_font = Font(italic=True, color="9CA3AF", size=9)
example_font = Font(italic=True, color="6B7280", size=10)
note_font = Font(italic=True, color="9CA3AF", size=9)
thin_border = Border(bottom=Side(style="thin", color="E5E7EB"))

def style_header(ws, row, num_cols):
    for c in range(1, num_cols + 1):
        cell = ws.cell(row=row, column=c)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="left", vertical="center")

def style_data_row(ws, row, num_cols):
    for c in range(1, num_cols + 1):
        ws.cell(row=row, column=c).border = thin_border

def add_hint_row(ws, row, col, text):
    ws.cell(row=row, column=col, value=text).font = hint_font

def add_note_header(ws, row, headers, notes):
    """Add a row of notes below the header explaining each column."""
    for c, note in enumerate(notes, start=1):
        if note:
            cell = ws.cell(row=row, column=c, value=note)
            cell.font = note_font
            cell.alignment = Alignment(wrap_text=True, vertical="top")

# ──────────────────────────────────────────
# 1. Company Info (KV layout)
# ──────────────────────────────────────────
ws = wb.active
ws.title = "Company Info"
ws.column_dimensions["A"].width = 22
ws.column_dimensions["B"].width = 55

kv_fields = [
    ("Company Name", "Acme Corp"),
    ("Stage", "Series A"),
    ("Industry", "B2B SaaS"),
    ("Founded", "2022"),
    ("Location", "San Francisco, CA"),
    ("Description", "AI-powered analytics platform for mid-market finance teams"),
    ("Exit Goal Type", "IPO"),
    ("Exit Goal Value", "$1B"),
]

for i, (label, example) in enumerate(kv_fields, start=1):
    ws.cell(row=i, column=1, value=label).font = label_font
    ws.cell(row=i, column=2, value=example).font = example_font
    style_data_row(ws, i, 2)

add_hint_row(ws, len(kv_fields) + 2, 1, "Replace example values with your company data. Keep labels in column A exactly as shown.")

# ──────────────────────────────────────────
# 2. Metrics (monthly rows)
# ──────────────────────────────────────────
ws2 = wb.create_sheet("Metrics")

metrics_headers = [
    "Month",                    # 1
    "ARR",                      # 2
    "MRR",                      # 3
    "Net Burn",                 # 4
    "Runway (Months)",          # 5
    "Headcount",                # 6
    "Customers",                # 7
    "NPS",                      # 8
    "Pipeline Value",           # 9
    "New MQLs",                 # 10
    "Unqualified Pipeline",     # 11
    "GDR (TTM %)",              # 12
    "NDR (TTM %)",              # 13
    "Annual Churn Rate (%)",    # 14
    "LTV/CAC Ratio",            # 15
    "ARR/Employee",             # 16
    "Engagement Score",         # 17
]

# Notes row explaining each column
metrics_notes = [
    "YYYY-MM",                   # Month
    "Annual recurring revenue",  # ARR
    "Monthly recurring revenue", # MRR
    "Cash out minus cash in",    # Net Burn
    "Months of runway remaining",# Runway
    "Total headcount",           # Headcount
    "Total active customers",    # Customers
    "Net Promoter Score",        # NPS
    "$ value of qualified pipeline", # Pipeline
    "New leads generated this month", # MQLs
    "$ value of unqualified pipeline", # Unqual
    "Trailing 12-mo gross dollar retention", # GDR
    "Trailing 12-mo net dollar retention",   # NDR
    "Annualized logo churn rate",            # Churn
    "Lifetime value / customer acq cost",    # LTV/CAC
    "ARR divided by headcount",              # ARR/emp
    "Monthly pulse/engagement survey (optional)", # Engagement
]

for c, h in enumerate(metrics_headers, start=1):
    ws2.cell(row=1, column=c, value=h)
style_header(ws2, 1, len(metrics_headers))
add_note_header(ws2, 2, metrics_headers, metrics_notes)
ws2.row_dimensions[2].height = 30

# Example data rows (2 months to show deltas)
example_months = [
    ["2025-01", 2400000, 200000, 180000, 14, 42, 85, 62, 3200000,
     145, 1800000, 92, 108, 4.2, 3.1, 57143, 72],
    ["2025-02", 2520000, 210000, 175000, 15, 44, 92, 64, 3500000,
     162, 2100000, 93, 110, 3.8, 3.3, 57273, 75],
]

for r, row_data in enumerate(example_months, start=3):
    for c, val in enumerate(row_data, start=1):
        cell = ws2.cell(row=r, column=c, value=val)
        if c == 1:
            cell.font = value_font
        elif c in (12, 13, 14):  # GDR, NDR, Churn → display as number (e.g. 92 = 92%)
            cell.number_format = '0.0'
            cell.font = example_font
        elif c == 15:  # LTV/CAC ratio
            cell.number_format = '0.0'
            cell.font = example_font
        elif isinstance(val, (int, float)):
            cell.number_format = '#,##0'
            cell.font = example_font
    style_data_row(ws2, r, len(metrics_headers))

for c in range(1, len(metrics_headers) + 1):
    ws2.column_dimensions[get_column_letter(c)].width = max(len(metrics_headers[c - 1]) + 4, 16)

hint_r = len(example_months) + 4
add_hint_row(ws2, hint_r, 1, "Add a new row each month. The app reads the last row as current and compares to the prior row to detect changes.")
add_hint_row(ws2, hint_r + 1, 1, "GDR/NDR are trailing 12-month percentages (e.g., 92 = 92%). Churn Rate is annualized (e.g., 4.2 = 4.2%).")
add_hint_row(ws2, hint_r + 2, 1, "New MQLs = leads generated this month (not cumulative). Pipeline and Unqualified Pipeline are point-in-time snapshots.")
add_hint_row(ws2, hint_r + 3, 1, "Engagement Score is optional — use your monthly pulse survey result (0-100) if you have one.")

# ──────────────────────────────────────────
# 3. Funding
# ──────────────────────────────────────────
ws3 = wb.create_sheet("Funding")

funding_headers = ["Round", "Amount", "Date", "Lead Investor", "Other Investors", "Valuation", "Notes"]
for c, h in enumerate(funding_headers, start=1):
    ws3.cell(row=1, column=c, value=h)
style_header(ws3, 1, len(funding_headers))

funding_examples = [
    ["Pre-Seed", 500000, "2022-03", "Angel Group", "", "$2.5M pre-money", "SAFE"],
    ["Seed", 3000000, "2023-06", "First Round Capital", "Angel Group", "$15M pre-money", "Priced round"],
    ["Series A", 15000000, "2024-09", "Benchmark", "First Round Capital", "$75M pre-money", ""],
]

for r, row_data in enumerate(funding_examples, start=2):
    for c, val in enumerate(row_data, start=1):
        cell = ws3.cell(row=r, column=c, value=val)
        cell.font = example_font
        if c == 2 and isinstance(val, (int, float)):
            cell.number_format = '#,##0'
    style_data_row(ws3, r, len(funding_headers))

for c, w in enumerate([14, 16, 14, 22, 22, 22, 30], start=1):
    ws3.column_dimensions[get_column_letter(c)].width = w

# ──────────────────────────────────────────
# 4. Products
# ──────────────────────────────────────────
ws4 = wb.create_sheet("Products")

product_headers = ["Product Name", "Description", "Business Model", "Pricing", "Status"]
for c, h in enumerate(product_headers, start=1):
    ws4.cell(row=1, column=c, value=h)
style_header(ws4, 1, len(product_headers))

product_examples = [
    ["Analytics Pro", "Real-time financial dashboard for CFOs", "SaaS subscription", "$2,000/mo", "GA"],
    ["Insights API", "Developer API for custom analytics", "Usage-based", "$0.01/query", "Beta"],
]

for r, row_data in enumerate(product_examples, start=2):
    for c, val in enumerate(row_data, start=1):
        ws4.cell(row=r, column=c, value=val).font = example_font
    style_data_row(ws4, r, len(product_headers))

for c, w in enumerate([20, 45, 20, 18, 12], start=1):
    ws4.column_dimensions[get_column_letter(c)].width = w

# ──────────────────────────────────────────
# 5. ICPs
# ──────────────────────────────────────────
ws5 = wb.create_sheet("ICPs")

icp_headers = ["Segment", "Description", "Avg Deal Size", "Sales Cycle", "Pain Points"]
for c, h in enumerate(icp_headers, start=1):
    ws5.cell(row=1, column=c, value=h)
style_header(ws5, 1, len(icp_headers))

icp_examples = [
    ["Mid-Market CFOs", "Finance leaders at 200-2000 employee companies", "$24,000/yr", "45 days", "Manual reporting, spreadsheet errors, slow close"],
    ["VP Finance at PE-backed", "Finance teams at private equity portfolio companies", "$48,000/yr", "60 days", "Board reporting pressure, multi-entity consolidation"],
]

for r, row_data in enumerate(icp_examples, start=2):
    for c, val in enumerate(row_data, start=1):
        ws5.cell(row=r, column=c, value=val).font = example_font
    style_data_row(ws5, r, len(icp_headers))

for c, w in enumerate([22, 50, 16, 14, 50], start=1):
    ws5.column_dimensions[get_column_letter(c)].width = w

# ──────────────────────────────────────────
# 6. Team
# ──────────────────────────────────────────
ws6 = wb.create_sheet("Team")

team_headers = ["Name", "Title", "Start Date", "Background"]
for c, h in enumerate(team_headers, start=1):
    ws6.cell(row=1, column=c, value=h)
style_header(ws6, 1, len(team_headers))

team_examples = [
    ["Jane Doe", "CEO / Co-Founder", "2022-01", "Ex-Stripe PM, Stanford CS"],
    ["John Smith", "CTO / Co-Founder", "2022-01", "Ex-Google staff eng, distributed systems"],
    ["Sarah Chen", "VP Sales", "2023-08", "Ex-Datadog, built SMB to Enterprise motion"],
]

for r, row_data in enumerate(team_examples, start=2):
    for c, val in enumerate(row_data, start=1):
        ws6.cell(row=r, column=c, value=val).font = example_font
    style_data_row(ws6, r, len(team_headers))

for c, w in enumerate([20, 22, 14, 50], start=1):
    ws6.column_dimensions[get_column_letter(c)].width = w

# ──────────────────────────────────────────
# 7. Market (KV layout)
# ──────────────────────────────────────────
ws7 = wb.create_sheet("Market")
ws7.column_dimensions["A"].width = 24
ws7.column_dimensions["B"].width = 65

market_fields = [
    ("Competitors", "Looker, Mode Analytics, Sisense, Tableau"),
    ("Differentiators", "AI-native, real-time alerts, 10x faster onboarding vs legacy BI"),
    ("Current Challenges", "Enterprise sales cycle lengthening, CFO budget freeze in fintech vertical"),
]

for i, (label, example) in enumerate(market_fields, start=1):
    ws7.cell(row=i, column=1, value=label).font = label_font
    ws7.cell(row=i, column=2, value=example).font = example_font
    style_data_row(ws7, i, 2)

add_hint_row(ws7, len(market_fields) + 2, 1, "Keep labels in column A. Enter your info in column B. These feed the AI guide's market context.")

# ──────────────────────────────────────────
# Save
# ──────────────────────────────────────────
output = "/Users/lorenlarsen/ws/startup-game/founders-journey-template.xlsx"
wb.save(output)
print(f"Template saved to {output}")
