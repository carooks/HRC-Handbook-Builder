"""Handbook generation: load base template, merge state addenda, resolve tokens."""
import os
import re
import core
from pathlib import Path

HANDBOOK_TEMPLATES_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "handbook-templates")

def load_base_template(base_template):
    """Load national or state base template."""
    filename = f"{base_template}.md"
    path = os.path.join(HANDBOOK_TEMPLATES_DIR, filename)

    if not os.path.exists(path):
        # Fallback: create a minimal template
        if base_template == "national":
            return "# Employee Handbook\n\n"
        else:
            return f"# {core.STATE_NAMES.get(base_template, base_template)} Employee Handbook\n\n"

    with open(path, 'r', encoding='utf-8-sig') as f:
        return f.read()

def load_state_addenda(state_codes):
    """Load and merge state addenda in order."""
    result = ""

    for code in sorted(state_codes):
        code = code.upper()
        # Load from the compiled supplements (state drafts)
        draft_md = core.draft_md(code)
        if draft_md:
            result += f"\n\n## {core.STATE_NAMES.get(code, code)} Addendum\n\n"
            result += draft_md

    return result

def merge_handbook(base_md, addenda_md):
    """Merge base template with state addenda."""
    return base_md.rstrip() + addenda_md

def resolve_tokens(md, intake_data, roster_data):
    """
    Replace tokens in markdown with client values.
    - {{COMPANY_NAME}} → company name from intake
    - {{VARIABLE}} → value from intake_data
    - Drop unresolved tokens
    """
    # Resolve shared variables
    company_name = intake_data.get('COMPANY_NAME', '[Company Name]')
    md = md.replace('{{COMPANY_NAME}}', company_name)

    # Resolve other variables
    for var, value in intake_data.items():
        if var != 'COMPANY_NAME':
            pattern = r'\{\{' + re.escape(var) + r'\}\}'
            md = re.sub(pattern, str(value), md)

    # Remove unresolved variables ({{UNRESOLVED_VAR}})
    md = re.sub(r'\{\{[A-Za-z_][A-Za-z0-9_]*\}\}', '', md)

    # Clean up artifacts (empty lines, double spaces)
    md = re.sub(r'\n\n\n+', '\n\n', md)
    md = re.sub(r'  +', ' ', md)

    return md

def generate_handbook(base_template, intake_data, roster_data, selected_states):
    """
    Generate a complete handbook.

    Args:
        base_template: 'national' or 'state_XX'
        intake_data: {COMPANY_NAME: '...', ...}
        roster_data: {states: {CA: 5, NY: 3}, ...}
        selected_states: [CA, NY] (which addenda to include)

    Returns: markdown string
    """
    base = load_base_template(base_template)
    addenda = load_state_addenda(selected_states)
    handbook = merge_handbook(base, addenda)
    handbook = resolve_tokens(handbook, intake_data, roster_data)

    return handbook
