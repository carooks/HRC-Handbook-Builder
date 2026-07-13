export const consultants = [
  { id: 1, name: 'Chad Rooks', initials: 'CR', color: 'bg-brand-500' },
  { id: 2, name: 'Maria Delgado', initials: 'MD', color: 'bg-emerald-600' },
  { id: 3, name: 'James Okafor', initials: 'JO', color: 'bg-amber-600' },
  { id: 4, name: 'Priya Natarajan', initials: 'PN', color: 'bg-rose-600' },
]

export const clients = [
  {
    id: 1, name: 'Summit Ridge Construction', industry: 'Construction', headcount: 142,
    states: ['CA', 'NV', 'AZ'], status: 'Active', consultant: 'Chad Rooks',
    handbookStatus: 'In Review', lastActivity: '2 hours ago', since: 'Mar 2023',
    contact: { name: 'Dana Whitfield', title: 'VP, People Ops', email: 'dwhitfield@summitridge.com', phone: '(916) 555-0134' },
  },
  {
    id: 2, name: 'Bluewater Hospitality Group', industry: 'Hospitality', headcount: 486,
    states: ['CA', 'OR', 'WA'], status: 'Active', consultant: 'Maria Delgado',
    handbookStatus: 'Delivered', lastActivity: 'Yesterday', since: 'Jan 2022',
    contact: { name: 'Marcus Lee', title: 'HR Director', email: 'mlee@bluewaterhg.com', phone: '(503) 555-0187' },
  },
  {
    id: 3, name: 'Verity Health Partners', industry: 'Healthcare', headcount: 89,
    states: ['CA'], status: 'Onboarding', consultant: 'Chad Rooks',
    handbookStatus: 'Intake', lastActivity: '3 days ago', since: 'Jun 2026',
    contact: { name: 'Sofia Ramirez', title: 'COO', email: 'sramirez@verityhp.com', phone: '(415) 555-0122' },
  },
  {
    id: 4, name: 'Cascade Logistics', industry: 'Transportation', headcount: 312,
    states: ['WA', 'OR', 'ID', 'MT'], status: 'Active', consultant: 'James Okafor',
    handbookStatus: 'Drafting', lastActivity: '4 hours ago', since: 'Sep 2024',
    contact: { name: 'Tom Barrett', title: 'HR Manager', email: 'tbarrett@cascadelog.com', phone: '(206) 555-0166' },
  },
  {
    id: 5, name: 'Hearthstone Senior Living', industry: 'Healthcare', headcount: 224,
    states: ['AL', 'GA', 'TN'], status: 'Renewal', consultant: 'Priya Natarajan',
    handbookStatus: 'Delivered', lastActivity: '1 week ago', since: 'Feb 2021',
    contact: { name: 'Angela Price', title: 'Executive Director', email: 'aprice@hearthstonesl.com', phone: '(205) 555-0143' },
  },
  {
    id: 6, name: 'Northstar Financial Advisors', industry: 'Financial Services', headcount: 56,
    states: ['ND', 'MN'], status: 'Active', consultant: 'Maria Delgado',
    handbookStatus: 'In Review', lastActivity: 'Yesterday', since: 'Nov 2023',
    contact: { name: 'Erik Halvorsen', title: 'Managing Partner', email: 'ehalvorsen@northstarfa.com', phone: '(701) 555-0158' },
  },
  {
    id: 7, name: 'Piedmont Manufacturing Co.', industry: 'Manufacturing', headcount: 508,
    states: ['AR', 'TX', 'OK'], status: 'Active', consultant: 'James Okafor',
    handbookStatus: 'Drafting', lastActivity: '6 hours ago', since: 'Jul 2022',
    contact: { name: 'Renee Caldwell', title: 'CHRO', email: 'rcaldwell@piedmontmfg.com', phone: '(501) 555-0171' },
  },
  {
    id: 8, name: 'Golden Gate Bioworks', industry: 'Biotech', headcount: 73,
    states: ['CA'], status: 'Onboarding', consultant: 'Chad Rooks',
    handbookStatus: 'Not Started', lastActivity: '2 days ago', since: 'Jul 2026',
    contact: { name: 'Dr. Lena Choi', title: 'Head of Operations', email: 'lchoi@ggbioworks.com', phone: '(650) 555-0119' },
  },
]

export const handbooks = [
  { id: 1, client: 'Summit Ridge Construction', type: 'California Handbook 2026', version: 'v3.2', status: 'In Review', progress: 85, owner: 'Chad Rooks', due: 'Jul 18, 2026', states: ['CA', 'NV', 'AZ'] },
  { id: 2, client: 'Cascade Logistics', type: 'National Handbook 2026', version: 'v1.0', status: 'Drafting', progress: 45, owner: 'James Okafor', due: 'Jul 24, 2026', states: ['WA', 'OR', 'ID', 'MT'] },
  { id: 3, client: 'Verity Health Partners', type: 'California Handbook 2026', version: 'v1.0', status: 'Intake', progress: 15, owner: 'Chad Rooks', due: 'Aug 3, 2026', states: ['CA'] },
  { id: 4, client: 'Northstar Financial Advisors', type: 'National Handbook 2026', version: 'v2.1', status: 'In Review', progress: 90, owner: 'Maria Delgado', due: 'Jul 15, 2026', states: ['ND', 'MN'] },
  { id: 5, client: 'Piedmont Manufacturing Co.', type: 'National Handbook 2026', version: 'v2.0', status: 'Drafting', progress: 60, owner: 'James Okafor', due: 'Jul 30, 2026', states: ['AR', 'TX', 'OK'] },
  { id: 6, client: 'Bluewater Hospitality Group', type: 'California Handbook 2026', version: 'v4.0', status: 'Delivered', progress: 100, owner: 'Maria Delgado', due: 'Delivered Jun 28', states: ['CA', 'OR', 'WA'] },
]

export const leaveCases = [
  { id: 'LC-2041', employee: 'Jordan Mills', client: 'Bluewater Hospitality Group', type: 'FMLA', reason: 'Own serious health condition', status: 'Open', opened: 'Jun 12, 2026', nextDeadline: 'Recert due Jul 14', deadlineUrgent: true, daysUsed: 24, daysTotal: 84, consultant: 'Maria Delgado' },
  { id: 'LC-2044', employee: 'Aisha Thompson', client: 'Summit Ridge Construction', type: 'PDL', reason: 'Pregnancy disability', status: 'Open', opened: 'May 30, 2026', nextDeadline: 'Transition to CFRA Aug 22', deadlineUrgent: false, daysUsed: 41, daysTotal: 122, consultant: 'Chad Rooks' },
  { id: 'LC-2046', employee: 'Derek Fontaine', client: 'Piedmont Manufacturing Co.', type: 'FMLA', reason: 'Care for family member', status: 'Pending Docs', opened: 'Jun 25, 2026', nextDeadline: 'Certification due Jul 12', deadlineUrgent: true, daysUsed: 8, daysTotal: 84, consultant: 'James Okafor' },
  { id: 'LC-2038', employee: 'Camille Wright', client: 'Hearthstone Senior Living', type: 'ADA', reason: 'Accommodation — modified schedule', status: 'Interactive Process', opened: 'Jun 2, 2026', nextDeadline: 'Follow-up meeting Jul 16', deadlineUrgent: false, daysUsed: null, daysTotal: null, consultant: 'Priya Natarajan' },
  { id: 'LC-2049', employee: 'Sam Okada', client: 'Cascade Logistics', type: 'WA PFML', reason: 'Bonding with new child', status: 'Approved', opened: 'Jul 1, 2026', nextDeadline: 'Leave begins Aug 1', deadlineUrgent: false, daysUsed: 0, daysTotal: 84, consultant: 'James Okafor' },
  { id: 'LC-2035', employee: 'Renata Silva', client: 'Bluewater Hospitality Group', type: 'CFRA', reason: 'Care for parent', status: 'Open', opened: 'May 18, 2026', nextDeadline: 'Return-to-work check Jul 20', deadlineUrgent: false, daysUsed: 52, daysTotal: 84, consultant: 'Maria Delgado' },
  { id: 'LC-2029', employee: 'Kevin Barnes', client: 'Northstar Financial Advisors', type: 'FMLA', reason: 'Own serious health condition', status: 'Closed', opened: 'Mar 9, 2026', nextDeadline: 'Returned Jun 30', deadlineUrgent: false, daysUsed: 78, daysTotal: 84, consultant: 'Maria Delgado' },
]

export const complianceAlerts = [
  { id: 1, severity: 'high', state: 'CA', title: 'SB 616 paid sick leave accrual updates effective Jan 1', detail: 'Affects 4 California clients — handbook sick leave policies need revision.', affected: 4 },
  { id: 2, severity: 'high', state: 'WA', title: 'PFML premium rate change announced for 2027', detail: 'Cascade Logistics payroll deduction notices should be updated in Q4.', affected: 1 },
  { id: 3, severity: 'medium', state: 'MN', title: 'Earned Sick and Safe Time amendments', detail: 'Northstar Financial handbook supplement flagged for review.', affected: 1 },
  { id: 4, severity: 'low', state: 'TX', title: 'No state handbook changes this cycle', detail: 'Piedmont Manufacturing TX supplement confirmed current.', affected: 1 },
]

export const recentActivity = [
  { id: 1, actor: 'Maria Delgado', action: 'sent Northstar handbook v2.1 for client review', time: '35 min ago', type: 'handbook' },
  { id: 2, actor: 'Chad Rooks', action: 'uploaded signed intake checklist for Verity Health', time: '2 hours ago', type: 'document' },
  { id: 3, actor: 'James Okafor', action: 'logged certification request for LC-2046 (Derek Fontaine)', time: '4 hours ago', type: 'leave' },
  { id: 4, actor: 'Priya Natarajan', action: 'scheduled interactive process meeting for Camille Wright', time: 'Yesterday', type: 'leave' },
  { id: 5, actor: 'Chad Rooks', action: 'compiled AL state supplement for Hearthstone renewal', time: 'Yesterday', type: 'handbook' },
  { id: 6, actor: 'Maria Delgado', action: 'closed leave case LC-2029 (Kevin Barnes) — returned to work', time: '2 days ago', type: 'leave' },
]

export const clientDocuments = [
  { id: 1, name: 'HRC Handbook — Client Checklist (CA).docx', kind: 'Checklist', updated: 'Jul 9, 2026', size: '182 KB' },
  { id: 2, name: 'California Handbook Template (rev. 11.25).docx', kind: 'Template', updated: 'Jul 9, 2026', size: '662 KB' },
  { id: 3, name: 'Handbook Update Table (2026).docx', kind: 'Reference', updated: 'Jul 9, 2026', size: '47 KB' },
  { id: 4, name: 'Signed Engagement Letter.pdf', kind: 'Contract', updated: 'Jun 14, 2026', size: '318 KB' },
]
