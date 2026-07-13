# Proposed Template-Level Sign-off (all clients, as of 2026-07-09)

*Compiler-proposed values, filled with recommended final name / class / default, grounded in the Infobrief policy statuses. Flags default **off** (opt-in) so no optional policy is asserted; per-client values (which clauses on, accrual rates, employer size, menu picks) are set at intake. **Held** states carry an undecided judgment item and are NOT proposed for registration yet.*

## Register-now candidates (clean under template defaults): 16
AR, FL, IA, ID, IN, KS, KY, LA, MT, ND, OH, TN, UT, VT, WI, WV

## Held for a decision: 10

- **AL** — smoking-flag merge
- **DE** — duplicated PFML block
- **GA** — smoking-flag merge
- **MO** — smoking-flag merge
- **NC** — smoking-flag merge
- **NH** — smoking-flag merge
- **OK** — smoking-flag merge
- **SC** — smoking-flag merge
- **TX** — smoking-flag merge
- **VA** — smoking-flag merge


### AL  ⟵ HELD (smoking-flag merge)

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `AL_POLICY_REFERENCE` | variable | Optional | `AL_POLICY_REFERENCE` | cosmetic | National Handbook |
| `AL_SAME_PERIOD_PAID_LEAVE_PROVIDED` | variable | Required | `AL_SAME_PERIOD_PAID_LEAVE_PROVIDED` | substantive | INTAKE VALUE |
| `IF_AL_CHILD_PLACED_ADOPTION_TWO_PAID` | asked | Required | `IF_AL_CHILD_PLACED_ADOPTION_TWO_PAID` | substantive | off |
| `IF_AL_PROVIDE_PAID_LEAVE_BIRTH_CARE` | derived | Required | `IF_AL_PROVIDE_PAID_LEAVE_BIRTH_CARE` | substantive | SIZE-GATED (50+ EEs in 75-mile radius) |
| `IF_AL_EXCEPT_AREAS_SPECIFICALLY_DESIGNAT` | asked | Best Practice | `IF_AL_EXCEPT_AREAS_SPECIFICALLY_DESIGNAT` | substantive | off |
| `IF_AL_DESIGNATED_SMOKING_AREAS` | asked | Best Practice | `IF_AL_DESIGNATED_SMOKING_AREAS` | substantive | off |

### AR

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `AR_PAID_UNPAID` | variable | Best Practice | `AR_PAID_UNPAID` | substantive | INTAKE VALUE |
| `IF_AR_DISCRETION_ALLOW_NONEXEMPT_MAKE_UP` | asked | Required | `IF_AR_DISCRETION_ALLOW_NONEXEMPT_MAKE_UP` | substantive | off |
| `IF_AR_FEWER_50` | derived | Required | `IF_AR_FEWER_50` | substantive | SIZE-GATED (All EEs) |
| `IF_AR_ARKANSAS_LAW_ALSO_MAKES_UNLAWFUL` | asked | Required | `IF_AR_ARKANSAS_LAW_ALSO_MAKES_UNLAWFUL` | substantive | off |

### DE  ⟵ HELD (duplicated PFML block)

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `IF_DE_MOST_INSTANCES_ONLY_INSPECT_PERSON` | asked | Best Practice | `IF_DE_MOST_INSTANCES_ONLY_INSPECT_PERSON` | substantive | off |
| `DE_MULTIPLE_APPROPRIATE_REPORTING_CHANNE` | variable | Required | `DE_MULTIPLE_APPROPRIATE_REPORTING_CHANNE` | cosmetic |  |
| `DE_RELEVANT_POSITIONS_FIELDS_PUBLIC_SAFE` | variable | Best Practice | `DE_RELEVANT_POSITIONS_FIELDS_PUBLIC_SAFE` | cosmetic |  |
| `IF_DE_WHO_CRITICAL_NEED_POSITIONS_NOT` | asked | Best Practice | `IF_DE_WHO_CRITICAL_NEED_POSITIONS_NOT` | substantive | off |
| `IF_DE_WHERE_APPLICABLE_TIME_TAKEN_UNDER` | asked | Best Practice | `IF_DE_WHERE_APPLICABLE_TIME_TAKEN_UNDER` | substantive | off |
| `IF_DE_OPTION_1_PFML_NOT_TAKEN_INTERMITTE` | choose_one | (unmatched) | `IF_DE_OPTION_1_PFML_NOT_TAKEN_INTERMITTE` | substantive | INTAKE SELECT |
| `IF_DE_OPTION_2_CONSIDER_REQUESTS_TAKE_PF` | choose_one | (unmatched) | `IF_DE_OPTION_2_CONSIDER_REQUESTS_TAKE_PF` | substantive | INTAKE SELECT |
| `IF_DE_OPTION_3_TAKE_PFML_INTERMITTENT_BA` | choose_one | (unmatched) | `IF_DE_OPTION_3_TAKE_PFML_INTERMITTENT_BA` | substantive | INTAKE SELECT |
| `CHOOSE_ONE_DE_PFML_NOT_TAKEN_INTERMITTEN` | choose_one_group | (unmatched) | `CHOOSE_ONE_DE_PFML_NOT_TAKEN_INTERMITTEN` | substantive | INTAKE SELECT |
| `DE_METHOD_CONTACT_DETAILS_PROVIDING_WRIT` | variable | (unmatched) | `DE_METHOD_CONTACT_DETAILS_PROVIDING_WRIT` | cosmetic |  |
| `DE_E_G_VACATION_SICK_LEAVE` | variable | (unmatched) | `DE_E_G_VACATION_SICK_LEAVE` | substantive | INTAKE VALUE |
| `DE_E_G_VACATION_SICK_LEAVE` | variable | (unmatched) | `DE_E_G_VACATION_SICK_LEAVE` | substantive | INTAKE VALUE |
| `DE_E_G_VACATION_SICK_LEAVE` | variable | (unmatched) | `DE_E_G_VACATION_SICK_LEAVE` | substantive | INTAKE VALUE |
| `IF_DE_OPTION_1_HOWEVER_PROVIDED_PAID_TIM` | choose_one | (unmatched) | `IF_DE_OPTION_1_HOWEVER_PROVIDED_PAID_TIM` | substantive | INTAKE SELECT |
| `DE_E_G_VACATION_SICK_LEAVE` | variable | (unmatched) | `DE_E_G_VACATION_SICK_LEAVE` | substantive | INTAKE VALUE |
| `IF_DE_OPTION_2_ALSO_CHOOSE_USE_PROVIDED_` | choose_one | (unmatched) | `IF_DE_OPTION_2_ALSO_CHOOSE_USE_PROVIDED_` | substantive | INTAKE SELECT |
| `CHOOSE_ONE_DE_HOWEVER_PROVIDED_PAID_TIME` | choose_one_group | (unmatched) | `CHOOSE_ONE_DE_HOWEVER_PROVIDED_PAID_TIME` | substantive | INTAKE SELECT |
| `IF_DE_COVERED_FED_FMLA` | derived | (unmatched) | `IF_DE_COVERED_FED_FMLA` | substantive | SIZE-GATED (by size) |
| `IF_DE_EMPLOYERS_OFFER_PAID_PARENTAL_LEAV` | asked | (unmatched) | `IF_DE_EMPLOYERS_OFFER_PAID_PARENTAL_LEAV` | substantive | off |
| `DE_NAME_CONTACT_DETAILS_APPROPRIATE_REPR` | variable | (unmatched) | `DE_NAME_CONTACT_DETAILS_APPROPRIATE_REPR` | cosmetic |  |
| `DE_NAME_CONTACT_DETAILS_APPROPRIATE_REPR` | variable | (unmatched) | `DE_NAME_CONTACT_DETAILS_APPROPRIATE_REPR` | cosmetic |  |
| `IF_DE_OPTION_1_MEDICALLY_NECESSARY_LEAVE` | choose_one | (unmatched) | `IF_DE_OPTION_1_MEDICALLY_NECESSARY_LEAVE` | substantive | INTAKE SELECT |
| `IF_DE_OPTION_2_MEDICALLY_NECESSARY_LEAVE` | choose_one | (unmatched) | `IF_DE_OPTION_2_MEDICALLY_NECESSARY_LEAVE` | substantive | INTAKE SELECT |
| `IF_DE_OPTION_3_TAKE_PFML_INTERMITTENT_BA` | choose_one | (unmatched) | `IF_DE_OPTION_3_TAKE_PFML_INTERMITTENT_BA` | substantive | INTAKE SELECT |
| `CHOOSE_ONE_DE_MEDICALLY_NECESSARY_LEAVE_` | choose_one_group | (unmatched) | `CHOOSE_ONE_DE_MEDICALLY_NECESSARY_LEAVE_` | substantive | INTAKE SELECT |
| `DE_METHOD_CONTACT_DETAILS_PROVIDING_WRIT` | variable | (unmatched) | `DE_METHOD_CONTACT_DETAILS_PROVIDING_WRIT` | cosmetic |  |
| `DE_E_G_VACATION_SICK_LEAVE` | variable | (unmatched) | `DE_E_G_VACATION_SICK_LEAVE` | substantive | INTAKE VALUE |
| `DE_E_G_VACATION_SICK_LEAVE` | variable | (unmatched) | `DE_E_G_VACATION_SICK_LEAVE` | substantive | INTAKE VALUE |
| `DE_E_G_VACATION_SICK_LEAVE` | variable | (unmatched) | `DE_E_G_VACATION_SICK_LEAVE` | substantive | INTAKE VALUE |
| `IF_DE_OPTION_1_HOWEVER_PROVIDED_PAID_TIM` | choose_one | (unmatched) | `IF_DE_OPTION_1_HOWEVER_PROVIDED_PAID_TIM` | substantive | INTAKE SELECT |
| `DE_E_G_VACATION_SICK_LEAVE` | variable | (unmatched) | `DE_E_G_VACATION_SICK_LEAVE` | substantive | INTAKE VALUE |
| `IF_DE_OPTION_2_ALSO_CHOOSE_USE_PROVIDED_` | choose_one | (unmatched) | `IF_DE_OPTION_2_ALSO_CHOOSE_USE_PROVIDED_` | substantive | INTAKE SELECT |
| `CHOOSE_ONE_DE_HOWEVER_PROVIDED_PAID_TIME` | choose_one_group | (unmatched) | `CHOOSE_ONE_DE_HOWEVER_PROVIDED_PAID_TIME` | substantive | INTAKE SELECT |
| `DE_E_G_SHORT_TERM_DISABILITY` | variable | (unmatched) | `DE_E_G_SHORT_TERM_DISABILITY` | substantive | INTAKE VALUE |
| `IF_DE_EMPLOYERS_OFFER_SHORT_TERM_DISABIL` | asked | (unmatched) | `IF_DE_EMPLOYERS_OFFER_SHORT_TERM_DISABIL` | substantive | off |
| `DE_NAME_CONTACT_DETAILS_APPROPRIATE_REPR` | variable | (unmatched) | `DE_NAME_CONTACT_DETAILS_APPROPRIATE_REPR` | cosmetic |  |
| `DE_NAME_CONTACT_DETAILS_APPROPRIATE_REPR` | variable | (unmatched) | `DE_NAME_CONTACT_DETAILS_APPROPRIATE_REPR` | cosmetic |  |
| `IF_DE_NONEXEMPT_RECORD_MEAL_BREAKS` | asked | Required | `IF_DE_NONEXEMPT_RECORD_MEAL_BREAKS` | substantive | off |

### FL

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `FL_POLICY_REFERENCE` | variable | Required | `FL_POLICY_REFERENCE` | cosmetic | National Handbook |
| `FL_PAID_UNPAID` | variable | Best Practice | `FL_PAID_UNPAID` | substantive | INTAKE VALUE |
| `IF_FL_EXHAUST_AVAILABLE_ANNUAL_VACATION_` | asked | Best Practice | `IF_FL_EXHAUST_AVAILABLE_ANNUAL_VACATION_` | substantive | off |
| `FL_PAID_UNPAID` | variable | Best Practice | `FL_PAID_UNPAID` | substantive | INTAKE VALUE |
| `IF_FL_REQUIRE_OUT_LEAVE_REPORT_PERIODICA` | asked | Best Practice | `IF_FL_REQUIRE_OUT_LEAVE_REPORT_PERIODICA` | substantive | off |
| `IF_FL_LESS_FEES_COMPENSATION_RECEIVED_SE` | asked | (unmatched) | `IF_FL_LESS_FEES_COMPENSATION_RECEIVED_SE` | substantive | off |
| `IF_FL_LESS_COMPENSATION_RECEIVED_SERVING` | asked | (unmatched) | `IF_FL_LESS_COMPENSATION_RECEIVED_SERVING` | substantive | off |
| `IF_FL_NONEXEMPT_RECORD_MEAL_BREAKS` | asked | Optional | `IF_FL_NONEXEMPT_RECORD_MEAL_BREAKS` | substantive | off |

### GA  ⟵ HELD (smoking-flag merge)

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `GA_PAID_UNPAID` | variable | Best Practice | `GA_PAID_UNPAID` | substantive | INTAKE VALUE |
| `IF_GA_LEAVE_PAID` | asked | Best Practice | `IF_GA_LEAVE_PAID` | substantive | off |
| `IF_GA_EXCEPT_AREAS_SPECIFICALLY_DESIGNAT` | asked | Best Practice | `IF_GA_EXCEPT_AREAS_SPECIFICALLY_DESIGNAT` | substantive | off |
| `IF_GA_DESIGNATED_SMOKING_AREAS` | asked | Best Practice | `IF_GA_DESIGNATED_SMOKING_AREAS` | substantive | off |

### IA

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `IA_PAID_UNPAID` | variable | Best Practice | `IA_PAID_UNPAID` | substantive | INTAKE VALUE |

### ID

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `IF_ID_EMPLOYERS_FIVE_FEWER` | asked | Best Practice | `IF_ID_EMPLOYERS_FIVE_FEWER` | substantive | off |
| `IF_ID_EMPLOYERS_FIVE_FEWER` | asked | Best Practice | `IF_ID_EMPLOYERS_FIVE_FEWER` | substantive | off |

### IN

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `IF_IN_ELIGIBLE_REQUIRED_EXHAUST_ACCRUED_` | asked | Best Practice | `IF_IN_ELIGIBLE_REQUIRED_EXHAUST_ACCRUED_` | substantive | off |
| `IF_IN_EMPLOYERS_COVERED_UNDER_FEDERAL_FM` | asked | Best Practice | `IF_IN_EMPLOYERS_COVERED_UNDER_FEDERAL_FM` | substantive | off |

### KS

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `IF_KS_ELECT_USE_AVAILABLE_ACCRUED_PAID` | asked | Best Practice | `IF_KS_ELECT_USE_AVAILABLE_ACCRUED_PAID` | substantive | off |

### KY

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `KY_SIX_WEEKS_LONGER_HAS_ESTABLISHED` | variable | Best Practice | `KY_SIX_WEEKS_LONGER_HAS_ESTABLISHED` | substantive | INTAKE VALUE |
| `IF_KY_WHERE_THEY_OVERLAP_LEAVE_TAKEN` | asked | Best Practice | `IF_KY_WHERE_THEY_OVERLAP_LEAVE_TAKEN` | substantive | off |
| `IF_KY_NONEXEMPT_RECORD_MEAL_REST_BREAKS` | asked | (unmatched) | `IF_KY_NONEXEMPT_RECORD_MEAL_REST_BREAKS` | substantive | off |
| `IF_KY_NONEXEMPT_RECORD_MEAL_BREAKS` | asked | Optional | `IF_KY_NONEXEMPT_RECORD_MEAL_BREAKS` | substantive | off |

### LA

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `IF_LA_20_MORE` | derived | Optional | `IF_LA_20_MORE` | substantive | SIZE-GATED (All EEs) |
| `IF_LA_EMPLOYER_HAS_50_MORE` | asked | Best Practice | `IF_LA_EMPLOYER_HAS_50_MORE` | substantive | off |
| `IF_LA_NONEXEMPT_RECORD_MEAL_BREAKS` | asked | Optional | `IF_LA_NONEXEMPT_RECORD_MEAL_BREAKS` | substantive | off |

### MO  ⟵ HELD (smoking-flag merge)

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `MO_MULTIPLE_APPROPRIATE_REPORTING_CHANNE` | variable | Best Practice | `MO_MULTIPLE_APPROPRIATE_REPORTING_CHANNE` | cosmetic |  |
| `IF_MO_EXCEPT_AREAS_SPECIFICALLY_DESIGNAT` | asked | Best Practice | `IF_MO_EXCEPT_AREAS_SPECIFICALLY_DESIGNAT` | substantive | off |
| `IF_MO_DESIGNATED_SMOKING_AREAS` | asked | Best Practice | `IF_MO_DESIGNATED_SMOKING_AREAS` | substantive | off |
| `IF_MO_VEHICLES` | asked | Best Practice | `IF_MO_VEHICLES` | substantive | off |

### MT

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `MT_PERIOD_TIME` | variable | Required | `MT_PERIOD_TIME` | substantive | INTAKE VALUE |
| `IF_MT_DURING_PERIOD_MILITARY_LEAVE_CONTI` | asked | Best Practice | `IF_MT_DURING_PERIOD_MILITARY_LEAVE_CONTI` | substantive | off |

### NC  ⟵ HELD (smoking-flag merge)

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `NC_NAME_CONTACT_DETAILS_APPROPRIATE_REPR` | variable | Best Practice | `NC_NAME_CONTACT_DETAILS_APPROPRIATE_REPR` | cosmetic |  |
| `NC_REASONABLE_PROCEDURE_PROVIDING_NOTICE` | variable | Best Practice | `NC_REASONABLE_PROCEDURE_PROVIDING_NOTICE` | cosmetic |  |
| `NC_NAME_CONTACT_DETAILS_APPROPRIATE_REPR` | variable | Best Practice | `NC_NAME_CONTACT_DETAILS_APPROPRIATE_REPR` | cosmetic |  |
| `IF_NC_NONEXEMPT_RECORD_MEAL_BREAKS` | asked | Optional | `IF_NC_NONEXEMPT_RECORD_MEAL_BREAKS` | substantive | off |
| `IF_NC_EXCEPT_AREAS_SPECIFICALLY_DESIGNAT` | asked | Best Practice | `IF_NC_EXCEPT_AREAS_SPECIFICALLY_DESIGNAT` | substantive | off |
| `IF_NC_DESIGNATED_SMOKING_AREAS` | asked | Best Practice | `IF_NC_DESIGNATED_SMOKING_AREAS` | substantive | off |

### ND

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `ND_SCHEDULE_HOW_VACATION_ACCRUE` | variable | (unmatched) | `ND_SCHEDULE_HOW_VACATION_ACCRUE` | substantive | INTAKE VALUE |
| `IF_ND_DISCRETION_ALLOW_NONEXEMPT_MAKE_UP` | asked | Optional | `IF_ND_DISCRETION_ALLOW_NONEXEMPT_MAKE_UP` | substantive | off |
| `IF_ND_NONEXEMPT_RECORD_MEAL_BREAKS` | asked | (unmatched) | `IF_ND_NONEXEMPT_RECORD_MEAL_BREAKS` | substantive | off |

### NH  ⟵ HELD (smoking-flag merge)

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `NH_SPECIFIC_REPORTING_MECHANISMS_SUCH_HO` | variable | Best Practice | `NH_SPECIFIC_REPORTING_MECHANISMS_SUCH_HO` | cosmetic |  |
| `NH_UNNAMED` | variable | Best Practice | `NH_UNNAMED` | cosmetic |  |
| `NH_PAID_UNPAID` | variable | Best Practice | `NH_PAID_UNPAID` | substantive | INTAKE VALUE |
| `IF_NH_EMERGENCY_RESPONDERS_INCLUDING_MED` | asked | Best Practice | `IF_NH_EMERGENCY_RESPONDERS_INCLUDING_MED` | substantive | off |
| `NH_NAME_CONTACT_DETAILS_APPROPRIATE_REPR` | variable | Best Practice | `NH_NAME_CONTACT_DETAILS_APPROPRIATE_REPR` | cosmetic |  |
| `IF_NH_BOTH_PARENTS_CHILD_PARENTS_COLLECT` | asked | (unmatched) | `IF_NH_BOTH_PARENTS_CHILD_PARENTS_COLLECT` | substantive | off |
| `NH_APPLICABLE_ACCRUED_PAID_LEAVE_E` | variable | (unmatched) | `NH_APPLICABLE_ACCRUED_PAID_LEAVE_E` | substantive | INTAKE VALUE |
| `IF_NH_NONEXEMPT_RECORD_MEAL_BREAKS` | asked | (unmatched) | `IF_NH_NONEXEMPT_RECORD_MEAL_BREAKS` | substantive | off |
| `IF_NH_WHO_ABLE_PERMITTED_EAT_WHILE` | asked | (unmatched) | `IF_NH_WHO_ABLE_PERMITTED_EAT_WHILE` | substantive | off |
| `IF_NH_EXCEPT_AREAS_SPECIFICALLY_DESIGNAT` | asked | Required | `IF_NH_EXCEPT_AREAS_SPECIFICALLY_DESIGNAT` | substantive | off |
| `IF_NH_SPECIFICALLY_DESIGNATED_SMOKING_AR` | asked | Required | `IF_NH_SPECIFICALLY_DESIGNATED_SMOKING_AR` | substantive | off |
| `IF_NH_ALLOWING_INDOOR_SMOKING_DESIGNATED` | asked | Required | `IF_NH_ALLOWING_INDOOR_SMOKING_DESIGNATED` | substantive | off |

### OH

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `IF_OH_NONEXEMPT_RECORD_MEAL_BREAKS` | asked | Optional | `IF_OH_NONEXEMPT_RECORD_MEAL_BREAKS` | substantive | off |
| `IF_OH_APPLICABLE` | asked | Best Practice | `IF_OH_APPLICABLE` | substantive | off |

### OK  ⟵ HELD (smoking-flag merge)

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `IF_OK_EXCEPT_AREAS_SPECIFICALLY_DESIGNAT` | asked | Best Practice | `IF_OK_EXCEPT_AREAS_SPECIFICALLY_DESIGNAT` | substantive | off |
| `IF_OK_DESIGNATED_SMOKING_AREAS` | asked | Best Practice | `IF_OK_DESIGNATED_SMOKING_AREAS` | substantive | off |
| `IF_OK_COMMERCIAL_DRIVERS_INSERT` | derived | Best Practice | `IF_OK_COMMERCIAL_DRIVERS_INSERT` | substantive | SIZE-GATED (All EEs) |

### SC  ⟵ HELD (smoking-flag merge)

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `SC_NAME_POSITION_APPROPRIATE_PERSON` | variable | Required | `SC_NAME_POSITION_APPROPRIATE_PERSON` | cosmetic |  |
| `SC_NAME_POSITION_APPROPRIATE_PERSON` | variable | Required | `SC_NAME_POSITION_APPROPRIATE_PERSON` | cosmetic |  |
| `SC_DATE` | variable | Required | `SC_DATE` | cosmetic |  |
| `SC_REQUIRED_PERMITTED` | variable | Best Practice | `SC_REQUIRED_PERMITTED` | cosmetic |  |
| `IF_SC_EXCEPT_AREAS_SPECIFICALLY_DESIGNAT` | asked | Best Practice | `IF_SC_EXCEPT_AREAS_SPECIFICALLY_DESIGNAT` | substantive | off |
| `IF_SC_DESIGNATED_SMOKING_AREAS` | asked | Best Practice | `IF_SC_DESIGNATED_SMOKING_AREAS` | substantive | off |

### TN

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `TN_POLICY_REFERENCE` | variable | Best Practice | `TN_POLICY_REFERENCE` | cosmetic | National Handbook |
| `TN_WITHOUT` | variable | Best Practice | `TN_WITHOUT` | cosmetic |  |
| `IF_TN_SUCH_VERIFICATION_INCLUDE_STATEMEN` | asked | (unmatched) | `IF_TN_SUCH_VERIFICATION_INCLUDE_STATEMEN` | substantive | off |
| `IF_TN_OFF_HOUR_SHIFTS` | derived | (unmatched) | `IF_TN_OFF_HOUR_SHIFTS` | substantive | SIZE-GATED (by size) |
| `IF_TN_LESS_AMOUNT_COMPENSATION_RECEIVED_` | asked | (unmatched) | `IF_TN_LESS_AMOUNT_COMPENSATION_RECEIVED_` | substantive | off |
| `IF_TN_SUCH_VERIFICATION_INCLUDE_STATEMEN` | asked | (unmatched) | `IF_TN_SUCH_VERIFICATION_INCLUDE_STATEMEN` | substantive | off |
| `IF_TN_OFF_HOUR_SHIFTS` | derived | (unmatched) | `IF_TN_OFF_HOUR_SHIFTS` | substantive | SIZE-GATED (by size) |
| `IF_TN_NONEXEMPT_RECORD_MEAL_BREAKS` | asked | (unmatched) | `IF_TN_NONEXEMPT_RECORD_MEAL_BREAKS` | substantive | off |
| `IF_TN_S_DISCRETION_WHOSE_PRIMARY_JOB` | asked | (unmatched) | `IF_TN_S_DISCRETION_WHOSE_PRIMARY_JOB` | substantive | off |
| `IF_TN_NONEXEMPT_RECORD_MEAL_BREAKS` | asked | (unmatched) | `IF_TN_NONEXEMPT_RECORD_MEAL_BREAKS` | substantive | off |
| `IF_TN_EMPLOYERS_THREE_FEWER` | asked | Required | `IF_TN_EMPLOYERS_THREE_FEWER` | substantive | off |
| `IF_TN_EMPLOYERS_THREE_FEWER` | asked | Required | `IF_TN_EMPLOYERS_THREE_FEWER` | substantive | off |
| `TN_APPROPRIATE_REPORTING_MECHANISMS_SUCH` | variable | Optional | `TN_APPROPRIATE_REPORTING_MECHANISMS_SUCH` | cosmetic |  |

### TX  ⟵ HELD (smoking-flag merge)

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `IF_TX_COMPLIES_APPLICABLE_FEDERAL_LAW_RE` | asked | Optional | `IF_TX_COMPLIES_APPLICABLE_FEDERAL_LAW_RE` | substantive | off |
| `IF_TX_EXCEPT_AREAS_SPECIFICALLY_DESIGNAT` | asked | Best Practice | `IF_TX_EXCEPT_AREAS_SPECIFICALLY_DESIGNAT` | substantive | off |
| `IF_TX_DESIGNATED_SMOKING_AREAS` | asked | Best Practice | `IF_TX_DESIGNATED_SMOKING_AREAS` | substantive | off |

### UT

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `IF_UT_NONEXEMPT_RECORD_MEAL_BREAKS` | asked | (unmatched) | `IF_UT_NONEXEMPT_RECORD_MEAL_BREAKS` | substantive | off |

### VA  ⟵ HELD (smoking-flag merge)

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `IF_VA_SHOULD_ALSO_CONSULT_DISABILITY_ACC` | asked | (unmatched) | `IF_VA_SHOULD_ALSO_CONSULT_DISABILITY_ACC` | substantive | off |
| `IF_VA_EMPLOY_COMMISSION_ELIGIBLE` | asked | Required | `IF_VA_EMPLOY_COMMISSION_ELIGIBLE` | substantive | off |
| `IF_VA_WORKFORCE_FMLA_ELIGIBLE` | asked | Required | `IF_VA_WORKFORCE_FMLA_ELIGIBLE` | substantive | off |
| `IF_VA_EXCEPT_AREAS_SPECIFICALLY_DESIGNAT` | asked | Required | `IF_VA_EXCEPT_AREAS_SPECIFICALLY_DESIGNAT` | substantive | off |
| `IF_VA_DESIGNATED_SMOKING_AREAS` | asked | Required | `IF_VA_DESIGNATED_SMOKING_AREAS` | substantive | off |
| `IF_VA_VIRGINIA_LAW_ALSO_PROHIBITS_DRIVER` | asked | Required | `IF_VA_VIRGINIA_LAW_ALSO_PROHIBITS_DRIVER` | substantive | off |

### VT

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `VT_NAMES_ADDRESSES_TELEPHONE_NUMBERS_SPE` | variable | (unmatched) | `VT_NAMES_ADDRESSES_TELEPHONE_NUMBERS_SPE` | substantive | INTAKE VALUE |
| `IF_VT_MORE_FIVE` | derived | (unmatched) | `IF_VT_MORE_FIVE` | substantive | SIZE-GATED (by size) |
| `VT_NAME_CONTACT_DETAILS_APPROPRIATE_REPR` | variable | (unmatched) | `VT_NAME_CONTACT_DETAILS_APPROPRIATE_REPR` | cosmetic |  |
| `VT_NUMBER_DAYS_WEEKS_NOT_LONGER` | variable | (unmatched) | `VT_NUMBER_DAYS_WEEKS_NOT_LONGER` | substantive | INTAKE VALUE |
| `VT_NAME_CONTACT_DETAILS_APPROPRIATE_REPR` | variable | (unmatched) | `VT_NAME_CONTACT_DETAILS_APPROPRIATE_REPR` | cosmetic |  |
| `VT_NUMBER_DAYS_WEEKS_NOT_LONGER` | variable | (unmatched) | `VT_NUMBER_DAYS_WEEKS_NOT_LONGER` | substantive | INTAKE VALUE |
| `VT_NAME_CONTACT_INFORMATION_APPROPRIATE_` | variable | (unmatched) | `VT_NAME_CONTACT_INFORMATION_APPROPRIATE_` | cosmetic |  |
| `VT_NUMBER_DAYS_WEEKS_NOT_LONGER` | variable | (unmatched) | `VT_NUMBER_DAYS_WEEKS_NOT_LONGER` | substantive | INTAKE VALUE |
| `VT_INCREMENT_TIME_NOT_MORE_TWO` | variable | Best Practice | `VT_INCREMENT_TIME_NOT_MORE_TWO` | substantive | INTAKE VALUE |
| `IF_VT_LANGUAGE_EMPLOYERS_PROVIDE_GOODS_S` | asked | Best Practice | `IF_VT_LANGUAGE_EMPLOYERS_PROVIDE_GOODS_S` | substantive | off |
| `VT_PREFERRED_METHOD_CALCULATING_ANNUAL_P` | variable | (unmatched) | `VT_PREFERRED_METHOD_CALCULATING_ANNUAL_P` | substantive | INTAKE VALUE |
| `IF_VT_ELIGIBLE_BEGIN_USING_ACCRUED_PAID` | asked | (unmatched) | `IF_VT_ELIGIBLE_BEGIN_USING_ACCRUED_PAID` | substantive | off |
| `VT_PREFERRED_METHOD_CALCULATING_ANNUAL_P` | variable | (unmatched) | `VT_PREFERRED_METHOD_CALCULATING_ANNUAL_P` | substantive | INTAKE VALUE |
| `VT_SMALLEST_TIME_INCREMENTS_S_PAYROLL` | variable | (unmatched) | `VT_SMALLEST_TIME_INCREMENTS_S_PAYROLL` | substantive | INTAKE VALUE |
| `VT_METHOD_CONTACT_E_G_CALL` | variable | (unmatched) | `VT_METHOD_CONTACT_E_G_CALL` | substantive | INTAKE VALUE |
| `VT_PREFERRED_METHOD_CALCULATING_ANNUAL_P` | variable | (unmatched) | `VT_PREFERRED_METHOD_CALCULATING_ANNUAL_P` | substantive | INTAKE VALUE |
| `VT_PREFERRED_METHOD_CALCULATING_ANNUAL_P` | variable | (unmatched) | `VT_PREFERRED_METHOD_CALCULATING_ANNUAL_P` | substantive | INTAKE VALUE |
| `IF_VT_CHOOSING_REQUIRE_ONE_YEAR_WAITING` | asked | (unmatched) | `IF_VT_CHOOSING_REQUIRE_ONE_YEAR_WAITING` | substantive | off |
| `IF_VT_COMMERCIAL_DRIVER_S_LICENSE_ALSO` | asked | Best Practice | `IF_VT_COMMERCIAL_DRIVER_S_LICENSE_ALSO` | substantive | off |

### WI

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `WI_NUMBER` | variable | Best Practice | `WI_NUMBER` | substantive | INTAKE VALUE |
| `IF_WI_INCLUDE_ONLY_ALLOWS_OTHER_LEAVES` | asked | Best Practice | `IF_WI_INCLUDE_ONLY_ALLOWS_OTHER_LEAVES` | substantive | off |
| `WI_INCREMENT_EQUAL_SHORTEST_INCREMENT_EM` | variable | Required | `WI_INCREMENT_EQUAL_SHORTEST_INCREMENT_EM` | substantive | INTAKE VALUE |
| `WI_INCREMENT_TIME_EQUAL_SHORTEST_NOTICE` | variable | Required | `WI_INCREMENT_TIME_EQUAL_SHORTEST_NOTICE` | substantive | INTAKE VALUE |
| `IF_WI_WHO_SEEK_LEAVE_UNDER_POLICY` | asked | Required | `IF_WI_WHO_SEEK_LEAVE_UNDER_POLICY` | substantive | off |
| `IF_WI_NONEXEMPT_RECORD_MEAL_BREAKS` | asked | Optional | `IF_WI_NONEXEMPT_RECORD_MEAL_BREAKS` | substantive | off |
| `IF_WI_WISCONSIN_LAW_ALSO_MAKES_UNLAWFUL` | asked | Required | `IF_WI_WISCONSIN_LAW_ALSO_MAKES_UNLAWFUL` | substantive | off |

### WV

| proposed | kind | policy | → final name | class | default |
|---|---|---|---|---|---|
| `IF_WV_SEEKING_LEAVE_UNDER_POLICY_REQUIRE` | asked | Best Practice | `IF_WV_SEEKING_LEAVE_UNDER_POLICY_REQUIRE` | substantive | off |
| `IF_WV_NONEXEMPT_RECORD_MEAL_BREAKS` | asked | (unmatched) | `IF_WV_NONEXEMPT_RECORD_MEAL_BREAKS` | substantive | off |
| `IF_WV_NONEXEMPT_RECORD_MEAL_BREAKS` | asked | (unmatched) | `IF_WV_NONEXEMPT_RECORD_MEAL_BREAKS` | substantive | off |