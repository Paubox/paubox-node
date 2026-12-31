# Paubox Node API Reference

This document describes all public methods exposed by `paubox-node`.

---

## emailService

Create a service instance to send email, manage dynamic templates and use the [Marketing](#marketing) resources.

```javascript
const pbMail = require('paubox-node');
const service = pbMail.emailService({ apiKey: '...' });
```

The API key can also be loaded from the environment variable `API_KEY`.

---

### sendMessage(message)

Send a single email message.

| Parameter | Type      | Description                       |
| --------- | --------- | --------------------------------- |
| `message` | `Message` | A `Message` instance (see below). |

**Returns:** `Promise<object>` — the Paubox API response.

**Docs:** https://docs.paubox.com/email-api/messages

---

### sendBulkMessages(messages)

Send multiple email messages in a single request.

| Parameter  | Type        | Description                   |
| ---------- | ----------- | ----------------------------- |
| `messages` | `Message[]` | Array of `Message` instances. |

> Recommended batch size: 50 or fewer. Source tracking IDs are returned in the same order as the input array.

**Returns:** `Promise<object>` — the Paubox API response.

**Docs:** https://docs.paubox.com/email-api/bulk-messages

---

### sendTemplatedMessage(message)

Send an email using a dynamic template.

| Parameter | Type               | Description                                |
| --------- | ------------------ | ------------------------------------------ |
| `message` | `TemplatedMessage` | A `TemplatedMessage` instance (see below). |

**Returns:** `Promise<object>` — the Paubox API response.

**Docs:** https://docs.paubox.com/email-api/templated-messages

---

### getEmailDisposition(sourceTrackingId)

Get the delivery and open status of a previously sent message.

| Parameter          | Type     | Description                                             |
| ------------------ | -------- | ------------------------------------------------------- |
| `sourceTrackingId` | `string` | The ID returned by `sendMessage` or `sendBulkMessages`. |

**Returns:** `Promise<object>` — the message receipt object. If `openedStatus` is not set, it defaults to `"unopened"`.

**Docs:** https://docs.paubox.com/email-api/message-receipt

---

### createDynamicTemplate(templateName, templateContent)

Create a new dynamic (Handlebars) template.

| Parameter         | Type                         | Description                      |
| ----------------- | ---------------------------- | -------------------------------- |
| `templateName`    | `string`                     | Name for the template.           |
| `templateContent` | `string \| Buffer \| Stream` | Template body (Handlebars HTML). |

**Returns:** `Promise<object>` — the Paubox API response.

**Docs:** https://docs.paubox.com/email-api/dynamic-templates/create

---

### updateDynamicTemplate(templateId, templateName, templateContent)

Update an existing dynamic template. At least one of `templateName` or `templateContent` must be provided.

| Parameter         | Type                                 | Description                                       |
| ----------------- | ------------------------------------ | ------------------------------------------------- |
| `templateId`      | `number`                             | ID of the template (from `listDynamicTemplates`). |
| `templateName`    | `string \| null`                     | New name, or `null` to leave unchanged.           |
| `templateContent` | `string \| Buffer \| Stream \| null` | New body, or `null` to leave unchanged.           |

**Returns:** `Promise<object>` — the Paubox API response.

**Docs:** https://docs.paubox.com/email-api/dynamic-templates/update

---

### deleteDynamicTemplate(templateId)

Delete a dynamic template.

| Parameter    | Type     | Description                                       |
| ------------ | -------- | ------------------------------------------------- |
| `templateId` | `number` | ID of the template (from `listDynamicTemplates`). |

**Returns:** `Promise<object>` — the Paubox API response.

**Docs:** https://docs.paubox.com/email-api/dynamic-templates/delete

---

### getDynamicTemplate(templateId)

Get a single dynamic template by ID.

| Parameter    | Type     | Description                                       |
| ------------ | -------- | ------------------------------------------------- |
| `templateId` | `number` | ID of the template (from `listDynamicTemplates`). |

**Returns:** `Promise<object>` — the template object (`id`, `name`, `api_customer_id`, `body`, `created_at`, `updated_at`, `metadata`).

**Docs:** https://docs.paubox.com/email-api/dynamic-templates/get

---

### listDynamicTemplates()

List all dynamic templates for the account.

**Returns:** `Promise<object[]>` — array of template summary objects.

**Docs:** https://docs.paubox.com/email-api/dynamic-templates

---

### Marketing

Marketing is part of the Paubox Email API. These methods live on `emailService`, use the same API key and `Authorization: Token token=<key>` header as the rest of `emailService`, and call `https://api.paubox.com/v1/email`. A key with the `email_api` or `marketing` scope works; there is no separate Marketing key.

**Conventions**

- Bodies are passed through as JSON with the API's own snake_case field names. Timestamps are RFC 3339 and ids are UUIDs.
- Most creates and updates resolve to `{ object, id }`. Templates, template folders, suppressions, exports and contact imports are the exception: their creates and updates resolve to the full object (`createTemplate`, `updateTemplate`, `publishTemplate`, `duplicateTemplate` and `revertTemplate` to the template, `createTemplateFolder` and `updateTemplateFolder` to the folder, `createSuppression` to the suppression, `createExport` (`202`) to the export, `createContactImport` and `startContactImport` to the import). Deletes resolve to `{ object, id, deleted: true }`. Status actions (send, cancel, stop) resolve to the new status. `getSettings` and `updateSettings` resolve to the settings object.
- `contact` arguments take a contact id or email address, `template` arguments take a template id or alias, `suppression` arguments take a suppression id or email address, and `getEvent` takes an event id or name. Every path argument is URL-encoded (a space becomes `%20`); an empty or non-string value, `.` or `..` is rejected before a request is made.
- A method that takes a body rejects with `params is required and must be an object` when it is missing, `null` or an array.
- `params` on list and metrics methods becomes the query string. `null` and `undefined` values are dropped, and arrays are sent comma-separated (`metrics: ['sent', 'opened']` becomes `metrics=sent,opened`).

**Paging**

List methods resolve to `{ object: 'list', has_more, data }`, newest first. Page with `limit` (1-100, default 20), `after` (the `id` of the last item you have, for the next page) and `before` (the `id` of the first item you have, for the previous page). Sending both `after` and `before` is a `422`.

```javascript
let page = await service.listContacts({ limit: 100 });
while (page.has_more) {
  page = await service.listContacts({ limit: 100, after: page.data[page.data.length - 1].id });
}
```

**Errors**

A non-2xx answer rejects with an `Error`; `error.status` is the HTTP status and `error.response` holds `status`, `statusText` and the raw `data`. The API answers in one of two formats:

- `{ statusCode, name, message }`, for every Marketing resource and for non-auth errors on templates, template folders and suppressions. `error.message` is the API's `message` and `error.name` is its `name` (`missing_api_key`, `invalid_api_key`, `forbidden`, `not_found`, `conflict`, `validation_error`, `rate_limit_exceeded`, `internal_server_error` or `service_unavailable`). A bad key here is `403` with `name: 'invalid_api_key'`.
- `{ errors: [{ code, title, details }] }`, for auth failures (a bad key or an inactive account) on templates, template folders and suppressions, which answer `401`. `error.name` and `error.title` are the first entry's `title` (`Invalid Access Token`), `error.message` and `error.details` are its `details`, and `error.code` is its `code`.

Switch on `error.name` (or `error.status`); the message is for people and can change. The error carries no request configuration, so the API key cannot reach a logger that serializes it.

```javascript
try {
  await service.createContact({ email: 'jane@example.com' });
} catch (error) {
  if (error.name === 'conflict') {
    // the contact already exists
  }
}
```

#### Contacts

| Method                                         | Request                                                                                                                       |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `listContacts(params)`                         | `GET /contacts`. `params`: `segment_id`, `search`, `deleted`, `status`, `limit`, `after`, `before`                            |
| `createContact(params)`                        | `POST /contacts`. `params`: `email` (required), `first_name`, `last_name`, `unsubscribed`, `properties`, `segments`, `topics` |
| `getContact(contact)`                          | `GET /contacts/{contact}`                                                                                                     |
| `updateContact(contact, updates)`              | `PATCH /contacts/{contact}`. `updates`: `first_name`, `last_name`, `unsubscribed`, `properties`                               |
| `deleteContact(contact)`                       | `DELETE /contacts/{contact}`. A soft delete, restorable for 30 days                                                           |
| `restoreContact(contact)`                      | `POST /contacts/{contact}/restore`                                                                                            |
| `listContactSegments(contact, params)`         | `GET /contacts/{contact}/segments`                                                                                            |
| `addContactToSegment(contact, segmentId)`      | `POST /contacts/{contact}/segments/{segment_id}`                                                                              |
| `removeContactFromSegment(contact, segmentId)` | `DELETE /contacts/{contact}/segments/{segment_id}`                                                                            |
| `listContactTopics(contact, params)`           | `GET /contacts/{contact}/topics`                                                                                              |
| `updateContactTopics(contact, params)`         | `PATCH /contacts/{contact}/topics`. `params`: `topics` (required), `[{ id, subscription }]`                                   |
| `listContactActivity(contact, params)`         | `GET /contacts/{contact}/activity`. `params`: `type`, `limit`, `after`, `before`                                              |
| `getContactEngagement(contact)`                | `GET /contacts/{contact}/engagement`                                                                                          |
| `listContactConsentHistory(contact, params)`   | `GET /contacts/{contact}/consent-history`                                                                                     |

```javascript
const { id } = await service.createContact({
  email: 'jane@example.com',
  first_name: 'Jane',
  last_name: 'Doe',
});
const contact = await service.getContact('jane@example.com');
await service.updateContact('jane@example.com', { properties: { plan: 'pro' } });
```

#### Contact properties

| Method                               | Request                                                                                      |
| ------------------------------------ | -------------------------------------------------------------------------------------------- |
| `listContactProperties(params)`      | `GET /contact-properties`                                                                    |
| `createContactProperty(params)`      | `POST /contact-properties`. `params`: `key` and `type` (required), `label`, `fallback_value` |
| `getContactProperty(id)`             | `GET /contact-properties/{id}`                                                               |
| `updateContactProperty(id, updates)` | `PATCH /contact-properties/{id}`. `updates`: `label`, `fallback_value`                       |
| `deleteContactProperty(id)`          | `DELETE /contact-properties/{id}`                                                            |

#### Contact imports

| Method                           | Request                                                                                                                                            |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `listContactImports(params)`     | `GET /contacts/imports`. `params`: `status`, `limit`, `after`, `before`                                                                            |
| `createContactImport(params)`    | `POST /contacts/imports`. `params`: `file_name`, `content_type`, `size_bytes` (all required). Resolves to the import with a presigned `upload` URL |
| `getContactImport(id)`           | `GET /contacts/imports/{id}`                                                                                                                       |
| `previewContactImport(id)`       | `GET /contacts/imports/{id}/preview`                                                                                                               |
| `startContactImport(id, params)` | `POST /contacts/imports/{id}/start`. `params`: `column_map` (required), `on_conflict`, `segments`, `topics`, `trigger_automations`                 |

```javascript
const created = await service.createContactImport({
  file_name: 'contacts.csv',
  content_type: 'text/csv',
  size_bytes: 48213,
});
// PUT the file to created.upload.url with created.upload.headers, then:
const preview = await service.previewContactImport(created.id);
await service.startContactImport(created.id, {
  column_map: { email: 'Email', first_name: 'First name' },
  on_conflict: 'upsert',
});
```

#### Segments

| Method                              | Request                                                                                  |
| ----------------------------------- | ---------------------------------------------------------------------------------------- |
| `listSegments(params)`              | `GET /segments`. `params`: `type`, `limit`, `after`, `before`                            |
| `createSegment(params)`             | `POST /segments`. `params`: `name` (required), `filter` (omit for a static segment)      |
| `previewSegment(params)`            | `POST /segments/preview`. `params`: `filter` (required)                                  |
| `getSegmentMetrics(params)`         | `GET /segments/metrics`. `params`: `metrics`, `dimensions`, `segment_id`                 |
| `getSegment(id)`                    | `GET /segments/{id}`                                                                     |
| `updateSegment(id, updates)`        | `PATCH /segments/{id}`. `updates`: `name`, `filter`                                      |
| `deleteSegment(id)`                 | `DELETE /segments/{id}`                                                                  |
| `listSegmentContacts(id, params)`   | `GET /segments/{id}/contacts`                                                            |
| `addFormToSegment(id, formId)`      | `POST /segments/{id}/forms` with `{ form_id }`. Links a Paubox Forms form to the segment |
| `removeFormFromSegment(id, formId)` | `DELETE /segments/{id}/forms/{form_id}`                                                  |

```javascript
const filter = {
  type: 'and',
  rules: [{ type: 'rule', field: 'contact.properties.plan', operator: 'eq', value: 'pro' }],
};
const preview = await service.previewSegment({ filter });
const segment = await service.createSegment({ name: 'Pro plan', filter });
await service.addFormToSegment(segment.id, formId);
```

#### Topics

| Method                     | Request                                                                                             |
| -------------------------- | --------------------------------------------------------------------------------------------------- |
| `listTopics(params)`       | `GET /topics`                                                                                       |
| `createTopic(params)`      | `POST /topics`. `params`: `name` and `default_subscription` (required), `description`, `visibility` |
| `getTopic(id)`             | `GET /topics/{id}`                                                                                  |
| `updateTopic(id, updates)` | `PATCH /topics/{id}`. `updates`: `name`, `description`, `visibility`                                |
| `deleteTopic(id)`          | `DELETE /topics/{id}`                                                                               |

#### Events

| Method                     | Request                                                                                                                                                 |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `listEvents(params)`       | `GET /events`. `params`: `system`, `search`, `limit`, `after`, `before`                                                                                 |
| `createEvent(params)`      | `POST /events`. `params`: `name` (required), `schema`                                                                                                   |
| `sendEvent(params)`        | `POST /events/send`. `params`: `event` (required), one of `contact_id`, `email` or `segment_id`, `payload`, `create_contact`, `first_name`, `last_name` |
| `getEvent(id)`             | `GET /events/{id}`. Takes an id or event name                                                                                                           |
| `updateEvent(id, updates)` | `PATCH /events/{id}`. `updates`: `schema` (required)                                                                                                    |
| `deleteEvent(id)`          | `DELETE /events/{id}`                                                                                                                                   |

```javascript
await service.createEvent({ name: 'plan_upgraded', schema: { plan: 'string', seats: 'number' } });
await service.sendEvent({
  event: 'plan_upgraded',
  email: 'jane@example.com',
  payload: { plan: 'pro', seats: 5 },
});
```

#### Broadcasts

| Method                                      | Request                                                                                                                                                                               |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `listBroadcasts(params)`                    | `GET /broadcasts`. `params`: `status`, `limit`, `after`, `before`                                                                                                                     |
| `createBroadcast(params)`                   | `POST /broadcasts`. `params`: `segment_id`, `from` and `subject` (required), `name`, `topic_id`, `reply_to`, `preview_text`, `html`, `text`, `template_id`. Always creates a draft    |
| `getBroadcastMetrics(params)`               | `GET /broadcasts/metrics`. `params`: `start_date`, `end_date`, `timezone`, `granularity`, `metrics`, `dimensions`, `broadcast_id`, `domain`                                           |
| `getBroadcast(id)`                          | `GET /broadcasts/{id}`                                                                                                                                                                |
| `updateBroadcast(id, updates)`              | `PATCH /broadcasts/{id}`                                                                                                                                                              |
| `deleteBroadcast(id)`                       | `DELETE /broadcasts/{id}`                                                                                                                                                             |
| `duplicateBroadcast(id)`                    | `POST /broadcasts/{id}/duplicate`                                                                                                                                                     |
| `getBroadcastAudience(id)`                  | `GET /broadcasts/{id}/audience`                                                                                                                                                       |
| `previewBroadcast(id, params)`              | `POST /broadcasts/{id}/preview`. `params`: `contact_id`, `test_values`                                                                                                                |
| `sendTestBroadcast(id, params)`             | `POST /broadcasts/{id}/test`. `params`: `to` (required), `test_values`                                                                                                                |
| `sendBroadcast(id, params)`                 | `POST /broadcasts/{id}/send`. `params`: `scheduled_at` (RFC 3339 or `in <n> <unit>`), `expected_recipients_count`                                                                     |
| `cancelBroadcast(id)`                       | `POST /broadcasts/{id}/cancel`                                                                                                                                                        |
| `listBroadcastRecipients(id, type, params)` | `GET /broadcasts/{id}/recipients`. `type` is required (`sent`, `delivered`, `opened`, `clicked`, `bounced`, ...). `params`: `email`, `bounce_type`, `url`, `limit`, `after`, `before` |
| `listBroadcastClickedLinks(id, params)`     | `GET /broadcasts/{id}/clicked-links`                                                                                                                                                  |

```javascript
const { id } = await service.createBroadcast({
  name: 'October update',
  segment_id: segmentId,
  from: 'news@example.com',
  subject: 'What is new in October',
  html: '<p>Hi {{contact.first_name}}</p><p><a href="{{{unsubscribe_url}}}">Unsubscribe</a></p>',
});
const audience = await service.getBroadcastAudience(id);
await service.sendBroadcast(id, {
  scheduled_at: 'in 2 hours',
  expected_recipients_count: audience.recipients_count,
});
const metrics = await service.getBroadcastMetrics({ broadcast_id: [id] });
```

#### Automations

| Method                           | Request                                                                                                                             |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `listAutomations(params)`        | `GET /automations`. `params`: `status`, `limit`, `after`, `before`                                                                  |
| `createAutomation(params)`       | `POST /automations`. `params`: `name` (required), `status`, `steps`, `connections`. Always created `disabled`                       |
| `getAutomationMetrics(params)`   | `GET /automations/metrics`. `params`: `start_date`, `end_date`, `timezone`, `granularity`, `metrics`, `dimensions`, `automation_id` |
| `getAutomation(id)`              | `GET /automations/{id}`                                                                                                             |
| `updateAutomation(id, updates)`  | `PATCH /automations/{id}`. `{ status: 'enabled' }` enables it                                                                       |
| `deleteAutomation(id)`           | `DELETE /automations/{id}`                                                                                                          |
| `duplicateAutomation(id)`        | `POST /automations/{id}/duplicate`                                                                                                  |
| `stopAutomation(id, params)`     | `POST /automations/{id}/stop`. `params`: `cancel_runs`                                                                              |
| `listAutomationRuns(id, params)` | `GET /automations/{id}/runs`. `params`: `status`, `contact_id`, `limit`, `after`, `before`                                          |
| `getAutomationRun(id, runId)`    | `GET /automations/{id}/runs/{run_id}`                                                                                               |

#### Exports

| Method                 | Request                                                                                                                                                                                                         |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `listExports(params)`  | `GET /exports`                                                                                                                                                                                                  |
| `createExport(params)` | `POST /exports`. `params`: `type` (required), `layout`, `segment_id`, `contact_status`, `contact_ids`, `broadcast_id`, `broadcast_ids`, `start_date`, `end_date`, `search`. Resolves (`202`) to the full export |
| `getExport(id)`        | `GET /exports/{id}`. Has `download_url` once `status` is `completed`                                                                                                                                            |

#### Audit log

| Method                 | Request                                                                                                                                                               |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `listAuditLog(params)` | `GET /audit-log`. `params`: `actor_type`, `actor_id`, `action`, `resource_type`, `resource_id`, `resource_name`, `start_date`, `end_date`, `limit`, `after`, `before` |

#### Settings

| Method                    | Request                                                                               |
| ------------------------- | ------------------------------------------------------------------------------------- |
| `getSettings()`           | `GET /settings`                                                                       |
| `updateSettings(updates)` | `PATCH /settings`. `updates`: `business`, `sending`, `unsubscribe_page`, `auto_pause` |

Sending a broadcast or enabling an automation needs `business.physical_address` set first.

#### Templates

| Method                                    | Request                                                                                                                                                                                           |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `listTemplates(params)`                   | `GET /templates`. `params`: `folder_id`, `limit`, `after`, `before`                                                                                                                               |
| `createTemplate(params)`                  | `POST /templates`. `params`: `name` and `html` (required), `alias`, `subject`, `from`, `reply_to`, `text`, `preview_text`, `editor_json`, `variables`, `folder_id`. Resolves to the full template |
| `getTemplate(template)`                   | `GET /templates/{template}`                                                                                                                                                                       |
| `updateTemplate(template, updates)`       | `PATCH /templates/{template}`                                                                                                                                                                     |
| `deleteTemplate(template)`                | `DELETE /templates/{template}`                                                                                                                                                                    |
| `publishTemplate(template)`               | `POST /templates/{template}/publish`                                                                                                                                                              |
| `duplicateTemplate(template)`             | `POST /templates/{template}/duplicate`                                                                                                                                                            |
| `renderTemplate(template, params)`        | `POST /templates/{template}/render`. `params`: `variables`, `version`                                                                                                                             |
| `revertTemplate(template, versionId)`     | `POST /templates/{template}/revert` with `{ version_id }`                                                                                                                                         |
| `listTemplateVersions(template, params)`  | `GET /templates/{template}/versions`                                                                                                                                                              |
| `getTemplateVersion(template, versionId)` | `GET /templates/{template}/versions/{version_id}`                                                                                                                                                 |

These are the Email API's templates, which broadcasts and automations send. They are separate from the dynamic templates above.

#### Template folders

| Method                              | Request                                                                            |
| ----------------------------------- | ---------------------------------------------------------------------------------- |
| `listTemplateFolders(params)`       | `GET /template-folders`                                                            |
| `createTemplateFolder(params)`      | `POST /template-folders`. `params`: `name` (required). Resolves to the full folder |
| `getTemplateFolder(id)`             | `GET /template-folders/{id}`                                                       |
| `updateTemplateFolder(id, updates)` | `PATCH /template-folders/{id}`. `updates`: `name` (required)                       |
| `deleteTemplateFolder(id)`          | `DELETE /template-folders/{id}`                                                    |

#### Suppressions

| Method                           | Request                                                                                                          |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `listSuppressions(params)`       | `GET /suppressions`. `params`: `origin`, `reason`, `limit`, `after`, `before`                                    |
| `createSuppression(params)`      | `POST /suppressions`. `params`: `email` (required), `reason`, `source`. Resolves to the full suppression         |
| `getSuppression(suppression)`    | `GET /suppressions/{suppression}`                                                                                |
| `deleteSuppression(suppression)` | `DELETE /suppressions/{suppression}`                                                                             |
| `addSuppressions(params)`        | `POST /suppressions/batch/add`. `params`: `emails` (1-100). Resolves to `{ data }`, one entry per address        |
| `removeSuppressions(params)`     | `POST /suppressions/batch/remove`. `params`: `emails` or `ids` (1-100). Resolves to `{ data }`, the removed rows |

```javascript
await service.addSuppressions({ emails: ['a@example.com', 'b@example.com'] });
await service.deleteSuppression('a@example.com');
```

---

## formService

Create a service instance for Paubox Forms.

The public methods (`getForm`, `submitForm`) require **no API credentials**, except to submit to a form that [requires hCaptcha](#submitformformid-formdata-attachments):

```javascript
const pbMail = require('paubox-node');
const service = pbMail.formService();
```

The form-management methods require a **scoped API key with the `forms` scope**, passed as `{ apiKey }` to `pbMail.formService()` or via the `FORMS_API_KEY` environment variable:

```javascript
const pbMail = require('paubox-node');
const service = pbMail.formService({ apiKey: 'your-scoped-api-key' });
```

Calling an authenticated method without an API key throws an error.

Base URL: `https://api.paubox.com/v1/forms`

---

### getForm(formId)

Get the full form definition for a given form UUID. Used by form embeds before rendering.

| Parameter | Type     | Description                   |
| --------- | -------- | ----------------------------- |
| `formId`  | `string` | UUID of the form to retrieve. |

**Returns:** `Promise<object>` — the form object:

| Field                          | Type      | Description                                  |
| ------------------------------ | --------- | -------------------------------------------- |
| `id`                           | `string`  | Form UUID.                                   |
| `title`                        | `string`  | Form title.                                  |
| `description`                  | `string?` | Optional description.                        |
| `form_html`                    | `string?` | Renderable HTML for the form.                |
| `form_json`                    | `object?` | JSON schema describing form fields.          |
| `form_css`                     | `string?` | CSS styles for the form.                     |
| `vanity_url`                   | `string?` | Custom URL slug.                             |
| `version`                      | `number`  | Form version number.                         |
| `active`                       | `boolean` | Whether the form accepts submissions.        |
| `customer_id`                  | `number`  | Owning customer ID.                          |
| `signable`                     | `boolean` | Whether the form includes a signature field. |
| `signature_confirmation_label` | `string?` | Label for signature confirmation.            |
| `submission_count`             | `number`  | Total submissions received.                  |
| `type`                         | `string?` | Form type classification.                    |
| `deleted`                      | `boolean` | Whether the form has been deleted.           |
| `archived`                     | `boolean` | Whether the form has been archived.          |
| `created_at`                   | `string`  | ISO 8601 creation timestamp.                 |
| `updated_at`                   | `string`  | ISO 8601 last-updated timestamp.             |

**Throws:** Rejects with the API error if the form is not found (HTTP 404).

**Docs:** https://docs.paubox.com/forms/get-form

---

### submitForm(formId, formData, attachments)

Submit a respondent's answers for a form. Maximum request size is 250 MB.

| Parameter     | Type        | Description                                                     |
| ------------- | ----------- | --------------------------------------------------------------- |
| `formId`      | `string`    | UUID of the form being submitted.                               |
| `formData`    | `object`    | Key-value pairs matching the form's field schema (`form_json`). |
| `attachments` | `object[]?` | Optional array of file attachments (see below).                 |

Each attachment object:

| Field     | Type     | Description                      |
| --------- | -------- | -------------------------------- |
| `name`    | `string` | Filename (e.g. `"consent.pdf"`). |
| `content` | `string` | Base64-encoded file content.     |

**Returns:** `Promise<null>` — resolves to `null` on success (HTTP 201 No Content).

**Throws:** Rejects with the API error on HTTP 400 (missing `form_data`) or 404 (form not found).

**Forms that require hCaptcha:** only a person on the form page can pass that check. For such a form, `submitForm` sends the response with the client's API key instead (`apiKey` or `FORMS_API_KEY`). The key needs the `forms` scope and access to the form, and is sent only when the form asks for it. Without such a key nothing is submitted, and the promise rejects with `error.response.status` 422 and `error.response.data.code` `captcha_required`.

**Docs:** https://docs.paubox.com/forms/submit-form

---

### listForms(params)

List the customer's forms with filtering, ordering, and pagination. Requires a scoped API key with the `forms` scope.

| Parameter | Type     | Description                                                           |
| --------- | -------- | --------------------------------------------------------------------- |
| `params`  | `object` | Query parameters. `customer_id` is required; other keys are optional. |

Supported `params` keys:

| Key           | Type      | Description                                                                        |
| ------------- | --------- | ---------------------------------------------------------------------------------- |
| `customer_id` | `number`  | **Required.** The server authorizes on this and returns 403 when it is absent.     |
| `form_id`     | `string`  | Filter by form UUID.                                                               |
| `search`      | `string`  | Search term.                                                                       |
| `order`       | `string`  | `'asc'` or `'desc'` (server default: `desc`).                                      |
| `order_by`    | `string`  | `'title'`, `'updated_at'`, or `'submission_count'` (server default: `created_at`). |
| `archived`    | `boolean` | Filter by archived state.                                                          |
| `active`      | `boolean` | Filter by active state.                                                            |
| `page`        | `number`  | Page number (server default: 1).                                                   |
| `items`       | `number`  | Items per page (server default: 50, max: 100).                                     |

**Returns:** `Promise<object>` — `{ results, page_info }` where `results` is an array of form objects and `page_info` is `{ count, pages, page, items }`.

---

### getFormById(formId)

Get a single form by UUID. Unlike `getForm`, this returns any of the customer's forms, including archived and inactive ones. Requires a scoped API key with the `forms` scope.

| Parameter | Type     | Description                   |
| --------- | -------- | ----------------------------- |
| `formId`  | `string` | UUID of the form to retrieve. |

**Returns:** `Promise<object>` — the form object.

---

### createForm(formAttributes)

Create a new form. Requires a scoped API key with the `forms` scope.

| Parameter        | Type     | Description                              |
| ---------------- | -------- | ---------------------------------------- |
| `formAttributes` | `object` | Attributes for the new form (see below). |

Supported `formAttributes` keys:

| Key                            | Type      | Required | Description                                  |
| ------------------------------ | --------- | -------- | -------------------------------------------- |
| `title`                        | `string`  | Yes      | Form title.                                  |
| `form_json`                    | `object`  | Yes      | JSON schema describing form fields.          |
| `customer_id`                  | `number`  | Yes      | Owning customer ID.                          |
| `version`                      | `number`  | Yes      | Form version number.                         |
| `description`                  | `string`  | No       | Optional description.                        |
| `form_html`                    | `string`  | No       | Renderable HTML for the form.                |
| `form_css`                     | `string`  | No       | CSS styles for the form.                     |
| `recipient`                    | `string`  | No       | Recipient of form submissions.               |
| `signable`                     | `boolean` | No       | Whether the form includes a signature field. |
| `signature_confirmation_label` | `string`  | No       | Label for signature confirmation.            |
| `subscription_list_id`         | `string`  | No       | Legacy subscription list ID (see below).     |
| `type`                         | `string`  | No       | Form type classification.                    |
| `active`                       | `boolean` | No       | Whether the form accepts submissions.        |
| `submission_count`             | `number`  | No       | Initial submission count.                    |

Only provided keys are sent.

`subscription_list_id` links the form to a legacy Paubox Marketing subscription list. Forms already linked this way keep working. To link a new form to a Marketing segment in the Paubox Email API, call `POST https://api.paubox.com/v1/email/segments/{id}/forms` with the segment id and `{ "form_id": "<form id>" }` instead.

**Returns:** `Promise<object>` — `{ id }` with the UUID of the new form.

---

### updateForm(formId, updates)

Update an existing form. Issued as an HTTP `PUT`, but with merge semantics: only the provided keys are changed; omitted keys are left unchanged server-side. Requires a scoped API key with the `forms` scope.

| Parameter | Type     | Description                             |
| --------- | -------- | --------------------------------------- |
| `formId`  | `string` | UUID of the form to update.             |
| `updates` | `object` | At least one updatable key (see below). |

Updatable keys: `title`, `description`, `form_json`, `recipient`, `active`, `subscription_list_id` (legacy; see [createForm](#createformformattributes)).

**Returns:** `Promise<object>` — `{ detail, form_id }`.

---

### archiveForm(formId)

Archive a form. The server also sets `active` to `false`. Requires a scoped API key with the `forms` scope.

| Parameter | Type     | Description                  |
| --------- | -------- | ---------------------------- |
| `formId`  | `string` | UUID of the form to archive. |

**Returns:** `Promise<object>` — `{ detail }`.

---

### unarchiveForm(formId)

Unarchive a previously archived form. Requires a scoped API key with the `forms` scope.

| Parameter | Type     | Description                    |
| --------- | -------- | ------------------------------ |
| `formId`  | `string` | UUID of the form to unarchive. |

**Returns:** `Promise<object>` — `{ detail }`.

---

### copyForm(formId, title)

Copy an existing form to a new form with the given title. The copy gets a fresh `id`, a `null` `vanity_url`, and a `submission_count` of 0. Requires a scoped API key with the `forms` scope.

| Parameter | Type     | Description               |
| --------- | -------- | ------------------------- |
| `formId`  | `string` | UUID of the form to copy. |
| `title`   | `string` | Title for the new form.   |

**Returns:** `Promise<object>` — the new form object.

---

### getFormStats(customerId)

Get aggregate form statistics for a customer. Requires a scoped API key with the `forms` scope.

| Parameter    | Type      | Description                                                           |
| ------------ | --------- | --------------------------------------------------------------------- |
| `customerId` | `number?` | Optional; when omitted the server defaults to the API key's customer. |

**Returns:** `Promise<object>` — `{ active_form_count, total_submission_count, submissions_last_7_days }`.

---

### listSubmissions(formId, params)

List a form's submissions with optional filtering, ordering, and pagination. Requires a scoped API key with the `forms` scope.

| Parameter | Type      | Description                                                         |
| --------- | --------- | ------------------------------------------------------------------- |
| `formId`  | `string`  | UUID of the form whose submissions to list.                         |
| `params`  | `object?` | Optional query parameters; only provided keys are sent (see below). |

Supported `params` keys:

| Key             | Type     | Description                                         |
| --------------- | -------- | --------------------------------------------------- |
| `submission_id` | `string` | Filter to a single submission UUID.                 |
| `order_by`      | `string` | `'submitter_email'` (server default: `created_at`). |
| `order`         | `string` | `'asc'` or `'desc'`.                                |
| `page`          | `number` | Page number.                                        |
| `items`         | `number` | Items per page (max: 100).                          |

**Returns:** `Promise<object>` — `{ data, total, page, items }` where `data` is an array of submission objects (`id`, `form_id`, `form_data` (JSON string), `storage_type`, `storage_url`, `submitter_email`, `recipients`, `attachment_name`, `attachment_url`, `attachment_type`, `attachment`, `created_at`).

---

### exportSubmissionsCsv(formId, submissionId)

Export a form's submissions as CSV (a `Created At` column followed by the form's field labels). Requires a scoped API key with the `forms` scope.

| Parameter      | Type      | Description                                                |
| -------------- | --------- | ---------------------------------------------------------- |
| `formId`       | `string`  | UUID of the form whose submissions to export.              |
| `submissionId` | `string?` | Optional; when provided, only that submission is exported. |

**Returns:** `Promise<string>` — the CSV content.

---

### exportSubmissionPdf(formId, submissionId)

Export a single submission as a PDF. Requires a scoped API key with the `forms` scope.

| Parameter      | Type     | Description                                 |
| -------------- | -------- | ------------------------------------------- |
| `formId`       | `string` | UUID of the form the submission belongs to. |
| `submissionId` | `string` | UUID of the submission to export.           |

**Returns:** `Promise<Buffer | ArrayBuffer>` — the binary PDF content.

---

## webhookService

Create a service instance for the Paubox webhooks service.

Every method requires a **scoped API key**, passed as `{ apiKey }` to `pbMail.webhookService()` or via the `WEBHOOKS_API_KEY` environment variable. It is sent as `Authorization: Bearer <key>` — the same scheme as Forms, and a different one from the Email API's `Token token=`.

```javascript
const pbMail = require('paubox-node');
const service = pbMail.webhookService({ apiKey: 'your-scoped-api-key' });
```

Calling any method without an API key throws an error before a request is made.

Base URL: `https://api.paubox.com/v1/webhooks` (override with `{ baseURL }` or `WEBHOOKS_BASE_URL`)

Which events a key may subscribe to is decided by its scopes. Subscribing to an event the key is not scoped for returns `403`; an unrecognised event returns `422`.

**Available events**

| Event                            | Fires when                        |
| -------------------------------- | --------------------------------- |
| `forms.submission.created`       | A form submission is received     |
| `api_mail_log_delivered`         | An Email API message is delivered |
| `api_mail_log_opened`            | A delivered message is opened     |
| `api_mail_log_temporary_failure` | Delivery fails temporarily        |
| `api_mail_log_permanent_failure` | Delivery fails permanently        |
| `email.inbound.received`         | Inbound mail is received          |

The four Email API events keep their legacy `api_mail_log_` names, so a receiver written
against the old Email API webhooks keeps working unchanged. Note these are the names on
the wire: `delivered` or `failed` on their own are rejected as unknown.

The SDK does not check these names. The catalog lives in the service, so an event added
later works here without upgrading the SDK.

> **Breaking change.** These five methods previously lived on `emailService` and targeted the legacy Email API at `/v1/email/webhook_endpoints` with **integer** ids and `Token token=` auth. They now live on `webhookService`, target the webhooks service, and take **UUID** ids. Move the calls across; the names are unchanged.

---

### listWebhookEndpoints(params)

List the endpoints this key can act on. Endpoints carrying an event the key is not scoped for are filtered out by the service.

| Parameter      | Type     | Description                 |
| -------------- | -------- | --------------------------- |
| `params.page`  | `number` | Optional. Page number.      |
| `params.items` | `number` | Optional. Results per page. |

**Returns:** `Promise<object>` — `{ data, page_info }`.

`page_info.count` is the **total** number of matching endpoints, not the length of the returned page.

---

### createWebhookEndpoint(params)

Subscribe a URL to one or more events.

| Parameter           | Type       | Description                                           |
| ------------------- | ---------- | ----------------------------------------------------- |
| `params.target_url` | `string`   | Required. Must be an `https` URL on a public address. |
| `params.events`     | `string[]` | Required. Non-empty.                                  |

**Returns:** `Promise<object>` — the created endpoint, including `signing_secret`.

`signing_secret` is returned **only here**. It is absent from `getWebhookEndpoint` and `listWebhookEndpoints`; a lost secret means replacing the endpoint.

```javascript
const created = await service.createWebhookEndpoint({
  target_url: 'https://hooks.example.com/paubox',
  events: ['forms.submission.created'],
});
// persist created.signing_secret now
```

Event names are **not** validated client-side: the catalog belongs to the service and grows without an SDK release.

---

### getWebhookEndpoint(endpointId)

| Parameter    | Type     | Description           |
| ------------ | -------- | --------------------- |
| `endpointId` | `string` | UUID of the endpoint. |

**Returns:** `Promise<object>` — the endpoint: `id`, `target_url`, `status`, `events`, `created_at`, `updated_at`.

A malformed UUID and another tenant's id both return `404` with the same message — the service gives no existence oracle.

---

### updateWebhookEndpoint(endpointId, updates)

Partial update: only the provided fields are sent, so changing `target_url` leaves `events` and `status` untouched.

| Parameter            | Type       | Description                        |
| -------------------- | ---------- | ---------------------------------- |
| `endpointId`         | `string`   | UUID of the endpoint.              |
| `updates.target_url` | `string`   | Optional.                          |
| `updates.status`     | `string`   | Optional. `active` or `disabled`.  |
| `updates.events`     | `string[]` | Optional. Replaces the event list. |

**Returns:** `Promise<object>` — the updated endpoint.

---

### deleteWebhookEndpoint(endpointId)

Delete an endpoint, stopping every event on it. The service answers `204` with no body.

**Returns:** `Promise<void>`

---

### Webhook errors

Failures reject with an `Error` carrying `status` and a trimmed `response`. The service's own message is promoted onto `error.message`, so a caller sees `target_url: must be an https URL` rather than `Request failed with status code 422`.

Note a duplicate `target_url` is **`422`, not `409`**.

---

## message(options)

Construct an email message.

```javascript
const msg = pbMail.message(options);
```

| Option                    | Type       | Required | Description                                                                     |
| ------------------------- | ---------- | -------- | ------------------------------------------------------------------------------- |
| `from`                    | `string`   | Yes      | Sender address.                                                                 |
| `to`                      | `string[]` | Yes      | Recipient addresses.                                                            |
| `subject`                 | `string`   | No       | Email subject line.                                                             |
| `text_content`            | `string`   | No\*     | Plain-text body. At least one of `text_content` or `html_content` is required.  |
| `html_content`            | `string`   | No\*     | HTML body. At least one of `text_content` or `html_content` is required.        |
| `reply_to`                | `string`   | No       | Reply-to address.                                                               |
| `cc`                      | `string[]` | No       | CC addresses.                                                                   |
| `bcc`                     | `string[]` | No       | BCC addresses.                                                                  |
| `allowNonTLS`             | `boolean`  | No       | Allow delivery over non-TLS connections (default: `false`).                     |
| `forceSecureNotification` | `boolean`  | No       | Force secure portal notification instead of inline delivery.                    |
| `list_unsubscribe`        | `string`   | No       | `List-Unsubscribe` header value.                                                |
| `list_unsubscribe_post`   | `string`   | No       | `List-Unsubscribe-Post` header value.                                           |
| `custom_headers`          | `object`   | No       | Key-value pairs; keys must start with `X-` or `x-`.                             |
| `attachments`             | `object[]` | No       | Array of `{ fileName, contentType, content }` objects (base64-encoded content). |

---

## templatedMessage(options)

Construct a templated email message.

```javascript
const msg = pbMail.templatedMessage(options);
```

Accepts the same options as `message()`, plus:

| Option            | Type     | Required | Description                                                           |
| ----------------- | -------- | -------- | --------------------------------------------------------------------- |
| `template_name`   | `string` | Yes      | Name of the dynamic template to use.                                  |
| `template_values` | `object` | Yes      | Key-value pairs substituted into the template's Handlebars variables. |
