"""File upload handling and parsing."""
import os
import json
import pandas as pd
from pathlib import Path
from datetime import datetime
import db, roster

async def save_uploaded_file(file, handbook_id, file_type, client_id):
    """
    Save uploaded file to client directory.
    file_type: 'intake_xlsx', 'intake_pdf', 'roster_xlsx', 'existing_handbook'
    Returns: file_path
    """
    client_dir = os.path.join(db.CLIENTS_DIR, client_id)
    Path(client_dir).mkdir(exist_ok=True)

    # Map file_type to filename
    filename_map = {
        'intake_xlsx': 'intake.xlsx',
        'intake_pdf': 'intake.pdf',
        'roster_xlsx': 'roster.xlsx',
        'handbook_pdf': 'existing_handbook.pdf',
        'handbook_docx': 'existing_handbook.docx'
    }
    filename = filename_map.get(file_type, f'{file_type}_{datetime.now().timestamp()}')
    file_path = os.path.join(client_dir, filename)

    # Save file
    content = await file.read()
    with open(file_path, 'wb') as f:
        f.write(content)

    db.save_handbook_file(handbook_id, file_type, file_path)
    return file_path

def parse_excel_columns(file_path):
    """
    Read Excel file and return list of available columns.
    Returns: {'columns': ['Name', 'Email', 'Hire Date', ...]}
    """
    try:
        df = pd.read_excel(file_path, nrows=5)
        return {'columns': list(df.columns), 'preview': df.head(3).to_dict(orient='records')}
    except Exception as e:
        return {'error': str(e)}

def load_excel(file_path):
    """Load Excel file as DataFrame."""
    try:
        return pd.read_excel(file_path)
    except Exception as e:
        raise ValueError(f"Failed to read Excel: {e}")

def get_roster_preview(file_path, column_map):
    """
    Load roster with user-defined column mapping and return parsed data.
    Returns: roster summary (states, worksites, fmla info)
    """
    df = load_excel(file_path)
    from roster import parse_roster
    return parse_roster(df, column_map)

def get_intake_preview(file_path, column_map):
    """
    Load intake form with column mapping.
    Returns: extracted data
    """
    df = load_excel(file_path)
    from roster import parse_intake_form
    return parse_intake_form(df, column_map)
