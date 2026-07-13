"""Roster parsing and FMLA eligibility computation."""
import json
import pandas as pd
from datetime import datetime, timedelta
from collections import defaultdict

def parse_roster(df, column_map):
    """
    Parse roster DataFrame with user-defined column mapping.

    column_map: {
        'hire_date': 'Hire Date',
        'location_state': 'State',
        'worksite_name': 'Office',
        'job_title': 'Title',
        'status': 'Employment Status'
    }

    Returns: {
        'states': {CA: 5, NY: 3},
        'worksites': {
            'CA_main': {'count': 25, 'fmla_eligible': True, 'fmla_employees': 20},
            'CA_branch': {'count': 8, 'fmla_eligible': False, 'fmla_employees': 0},
            'NY_hq': {'count': 3, 'fmla_eligible': False, 'fmla_employees': 0}
        },
        'summary': {
            'total_employees': 36,
            'fmla_eligible_count': 20
        }
    }
    """
    if df.empty:
        return {'states': {}, 'worksites': {}, 'summary': {'total_employees': 0, 'fmla_eligible_count': 0}}

    # Extract columns
    hire_date_col = column_map.get('hire_date')
    state_col = column_map.get('location_state')
    worksite_col = column_map.get('worksite_name')
    job_title_col = column_map.get('job_title')
    status_col = column_map.get('status')

    now = datetime.now()
    threshold_date = now - timedelta(days=365)

    # Group by (state, worksite)
    groups = defaultdict(list)
    states = defaultdict(int)
    total = 0

    for _, row in df.iterrows():
        state = str(row[state_col]).strip() if state_col else 'UNKNOWN'
        worksite = str(row[worksite_col]).strip() if worksite_col else 'Main'

        # Normalize state to 2-letter code
        state = state.upper()[:2] if len(state) >= 2 else state

        # Check if hired 12+ months ago
        fmla_eligible = False
        if hire_date_col:
            try:
                hire_date = pd.to_datetime(row[hire_date_col])
                if hire_date <= threshold_date:
                    fmla_eligible = True
            except:
                pass

        # Check employment status (optional filter)
        if status_col and str(row[status_col]).lower() not in ['active', 'employed', '']:
            continue

        key = (state, worksite)
        groups[key].append({'fmla': fmla_eligible, 'title': row[job_title_col] if job_title_col else ''})
        states[state] += 1
        total += 1

    # Compute FMLA eligibility per worksite (50+ threshold)
    worksites = {}
    fmla_count = 0
    for (state, worksite), employees in groups.items():
        count = len(employees)
        fmla_eligible_in_group = sum(1 for e in employees if e['fmla'])
        is_eligible = count >= 50 and fmla_eligible_in_group > 0

        key = f"{state}_{worksite.replace(' ', '_')}"
        worksites[key] = {
            'count': count,
            'fmla_eligible': is_eligible,
            'fmla_employees': fmla_eligible_in_group
        }

        if is_eligible:
            fmla_count += fmla_eligible_in_group

    return {
        'states': dict(sorted(states.items())),
        'worksites': worksites,
        'summary': {
            'total_employees': total,
            'fmla_eligible_count': fmla_count,
            'fmla_sites_count': sum(1 for w in worksites.values() if w['fmla_eligible'])
        }
    }

def parse_intake_form(df, column_map):
    """
    Parse intake form with user-defined column mapping.

    column_map: {
        'COMPANY_NAME': 'Company',
        'HR_CONTACT': 'HR Email',
        ...
    }

    Returns: {
        'COMPANY_NAME': 'Acme Corp',
        'HR_CONTACT': 'hr@acme.com',
        ...
    }
    """
    if df.empty:
        return {}

    intake_data = {}
    for var_name, col_name in column_map.items():
        if col_name in df.columns:
            val = df[col_name].iloc[0]
            if pd.notna(val):
                intake_data[var_name] = str(val).strip()

    return intake_data
