const chai = require('chai');
const { expect } = chai;
const chaiAsPromised = require('chai-as-promised').default;

const nock = require('nock');

const emailService = require('../src/service/emailService.js');

chai.use(chaiAsPromised);

const apiKey = 'api-key-12345';
const host = 'https://api.paubox.com';
const id = '0193a8b2-5c1e-7d3f-9a4b-1c2d3e4f5a6b';
const otherId = '0193a8b2-6d2f-7e40-8b5c-2d3e4f5a6b7c';

function client() {
  return emailService({ apiKey });
}

function created(object) {
  return { object, id };
}

function list(data) {
  return { object: 'list', has_more: false, data };
}

const operations = [
  ['listContacts', [], 'get', '/contacts'],
  [
    'createContact',
    [{ email: 'jane@example.com' }],
    'post',
    '/contacts',
    { email: 'jane@example.com' },
  ],
  ['getContact', [id], 'get', `/contacts/${id}`],
  ['getContact', ['jane+news@example.com'], 'get', '/contacts/jane%2Bnews%40example.com'],
  [
    'updateContact',
    [id, { first_name: 'Jane' }],
    'patch',
    `/contacts/${id}`,
    { first_name: 'Jane' },
  ],
  ['deleteContact', [id], 'delete', `/contacts/${id}`],
  ['restoreContact', [id], 'post', `/contacts/${id}/restore`, {}],
  ['listContactSegments', [id], 'get', `/contacts/${id}/segments`],
  ['addContactToSegment', [id, otherId], 'post', `/contacts/${id}/segments/${otherId}`, {}],
  ['removeContactFromSegment', [id, otherId], 'delete', `/contacts/${id}/segments/${otherId}`],
  ['listContactTopics', [id], 'get', `/contacts/${id}/topics`],
  [
    'updateContactTopics',
    [id, { topics: [{ id: otherId, subscription: 'opt_out' }] }],
    'patch',
    `/contacts/${id}/topics`,
    { topics: [{ id: otherId, subscription: 'opt_out' }] },
  ],
  ['listContactActivity', [id, { type: 'opened' }], 'get', `/contacts/${id}/activity?type=opened`],
  ['getContactEngagement', [id], 'get', `/contacts/${id}/engagement`],
  ['listContactConsentHistory', [id], 'get', `/contacts/${id}/consent-history`],

  ['listContactProperties', [], 'get', '/contact-properties'],
  [
    'createContactProperty',
    [{ key: 'plan', type: 'string' }],
    'post',
    '/contact-properties',
    { key: 'plan', type: 'string' },
  ],
  ['getContactProperty', [id], 'get', `/contact-properties/${id}`],
  [
    'updateContactProperty',
    [id, { label: 'Plan' }],
    'patch',
    `/contact-properties/${id}`,
    { label: 'Plan' },
  ],
  ['deleteContactProperty', [id], 'delete', `/contact-properties/${id}`],

  ['listContactImports', [{ status: 'completed' }], 'get', '/contacts/imports?status=completed'],
  [
    'createContactImport',
    [{ file_name: 'contacts.csv', content_type: 'text/csv', size_bytes: 48213 }],
    'post',
    '/contacts/imports',
    { file_name: 'contacts.csv', content_type: 'text/csv', size_bytes: 48213 },
  ],
  ['getContactImport', [id], 'get', `/contacts/imports/${id}`],
  ['previewContactImport', [id], 'get', `/contacts/imports/${id}/preview`],
  [
    'startContactImport',
    [id, { column_map: { email: 'Email' } }],
    'post',
    `/contacts/imports/${id}/start`,
    { column_map: { email: 'Email' } },
  ],

  ['listSegments', [{ type: 'dynamic' }], 'get', '/segments?type=dynamic'],
  ['createSegment', [{ name: 'Pro plan' }], 'post', '/segments', { name: 'Pro plan' }],
  [
    'previewSegment',
    [{ filter: { type: 'and', rules: [] } }],
    'post',
    '/segments/preview',
    { filter: { type: 'and', rules: [] } },
  ],
  [
    'getSegmentMetrics',
    [{ metrics: ['contacts', 'growth'], segment_id: id }],
    'get',
    `/segments/metrics?metrics=contacts%2Cgrowth&segment_id=${id}`,
  ],
  ['getSegment', [id], 'get', `/segments/${id}`],
  ['updateSegment', [id, { name: 'Renamed' }], 'patch', `/segments/${id}`, { name: 'Renamed' }],
  ['deleteSegment', [id], 'delete', `/segments/${id}`],
  ['listSegmentContacts', [id], 'get', `/segments/${id}/contacts`],
  ['addFormToSegment', [id, otherId], 'post', `/segments/${id}/forms`, { form_id: otherId }],
  ['removeFormFromSegment', [id, otherId], 'delete', `/segments/${id}/forms/${otherId}`],

  ['listTopics', [], 'get', '/topics'],
  [
    'createTopic',
    [{ name: 'Product news', default_subscription: 'opt_in' }],
    'post',
    '/topics',
    { name: 'Product news', default_subscription: 'opt_in' },
  ],
  ['getTopic', [id], 'get', `/topics/${id}`],
  [
    'updateTopic',
    [id, { visibility: 'private' }],
    'patch',
    `/topics/${id}`,
    { visibility: 'private' },
  ],
  ['deleteTopic', [id], 'delete', `/topics/${id}`],

  ['listEvents', [{ system: true }], 'get', '/events?system=true'],
  ['createEvent', [{ name: 'plan_upgraded' }], 'post', '/events', { name: 'plan_upgraded' }],
  [
    'sendEvent',
    [{ event: 'plan_upgraded', email: 'jane@example.com' }],
    'post',
    '/events/send',
    { event: 'plan_upgraded', email: 'jane@example.com' },
  ],
  ['getEvent', ['plan_upgraded'], 'get', '/events/plan_upgraded'],
  [
    'updateEvent',
    [id, { schema: { plan: 'string' } }],
    'patch',
    `/events/${id}`,
    { schema: { plan: 'string' } },
  ],
  ['deleteEvent', [id], 'delete', `/events/${id}`],

  ['listBroadcasts', [{ status: 'draft' }], 'get', '/broadcasts?status=draft'],
  [
    'createBroadcast',
    [{ segment_id: id, from: 'news@example.com', subject: 'Hi' }],
    'post',
    '/broadcasts',
    { segment_id: id, from: 'news@example.com', subject: 'Hi' },
  ],
  [
    'getBroadcastMetrics',
    [{ broadcast_id: [id, otherId], granularity: 'daily' }],
    'get',
    `/broadcasts/metrics?broadcast_id=${id}%2C${otherId}&granularity=daily`,
  ],
  ['getBroadcast', [id], 'get', `/broadcasts/${id}`],
  ['updateBroadcast', [id, { subject: 'New' }], 'patch', `/broadcasts/${id}`, { subject: 'New' }],
  ['deleteBroadcast', [id], 'delete', `/broadcasts/${id}`],
  ['duplicateBroadcast', [id], 'post', `/broadcasts/${id}/duplicate`, {}],
  ['getBroadcastAudience', [id], 'get', `/broadcasts/${id}/audience`],
  ['previewBroadcast', [id], 'post', `/broadcasts/${id}/preview`, {}],
  [
    'sendTestBroadcast',
    [id, { to: ['qa@example.com'] }],
    'post',
    `/broadcasts/${id}/test`,
    { to: ['qa@example.com'] },
  ],
  [
    'sendBroadcast',
    [id, { scheduled_at: 'in 2 hours', expected_recipients_count: 1200 }],
    'post',
    `/broadcasts/${id}/send`,
    { scheduled_at: 'in 2 hours', expected_recipients_count: 1200 },
  ],
  ['cancelBroadcast', [id], 'post', `/broadcasts/${id}/cancel`, {}],
  [
    'listBroadcastRecipients',
    [id, 'opened', { limit: 50 }],
    'get',
    `/broadcasts/${id}/recipients?type=opened&limit=50`,
  ],
  ['listBroadcastClickedLinks', [id], 'get', `/broadcasts/${id}/clicked-links`],

  ['listAutomations', [{ status: 'enabled' }], 'get', '/automations?status=enabled'],
  ['createAutomation', [{ name: 'Follow-up' }], 'post', '/automations', { name: 'Follow-up' }],
  [
    'getAutomationMetrics',
    [{ automation_id: [id] }],
    'get',
    `/automations/metrics?automation_id=${id}`,
  ],
  ['getAutomation', [id], 'get', `/automations/${id}`],
  [
    'updateAutomation',
    [id, { status: 'enabled' }],
    'patch',
    `/automations/${id}`,
    { status: 'enabled' },
  ],
  ['deleteAutomation', [id], 'delete', `/automations/${id}`],
  ['duplicateAutomation', [id], 'post', `/automations/${id}/duplicate`, {}],
  [
    'stopAutomation',
    [id, { cancel_runs: true }],
    'post',
    `/automations/${id}/stop`,
    { cancel_runs: true },
  ],
  [
    'listAutomationRuns',
    [id, { status: 'running' }],
    'get',
    `/automations/${id}/runs?status=running`,
  ],
  ['getAutomationRun', [id, otherId], 'get', `/automations/${id}/runs/${otherId}`],

  ['listExports', [], 'get', '/exports'],
  ['createExport', [{ type: 'contacts' }], 'post', '/exports', { type: 'contacts' }],
  ['getExport', [id], 'get', `/exports/${id}`],

  [
    'listAuditLog',
    [{ action: 'broadcast.scheduled', start_date: '2026-10-01' }],
    'get',
    '/audit-log?action=broadcast.scheduled&start_date=2026-10-01',
  ],

  ['getSettings', [], 'get', '/settings'],
  [
    'updateSettings',
    [{ business: { company_name: 'Example' } }],
    'patch',
    '/settings',
    { business: { company_name: 'Example' } },
  ],

  ['listTemplates', [{ folder_id: id }], 'get', `/templates?folder_id=${id}`],
  [
    'createTemplate',
    [{ name: 'Welcome', html: '<p>Hi</p>' }],
    'post',
    '/templates',
    { name: 'Welcome', html: '<p>Hi</p>' },
  ],
  ['getTemplate', ['welcome-email'], 'get', '/templates/welcome-email'],
  ['updateTemplate', [id, { subject: 'Hi' }], 'patch', `/templates/${id}`, { subject: 'Hi' }],
  ['deleteTemplate', [id], 'delete', `/templates/${id}`],
  ['publishTemplate', [id], 'post', `/templates/${id}/publish`, {}],
  ['duplicateTemplate', [id], 'post', `/templates/${id}/duplicate`, {}],
  [
    'renderTemplate',
    [id, { variables: { first_name: 'Jane' } }],
    'post',
    `/templates/${id}/render`,
    { variables: { first_name: 'Jane' } },
  ],
  ['revertTemplate', [id, otherId], 'post', `/templates/${id}/revert`, { version_id: otherId }],
  ['listTemplateVersions', [id], 'get', `/templates/${id}/versions`],
  ['getTemplateVersion', [id, otherId], 'get', `/templates/${id}/versions/${otherId}`],

  ['listTemplateFolders', [], 'get', '/template-folders'],
  [
    'createTemplateFolder',
    [{ name: 'Onboarding' }],
    'post',
    '/template-folders',
    { name: 'Onboarding' },
  ],
  ['getTemplateFolder', [id], 'get', `/template-folders/${id}`],
  [
    'updateTemplateFolder',
    [id, { name: 'Renamed' }],
    'patch',
    `/template-folders/${id}`,
    { name: 'Renamed' },
  ],
  ['deleteTemplateFolder', [id], 'delete', `/template-folders/${id}`],

  ['listSuppressions', [{ reason: 'bounce' }], 'get', '/suppressions?reason=bounce'],
  [
    'createSuppression',
    [{ email: 'jane@example.com' }],
    'post',
    '/suppressions',
    { email: 'jane@example.com' },
  ],
  ['getSuppression', ['jane@example.com'], 'get', '/suppressions/jane%40example.com'],
  ['deleteSuppression', [id], 'delete', `/suppressions/${id}`],
  [
    'addSuppressions',
    [{ emails: ['a@example.com', 'b@example.com'] }],
    'post',
    '/suppressions/batch/add',
    { emails: ['a@example.com', 'b@example.com'] },
  ],
  ['removeSuppressions', [{ ids: [id] }], 'post', '/suppressions/batch/remove', { ids: [id] }],
];

describe('emailService marketing', function () {
  beforeEach(() => {
    nock.disableNetConnect();
  });

  afterEach(() => {
    nock.cleanAll();
    nock.enableNetConnect();
  });

  describe('routes', function () {
    for (const [method, args, verb, path, body] of operations) {
      it(`${method} sends ${verb.toUpperCase()} /v1/email${path}`, async function () {
        const reply = { object: 'ok', id };
        const scope = nock(host, { reqheaders: { authorization: `Token token=${apiKey}` } })
          .intercept(`/v1/email${path}`, verb.toUpperCase(), (sent) => {
            if (body === undefined) {
              return true;
            }
            expect(sent).to.deep.equal(body);
            return true;
          })
          .reply(200, reply);

        const response = await client()[method](...args);
        expect(response).to.deep.equal(reply);
        expect(scope.isDone()).to.equal(true);
      });
    }

    it('covers every customer operation except brands and the settings logo', function () {
      expect(new Set(operations.map((op) => op[0])).size).to.equal(97);
    });
  });

  describe('contacts', function () {
    it('createContact returns the create envelope', async function () {
      nock(host)
        .post('/v1/email/contacts', { email: 'jane@example.com', first_name: 'Jane' })
        .matchHeader('content-type', /application\/json/)
        .reply(201, created('contact'));

      const response = await client().createContact({
        email: 'jane@example.com',
        first_name: 'Jane',
      });
      expect(response).to.deep.equal({ object: 'contact', id });
    });

    it('deleteContact returns the delete envelope', async function () {
      nock(host)
        .delete('/v1/email/contacts/jane%40example.com')
        .reply(200, { object: 'contact', id, deleted: true });

      const response = await client().deleteContact('jane@example.com');
      expect(response).to.deep.equal({ object: 'contact', id, deleted: true });
    });

    it('rejects a missing contact before sending', async function () {
      await expect(client().getContact()).to.be.rejectedWith('contact is required');
      await expect(client().getContact('')).to.be.rejectedWith('contact is required');
      await expect(client().getContact(12)).to.be.rejectedWith('contact must be a string');
      await expect(client().getContact('..')).to.be.rejectedWith('contact is invalid');
    });

    it('encodes a slash so the id cannot change the path', async function () {
      nock(host).get('/v1/email/contacts/..%2Fsettings').reply(404, {
        statusCode: 404,
        name: 'not_found',
        message: 'contact not found',
      });

      await expect(client().getContact('../settings')).to.be.rejectedWith('contact not found');
    });

    it('rejects a missing or non-object body before sending', async function () {
      await expect(client().createContact()).to.be.rejectedWith(
        'params is required and must be an object',
      );
      await expect(client().updateContact(id, ['x'])).to.be.rejectedWith(
        'params is required and must be an object',
      );
    });
  });

  describe('path segments', function () {
    it('rejects . and .. in every position before sending', async function () {
      for (const bad of ['.', '..']) {
        await expect(client().removeContactFromSegment(id, bad)).to.be.rejectedWith(
          'segmentId is invalid',
        );
        await expect(client().removeFormFromSegment(id, bad)).to.be.rejectedWith(
          'formId is invalid',
        );
        await expect(client().getTemplate(bad)).to.be.rejectedWith('template is invalid');
        await expect(client().getSuppression(bad)).to.be.rejectedWith('suppression is invalid');
      }
    });

    it('encodes a space as %20, not +', async function () {
      const scope = nock(host).get('/v1/email/events/order%20placed').reply(200, { id });

      await client().getEvent('order placed');
      expect(scope.isDone()).to.equal(true);
    });
  });

  describe('broadcast recipients', function () {
    it('requires type before sending', async function () {
      await expect(client().listBroadcastRecipients(id)).to.be.rejectedWith('type is required');
      await expect(client().listBroadcastRecipients(id, '')).to.be.rejectedWith('type is required');
      await expect(client().listBroadcastRecipients(id, { type: 'opened' })).to.be.rejectedWith(
        'type is required',
      );
    });

    it('sends the positional type over one in params', async function () {
      nock(host)
        .get(`/v1/email/broadcasts/${id}/recipients`)
        .query({ type: 'clicked', email: 'jane@example.com' })
        .reply(200, list([]));

      const response = await client().listBroadcastRecipients(id, 'clicked', {
        type: 'opened',
        email: 'jane@example.com',
      });
      expect(response).to.deep.equal(list([]));
    });
  });

  describe('paging', function () {
    it('passes limit, after and before as query parameters', async function () {
      nock(host)
        .get('/v1/email/contacts')
        .query({ limit: '100', after: id, segment_id: otherId })
        .reply(200, { object: 'list', has_more: true, data: [{ object: 'contact', id }] });

      const response = await client().listContacts({
        limit: 100,
        after: id,
        segment_id: otherId,
        before: undefined,
        search: null,
      });
      expect(response.object).to.equal('list');
      expect(response.has_more).to.equal(true);
      expect(response.data).to.have.lengthOf(1);
    });

    it('passes before for the previous page', async function () {
      nock(host).get('/v1/email/topics').query({ before: id }).reply(200, list([]));

      const response = await client().listTopics({ before: id });
      expect(response).to.deep.equal(list([]));
    });
  });

  describe('errors', function () {
    it('maps the error envelope onto an Error keeping name and status', async function () {
      const envelope = {
        statusCode: 422,
        name: 'validation_error',
        message: '`email`: is required',
      };
      nock(host).post('/v1/email/contacts').reply(422, envelope);

      const error = await client()
        .createContact({ first_name: 'Jane' })
        .then(
          () => null,
          (err) => err,
        );
      expect(error).to.be.instanceOf(Error);
      expect(error.message).to.equal('`email`: is required');
      expect(error.name).to.equal('validation_error');
      expect(error.status).to.equal(422);
      expect(error.response.data).to.deep.equal(envelope);
    });

    it('keeps name for a conflict on a state change', async function () {
      nock(host).post(`/v1/email/broadcasts/${id}/cancel`).reply(409, {
        statusCode: 409,
        name: 'conflict',
        message: 'broadcast is sent',
      });

      await expect(client().cancelBroadcast(id)).to.be.rejected.then((err) => {
        expect(err.name).to.equal('conflict');
        expect(err.status).to.equal(409);
      });
    });

    it('does not carry the Authorization header on the error', async function () {
      nock(host).get('/v1/email/settings').reply(403, {
        statusCode: 403,
        name: 'invalid_api_key',
        message: 'invalid API key',
      });

      const error = await client()
        .getSettings()
        .then(
          () => null,
          (err) => err,
        );
      expect(error.name).to.equal('invalid_api_key');
      expect(JSON.stringify(error)).to.not.include(apiKey);
      expect(error.config).to.equal(undefined);
      expect(error.request).to.equal(undefined);
    });

    it('maps the marketing 403 body for a bad key', async function () {
      const body = { statusCode: 403, name: 'invalid_api_key', message: 'API key is invalid' };
      nock(host).get('/v1/email/contacts').reply(403, body);

      const error = await client()
        .listContacts()
        .then(
          () => null,
          (err) => err,
        );
      expect(error.name).to.equal('invalid_api_key');
      expect(error.message).to.equal('API key is invalid');
      expect(error.status).to.equal(403);
      expect(error.response.data).to.deep.equal(body);
    });

    for (const [method, args, path] of [
      ['listTemplates', [], '/v1/email/templates'],
      ['createTemplateFolder', [{ name: 'Folder' }], '/v1/email/template-folders'],
      ['addSuppressions', [{ emails: ['a@example.com'] }], '/v1/email/suppressions/batch/add'],
    ]) {
      it(`maps the errors[] 401 body for a bad key on ${method}`, async function () {
        const body = {
          errors: [
            {
              code: 401,
              details: 'Access token is missing or does not match endpoint username',
              title: 'Invalid Access Token',
            },
          ],
        };
        nock(host)
          .intercept(path, method === 'listTemplates' ? 'GET' : 'POST')
          .reply(401, body);

        const error = await client()
          [method](...args)
          .then(
            () => null,
            (err) => err,
          );
        expect(error).to.be.instanceOf(Error);
        expect(error.name).to.equal('Invalid Access Token');
        expect(error.title).to.equal('Invalid Access Token');
        expect(error.message).to.equal(
          'Access token is missing or does not match endpoint username',
        );
        expect(error.details).to.equal(
          'Access token is missing or does not match endpoint username',
        );
        expect(error.code).to.equal(401);
        expect(error.status).to.equal(401);
        expect(error.message).to.not.include('status code');
        expect(error.response.data).to.deep.equal(body);
      });
    }

    it('falls back to the transport error when there is no envelope', async function () {
      nock(host)
        .get('/v1/email/exports')
        .replyWithError({ code: 'ECONNRESET', message: 'socket hang up' });

      const error = await client()
        .listExports()
        .then(
          () => null,
          (err) => err,
        );
      expect(error).to.be.instanceOf(Error);
      expect(error.message).to.include('socket hang up');
      expect(error.status).to.equal(undefined);
    });
  });
});
