/**
 * Automated tenant-isolation tests.
 *
 * Run runPortalTests_ from the Apps Script editor (or the Stakeholder Portal
 * menu) after setupPortal_ has created the synthetic data. It reads the real
 * sheets, so it checks the deployed logic against the data the portal serves.
 * The trailing underscore keeps it out of reach of google.script.run.
 *
 * These automate the checks in SECURITY_TESTS.md that do not need a browser.
 */
function runPortalTests_() {
  const results = [];
  const test = function (name, fn) {
    try {
      fn();
      results.push({ name: name, ok: true });
    } catch (error) {
      results.push({ name: name, ok: false, detail: error.message });
    }
  };
  const assert = function (condition, message) {
    if (!condition) throw new Error(message);
  };

  const ownership = readRecordOwnership_();
  const companyIds = Object.keys(ownership.countByCompany);

  test('There is synthetic data for at least two companies', function () {
    assert(companyIds.length >= 2, 'Found ' + companyIds.length + ' companies. Run setupPortal_ first.');
  });

  companyIds.forEach(function (companyId) {
    test('Company ' + companyId + ' sees only its own records, and all of them', function () {
      const records = readCompanyRecords_(companyId, sanitiseFilters_({}));
      records.forEach(function (record) {
        assert(
          ownership.companyByRecord[record.recordId] === companyId,
          'Record ' + record.recordId + ' belongs to ' + ownership.companyByRecord[record.recordId]
        );
      });
      // The reader returns one extra row so the caller can detect truncation.
      const expected = Math.min(ownership.countByCompany[companyId], PORTAL.MAX_RESULTS + 1);
      assert(records.length === expected, 'Expected ' + expected + ' records, got ' + records.length);
    });
  });

  test('Searching for another company\'s courier returns nothing', function () {
    const viewer = companyIds[0];
    const other = companyIds[1];
    const foreignCourier = ownership.sampleCourierByCompany[other];
    const records = readCompanyRecords_(viewer, sanitiseFilters_({ query: foreignCourier }));
    assert(records.length === 0, 'Got ' + records.length + ' records for ' + foreignCourier);
  });

  test('Every filter combination stays inside the tenant', function () {
    const viewer = companyIds[0];
    const filterSets = [
      { ticketStatus: 'open' },
      { terminated: 'yes' },
      { terminated: 'no' },
      { dateFrom: '2000-01-01', dateTo: '2100-12-31' },
      { query: 'CR-' },
    ];
    filterSets.forEach(function (filters) {
      readCompanyRecords_(viewer, sanitiseFilters_(filters)).forEach(function (record) {
        assert(
          ownership.companyByRecord[record.recordId] === viewer,
          'Filter ' + JSON.stringify(filters) + ' leaked record ' + record.recordId
        );
      });
    });
  });

  test('Filters ignore a company_id sent by the browser', function () {
    const safe = sanitiseFilters_({ companyId: companyIds[1], company_id: companyIds[1] });
    assert(!('companyId' in safe) && !('company_id' in safe), 'company id survived sanitising');
  });

  test('Unknown filter values are dropped', function () {
    const safe = sanitiseFilters_({ ticketStatus: 'anything', terminated: 'maybe', dateFrom: 'not-a-date' });
    assert(safe.ticketStatus === '' && safe.terminated === '' && safe.dateFrom === null, JSON.stringify(safe));
  });

  test('An invalid access code is rejected with a generic message', function () {
    let message = '';
    try {
      login('invalid-' + Utilities.getUuid());
    } catch (error) {
      message = error.message;
    }
    assert(message === 'Invalid access code.' || message.indexOf('Too many attempts') === 0, 'Got: ' + message);
  });

  test('A malformed or unknown session token is rejected', function () {
    ['', 'short', Utilities.getUuid().replace(/-/g, '') + 'abcdefgh'].forEach(function (token) {
      let rejected = false;
      try {
        requireSession_(token);
      } catch (error) {
        rejected = true;
      }
      assert(rejected, 'Token accepted: ' + token);
    });
  });

  test('Access-code hashes compare correctly', function () {
    const hash = hashAccessCode_('example-code-123');
    assert(constantTimeEquals_(hash, hashAccessCode_('example-code-123')), 'same code did not match');
    assert(!constantTimeEquals_(hash, hashAccessCode_('example-code-124')), 'different code matched');
  });

  const failed = results.filter(function (result) { return !result.ok; });
  const lines = results.map(function (result) {
    return (result.ok ? 'PASS  ' : 'FAIL  ') + result.name + (result.detail ? ' -> ' + result.detail : '');
  });
  lines.push('', (results.length - failed.length) + '/' + results.length + ' passed');
  Logger.log(lines.join('\n'));
  if (failed.length) throw new Error(failed.length + ' test(s) failed. See the execution log.');
  return lines.join('\n');
}

/** Builds record -> company ownership straight from the sheet, bypassing portal logic. */
function readRecordOwnership_() {
  const sheet = getDb_().getSheetByName(PORTAL.SHEETS.ACTIONS);
  const values = sheet.getDataRange().getValues();
  const headers = headerIndex_(values[0]);
  const ownership = { companyByRecord: {}, countByCompany: {}, sampleCourierByCompany: {} };
  for (let rowIndex = 1; rowIndex < values.length; rowIndex += 1) {
    const row = values[rowIndex];
    const companyId = String(row[headers.company_id]).trim();
    ownership.companyByRecord[String(row[headers.record_id]).trim()] = companyId;
    ownership.countByCompany[companyId] = (ownership.countByCompany[companyId] || 0) + 1;
    if (!ownership.sampleCourierByCompany[companyId]) {
      ownership.sampleCourierByCompany[companyId] = String(row[headers.courier_id]).trim();
    }
  }
  return ownership;
}
