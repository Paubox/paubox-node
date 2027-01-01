const chai = require('chai');
const { expect } = chai;
const nock = require('nock');
const util = require('util');

const formService = require('../src/service/formService.js');

const baseURL = 'https://forms.test';
const formId = '550e8400-e29b-41d4-a716-446655440000';
const apiKey = 'test-scoped-api-key';
const formData = { first_name: 'Jane' };
const required = { message: 'This form needs an hCaptcha check.', code: 'captcha_required' };

describe('formService.submitForm on a form that requires hCaptcha', function () {
  let sent;

  beforeEach(() => {
    sent = [];
    nock.disableNetConnect();
  });

  afterEach(() => {
    nock.cleanAll();
    nock.enableNetConnect();
  });

  // Submits against the given answers, one per request.
  async function submit(answers, config = { apiKey }) {
    for (const [status, body] of answers) {
      nock(baseURL)
        .post(`/api/forms/${formId}/submissions`, { form_data: formData })
        .reply(function () {
          sent.push(this.req.headers.authorization);
          return [status, body];
        });
    }
    return formService({ baseURL, ...config })
      .submitForm(formId, formData)
      .then(
        (result) => ({ result }),
        (error) => ({ error }),
      );
  }

  it('keeps the key back from an ordinary form', async function () {
    expect(await submit([[201, '']])).to.deep.equal({ result: null });
    expect(sent).to.deep.equal([undefined]);
  });

  it('sends the same response again with the key', async function () {
    const outcome = await submit([
      [422, required],
      [201, ''],
    ]);
    expect(outcome).to.deep.equal({ result: null });
    expect(sent.map(String)).to.deep.equal(['undefined', `Bearer ${apiKey}`]);
  });

  it('rejects when the key cannot access the form, without leaking it', async function () {
    const { error } = await submit([
      [422, required],
      [422, required],
    ]);
    expect(sent).to.have.length(2);
    expect(error.response.data.code).to.equal('captcha_required');
    expect(util.inspect(error, { depth: null, showHidden: true })).to.not.include(apiKey);
  });

  it('does not try again without a key', async function () {
    const { error } = await submit([[422, required]], { apiKey: null });
    expect(sent).to.have.length(1);
    expect(error.response.status).to.equal(422);
  });

  for (const answer of [
    [422, { message: 'x', code: 'captcha_failed' }],
    [422, 'plain text'],
    [404, required],
    [500, ''],
  ]) {
    it(`does not send the key after ${JSON.stringify(answer)}`, async function () {
      const { error } = await submit([answer]);
      expect(sent).to.deep.equal([undefined]);
      expect(error.response.status).to.equal(answer[0]);
    });
  }
});
