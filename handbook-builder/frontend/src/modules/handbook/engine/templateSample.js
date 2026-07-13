// Base handbook template with Mustache placeholders and section anchors.
// PORT SLOT: replace with project/src/lib/handbook/template.sample.md content.
export const baseTemplate = `# {{company_name}} Employee Handbook

Welcome to {{company_name}}. This handbook applies to employees in: {{states_list}}.

<!-- section:welcome -->
## Welcome

We are pleased to have you as part of the {{company_name}} team. This handbook summarizes our policies, practices, and expectations.

{{#is_at_will}}
<!-- section:at-will -->
## At-Will Employment

Employment with {{company_name}} is at-will. Either you or the company may end the employment relationship at any time, with or without cause or notice, except where prohibited by law.
{{/is_at_will}}

<!-- section:eeo -->
## Equal Employment Opportunity

{{company_name}} is an equal opportunity employer and prohibits discrimination and harassment on the basis of any legally protected characteristic.

<!-- section:conduct -->
## Standards of Conduct

Employees are expected to act professionally and in the best interests of {{company_name}}, our clients, and coworkers.

<!-- section:pay -->
## Pay Practices

Employees are paid on the company's regular payroll schedule. Non-exempt employees are paid overtime as required by federal and state law.

<!-- section:pto -->
## Paid Time Off

{{company_name}} provides paid time off per the schedule communicated at hire and reviewed annually.

<!-- section:sick-leave -->
## Sick Leave

Employees may use available sick leave for their own illness or to care for a covered family member, consistent with applicable law.

<!-- section:safety -->
## Workplace Safety

{{company_name}} is committed to a safe workplace and complies with applicable occupational safety and health requirements.

<!-- slot:optional-policies -->

<!-- section:acknowledgment -->
## Acknowledgment

I acknowledge that I have received and read the {{company_name}} Employee Handbook.
`
