# Sign-off Worksheet — 26 READY State Supplements

*Every proposal below is compiler-PROPOSED and awaiting a human decision. For each, record a **final name**, a **class** (`cosmetic` = safe default / formatting; `substantive` = changes stated policy or a real value), and a **decision** (keep / drop / merge). To register a state, add a `signoff` block to each proposal in its `logs/<code>-judgment-log.json`, then run `verify_supplement.py register <CODE> --draft … --log … --manifest manifest.json`.*

## Priority decision 1 — smoking-area flag merges (held for your review)

Each pair below brackets two fragments of the SAME sentence (one real decision: does the company designate smoking areas?). Recommend merging each pair into ONE `substantive` flag.

| State | Flag A ("except in areas…") | Flag B ("or in designated…") | Proposed merged name |
|---|---|---|---|
| GA | `IF_GA_EXCEPT_AREAS_SPECIFICALLY_DESIGNATED_SMOKING` | `IF_GA_DESIGNATED_SMOKING_AREAS` | `IF_GA_DESIGNATED_SMOKING_AREAS` |
| TX | `IF_TX_EXCEPT_AREAS_SPECIFICALLY_DESIGNATED_SMOKING` | `IF_TX_DESIGNATED_SMOKING_AREAS` | `IF_TX_DESIGNATED_SMOKING_AREAS` |
| AL | `IF_AL_EXCEPT_AREAS_SPECIFICALLY_DESIGNATED_SMOKING` | `IF_AL_DESIGNATED_SMOKING_AREAS` | `IF_AL_DESIGNATED_SMOKING_AREAS` |
| ID | `IF_ID_EMPLOYERS_FIVE_FEWER_EXCEPT_AREAS` | `IF_ID_EMPLOYERS_FIVE_FEWER_DESIGNATED_SMOKING` | `IF_ID_EMPLOYERS_FIVE_FEWER_DESIGNATED_SMOKING` |

## Priority decision 2 — choose-one menu groups

These are mutually-exclusive option sets (exactly one member selected at intake). Confirm the grouping and name the group.

**DE (Delaware):**
- `IF_DE_OPTION_1_PFML_NOT_TAKEN_INTERMITTENTLY_REDUCED` (choose_one) — gates: **PFML may not be taken intermittently or on a reduced schedule basis.
- `IF_DE_OPTION_2_CONSIDER_REQUESTS_TAKE_PFML_INTERMITTENTLY` (choose_one) — gates: **The Company will consider requests to take PFML intermittently or on a reduced
- `IF_DE_OPTION_3_TAKE_PFML_INTERMITTENT_BASIS_I` (choose_one) — gates: **Employees may take PFML on an intermittent basis (i.e., taking leave in blocks
- `CHOOSE_ONE_DE_PFML_NOT_TAKEN_INTERMITTENTLY_REDUCED` (choose_one_group) — gates: ** **{{#IF_DE_OPTION_1_PFML_NOT_TAKEN_INTERMITTENTLY_REDUCED}} **PFML may not be
- `IF_DE_OPTION_1_HOWEVER_PROVIDED_PAID_TIME_OFF` (choose_one) — gates: ** However, Company-provided paid time off, including **{{DE_E_G_VACATION_SICK_L
- `IF_DE_OPTION_2_ALSO_CHOOSE_USE_PROVIDED_PAID` (choose_one) — gates: ** Employees may also choose to use Company-provided paid time off, including **
- `CHOOSE_ONE_DE_HOWEVER_PROVIDED_PAID_TIME_OFF` (choose_one_group) — gates: ** **{{#IF_DE_OPTION_1_HOWEVER_PROVIDED_PAID_TIME_OFF}} ** However, Company-prov
- `IF_DE_OPTION_1_MEDICALLY_NECESSARY_LEAVE_RELATED_FAMILY` (choose_one) — gates: **If medically necessary, or for leave related to a family member's covered acti
- `IF_DE_OPTION_2_MEDICALLY_NECESSARY_LEAVE_RELATED_FAMILY` (choose_one) — gates: **If medically necessary, or for leave related to a family member's covered acti
- `IF_DE_OPTION_3_TAKE_PFML_INTERMITTENT_BASIS_I` (choose_one) — gates: **Employees may take PFML on an intermittent basis (i.e., taking leave in blocks
- `CHOOSE_ONE_DE_MEDICALLY_NECESSARY_LEAVE_RELATED_FAMILY` (choose_one_group) — gates: ** **{{#IF_DE_OPTION_1_MEDICALLY_NECESSARY_LEAVE_RELATED_FAMILY}} **If medically
- `IF_DE_OPTION_1_HOWEVER_PROVIDED_PAID_TIME_OFF` (choose_one) — gates: ** However, Company-provided paid time off, including **{{DE_E_G_VACATION_SICK_L
- `IF_DE_OPTION_2_ALSO_CHOOSE_USE_PROVIDED_PAID` (choose_one) — gates: ** Employees may also choose to use Company-provided paid time off, including **
- `CHOOSE_ONE_DE_HOWEVER_PROVIDED_PAID_TIME_OFF` (choose_one_group) — gates: ** **{{#IF_DE_OPTION_1_HOWEVER_PROVIDED_PAID_TIME_OFF}} ** However, Company-prov

## Full proposal list by state

### AL — Alabama (6 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | variable/ | cosmetic | `AL_POLICY_REFERENCE` | policy cross-reference |  |  |  |
| 2 | variable/ | substantive | `AL_SAME_PERIOD_PAID_LEAVE_PROVIDED` | the same period of paid leave provided to biological parents for the b |  |  |  |
| 3 | flag/asked | substantive | `IF_AL_CHILD_PLACED_ADOPTION_TWO_PAID` | ** If a child is placed for adoption with two Company employees, this  |  |  |  |
| 4 | flag/derived | substantive | `IF_AL_PROVIDE_PAID_LEAVE_BIRTH_CARE` | ** Employees who are adoptive parents will be allowed up to two weeks  |  |  |  |
| 5 | flag/asked | substantive | `IF_AL_EXCEPT_AREAS_SPECIFICALLY_DESIGNATED_SMOKING` | ** except in areas specifically designated as smoking areas. The Compa |  |  |  |
| 6 | flag/asked | substantive | `IF_AL_DESIGNATED_SMOKING_AREAS` | or in designated smoking areas |  |  |  |

### AR — Arkansas (4 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | variable/ | substantive | `AR_PAID_UNPAID` | paid or unpaid |  |  |  |
| 2 | flag/asked | substantive | `IF_AR_DISCRETION_ALLOW_NONEXEMPT_MAKE_UP` | The Company may, in its discretion, allow a nonexempt employee to make |  |  |  |
| 3 | flag/derived | substantive | `IF_AR_FEWER_50` | The Company reserves the right to not provide additional break time or |  |  |  |
| 4 | flag/asked | substantive | `IF_AR_ARKANSAS_LAW_ALSO_MAKES_UNLAWFUL` | ** Arkansas law also makes it unlawful for drivers of commercial motor |  |  |  |

### DE — Delaware (38 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | flag/asked | substantive | `IF_DE_MOST_INSTANCES_ONLY_INSPECT_PERSONNEL` | In most instances, employees may only inspect their personnel file onc |  |  |  |
| 2 | variable/ | cosmetic | `DE_MULTIPLE_APPROPRIATE_REPORTING_CHANNELS` | multiple appropriate reporting channels |  |  |  |
| 3 | variable/ | cosmetic | `DE_RELEVANT_POSITIONS_FIELDS_PUBLIC_SAFETY` | relevant positions in the fields of public safety, corrections, transp |  |  |  |
| 4 | flag/asked | substantive | `IF_DE_WHO_CRITICAL_NEED_POSITIONS_NOT` | ** Employees who are in critical need positions are not eligible for t |  |  |  |
| 5 | flag/asked | substantive | `IF_DE_WHERE_APPLICABLE_TIME_TAKEN_UNDER` | Where applicable, time taken under this policy due to an injury will r |  |  |  |
| 6 | flag/choose_one | substantive | `IF_DE_OPTION_1_PFML_NOT_TAKEN_INTERMITTENTLY_REDUCED` | **PFML may not be taken intermittently or on a reduced schedule basis. |  |  |  |
| 7 | flag/choose_one | substantive | `IF_DE_OPTION_2_CONSIDER_REQUESTS_TAKE_PFML_INTERMITTENTLY` | **The Company will consider requests to take PFML intermittently or on |  |  |  |
| 8 | flag/choose_one | substantive | `IF_DE_OPTION_3_TAKE_PFML_INTERMITTENT_BASIS_I` | **Employees may take PFML on an intermittent basis (i.e., taking leave |  |  |  |
| 9 | flag/choose_one_group | substantive | `CHOOSE_ONE_DE_PFML_NOT_TAKEN_INTERMITTENTLY_REDUCED` | ** **{{#IF_DE_OPTION_1_PFML_NOT_TAKEN_INTERMITTENTLY_REDUCED}} **PFML  |  |  |  |
| 10 | variable/ | cosmetic | `DE_METHOD_CONTACT_DETAILS_PROVIDING_WRITTEN` | method and contact details for providing written notice |  |  |  |
| 11 | variable/ | substantive | `DE_E_G_VACATION_SICK_LEAVE` | , e.g., vacation, sick leave or any other Company paid time off benefi |  |  |  |
| 12 | variable/ | substantive | `DE_E_G_VACATION_SICK_LEAVE` | , e.g., vacation, sick leave (if available for parental bonding under  |  |  |  |
| 13 | variable/ | substantive | `DE_E_G_VACATION_SICK_LEAVE` | , e.g., vacation, sick leave or any other Company paid time off benefi |  |  |  |
| 14 | flag/choose_one | substantive | `IF_DE_OPTION_1_HOWEVER_PROVIDED_PAID_TIME_OFF` | ** However, Company-provided paid time off, including **{{DE_E_G_VACAT |  |  |  |
| 15 | variable/ | substantive | `DE_E_G_VACATION_SICK_LEAVE` | , e.g., vacation, sick leave ( if available for parental bonding under |  |  |  |
| 16 | flag/choose_one | substantive | `IF_DE_OPTION_2_ALSO_CHOOSE_USE_PROVIDED_PAID` | ** Employees may also choose to use Company-provided paid time off, in |  |  |  |
| 17 | flag/choose_one_group | substantive | `CHOOSE_ONE_DE_HOWEVER_PROVIDED_PAID_TIME_OFF` | ** **{{#IF_DE_OPTION_1_HOWEVER_PROVIDED_PAID_TIME_OFF}} ** However, Co |  |  |  |
| 18 | flag/derived | substantive | `IF_DE_COVERED_FED_FMLA` | ** the federal Family and Medical Leave Act and** |  |  |  |
| 19 | flag/asked | substantive | `IF_DE_EMPLOYERS_OFFER_PAID_PARENTAL_LEAVE` | ** The use of any Company-provided paid parental leave will run concur |  |  |  |
| 20 | variable/ | cosmetic | `DE_NAME_CONTACT_DETAILS_APPROPRIATE_REPRESENTAT` | name/contact details for appropriate company representative or departm |  |  |  |
| 21 | variable/ | cosmetic | `DE_NAME_CONTACT_DETAILS_APPROPRIATE_REPRESENTAT` | name/contact details for appropriate company representative or departm |  |  |  |
| 22 | flag/choose_one | substantive | `IF_DE_OPTION_1_MEDICALLY_NECESSARY_LEAVE_RELATED_FAMILY` | **If medically necessary, or for leave related to a family member's co |  |  |  |
| 23 | flag/choose_one | substantive | `IF_DE_OPTION_2_MEDICALLY_NECESSARY_LEAVE_RELATED_FAMILY` | **If medically necessary, or for leave related to a family member's co |  |  |  |
| 24 | flag/choose_one | substantive | `IF_DE_OPTION_3_TAKE_PFML_INTERMITTENT_BASIS_I` | **Employees may take PFML on an intermittent basis (i.e., taking leave |  |  |  |
| 25 | flag/choose_one_group | substantive | `CHOOSE_ONE_DE_MEDICALLY_NECESSARY_LEAVE_RELATED_FAMILY` | ** **{{#IF_DE_OPTION_1_MEDICALLY_NECESSARY_LEAVE_RELATED_FAMILY}} **If |  |  |  |
| 26 | variable/ | cosmetic | `DE_METHOD_CONTACT_DETAILS_PROVIDING_WRITTEN` | method and contact details providing written notice |  |  |  |
| 27 | variable/ | substantive | `DE_E_G_VACATION_SICK_LEAVE` | , e.g., vacation, sick leave or any other Company paid time off benefi |  |  |  |
| 28 | variable/ | substantive | `DE_E_G_VACATION_SICK_LEAVE` | , e.g., vacation, sick leave (if available for parental bonding under  |  |  |  |
| 29 | variable/ | substantive | `DE_E_G_VACATION_SICK_LEAVE` | , e.g., vacation, sick leave or any other Company paid time off benefi |  |  |  |
| 30 | flag/choose_one | substantive | `IF_DE_OPTION_1_HOWEVER_PROVIDED_PAID_TIME_OFF` | ** However, Company-provided paid time off, including **{{DE_E_G_VACAT |  |  |  |
| 31 | variable/ | substantive | `DE_E_G_VACATION_SICK_LEAVE` | , e.g., vacation, sick leave ( if available for parental bonding under |  |  |  |
| 32 | flag/choose_one | substantive | `IF_DE_OPTION_2_ALSO_CHOOSE_USE_PROVIDED_PAID` | ** Employees may also choose to use Company-provided paid time off, in |  |  |  |
| 33 | flag/choose_one_group | substantive | `CHOOSE_ONE_DE_HOWEVER_PROVIDED_PAID_TIME_OFF` | ** **{{#IF_DE_OPTION_1_HOWEVER_PROVIDED_PAID_TIME_OFF}} ** However, Co |  |  |  |
| 34 | variable/ | substantive | `DE_E_G_SHORT_TERM_DISABILITY` | , e.g., short-term disability insurance, paid parental leave, paid fam |  |  |  |
| 35 | flag/asked | substantive | `IF_DE_EMPLOYERS_OFFER_SHORT_TERM_DISABILITY` | ** The use of any Company-provided disability plan or paid family and  |  |  |  |
| 36 | variable/ | cosmetic | `DE_NAME_CONTACT_DETAILS_APPROPRIATE_REPRESENTAT` | name/contact details for appropriate company representative or departm |  |  |  |
| 37 | variable/ | cosmetic | `DE_NAME_CONTACT_DETAILS_APPROPRIATE_REPRESENTAT` | name/contact details for appropriate company representative or departm |  |  |  |
| 38 | flag/asked | substantive | `IF_DE_NONEXEMPT_RECORD_MEAL_BREAKS` | ** All nonexempt employees must record their meal breaks. |  |  |  |

### FL — Florida (8 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | variable/ | cosmetic | `FL_POLICY_REFERENCE` | policy cross-reference |  |  |  |
| 2 | variable/ | substantive | `FL_PAID_UNPAID` | paid or unpaid |  |  |  |
| 3 | flag/asked | substantive | `IF_FL_EXHAUST_AVAILABLE_ANNUAL_VACATION_LEAVE` | ** Employees must exhaust any available annual vacation leave, PTO, pe |  |  |  |
| 4 | variable/ | substantive | `FL_PAID_UNPAID` | paid or unpaid |  |  |  |
| 5 | flag/asked | substantive | `IF_FL_REQUIRE_OUT_LEAVE_REPORT_PERIODICALLY` | ** The Company may require that employees out on leave report periodic |  |  |  |
| 6 | flag/asked | substantive | `IF_FL_LESS_FEES_COMPENSATION_RECEIVED_SERVING` | ** less any fees or compensation received for serving as a juror |  |  |  |
| 7 | flag/asked | substantive | `IF_FL_LESS_COMPENSATION_RECEIVED_SERVING_JUROR` | (less any compensation received for serving as a juror) |  |  |  |
| 8 | flag/asked | substantive | `IF_FL_NONEXEMPT_RECORD_MEAL_BREAKS` | ** All nonexempt employees must record their meal breaks. |  |  |  |

### GA — Georgia (4 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | variable/ | substantive | `GA_PAID_UNPAID` | **paid **or** unpaid** |  |  |  |
| 2 | flag/asked | substantive | `IF_GA_LEAVE_PAID` | ** Any additional time off will be without pay for nonexempt employees |  |  |  |
| 3 | flag/asked | substantive | `IF_GA_EXCEPT_AREAS_SPECIFICALLY_DESIGNATED_SMOKING` | ** except in areas specifically designated as smoking areas. The Compa |  |  |  |
| 4 | flag/asked | substantive | `IF_GA_DESIGNATED_SMOKING_AREAS` | ** or in designated smoking areas |  |  |  |

### IA — Iowa (1 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | variable/ | substantive | `IA_PAID_UNPAID` | paid or unpaid |  |  |  |

### ID — Idaho (2 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | flag/asked | substantive | `IF_ID_EMPLOYERS_FIVE_FEWER` | ** except in areas specifically designated as smoking areas. The Compa |  |  |  |
| 2 | flag/asked | substantive | `IF_ID_EMPLOYERS_FIVE_FEWER` | ** or in designated smoking areas |  |  |  |

### IN — Indiana (2 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | flag/asked | substantive | `IF_IN_ELIGIBLE_REQUIRED_EXHAUST_ACCRUED_PAID` | ** Eligible employees are required to exhaust any accrued paid leave ( |  |  |  |
| 2 | flag/asked | substantive | `IF_IN_EMPLOYERS_COVERED_UNDER_FEDERAL_FMLA` | ** Where applicable, time off under this policy will run concurrently  |  |  |  |

### KS — Kansas (1 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | flag/asked | substantive | `IF_KS_ELECT_USE_AVAILABLE_ACCRUED_PAID` | ** Employees may elect to use any available accrued paid leave. |  |  |  |

### KY — Kentucky (4 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | variable/ | substantive | `KY_SIX_WEEKS_LONGER_HAS_ESTABLISHED` | six weeks or longer if the Company has an established policy providing |  |  |  |
| 2 | flag/asked | substantive | `IF_KY_WHERE_THEY_OVERLAP_LEAVE_TAKEN` | Where they overlap, leave taken under this policy will run concurrentl |  |  |  |
| 3 | flag/asked | substantive | `IF_KY_NONEXEMPT_RECORD_MEAL_REST_BREAKS` | ** All nonexempt employees must record their meal and rest breaks. |  |  |  |
| 4 | flag/asked | substantive | `IF_KY_NONEXEMPT_RECORD_MEAL_BREAKS` | All nonexempt employees must record their meal breaks. |  |  |  |

### LA — Louisiana (3 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | flag/derived | substantive | `IF_LA_20_MORE` | **Additionally, the Company will not forbid or prevent employees from  |  |  |  |
| 2 | flag/asked | substantive | `IF_LA_EMPLOYER_HAS_50_MORE` | , including leave under the federal Family and Medical Leave Act |  |  |  |
| 3 | flag/asked | substantive | `IF_LA_NONEXEMPT_RECORD_MEAL_BREAKS` | ** All nonexempt employees must record their meal breaks. |  |  |  |

### MO — Missouri (4 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | variable/ | cosmetic | `MO_MULTIPLE_APPROPRIATE_REPORTING_CHANNELS` | multiple appropriate reporting channels |  |  |  |
| 2 | flag/asked | substantive | `IF_MO_EXCEPT_AREAS_SPECIFICALLY_DESIGNATED_SMOKING` | ** except in areas specifically designated as smoking areas. The Compa |  |  |  |
| 3 | flag/asked | substantive | `IF_MO_DESIGNATED_SMOKING_AREAS` | ** or in designated smoking areas |  |  |  |
| 4 | flag/asked | substantive | `IF_MO_VEHICLES` | and in company vehicles |  |  |  |

### MT — Montana (2 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | variable/ | substantive | `MT_PERIOD_TIME` | period of time |  |  |  |
| 2 | flag/asked | substantive | `IF_MT_DURING_PERIOD_MILITARY_LEAVE_CONTINUE` | During the period of military leave, employees will continue to accrue |  |  |  |

### NC — North Carolina (6 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | variable/ | cosmetic | `NC_NAME_CONTACT_DETAILS_APPROPRIATE_REPRESENTAT` | name/contact details for appropriate company representative or departm |  |  |  |
| 2 | variable/ | cosmetic | `NC_REASONABLE_PROCEDURE_PROVIDING_NOTICE_E` | reasonable procedure for providing notice (e.g., calling an absence li |  |  |  |
| 3 | variable/ | cosmetic | `NC_NAME_CONTACT_DETAILS_APPROPRIATE_REPRESENTAT` | name/contact details for appropriate company representative or departm |  |  |  |
| 4 | flag/asked | substantive | `IF_NC_NONEXEMPT_RECORD_MEAL_BREAKS` | ** All nonexempt employees must record their meal breaks**. |  |  |  |
| 5 | flag/asked | substantive | `IF_NC_EXCEPT_AREAS_SPECIFICALLY_DESIGNATED_SMOKING` | ** except in areas specifically designated as smoking areas. The Compa |  |  |  |
| 6 | flag/asked | substantive | `IF_NC_DESIGNATED_SMOKING_AREAS` | or in designated smoking areas |  |  |  |

### ND — North Dakota (3 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | variable/ | substantive | `ND_SCHEDULE_HOW_VACATION_ACCRUE` | schedule of how vacation will accrue |  |  |  |
| 2 | flag/asked | substantive | `IF_ND_DISCRETION_ALLOW_NONEXEMPT_MAKE_UP` | The Company may, in its discretion, allow a nonexempt employee to make |  |  |  |
| 3 | flag/asked | substantive | `IF_ND_NONEXEMPT_RECORD_MEAL_BREAKS` | All nonexempt employees must record their meal breaks. |  |  |  |

### NH — New Hampshire (12 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | variable/ | cosmetic | `NH_SPECIFIC_REPORTING_MECHANISMS_SUCH_HOTLINE` | company-specific employee reporting mechanisms, such as a hotline, mai |  |  |  |
| 2 | variable/ | cosmetic | `NH_UNNAMED` | **may **or **must** |  |  |  |
| 3 | variable/ | substantive | `NH_PAID_UNPAID` | **paid **or **unpaid** |  |  |  |
| 4 | flag/asked | substantive | `IF_NH_EMERGENCY_RESPONDERS_INCLUDING_MEDICAL_PERSO` | ** Emergency responders, including medical personnel, who are qualifyi |  |  |  |
| 5 | variable/ | cosmetic | `NH_NAME_CONTACT_DETAILS_APPROPRIATE_REPRESENTAT` | name/contact details for appropriate company representative or departm |  |  |  |
| 6 | flag/asked | substantive | `IF_NH_BOTH_PARENTS_CHILD_PARENTS_COLLECTIVELY` | ** If both parents of the child are employees of the Company, the pare |  |  |  |
| 7 | variable/ | substantive | `NH_APPLICABLE_ACCRUED_PAID_LEAVE_E` | applicable accrued paid leave, e.g., vacation time, sick time |  |  |  |
| 8 | flag/asked | substantive | `IF_NH_NONEXEMPT_RECORD_MEAL_BREAKS` | ** All nonexempt employees must record their meal breaks. |  |  |  |
| 9 | flag/asked | substantive | `IF_NH_WHO_ABLE_PERMITTED_EAT_WHILE` | ** Employees who are able to and permitted to eat while performing the |  |  |  |
| 10 | flag/asked | substantive | `IF_NH_EXCEPT_AREAS_SPECIFICALLY_DESIGNATED_SMOKING` | ** except in areas specifically designated as smoking areas. The Compa |  |  |  |
| 11 | flag/asked | substantive | `IF_NH_SPECIFICALLY_DESIGNATED_SMOKING_AREAS` | ** or in specifically designated smoking areas |  |  |  |
| 12 | flag/asked | substantive | `IF_NH_ALLOWING_INDOOR_SMOKING_DESIGNATED_AREAS` | **The Company will make accommodations for employees with documented m |  |  |  |

### OH — Ohio (2 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | flag/asked | substantive | `IF_OH_NONEXEMPT_RECORD_MEAL_BREAKS` | ** All nonexempt employees must record their meal breaks. |  |  |  |
| 2 | flag/asked | substantive | `IF_OH_APPLICABLE` | **and in company-owned vehicles** |  |  |  |

### OK — Oklahoma (3 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | flag/asked | substantive | `IF_OK_EXCEPT_AREAS_SPECIFICALLY_DESIGNATED_SMOKING` | ** except in areas specifically designated as smoking areas. The Compa |  |  |  |
| 2 | flag/asked | substantive | `IF_OK_DESIGNATED_SMOKING_AREAS` | ** or in designated smoking areas |  |  |  |
| 3 | flag/derived | substantive | `IF_OK_COMMERCIAL_DRIVERS_INSERT` | ** Oklahoma law also makes it a serious traffic offense to operate a c |  |  |  |

### SC — South Carolina (6 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | variable/ | cosmetic | `SC_NAME_POSITION_APPROPRIATE_PERSON` | NAME OR POSITION OF APPROPRIATE PERSON |  |  |  |
| 2 | variable/ | cosmetic | `SC_NAME_POSITION_APPROPRIATE_PERSON` | NAME OR POSITION OF APPROPRIATE PERSON |  |  |  |
| 3 | variable/ | cosmetic | `SC_DATE` | DATE |  |  |  |
| 4 | variable/ | cosmetic | `SC_REQUIRED_PERMITTED` | required or permitted |  |  |  |
| 5 | flag/asked | substantive | `IF_SC_EXCEPT_AREAS_SPECIFICALLY_DESIGNATED_SMOKING` | ** except in areas specifically designated as smoking areas. The Compa |  |  |  |
| 6 | flag/asked | substantive | `IF_SC_DESIGNATED_SMOKING_AREAS` | ** or in designated smoking areas |  |  |  |

### TN — Tennessee (13 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | variable/ | cosmetic | `TN_POLICY_REFERENCE` | policy cross-reference |  |  |  |
| 2 | variable/ | cosmetic | `TN_WITHOUT` | ** with **or** without** |  |  |  |
| 3 | flag/asked | substantive | `IF_TN_SUCH_VERIFICATION_INCLUDE_STATEMENT_COURT` | ** Such verification may include a statement from the court that shows |  |  |  |
| 4 | flag/derived | substantive | `IF_TN_OFF_HOUR_SHIFTS` | **Employees who work the night shift or hours preceding those in which |  |  |  |
| 5 | flag/asked | substantive | `IF_TN_LESS_AMOUNT_COMPENSATION_RECEIVED_SERVING` | ** less the amount of compensation received for serving as a juror. Th |  |  |  |
| 6 | flag/asked | substantive | `IF_TN_SUCH_VERIFICATION_INCLUDE_STATEMENT_COURT` | ** Such verification may include a statement from the court that shows |  |  |  |
| 7 | flag/derived | substantive | `IF_TN_OFF_HOUR_SHIFTS` | **Employees who work the night shift or hours preceding those in which |  |  |  |
| 8 | flag/asked | substantive | `IF_TN_NONEXEMPT_RECORD_MEAL_BREAKS` | ** All nonexempt employees must record their meal breaks. |  |  |  |
| 9 | flag/asked | substantive | `IF_TN_S_DISCRETION_WHOSE_PRIMARY_JOB` | ** At the Company's discretion, employees whose primary job duties are |  |  |  |
| 10 | flag/asked | substantive | `IF_TN_NONEXEMPT_RECORD_MEAL_BREAKS` | ** All nonexempt employees must record their meal breaks. |  |  |  |
| 11 | flag/asked | substantive | `IF_TN_EMPLOYERS_THREE_FEWER` | ** except in areas specifically designated as smoking areas. The Compa |  |  |  |
| 12 | flag/asked | substantive | `IF_TN_EMPLOYERS_THREE_FEWER` | ** or in designated smoking areas |  |  |  |
| 13 | variable/ | cosmetic | `TN_APPROPRIATE_REPORTING_MECHANISMS_SUCH_HR` | appropriate reporting mechanisms, such as HR |  |  |  |

### TX — Texas (3 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | flag/asked | substantive | `IF_TX_COMPLIES_APPLICABLE_FEDERAL_LAW_REGARDING` | ** The Company complies with applicable federal law regarding lactatio |  |  |  |
| 2 | flag/asked | substantive | `IF_TX_EXCEPT_AREAS_SPECIFICALLY_DESIGNATED_SMOKING` | ** except in areas specifically designated as smoking areas. The Compa |  |  |  |
| 3 | flag/asked | substantive | `IF_TX_DESIGNATED_SMOKING_AREAS` | ** or in designated smoking areas |  |  |  |

### UT — Utah (1 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | flag/asked | substantive | `IF_UT_NONEXEMPT_RECORD_MEAL_BREAKS` | All nonexempt employees must record their meal breaks. |  |  |  |

### VA — Virginia (6 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | flag/asked | substantive | `IF_VA_SHOULD_ALSO_CONSULT_DISABILITY_ACCOMMODATION` | ** Employees should also consult the Disability and Accommodation poli |  |  |  |
| 2 | flag/asked | substantive | `IF_VA_EMPLOY_COMMISSION_ELIGIBLE` | ** However, any employees on leave that work on a commissioned basis w |  |  |  |
| 3 | flag/asked | substantive | `IF_VA_WORKFORCE_FMLA_ELIGIBLE` | ** Leave provided under this policy will be in addition to, and not ru |  |  |  |
| 4 | flag/asked | substantive | `IF_VA_EXCEPT_AREAS_SPECIFICALLY_DESIGNATED_SMOKING` | ** , except in areas specifically designated as smoking areas. The Com |  |  |  |
| 5 | flag/asked | substantive | `IF_VA_DESIGNATED_SMOKING_AREAS` | ** or in designated smoking areas |  |  |  |
| 6 | flag/asked | substantive | `IF_VA_VIRGINIA_LAW_ALSO_PROHIBITS_DRIVERS` | ** Virginia law also prohibits drivers of commercial motor vehicles fr |  |  |  |

### VT — Vermont (19 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | variable/ | substantive | `VT_NAMES_ADDRESSES_TELEPHONE_NUMBERS_SPECIFIC` | the names, addresses and telephone numbers of the specific person(s) t |  |  |  |
| 2 | flag/derived | substantive | `IF_VT_MORE_FIVE` | ** In addition to the complaint procedures set forth in the National H |  |  |  |
| 3 | variable/ | cosmetic | `VT_NAME_CONTACT_DETAILS_APPROPRIATE_REPRESENTAT` | name/contact details for appropriate company representative or departm |  |  |  |
| 4 | variable/ | substantive | `VT_NUMBER_DAYS_WEEKS_NOT_LONGER` | number of days or weeks not longer than six weeks |  |  |  |
| 5 | variable/ | cosmetic | `VT_NAME_CONTACT_DETAILS_APPROPRIATE_REPRESENTAT` | name/contact details for appropriate company representative or departm |  |  |  |
| 6 | variable/ | substantive | `VT_NUMBER_DAYS_WEEKS_NOT_LONGER` | number of days or weeks not longer than six weeks |  |  |  |
| 7 | variable/ | cosmetic | `VT_NAME_CONTACT_INFORMATION_APPROPRIATE_REPRESE` | name/contact information for appropriate company representative or dep |  |  |  |
| 8 | variable/ | substantive | `VT_NUMBER_DAYS_WEEKS_NOT_LONGER` | number of days or weeks not longer than six weeks |  |  |  |
| 9 | variable/ | substantive | `VT_INCREMENT_TIME_NOT_MORE_TWO` | increment of time not more than two hours |  |  |  |
| 10 | flag/asked | substantive | `IF_VT_LANGUAGE_EMPLOYERS_PROVIDE_GOODS_SERVICES` | ** The Company may also deny an employee's request for leave under thi |  |  |  |
| 11 | variable/ | substantive | `VT_PREFERRED_METHOD_CALCULATING_ANNUAL_PERIOD` | preferred method for calculating the annual period (e.g., anniversary  |  |  |  |
| 12 | flag/asked | substantive | `IF_VT_ELIGIBLE_BEGIN_USING_ACCRUED_PAID` | ** Eligible employees may begin using accrued paid sick and safe time  |  |  |  |
| 13 | variable/ | substantive | `VT_PREFERRED_METHOD_CALCULATING_ANNUAL_PERIOD` | preferred method for calculating the annual period (e.g., anniversary  |  |  |  |
| 14 | variable/ | substantive | `VT_SMALLEST_TIME_INCREMENTS_S_PAYROLL` | the smallest time increments the company's payroll system uses to acco |  |  |  |
| 15 | variable/ | substantive | `VT_METHOD_CONTACT_E_G_CALL` | method of contact, e.g., call-in procedure, calling a designated phone |  |  |  |
| 16 | variable/ | substantive | `VT_PREFERRED_METHOD_CALCULATING_ANNUAL_PERIOD` | preferred method for calculating the annual period (e.g., anniversary  |  |  |  |
| 17 | variable/ | substantive | `VT_PREFERRED_METHOD_CALCULATING_ANNUAL_PERIOD` | preferred method for calculating the annual period (e.g., anniversary  |  |  |  |
| 18 | flag/asked | substantive | `IF_VT_CHOOSING_REQUIRE_ONE_YEAR_WAITING` | ** For rehired employees, their previous period of service will count  |  |  |  |
| 19 | flag/asked | substantive | `IF_VT_COMMERCIAL_DRIVER_S_LICENSE_ALSO` | ** Employees with a commercial driver's license are also prohibited by |  |  |  |

### WI — Wisconsin (7 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | variable/ | substantive | `WI_NUMBER` | number |  |  |  |
| 2 | flag/asked | substantive | `IF_WI_INCLUDE_ONLY_ALLOWS_OTHER_LEAVES` | WFMLA leave may be taken intermittently in **{{WI_NUMBER}}**-hour incr |  |  |  |
| 3 | variable/ | substantive | `WI_INCREMENT_EQUAL_SHORTEST_INCREMENT_EMPLOYER` | an increment that is equal to the shortest increment the employer allo |  |  |  |
| 4 | variable/ | substantive | `WI_INCREMENT_TIME_EQUAL_SHORTEST_NOTICE` | increment of time equal to the shortest notice employees must give for |  |  |  |
| 5 | flag/asked | substantive | `IF_WI_WHO_SEEK_LEAVE_UNDER_POLICY` | ** Employees who seek leave under this policy must provide a certifica |  |  |  |
| 6 | flag/asked | substantive | `IF_WI_NONEXEMPT_RECORD_MEAL_BREAKS` | ** All nonexempt employees must record their meal breaks. |  |  |  |
| 7 | flag/asked | substantive | `IF_WI_WISCONSIN_LAW_ALSO_MAKES_UNLAWFUL` | ** Wisconsin law also makes it unlawful to drive a commercial motor ve |  |  |  |

### WV — West Virginia (3 proposals)

| # | kind | suggested class | proposed name | gates / description | final name | class | keep? |
|---|---|---|---|---|---|---|---|
| 1 | flag/asked | substantive | `IF_WV_SEEKING_LEAVE_UNDER_POLICY_REQUIRED` | ** Employees seeking leave under this policy will be required to verif |  |  |  |
| 2 | flag/asked | substantive | `IF_WV_NONEXEMPT_RECORD_MEAL_BREAKS` | ** All nonexempt employees must record their meal breaks. |  |  |  |
| 3 | flag/asked | substantive | `IF_WV_NONEXEMPT_RECORD_MEAL_BREAKS` | ** All nonexempt employees must record their meal breaks. |  |  |  |
