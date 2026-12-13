(function () {
'use strict';
const { h, shuffle } = U;
const G = window.GAMES;
const pct = s => s + '%';

/* ---------- statement layout ---------- */
const R = (k, l, o) => Object.assign({ k, l }, o || {});
const SUB = t => ({ sub: t });
const sum = (...ks) => v => ks.reduce((s, k) => s + v(k), 0);
const CFO_LINES = ['c_ni', 'c_da', 'c_nonc', 'c_gain', 'c_dtax', 'c_ar', 'c_inv', 'c_oth', 'c_ap', 'c_dr', 'c_othl'];

const STM = [
  { id: 'is', name: 'Income statement', color: '#1d4ed8', secs: [
    { rows: [R('rev', 'Revenue'), R('opex', 'Expenses', { s: 'operating costs, D&A, write-downs, losses' }), R('int', 'Interest expense'),
      R('pti', 'Pre-tax income', { b: 1, calc: v => v('rev') - v('opex') - v('int') }), R('tax', 'Income tax expense'),
      R('ni', 'Net income', { b: 1, hl: 'ni', calc: v => v('pti') - v('tax') })] }
  ] },
  { id: 'cf', name: 'Cash flow statement', color: '#c2410c', secs: [
    { h: 'Operating activities', rows: [R('c_ni', 'Net income', { b: 1, hl: 'ni', calc: v => v('ni') }),
      SUB('Adjustments to net income'),
      R('c_da', 'Depreciation and amortization'), R('c_nonc', 'Other non-cash charges', { s: 'write-downs, impairments, stock comp, bad debt' }),
      R('c_gain', '(Gain) / loss on asset sales'), R('c_dtax', 'Deferred income taxes'),
      SUB('Changes in working capital'),
      R('c_ar', 'Accounts receivable'), R('c_inv', 'Inventory'), R('c_oth', 'Other assets', { s: 'prepaids' }),
      R('c_ap', 'Accounts payable'), R('c_dr', 'Deferred revenue'), R('c_othl', 'Other liabilities', { s: 'accruals' }),
      R('cfo', 'Cash from operations', { b: 1, calc: sum(...CFO_LINES) })] },
    { h: 'Investing activities', rows: [R('c_capex', 'Capital expenditures'), R('c_acq', 'Acquisitions'), R('c_sale', 'Proceeds from asset sales'),
      R('cfi', 'Cash from investing', { b: 1, calc: sum('c_capex', 'c_acq', 'c_sale') })] },
    { h: 'Financing activities', rows: [R('c_debt', 'Debt issued / (repaid)'), R('c_stock', 'Stock issued / (repurchased)'), R('c_div', 'Dividends paid'),
      R('cff', 'Cash from financing', { b: 1, calc: sum('c_debt', 'c_stock', 'c_div') })] },
    { rows: [R('net', 'Net change in cash', { b: 1, hl: 'net', calc: sum('cfo', 'cfi', 'cff') })] }
  ] },
  { id: 'bs', name: 'Balance sheet', color: '#15803d', secs: [
    { h: 'Assets', tone: 'asset', rows: [R('cash', 'Cash'), R('ar', 'Accounts receivable'), R('inv', 'Inventory'), R('ppe', 'PP&E (net)'),
      R('oth', 'Other assets', { s: 'prepaids, goodwill, deferred tax assets' }),
      R('ta', 'Total assets', { b: 1, hl: 'asset', calc: sum('cash', 'ar', 'inv', 'ppe', 'oth') })] },
    { h: 'Liabilities', tone: 'liab', rows: [R('ap', 'Accounts payable'), R('defrev', 'Deferred revenue'), R('debt', 'Debt'),
      R('othl', 'Other liabilities', { s: 'accruals, deferred tax liabilities' }),
      R('tl', 'Total liabilities', { b: 1, hl: 'liab', calc: sum('ap', 'defrev', 'debt', 'othl') })] },
    { h: 'Equity', tone: 'eqt', rows: [R('eq', "Total shareholders' equity", { b: 1, hl: 'eqt' })] },
    { rows: [R('tle', 'Total liabilities and equity', { b: 1, calc: sum('tl', 'eq') })] }
  ] }
];
const ROWLIST = STM.flatMap(s => s.secs.flatMap(x => x.rows)).filter(r => r.k);
const ALL = ROWLIST.map(r => r.k);
const CF_LINES = [].concat(CFO_LINES, ['c_capex', 'c_acq', 'c_sale', 'c_debt', 'c_stock', 'c_div']);

const SECS = [
  { n: 'Warm ups', b: 'Core flows. Get the rhythm of how a transaction moves through all three statements.' },
  { n: 'Working capital', b: 'Receivables, inventory, payables, prepaids and deferred revenue.' },
  { n: 'Non cash items', b: 'Depreciation, write-downs, impairments and stock compensation. Cash and net income tell different stories.' },
  { n: 'Debt and equity', b: 'Interest, borrowing, repayments, buybacks, dividends and conversions.' },
  { n: 'Asset sales and deals', b: 'Gains on sale and acquisitions with goodwill.' },
  { n: 'Deferred taxes', b: 'The trickiest ones. Book taxes and cash taxes are not the same.' }
];

/* d holds the changes. Income statement and balance sheet lines: positive means the line gets bigger.
   Cash flow lines: positive means cash comes in, negative means cash goes out. Totals are computed. */
const SC = [
  { id: 'ppe', sec: 0, lvl: 'Core', title: 'Buy equipment with cash', text: 'The company buys $100 of equipment with cash.', assume: 'Ignore depreciation for now.',
    hint: 'Cash goes out, but is anything expensed yet?',
    d: { c_capex: -100, cash: -100, ppe: 100 }, je: [['Dr', 'PP&E', 100], ['Cr', 'Cash', 100]],
    steps: [{ t: 'Cash falls 100 and PP&E rises 100. One asset is swapped for another, so total assets do not change.', rows: ['cash', 'ppe', 'ta'] }, { t: 'Buying equipment is capital spending, an investing outflow. Capital expenditures is −100.', rows: ['c_capex', 'cfi', 'net'] }, { t: 'Nothing hits the income statement yet. The cost reaches it later through depreciation.', rows: [] }],
    key: 'Capex is an investing outflow and an asset swap on the balance sheet.' },
  { id: 'credit', sec: 0, lvl: 'Core', title: 'Sale on credit', text: 'The company makes a $50 sale on credit. Ignore cost of goods sold.', assume: 'Tax rate 40%. Taxes are paid in cash right away.',
    hint: 'Revenue is recognized, but has any cash been collected?',
    d: { rev: 50, tax: 20, c_ar: -50, cash: -20, ar: 50, eq: 30 }, je: [['Dr', 'Accounts receivable', 50], ['Cr', 'Revenue', 50], ['Dr', 'Income tax expense', 20], ['Cr', 'Cash', 20]],
    steps: [{ t: 'Revenue rises 50. At a 40% tax rate, tax rises 20, so net income rises 30.', rows: ['rev', 'pti', 'tax', 'ni'] }, { t: 'No cash came in from the customer, so accounts receivable rises 50.', rows: ['ar'] }, { t: 'On the cash flow statement, start with net income of 30 and subtract the 50 increase in receivables. Cash from operations is −20, which matches the tax paid.', rows: ['c_ni', 'c_ar', 'cfo', 'net', 'cash'] }, { t: 'Assets rise 30 (receivables +50, cash −20) and equity rises 30 through net income. It balances.', rows: ['ta', 'eq', 'tle'] }],
    key: 'Revenue can rise while cash falls. Receivables are the bridge.' },
  { id: 'collect', sec: 0, lvl: 'Core', title: 'Customer pays what it owed', text: 'A customer pays $80 it owed from an earlier credit sale.', assume: 'No new sales.',
    hint: 'Was the revenue already counted?',
    d: { c_ar: 80, cash: 80, ar: -80 }, je: [['Dr', 'Cash', 80], ['Cr', 'Accounts receivable', 80]],
    steps: [{ t: 'The revenue was already recorded earlier, so the income statement does not move.', rows: [] }, { t: 'Cash rises 80 and receivables fall 80. Another asset swap.', rows: ['cash', 'ar'] }, { t: 'A decrease in receivables is a source of cash in operations, so the receivables line is +80.', rows: ['c_ar', 'cfo', 'net'] }],
    key: 'Collecting receivables moves cash up without touching net income.' },

  { id: 'invcredit', sec: 1, lvl: 'Core', title: 'Buy inventory on credit', text: 'The company buys $40 of inventory from a supplier and will pay later.', assume: '',
    hint: 'No cash moved today. What are the two balance sheet lines?',
    d: { c_inv: -40, c_ap: 40, inv: 40, ap: 40 }, je: [['Dr', 'Inventory', 40], ['Cr', 'Accounts payable', 40]],
    steps: [{ t: 'Inventory rises 40 and accounts payable rises 40. The balance sheet balances by itself.', rows: ['inv', 'ap'] }, { t: 'On the cash flow statement, the inventory increase is −40 and the payables increase is +40. They cancel, so operating cash flow is unchanged.', rows: ['c_inv', 'c_ap', 'cfo'] }, { t: 'No expense yet. Inventory becomes cost of goods sold only when it is sold.', rows: [] }],
    key: 'Working capital changes net out when both sides move together.' },
  { id: 'payap', sec: 1, lvl: 'Core', title: 'Pay suppliers', text: 'The company pays $25 it owed to suppliers.', assume: '',
    hint: 'The expense was recognized earlier.',
    d: { c_ap: -25, cash: -25, ap: -25 }, je: [['Dr', 'Accounts payable', 25], ['Cr', 'Cash', 25]],
    steps: [{ t: 'Cash falls 25 and accounts payable falls 25.', rows: ['cash', 'ap'] }, { t: 'A decrease in payables is a use of cash in operations, so the payables line is −25.', rows: ['c_ap', 'cfo', 'net'] }, { t: 'The income statement is unchanged. The cost was recorded when the bill arrived.', rows: [] }],
    key: 'Paying a bill uses cash but is not a new expense.' },
  { id: 'prepaid', sec: 1, lvl: 'Hard', title: 'Prepay a year of rent', text: 'The company pays $24 in cash for the next 12 months of rent.', assume: '',
    hint: 'Is the full 24 expensed today?',
    d: { c_oth: -24, cash: -24, oth: 24 }, je: [['Dr', 'Prepaid rent', 24], ['Cr', 'Cash', 24]],
    steps: [{ t: 'The rent has not been used yet, so it is an asset. Prepaid rent (other assets) rises 24 and cash falls 24.', rows: ['cash', 'oth'] }, { t: 'This is still an operating cash flow. The increase in other assets is −24 in working capital.', rows: ['c_oth', 'cfo', 'net'] }, { t: 'No expense today. Each month, 2 will move from prepaid to rent expense.', rows: [] }],
    key: 'Prepaids are operating cash outflows that have not reached the income statement yet.' },
  { id: 'defrevin', sec: 1, lvl: 'Hard', title: 'Customer pays up front', text: 'A customer pays $120 in cash up front for a 12 month subscription. Nothing has been delivered yet.', assume: 'Revenue is recognized evenly over the 12 months.',
    hint: 'Do you owe the customer service or money?',
    d: { c_dr: 120, cash: 120, defrev: 120 }, je: [['Dr', 'Cash', 120], ['Cr', 'Deferred revenue', 120]],
    steps: [{ t: 'Cash rises 120. Because the service is not delivered, the company owes it, so deferred revenue (a liability) rises 120.', rows: ['cash', 'defrev'] }, { t: 'No revenue yet, so no net income change.', rows: [] }, { t: 'The increase in deferred revenue is a source of cash in operations, +120.', rows: ['c_dr', 'cfo', 'net'] }],
    key: 'Deferred revenue is a liability. Cash arrives before revenue.' },
  { id: 'defrevrec', sec: 1, lvl: 'Hard', title: 'Deferred revenue gets earned', text: 'One month later, $10 of that deferred revenue is earned.', assume: 'Tax rate 40%. Taxes are paid in cash.',
    hint: 'Revenue goes up, but did any new cash arrive?',
    d: { rev: 10, tax: 4, c_dr: -10, defrev: -10, cash: -4, eq: 6 }, je: [['Dr', 'Deferred revenue', 10], ['Cr', 'Revenue', 10], ['Dr', 'Income tax expense', 4], ['Cr', 'Cash', 4]],
    steps: [{ t: 'Revenue rises 10, tax rises 4, net income rises 6.', rows: ['rev', 'pti', 'tax', 'ni'] }, { t: 'The liability shrinks by 10 because the company delivered the service.', rows: ['defrev'] }, { t: 'Operating cash flow is net income 6 plus the deferred revenue change of −10, which is −4. That is the tax paid.', rows: ['c_ni', 'c_dr', 'cfo', 'net', 'cash'] }, { t: 'Assets fall 4, liabilities fall 10 and equity rises 6. It balances.', rows: ['ta', 'tl', 'eq'] }],
    key: 'Recognizing deferred revenue raises net income but is not new cash.' },

  { id: 'dep', sec: 2, lvl: 'Hard', title: 'Depreciation goes up', text: 'Depreciation expense increases by $10.', assume: 'Tax rate 40%. Taxes are paid in cash.',
    hint: 'Depreciation is non cash, but taxes are real.',
    d: { opex: 10, tax: -4, c_da: 10, ppe: -10, cash: 4, eq: -6 }, je: [['Dr', 'Depreciation expense', 10], ['Cr', 'PP&E (accumulated depreciation)', 10], ['Dr', 'Cash', 4], ['Cr', 'Income tax expense', 4]],
    steps: [{ t: 'Expenses rise 10, so pre-tax income falls 10. Taxes fall 4 and net income falls 6.', rows: ['opex', 'pti', 'tax', 'ni'] }, { t: 'PP&E falls 10 because accumulated depreciation grows.', rows: ['ppe'] }, { t: 'Cash flow starts with net income of −6 and adds back the 10 of non cash depreciation, giving +4.', rows: ['c_ni', 'c_da', 'cfo', 'net'] }, { t: 'That 4 is the tax saving, so cash rises 4. Assets fall 6 and equity falls 6.', rows: ['cash', 'ta', 'eq'] }],
    key: 'More depreciation lowers net income but raises cash through lower taxes.' },
  { id: 'invwd', sec: 2, lvl: 'Hard', title: 'Inventory write-down', text: 'The company writes down inventory by $20.', assume: 'Tax rate 40%. Assume the write-down is deductible right away and taxes are paid in cash.',
    hint: 'Another non cash expense with a tax effect.',
    d: { opex: 20, tax: -8, c_nonc: 20, inv: -20, cash: 8, eq: -12 }, je: [['Dr', 'Write-down expense', 20], ['Cr', 'Inventory', 20], ['Dr', 'Cash', 8], ['Cr', 'Income tax expense', 8]],
    steps: [{ t: 'Expenses rise 20, taxes fall 8, net income falls 12.', rows: ['opex', 'pti', 'tax', 'ni'] }, { t: 'Inventory falls 20.', rows: ['inv'] }, { t: 'The write-down is a non cash charge, so it is added back: −12 + 20 = +8.', rows: ['c_ni', 'c_nonc', 'cfo', 'net'] }, { t: 'Cash rises 8 from the tax saving. Assets fall 12 and equity falls 12.', rows: ['cash', 'ta', 'eq'] }],
    key: 'Write-downs are non cash. Only the tax effect touches cash.' },
  { id: 'baddebt', sec: 2, lvl: 'Hard', title: 'Bad debt expense', text: 'The company records $10 of bad debt expense for receivables it does not expect to collect.', assume: 'Tax rate 40%. Assume it is deductible and taxes are paid in cash.',
    hint: 'Receivables fall, but no one paid anything.',
    d: { opex: 10, tax: -4, c_nonc: 10, ar: -10, cash: 4, eq: -6 }, je: [['Dr', 'Bad debt expense', 10], ['Cr', 'Accounts receivable (allowance)', 10], ['Dr', 'Cash', 4], ['Cr', 'Income tax expense', 4]],
    steps: [{ t: 'Expenses rise 10, taxes fall 4, net income falls 6.', rows: ['opex', 'pti', 'tax', 'ni'] }, { t: 'Net receivables fall 10 because part of what customers owe is no longer expected.', rows: ['ar'] }, { t: 'Bad debt is expensed without paying cash, so it is added back as a non cash charge: −6 + 10 = +4.', rows: ['c_ni', 'c_nonc', 'cfo', 'net', 'cash'] }, { t: 'Assets fall 6 and equity falls 6.', rows: ['ta', 'eq'] }],
    key: 'Bad debt is non cash. Add it back in the cash flow statement.' },
  { id: 'impair', sec: 2, lvl: 'Hard', title: 'Goodwill impairment', text: 'The company records a $30 goodwill impairment.', assume: 'Impairment is not tax deductible, so there is no tax effect.',
    hint: 'No tax effect means cash does not move at all.',
    d: { opex: 30, c_nonc: 30, oth: -30, eq: -30 }, je: [['Dr', 'Impairment expense', 30], ['Cr', 'Goodwill', 30]],
    steps: [{ t: 'Expenses rise 30. With no tax effect, pre-tax income and net income both fall 30.', rows: ['opex', 'pti', 'ni'] }, { t: 'Goodwill (other assets) falls 30 and equity falls 30.', rows: ['oth', 'eq'] }, { t: 'Non cash, so the cash flow statement starts at −30 and adds back 30 as a non cash charge, ending at zero. Cash does not change.', rows: ['c_ni', 'c_nonc', 'cfo', 'net'] }],
    key: 'Impairments hit net income hard but never touch cash.' },
  { id: 'sbc', sec: 2, lvl: 'Tricky', title: 'Stock based compensation', text: 'The company records $20 of stock based compensation expense.', assume: 'No tax effect. Shares are granted instead of cash being paid.',
    hint: 'Think about what the other side of the entry is. Does total equity change?',
    d: { opex: 20, c_nonc: 20 }, je: [['Dr', 'Stock compensation expense', 20], ['Cr', 'Additional paid in capital (equity)', 20]],
    steps: [{ t: 'Expenses rise 20, so net income falls 20.', rows: ['opex', 'pti', 'ni'] }, { t: 'Retained earnings falls 20, but additional paid in capital rises 20. Both are inside equity, so total equity does not change.', rows: ['eq'] }, { t: 'Non cash. The cash flow statement starts at −20 and adds back 20 of stock compensation, ending at zero.', rows: ['c_ni', 'c_nonc', 'cfo', 'net'] }, { t: 'No asset or liability changes, so the balance sheet needs no moves.', rows: [] }],
    key: 'Stock compensation lowers net income but leaves total equity and cash unchanged.' },

  { id: 'interest', sec: 3, lvl: 'Core', title: 'Pay interest', text: 'The company pays $10 of interest in cash on its debt.', assume: 'Tax rate 40%. Taxes are paid in cash.',
    hint: 'Interest is tax deductible. Net cash out is less than 10.',
    d: { int: 10, tax: -4, cash: -6, eq: -6 }, je: [['Dr', 'Interest expense', 10], ['Cr', 'Cash', 10], ['Dr', 'Cash', 4], ['Cr', 'Income tax expense', 4]],
    steps: [{ t: 'Interest expense rises 10, pre-tax income falls 10, taxes fall 4, net income falls 6.', rows: ['int', 'pti', 'tax', 'ni'] }, { t: 'Interest is already inside net income, so the cash flow statement starts at −6. Nothing else to adjust.', rows: ['c_ni', 'cfo', 'net', 'cash'] }, { t: 'Assets fall 6 and equity falls 6. Debt itself does not change.', rows: ['ta', 'eq'] }],
    key: 'Interest is an operating item, and the tax shield softens the cash hit.' },
  { id: 'issuedebt', sec: 3, lvl: 'Core', title: 'Borrow money', text: 'The company issues $200 of new debt for cash.', assume: '',
    hint: 'No income statement effect yet.',
    d: { c_debt: 200, cash: 200, debt: 200 }, je: [['Dr', 'Cash', 200], ['Cr', 'Debt', 200]],
    steps: [{ t: 'Cash rises 200 and debt rises 200.', rows: ['cash', 'debt'] }, { t: 'Borrowing is a financing activity, so debt issued is +200.', rows: ['c_debt', 'cff', 'net'] }, { t: 'No expense yet. Interest shows up in later periods.', rows: [] }],
    key: 'Issuing debt is a financing inflow with no immediate income statement effect.' },
  { id: 'repay', sec: 3, lvl: 'Core', title: 'Repay debt', text: 'The company repays $40 of debt principal.', assume: '',
    hint: 'Repaying principal is not an expense.',
    d: { c_debt: -40, cash: -40, debt: -40 }, je: [['Dr', 'Debt', 40], ['Cr', 'Cash', 40]],
    steps: [{ t: 'Cash falls 40 and debt falls 40.', rows: ['cash', 'debt'] }, { t: 'Principal repayment is financing, so debt repaid is −40.', rows: ['c_debt', 'cff', 'net'] }, { t: 'Only interest is expensed. Principal never touches the income statement.', rows: [] }],
    key: 'Principal repayments are financing outflows, not expenses.' },
  { id: 'buyback', sec: 3, lvl: 'Core', title: 'Buy back stock', text: 'The company repurchases $50 of its own stock.', assume: '',
    hint: 'Buybacks reduce equity, not income.',
    d: { c_stock: -50, cash: -50, eq: -50 }, je: [['Dr', 'Treasury stock (equity)', 50], ['Cr', 'Cash', 50]],
    steps: [{ t: 'Cash falls 50 and equity falls 50 through treasury stock.', rows: ['cash', 'eq'] }, { t: 'Buybacks are financing outflows, so stock repurchased is −50.', rows: ['c_stock', 'cff', 'net'] }, { t: 'No income statement effect. Buybacks are not an expense.', rows: [] }],
    key: 'Buybacks and dividends return cash to owners and skip the income statement.' },
  { id: 'dividend', sec: 3, lvl: 'Core', title: 'Pay a dividend', text: 'The company pays $30 of dividends.', assume: '',
    hint: 'Same shape as a buyback.',
    d: { c_div: -30, cash: -30, eq: -30 }, je: [['Dr', 'Retained earnings', 30], ['Cr', 'Cash', 30]],
    steps: [{ t: 'Cash falls 30 and retained earnings falls 30.', rows: ['cash', 'eq'] }, { t: 'Dividends are financing outflows, so dividends paid is −30.', rows: ['c_div', 'cff', 'net'] }, { t: 'Net income does not change. Dividends are a distribution, not an expense.', rows: ['ni'] }],
    key: 'Dividends reduce equity directly and never reach net income.' },
  { id: 'issuestock', sec: 3, lvl: 'Core', title: 'Issue new stock', text: 'The company issues $150 of new stock for cash.', assume: '',
    hint: 'Mirror image of a buyback.',
    d: { c_stock: 150, cash: 150, eq: 150 }, je: [['Dr', 'Cash', 150], ['Cr', 'Common stock and APIC', 150]],
    steps: [{ t: 'Cash rises 150 and equity rises 150.', rows: ['cash', 'eq'] }, { t: 'Issuing stock is a financing inflow.', rows: ['c_stock', 'cff', 'net'] }, { t: 'No income statement effect.', rows: [] }],
    key: 'Stock issuance raises cash and equity together.' },
  { id: 'convert', sec: 3, lvl: 'Hard', title: 'Convertible debt converts', text: '$100 of convertible debt converts into common stock.', assume: '',
    hint: 'Look for any cash. Is there any?',
    d: { debt: -100, eq: 100 }, je: [['Dr', 'Debt', 100], ['Cr', 'Common stock and APIC', 100]],
    steps: [{ t: 'Debt falls 100 and equity rises 100. A liability turns into equity.', rows: ['debt', 'eq'] }, { t: 'No cash moves and conversion is not an expense, so the cash flow statement and income statement are untouched.', rows: [] }, { t: 'Assets do not change. Liabilities and equity swap by the same amount.', rows: ['tl', 'tle'] }],
    key: 'A conversion moves value between liabilities and equity with no cash.' },

  { id: 'sellppe', sec: 4, lvl: 'Hard', title: 'Sell equipment at a gain', text: 'The company sells equipment with a book value of $60 for $80 in cash.', assume: 'Tax rate 40% on the gain. Taxes are paid in cash. A gain shows up as lower expenses.',
    hint: 'Proceeds go to investing. The gain is taken out of operating cash flow.',
    d: { opex: -20, tax: 8, c_gain: -20, c_sale: 80, ppe: -60, cash: 72, eq: 12 }, je: [['Dr', 'Cash', 80], ['Cr', 'PP&E', 60], ['Cr', 'Gain on sale', 20], ['Dr', 'Income tax expense', 8], ['Cr', 'Cash', 8]],
    steps: [{ t: 'The gain is 80 − 60 = 20. Expenses fall 20, pre-tax income rises 20, tax rises 8, net income rises 12.', rows: ['opex', 'pti', 'tax', 'ni'] }, { t: 'PP&E falls by its book value of 60.', rows: ['ppe'] }, { t: 'All 80 of proceeds go in investing as proceeds from asset sales.', rows: ['c_sale', 'cfi'] }, { t: 'In operations, remove the gain so it is not counted twice: 12 − 20 = −8. That is the tax paid. Cash rises 72 in total.', rows: ['c_ni', 'c_gain', 'cfo', 'net', 'cash'] }, { t: 'Assets rise 12 (cash +72, PP&E −60) and equity rises 12.', rows: ['ta', 'eq'] }],
    key: 'Subtract gains in operations, and put the full proceeds in investing.' },
  { id: 'acq', sec: 4, lvl: 'Hard', title: 'Acquisition with goodwill', text: 'The company buys another business for $300 in cash. The target has identifiable net assets worth $200, all of it PP&E at fair value.', assume: 'The target has no debt.',
    hint: 'Purchase price minus fair value of net assets is goodwill.',
    d: { c_acq: -300, cash: -300, ppe: 200, oth: 100 }, je: [['Dr', 'PP&E', 200], ['Dr', 'Goodwill', 100], ['Cr', 'Cash', 300]],
    steps: [{ t: 'Goodwill is 300 − 200 = 100. It sits in other assets.', rows: ['oth'] }, { t: 'PP&E rises 200 and cash falls 300.', rows: ['ppe', 'cash'] }, { t: 'Acquisitions are investing outflows, so acquisitions is −300.', rows: ['c_acq', 'cfi', 'net'] }, { t: 'Total assets are net unchanged (+200 +100 −300). No income statement effect.', rows: ['ta'] }],
    key: 'Goodwill is the premium paid above the fair value of net identifiable assets.' },

  { id: 'dtl', sec: 5, lvl: 'Tricky', title: 'Faster tax depreciation', text: 'Book depreciation rises by $10, but tax depreciation rises by $25.', assume: 'Tax rate 40%. Taxes are paid in cash. The difference is a timing difference.',
    hint: 'Book tax expense and cash taxes differ. The gap is a deferred tax liability.',
    d: { opex: 10, tax: -4, c_da: 10, c_dtax: 6, ppe: -10, cash: 10, othl: 6, eq: -6 }, je: [['Dr', 'Depreciation expense', 10], ['Cr', 'PP&E', 10], ['Dr', 'Cash', 10], ['Cr', 'Income tax expense', 4], ['Cr', 'Deferred tax liability', 6]],
    steps: [{ t: 'On the books, expenses rise 10, taxes fall 4 (40% of 10), and net income falls 6.', rows: ['opex', 'pti', 'tax', 'ni'] }, { t: 'For tax returns, deductions rise 25, so cash taxes fall 10 (40% of 25). Cash rises 10.', rows: ['cash'] }, { t: 'The gap is 6. The company paid less tax now than it booked, so it owes the difference later. Deferred tax liability (other liabilities) rises 6.', rows: ['othl'] }, { t: 'Cash flow: net income −6, plus 10 depreciation, plus 6 deferred taxes, equals +10.', rows: ['c_ni', 'c_da', 'c_dtax', 'cfo', 'net'] }, { t: 'PP&E falls 10. Check: assets net zero (PP&E −10, cash +10), liabilities rise 6 and equity falls 6.', rows: ['ppe', 'ta', 'tl', 'eq'] }],
    key: 'Faster tax depreciation creates a deferred tax liability and extra cash today.' },
  { id: 'dta', sec: 5, lvl: 'Tricky', title: 'Warranty accrual', text: 'The company accrues a $50 warranty expense. The tax authority only allows the deduction when the cash is actually paid.', assume: 'Tax rate 40%.',
    hint: 'Book expense happens now. Cash taxes do not change now.',
    d: { opex: 50, tax: -20, c_dtax: -20, c_othl: 50, oth: 20, othl: 50, eq: -30 }, je: [['Dr', 'Warranty expense', 50], ['Cr', 'Accrued warranty (liability)', 50], ['Dr', 'Deferred tax asset', 20], ['Cr', 'Income tax expense', 20]],
    steps: [{ t: 'Expenses rise 50, pre-tax income falls 50, book taxes fall 20, net income falls 30.', rows: ['opex', 'pti', 'tax', 'ni'] }, { t: 'The company owes 50 for warranties. Accrued liabilities (other liabilities) rise 50.', rows: ['othl'] }, { t: 'Cash taxes do not fall yet. The 20 of lower book tax becomes a deferred tax asset (other assets).', rows: ['oth'] }, { t: 'Cash flow: net income −30, plus 50 accrual, plus deferred taxes of −20 (the asset), equals zero. No cash moved.', rows: ['c_ni', 'c_othl', 'c_dtax', 'cfo', 'net'] }, { t: 'Assets rise 20. Liabilities rise 50. Equity falls 30. It balances.', rows: ['ta', 'tl', 'eq'] }],
    key: 'Expenses that are deductible later create deferred tax assets.' }
];

function full(s) {
  const d = {}; ALL.forEach(k => { d[k] = 0; });
  Object.assign(d, s.d);
  const v = k => d[k];
  ['pti', 'ni', 'c_ni', 'cfo', 'cfi', 'cff', 'net', 'ta', 'tl', 'tle'].forEach(k => {
    const row = ROWLIST.find(r => r.k === k); d[k] = row.calc(v);
  });
  return d;
}
window.LAB = { SC, full, ALL, ROWLIST };

const n2 = n => Math.abs(n).toLocaleString(undefined, { maximumFractionDigits: 2 });
const sgn = v => v > 0 ? '+' + n2(v) : v < 0 ? '−' + n2(v) : '0';
function parse(str) {
  let s = String(str == null ? '' : str).trim(); if (s === '') return 0;
  let neg = false; if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
  s = s.replace(/[−–—]/g, '-').replace(/[$,\s+]/g, '');
  if (s === '' || s === '-') return NaN;
  const n = Number(s); if (isNaN(n)) return NaN;
  return neg ? -Math.abs(n) : n;
}

/* progress storage */
const LK = 'analystPrep.lab.v1';
let lab = { s: {} };
try { const x = JSON.parse(localStorage.getItem(LK)); if (x && x.s) lab = x; } catch (e) {}
const saveLab = () => { try { localStorage.setItem(LK, JSON.stringify(lab)); } catch (e) {} };

/* ---------- statement rendering ---------- */
// mode 'input': ctx = {inp, rowEls, onChange}. mode 'view': ctx = {d, refs}
function statementEl(st, mode, ctx) {
  const card = h('div', { class: 'fs a-' + st.id }, h('div', { class: 'fs-h', style: 'background:' + st.color }, st.name));
  st.secs.forEach(sec => {
    const items = [];
    let pendingSub = null;
    if (mode === 'input' && sec.h) items.push(h('div', { class: 'fs-sec ' + (sec.tone || '') }, sec.h));
    sec.rows.forEach(r => {
      if (r.sub) { if (mode === 'input') items.push(h('div', { class: 'fs-sub' }, r.sub)); else pendingSub = r.sub; return; }
      if (mode === 'view') {
        const val = ctx.d[r.k];
        if (!(val !== 0 || ctx.refs.includes(r.k))) return;
        if (pendingSub) { items.push(h('div', { class: 'fs-sub' }, pendingSub)); pendingSub = null; }
        items.push(h('div', { class: 'fr view' + (r.b ? ' b' : '') + (r.hl ? ' hl-' + r.hl : ''), 'data-k': r.k },
          h('span', { class: 'fl' }, r.l), h('span', { class: 'ch ' + (val > 0 ? 'up' : val < 0 ? 'dn' : 'nc') }, val === 0 ? 'no change' : sgn(val))));
        return;
      }
      const input = h('input', { class: 'num-in', type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder: '', 'aria-label': r.l });
      input.addEventListener('input', ctx.onChange);
      input.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); const list = ALL.map(k => ctx.inp[k]); const i = list.indexOf(input); if (list[i + 1]) list[i + 1].focus(); }
      });
      ctx.inp[r.k] = input;
      const sig = r.calc ? h('button', { class: 'sig', tabindex: '-1', title: 'Fill this in from the lines above', 'aria-label': 'Sum ' + r.l, onclick: () => {
        const x = r.calc(k => { const p = parse(ctx.inp[k].value); return isNaN(p) ? 0 : p; });
        input.value = x === 0 ? '' : String(Math.round(x * 100) / 100); ctx.onChange();
      } }, 'Σ') : null;
      const row = h('div', { class: 'fr' + (r.b ? ' b' : '') + (r.hl ? ' hl-' + r.hl : '') },
        h('span', { class: 'fl' }, r.l, r.s ? h('small', {}, r.s) : null), h('span', { class: 'fv' }, input, sig));
      ctx.rowEls[r.k] = row; items.push(row);
    });
    if (items.length) card.append(...items);
  });
  return card;
}

function explainEl(sc) {
  const d = full(sc), steps = sc.steps, refs = steps.flatMap(s => s.rows); let st = 0;
  const stepText = h('div', { class: 'stepText' }), dots = h('div', { class: 'dots' });
  const back = h('button', { class: 'btn ghost small', onclick: () => { st--; paint(); } }, '← Back');
  const next = h('button', { class: 'btn small', onclick: () => { st++; paint(); } }, 'Next step →');
  const grid = h('div', { class: 'stgrid' }, STM.map(s => statementEl(s, 'view', { d, refs })));
  const wrap = h('div', { class: 'explain' },
    h('h3', {}, 'Let’s walk through it'),
    h('div', { class: 'jehead' }, 'Start with the journal entry'),
    h('table', { class: 'je' }, sc.je.map(j => h('tr', { class: j[0] === 'Cr' ? 'cr' : 'dr' }, h('td', { class: 'tag' }, j[0]), h('td', {}, j[1]), h('td', { class: 'num' }, n2(j[2]))))),
    h('div', { class: 'stepbox' }, dots, stepText, h('div', { class: 'row' }, back, next)),
    grid,
    h('div', { class: 'links' }, h('span', { class: 'pill' }, 'Net income flows from the income statement to the top of the cash flow statement and into equity'), h('span', { class: 'pill' }, 'Net change in cash becomes the change in balance sheet cash')),
    h('div', { class: 'balstrip' }, 'Balance check:  Assets ' + sgn(d.ta) + '  =  Liabilities ' + sgn(d.tl) + '  +  Equity ' + sgn(d.eq) + (d.ta === d.tle ? '   ✓' : '')),
    h('p', { class: 'takeaway' }, 'Takeaway: ' + sc.key));
  function paint() {
    stepText.textContent = 'Step ' + (st + 1) + ' of ' + steps.length + ': ' + steps[st].t;
    wrap.querySelectorAll('.fr.view').forEach(r => r.classList.toggle('hl-step', steps[st].rows.includes(r.getAttribute('data-k'))));
    dots.replaceChildren(...steps.map((_, i) => h('i', { class: i === st ? 'on' : i < st ? 'done' : '' })));
    back.disabled = st === 0; next.disabled = st === steps.length - 1;
  }
  paint();
  return wrap;
}

G.push({
  id: 'acct', cat: 'acct', name: 'Three Statement Lab', tagline: 'Fill in the effect on all three statements. Miss one and get a visual walkthrough.',
  skill: 'Accounting mechanics and how the statements link.',
  where: 'Technical rounds lean on three statement walkthroughs: depreciation, deferred revenue, write-downs, deferred taxes and deal accounting.',
  fmt: pct,
  help: {
    what: 'Each scenario is a transaction. Fill in how much each line on the income statement, cash flow statement and balance sheet changes. Leave a line blank if nothing changes.',
    how: ['Type a positive number for an increase and a negative number for a decrease. On the income statement and balance sheet the sign is the change in that line. A bigger expense is positive.', 'On the cash flow statement, positive means cash comes in and negative means cash goes out.', 'Anything expensed without paying cash (write-downs, impairments, stock comp, bad debt) goes in Other non-cash charges.', 'The Σ button on a total fills it in from the lines above. Use it to check your own adding.', 'Press Check. If any line is wrong you get a step by step visual with the journal entry.'],
    tips: ['Start from the journal entry. Debits equal credits.', 'Net income flows to the top of the cash flow statement and into equity.', 'The three live checks under the statements tell you if your balance sheet balances, if net income ties, and if cash ties.', 'You can type 10, +10, −6, -6 or (6).'],
    note: 'These are my own scenarios on common technical topics. Assume the stated tax rate and that taxes are paid in cash unless a scenario says otherwise.'
  },
  start(c) {
    function mastered(s) { return lab.s[s.id] && lab.s[s.id].last; }
    function menu() {
      const done = SC.filter(mastered).length, missed = SC.filter(s => lab.s[s.id] && !lab.s[s.id].last);
      c.root.replaceChildren(h('div', { class: 'lab' },
        h('div', { class: 'labintro' },
          h('p', {}, h('strong', {}, SC.length + ' scenarios in 6 sections. '), 'For each one, fill in the change on every line of the three statements, then check. Miss one and you get a visual walkthrough. You have fully nailed ' + done + ' of ' + SC.length + ' so far.'),
          h('p', { class: 'muted' }, 'Type + for an increase and − for a decrease. Leave a line blank if nothing changes.')),
        h('div', { class: 'secgrid' }, SECS.map((sec, i) => {
          const list = SC.filter(s => s.sec === i), m = list.filter(mastered).length;
          return h('div', { class: 'seccard' }, h('h3', {}, (i + 1) + '. ' + sec.n), h('p', { class: 'muted' }, sec.b),
            h('div', { class: 'dotsrow' }, list.map(s => h('i', { class: 'dot ' + (lab.s[s.id] ? (lab.s[s.id].last ? 'g' : 'r') : ''), title: s.title }))),
            h('p', { class: 'chip' }, m + ' of ' + list.length + ' mastered'),
            h('button', { class: 'btn small', onclick: () => play(list.map(s => s.id)) }, 'Practice this section'));
        })),
        h('div', { class: 'row' },
          h('button', { class: 'btn', onclick: () => play(shuffle(SC).slice(0, 10).map(s => s.id)) }, 'Mixed round (10)'),
          h('button', { class: 'btn alt', disabled: !missed.length, onclick: () => play(shuffle(missed).map(s => s.id)) }, missed.length ? 'Review my misses (' + missed.length + ')' : 'Review misses (none yet)'))));
    }
    function play(ids) {
      let i = 0, perfect = 0, rc = 0, rt = 0; const miss = [];
      function end() {
        c.finish(Math.round(perfect / ids.length * 100), [perfect + ' of ' + ids.length + ' scenarios fully correct', 'Line accuracy ' + (rt ? Math.round(rc / rt * 100) : 0) + '%'].concat(miss.length ? ['Review: ' + miss.join(', ')] : []));
      }
      function question() {
        if (i >= ids.length) return end();
        const sc = SC.find(s => s.id === ids[i]), exp = full(sc); let checked = false;
        const inp = {}, rowEls = {};
        const val = k => { const p = parse(inp[k].value); return isNaN(p) ? 0 : p; };
        const hintEl = h('p', { class: 'hint', hidden: true }, 'Hint: ' + sc.hint);
        const resultBox = h('div', { class: 'resbox' });
        const checksEl = h('div', { class: 'checks' });
        function onChange() {
          if (checked) return;
          const any = ALL.some(k => (inp[k].value || '').trim() !== '');
          const A = val('cash') + val('ar') + val('inv') + val('ppe') + val('oth'), LE = val('ap') + val('defrev') + val('debt') + val('othl') + val('eq');
          const ni = val('rev') - val('opex') - val('int') - val('tax'), cfNet = CF_LINES.reduce((s, k) => s + val(k), 0);
          const chk = (ok, good, bad) => h('span', { class: 'pill ' + (!any ? '' : ok ? 'okp' : 'badp') }, (!any ? '○ ' : ok ? '✓ ' : '✗ ') + (ok || !any ? good : bad));
          checksEl.replaceChildren(
            chk(Math.abs(A - LE) < 0.005, 'Balance sheet balances', 'Balance sheet is off by ' + n2(A - LE) + ' (assets minus liabilities and equity)'),
            chk(Math.abs(ni - val('c_ni')) < 0.005, 'Net income ties to the cash flow statement', 'Net income on the income statement (' + sgn(ni) + ') does not match the cash flow statement (' + sgn(val('c_ni')) + ')'),
            chk(Math.abs(cfNet - val('cash')) < 0.005, 'Cash flow ties to balance sheet cash', 'Cash flow lines add to ' + sgn(cfNet) + ' but balance sheet cash changed ' + sgn(val('cash'))));
        }
        const ctx = { inp, rowEls, onChange };
        const grid = h('div', { class: 'stgrid' }, STM.map(s => statementEl(s, 'input', ctx)));
        const checkBtn = h('button', { class: 'btn', onclick: grade }, 'Check my answer');
        c.root.replaceChildren(h('div', { class: 'lab' },
          h('div', { class: 'status' }, 'Scenario ' + (i + 1) + ' of ' + ids.length + '   ·   ' + SECS[sc.sec].n),
          h('div', { class: 'pbar' }, h('i', { style: 'width:' + (i / ids.length * 100) + '%' })),
          h('div', { class: 'scen' }, h('div', {}, h('span', { class: 'lvl ' + sc.lvl }, sc.lvl), ' ', h('strong', {}, sc.title)), h('p', { class: 'qtext' }, sc.text), sc.assume ? h('p', { class: 'muted' }, 'Assume: ' + sc.assume) : null),
          h('div', { class: 'guide' },
            h('span', {}, h('b', {}, 'Income statement and balance sheet:'), ' + means the line gets bigger, − means smaller.'),
            h('span', {}, h('b', {}, 'Cash flow statement:'), ' + brings cash in, − sends cash out.'),
            h('span', {}, h('b', {}, 'No change?'), ' Leave it blank. Σ fills a total from your lines.')),
          grid, checksEl, hintEl,
          h('div', { class: 'row' }, checkBtn, h('button', { class: 'btn ghost', onclick: () => { hintEl.hidden = false; } }, 'Hint'), h('button', { class: 'btn ghost', onclick: end }, 'End round')),
          resultBox));
        onChange();
        function grade() {
          if (checked) return; checked = true;
          let right = 0;
          ALL.forEach(k => {
            const e = exp[k], v = parse(inp[k].value), ok = !isNaN(v) && Math.abs(v - e) < 0.01;
            if (ok) right++;
            inp[k].readOnly = true; rowEls[k].classList.add(ok ? 'ok' : 'bad');
            if (!ok) rowEls[k].append(h('span', { class: 'ans' }, 'Answer: ' + (e === 0 ? 'no change (blank)' : sgn(e))));
          });
          grid.querySelectorAll('.sig').forEach(b => { b.disabled = true; });
          rc += right; rt += ALL.length;
          const perf = right === ALL.length, wrong = ALL.length - right;
          if (perf) perfect++; else miss.push(sc.title);
          const prev = lab.s[sc.id] || { t: 0, ok: 0 };
          lab.s[sc.id] = { t: prev.t + 1, ok: prev.ok + (perf ? 1 : 0), last: perf }; saveLab();
          checkBtn.disabled = true;
          const nextBtn = h('button', { class: 'btn', onclick: () => { i++; question(); } }, i === ids.length - 1 ? 'Finish round' : 'Next scenario →');
          const extra = h('div', {});
          resultBox.replaceChildren(...[
            h('div', { class: 'verdict ' + (perf ? 'good' : 'bad') }, perf ? 'Perfect. Every line is right.' : wrong + (wrong === 1 ? ' line' : ' lines') + ' to fix. Red lines show the answer.'),
            perf ? h('p', { class: 'takeaway' }, 'Takeaway: ' + sc.key) : null,
            perf ? h('button', { class: 'btn ghost small', onclick: ev => { ev.target.remove(); extra.append(explainEl(sc)); } }, 'Show me the visual anyway') : null,
            extra, h('div', { class: 'row' }, nextBtn)].filter(Boolean));
          if (!perf) extra.append(explainEl(sc));
          if (resultBox.scrollIntoView) resultBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }
      question();
    }
    menu();
  }
});
})();
