'use strict';

const apiHelper = require('./apiHelper.js');
const Stream = require('stream');
const FormData = require('form-data');

class emailService {
  constructor(config) {
    config = Object.assign(
      {
        apiKey: process.env.API_KEY,
      },
      config,
    );

    if (!config.apiKey) {
      throw new Error('apiKey is missing.');
    }
    this.apiKey = config.apiKey;
    this.protocol = 'https:';
    this.host = 'api.paubox.com';
    this.port = 443;
    this.version = 'v1';
    this.baseURL = `${this.protocol}//${this.host}/${this.version}/email/`;

    this.apiHelper = apiHelper(`Token token=${this.apiKey}`);
  }

  // public methods

  // Get the disposition of an email message with a given sourceTrackingId
  //
  // https://docs.paubox.com/email-api/message-receipt
  //
  // sourceTrackingId is the sourceTrackingId of the message which is returned from the sendMessage or sendBulkMessages
  // methods.
  //
  // returns a promise that resolves to the response from the API
  //
  async getEmailDisposition(sourceTrackingId) {
    const response = await this.apiHelper.get(
      this.baseURL,
      `/message_receipt?sourceTrackingId=${sourceTrackingId}`,
    );

    if (response.data == null && response.sourceTrackingId == null && response.errors == null) {
      throw response;
    }
    if (response?.data?.message?.message_deliveries?.length > 0) {
      for (let message_deliveries of response.data.message.message_deliveries) {
        if (message_deliveries.status.openedStatus == null) {
          message_deliveries.status.openedStatus = 'unopened';
        }
      }
    }

    return response;
  }

  // Send an email message
  //
  // https://docs.paubox.com/email-api/messages
  //
  // msg is a Message object
  //
  // This method is for sending (non-templated) Messages. For templated messages, use sendTemplatedMessage() instead.
  //
  // returns a promise that resolves to the response from the API
  //
  async sendMessage(msg) {
    if (!msg || typeof msg.toJSON !== 'function') {
      throw new Error('Message must implement toJSON()');
    }
    var requestBody = {
      data: {
        message: msg.toJSON(),
      },
    };

    const response = await this.apiHelper.post(this.baseURL, '/messages', requestBody);

    if (response.data == null && response.sourceTrackingId == null && response.errors == null) {
      throw response;
    }

    return response;
  }

  // Send a templated email message
  //
  // https://docs.paubox.com/email-api/templated-messages
  //
  // msg is a TemplatedMessage object
  //
  // This method is for sending TemplatedMessages. For non-templated messages, use sendMessage() instead.
  //
  // returns a promise that resolves to the response from the API
  //
  async sendTemplatedMessage(msg) {
    if (
      !msg ||
      typeof msg.toJSON !== 'function' ||
      typeof msg.templateName !== 'string' ||
      typeof msg.templateValues !== 'object'
    ) {
      throw new Error(
        'Message must implement toJSON(), have a templateName (string), and templateValues (object)',
      );
    }

    var requestBody = {
      data: {
        template_name: msg.templateName,
        template_values: JSON.stringify(msg.templateValues),
        message: msg.toJSON(),
      },
    };

    const response = await this.apiHelper.post(this.baseURL, '/templated_messages', requestBody);

    if (response.data == null && response.sourceTrackingId == null && response.errors == null) {
      throw response;
    }

    return response;
  }

  // Send multiple email messages
  //
  // https://docs.paubox.com/email-api/bulk-messages
  //
  // messages is an array of Message objects
  //
  // returns a promise that resolves to the response from the API
  //
  async sendBulkMessages(messages) {
    const requestBody = {
      data: {
        messages: messages.map((message) => message.toJSON()),
      },
    };

    const response = await this.apiHelper.post(this.baseURL, '/bulk_messages', requestBody);

    if (response.data == null && response.messages == null && response.errors == null) {
      throw response;
    }

    return response;
  }

  // Create a dynamic template
  //
  // https://docs.paubox.com/email-api/dynamic-templates/create
  //
  // templateName is the name of the template
  //
  // templateContent can be:
  //   - a string of the template content
  //   - a Buffer containing the template content
  //   - a Stream (for streaming uploads)
  //
  // returns a promise that resolves to the response from the API
  //
  async createDynamicTemplate(templateName, templateContent) {
    const requestBody = this.createFormData(templateName, templateContent);

    const response = await this.apiHelper.post(this.baseURL, '/dynamic_templates', requestBody);

    if (
      response.message == null &&
      response.params == null &&
      response.errors == null &&
      response.error == null
    ) {
      throw response;
    }

    return response;
  }

  // Update a dynamic template
  //
  // https://docs.paubox.com/email-api/dynamic-templates/update
  //
  // templateId is the id of the template as returned from the listDynamicTemplates method
  //
  // templateName is the new name of the template
  //
  // templateContent is the new content of the template and can be:
  //   - a string of the template content
  //   - a Buffer containing the template content
  //   - a Stream (for streaming uploads)
  //
  // returns a promise that resolves to the response from the API
  //
  async updateDynamicTemplate(templateId, templateName = null, templateContent = null) {
    if (!templateName && !templateContent) {
      return Promise.reject(
        new Error('At least one of templateName or templateContent must be provided'),
      );
    }

    const requestBody = this.createFormData(templateName, templateContent);

    const response = await this.apiHelper.patch(
      this.baseURL,
      `/dynamic_templates/${templateId}`,
      requestBody,
    );

    if (
      response.message == null &&
      response.params == null &&
      response.errors == null &&
      response.error == null
    ) {
      throw response;
    } else if (response.error) {
      throw new Error(response.error);
    }

    return response;
  }

  // List dynamic templates
  //
  // https://docs.paubox.com/email-api/dynamic-templates
  //
  // returns a promise that resolves to the response from the API
  //
  async listDynamicTemplates() {
    const response = await this.apiHelper.get(this.baseURL, '/dynamic_templates');

    if (response instanceof Array) {
      return response;
    }

    throw response;
  }

  // Get a dynamic template
  //
  // https://docs.paubox.com/email-api/dynamic-templates/get
  //
  // templateId is the id of the template as returned from the listDynamicTemplates method
  //
  // returns a promise that resolves to the response from the API
  //
  async getDynamicTemplate(templateId) {
    const response = await this.apiHelper.get(this.baseURL, `/dynamic_templates/${templateId}`);

    if (response.error) {
      throw new Error(response.error);
    }

    if (typeof response !== 'object') {
      throw new Error(response);
    }

    const expectedKeys = ['id', 'name', 'api_customer_id', 'body'];

    if (!expectedKeys.every((key) => key in response)) {
      throw new Error(response);
    }

    return response;
  }

  // Delete a dynamic template
  //
  // https://docs.paubox.com/email-api/dynamic-templates/delete
  //
  // templateId is the id of the template as returned from the listDynamicTemplates method
  //
  // returns a promise that resolves to the response from the API
  //
  async deleteDynamicTemplate(templateId) {
    const response = await this.apiHelper.delete(this.baseURL, `/dynamic_templates/${templateId}`);

    if (response.error) {
      throw new Error(response.error);
    }

    if (!response.message) {
      throw response;
    }

    return response;
  }

  async scheduleMessage(msg, scheduledAt) {
    if (!msg || typeof msg.toJSON !== 'function') {
      throw new Error('Message must implement toJSON()');
    }
    if (!scheduledAt) {
      throw new Error('scheduledAt is required');
    }

    var requestBody = {
      data: {
        message: msg.toJSON(),
        scheduled_at: scheduledAt,
      },
    };

    const response = await this.apiHelper.post(this.baseURL, '/schedule', requestBody);

    if (response.data == null && response.sourceTrackingId == null && response.errors == null) {
      throw response;
    }

    return response;
  }

  async getScheduledMessage(sourceTrackingId) {
    if (!sourceTrackingId) {
      throw new Error('sourceTrackingId is required');
    }

    const response = await this.apiHelper.get(this.baseURL, `/schedule/${sourceTrackingId}`);

    if (response.state == null && response.errors == null) {
      throw response;
    }

    return response;
  }

  async rescheduleMessage(sourceTrackingId, scheduledAt) {
    if (!sourceTrackingId) {
      throw new Error('sourceTrackingId is required');
    }
    if (!scheduledAt) {
      throw new Error('scheduledAt is required');
    }

    var requestBody = {
      scheduled_at: scheduledAt,
    };

    const response = await this.apiHelper.patch(
      this.baseURL,
      `/schedule/${sourceTrackingId}`,
      requestBody,
    );

    if (response.data == null && response.sourceTrackingId == null && response.errors == null) {
      throw response;
    }

    return response;
  }

  async cancelScheduledMessage(sourceTrackingId) {
    if (!sourceTrackingId) {
      throw new Error('sourceTrackingId is required');
    }

    const response = await this.apiHelper.post(
      this.baseURL,
      `/schedule/${sourceTrackingId}/cancel`,
      {},
    );

    if (response.state == null && response.data == null && response.errors == null) {
      throw response;
    }

    return response;
  }

  async listReceivingDomains() {
    return this.apiHelper.get(this.baseURL, '/receiving/domains');
  }

  async createReceivingDomain(slug) {
    const body = slug != null ? { slug } : {};
    return this.apiHelper.post(this.baseURL, '/receiving/domains', body);
  }

  async getReceivingDomain(id) {
    return this.apiHelper.get(this.baseURL, `/receiving/domains/${id}`);
  }

  async deleteReceivingDomain(id) {
    return this.apiHelper.delete(this.baseURL, `/receiving/domains/${id}`);
  }

  async listReceivingMailboxes(domainId) {
    return this.apiHelper.get(this.baseURL, `/receiving/domains/${domainId}/mailboxes`);
  }

  async createReceivingMailbox(domainId, name, password, quotaBytes) {
    const body = { name, password };
    if (quotaBytes != null) {
      body.quota_bytes = quotaBytes;
    }
    return this.apiHelper.post(this.baseURL, `/receiving/domains/${domainId}/mailboxes`, body);
  }

  async getReceivingMailbox(domainId, mailboxId) {
    return this.apiHelper.get(
      this.baseURL,
      `/receiving/domains/${domainId}/mailboxes/${mailboxId}`,
    );
  }

  async deleteReceivingMailbox(domainId, mailboxId) {
    return this.apiHelper.delete(
      this.baseURL,
      `/receiving/domains/${domainId}/mailboxes/${mailboxId}`,
    );
  }

  async listReceivedEmails(options = {}) {
    const params = new URLSearchParams();
    if (options.limit != null) params.set('limit', options.limit);
    if (options.after != null) params.set('after', options.after);
    if (options.before != null) params.set('before', options.before);
    if (options.search != null) params.set('search', options.search);
    if (options.sort != null) params.set('sort', options.sort);
    if (options.ascending != null) params.set('ascending', options.ascending);
    const qs = params.toString();
    return this.apiHelper.get(this.baseURL, `/receiving${qs ? `?${qs}` : ''}`);
  }

  async getReceivedEmail(emailId) {
    return this.apiHelper.get(this.baseURL, `/receiving/${emailId}`);
  }

  async getReceivedEmailAttachment(emailId, attachmentId) {
    const { data, headers } = await this.apiHelper.getBinary(
      this.baseURL,
      `/receiving/${emailId}/attachments/${attachmentId}`,
    );

    return {
      content: data,
      content_type: headers['content-type'] || null,
      filename: parseContentDispositionFilename(headers['content-disposition']),
    };
  }

  async listContacts(params = {}) {
    return this._marketingRequest('get', '/contacts', params);
  }

  async createContact(params) {
    return this._marketingRequest('post', '/contacts', null, params);
  }

  async getContact(contact) {
    return this._marketingRequest('get', `/contacts/${pathSegment('contact', contact)}`);
  }

  async updateContact(contact, updates) {
    return this._marketingRequest(
      'patch',
      `/contacts/${pathSegment('contact', contact)}`,
      null,
      updates,
    );
  }

  async deleteContact(contact) {
    return this._marketingRequest('delete', `/contacts/${pathSegment('contact', contact)}`);
  }

  async restoreContact(contact) {
    return this._marketingRequest(
      'post',
      `/contacts/${pathSegment('contact', contact)}/restore`,
      null,
      {},
    );
  }

  async listContactSegments(contact, params = {}) {
    return this._marketingRequest(
      'get',
      `/contacts/${pathSegment('contact', contact)}/segments`,
      params,
    );
  }

  async addContactToSegment(contact, segmentId) {
    return this._marketingRequest(
      'post',
      `/contacts/${pathSegment('contact', contact)}/segments/${pathSegment(
        'segmentId',
        segmentId,
      )}`,
      null,
      {},
    );
  }

  async removeContactFromSegment(contact, segmentId) {
    return this._marketingRequest(
      'delete',
      `/contacts/${pathSegment('contact', contact)}/segments/${pathSegment(
        'segmentId',
        segmentId,
      )}`,
    );
  }

  async listContactTopics(contact, params = {}) {
    return this._marketingRequest(
      'get',
      `/contacts/${pathSegment('contact', contact)}/topics`,
      params,
    );
  }

  async updateContactTopics(contact, params) {
    return this._marketingRequest(
      'patch',
      `/contacts/${pathSegment('contact', contact)}/topics`,
      null,
      params,
    );
  }

  async listContactActivity(contact, params = {}) {
    return this._marketingRequest(
      'get',
      `/contacts/${pathSegment('contact', contact)}/activity`,
      params,
    );
  }

  async getContactEngagement(contact) {
    return this._marketingRequest('get', `/contacts/${pathSegment('contact', contact)}/engagement`);
  }

  async listContactConsentHistory(contact, params = {}) {
    return this._marketingRequest(
      'get',
      `/contacts/${pathSegment('contact', contact)}/consent-history`,
      params,
    );
  }

  async listContactProperties(params = {}) {
    return this._marketingRequest('get', '/contact-properties', params);
  }

  async createContactProperty(params) {
    return this._marketingRequest('post', '/contact-properties', null, params);
  }

  async getContactProperty(id) {
    return this._marketingRequest('get', `/contact-properties/${pathSegment('id', id)}`);
  }

  async updateContactProperty(id, updates) {
    return this._marketingRequest(
      'patch',
      `/contact-properties/${pathSegment('id', id)}`,
      null,
      updates,
    );
  }

  async deleteContactProperty(id) {
    return this._marketingRequest('delete', `/contact-properties/${pathSegment('id', id)}`);
  }

  async listContactImports(params = {}) {
    return this._marketingRequest('get', '/contacts/imports', params);
  }

  async createContactImport(params) {
    return this._marketingRequest('post', '/contacts/imports', null, params);
  }

  async getContactImport(id) {
    return this._marketingRequest('get', `/contacts/imports/${pathSegment('id', id)}`);
  }

  async previewContactImport(id) {
    return this._marketingRequest('get', `/contacts/imports/${pathSegment('id', id)}/preview`);
  }

  async startContactImport(id, params) {
    return this._marketingRequest(
      'post',
      `/contacts/imports/${pathSegment('id', id)}/start`,
      null,
      params,
    );
  }

  async listSegments(params = {}) {
    return this._marketingRequest('get', '/segments', params);
  }

  async createSegment(params) {
    return this._marketingRequest('post', '/segments', null, params);
  }

  async previewSegment(params) {
    return this._marketingRequest('post', '/segments/preview', null, params);
  }

  async getSegmentMetrics(params = {}) {
    return this._marketingRequest('get', '/segments/metrics', params);
  }

  async getSegment(id) {
    return this._marketingRequest('get', `/segments/${pathSegment('id', id)}`);
  }

  async updateSegment(id, updates) {
    return this._marketingRequest('patch', `/segments/${pathSegment('id', id)}`, null, updates);
  }

  async deleteSegment(id) {
    return this._marketingRequest('delete', `/segments/${pathSegment('id', id)}`);
  }

  async listSegmentContacts(id, params = {}) {
    return this._marketingRequest('get', `/segments/${pathSegment('id', id)}/contacts`, params);
  }

  async addFormToSegment(id, formId) {
    pathSegment('formId', formId);
    return this._marketingRequest('post', `/segments/${pathSegment('id', id)}/forms`, null, {
      form_id: formId,
    });
  }

  async removeFormFromSegment(id, formId) {
    return this._marketingRequest(
      'delete',
      `/segments/${pathSegment('id', id)}/forms/${pathSegment('formId', formId)}`,
    );
  }

  async listTopics(params = {}) {
    return this._marketingRequest('get', '/topics', params);
  }

  async createTopic(params) {
    return this._marketingRequest('post', '/topics', null, params);
  }

  async getTopic(id) {
    return this._marketingRequest('get', `/topics/${pathSegment('id', id)}`);
  }

  async updateTopic(id, updates) {
    return this._marketingRequest('patch', `/topics/${pathSegment('id', id)}`, null, updates);
  }

  async deleteTopic(id) {
    return this._marketingRequest('delete', `/topics/${pathSegment('id', id)}`);
  }

  async listEvents(params = {}) {
    return this._marketingRequest('get', '/events', params);
  }

  async createEvent(params) {
    return this._marketingRequest('post', '/events', null, params);
  }

  async sendEvent(params) {
    return this._marketingRequest('post', '/events/send', null, params);
  }

  async getEvent(id) {
    return this._marketingRequest('get', `/events/${pathSegment('id', id)}`);
  }

  async updateEvent(id, updates) {
    return this._marketingRequest('patch', `/events/${pathSegment('id', id)}`, null, updates);
  }

  async deleteEvent(id) {
    return this._marketingRequest('delete', `/events/${pathSegment('id', id)}`);
  }

  async listBroadcasts(params = {}) {
    return this._marketingRequest('get', '/broadcasts', params);
  }

  async createBroadcast(params) {
    return this._marketingRequest('post', '/broadcasts', null, params);
  }

  async getBroadcastMetrics(params = {}) {
    return this._marketingRequest('get', '/broadcasts/metrics', params);
  }

  async getBroadcast(id) {
    return this._marketingRequest('get', `/broadcasts/${pathSegment('id', id)}`);
  }

  async updateBroadcast(id, updates) {
    return this._marketingRequest('patch', `/broadcasts/${pathSegment('id', id)}`, null, updates);
  }

  async deleteBroadcast(id) {
    return this._marketingRequest('delete', `/broadcasts/${pathSegment('id', id)}`);
  }

  async duplicateBroadcast(id) {
    return this._marketingRequest(
      'post',
      `/broadcasts/${pathSegment('id', id)}/duplicate`,
      null,
      {},
    );
  }

  async getBroadcastAudience(id) {
    return this._marketingRequest('get', `/broadcasts/${pathSegment('id', id)}/audience`);
  }

  async previewBroadcast(id, params = {}) {
    return this._marketingRequest(
      'post',
      `/broadcasts/${pathSegment('id', id)}/preview`,
      null,
      params,
    );
  }

  async sendTestBroadcast(id, params) {
    return this._marketingRequest(
      'post',
      `/broadcasts/${pathSegment('id', id)}/test`,
      null,
      params,
    );
  }

  async sendBroadcast(id, params = {}) {
    return this._marketingRequest(
      'post',
      `/broadcasts/${pathSegment('id', id)}/send`,
      null,
      params,
    );
  }

  async cancelBroadcast(id) {
    return this._marketingRequest('post', `/broadcasts/${pathSegment('id', id)}/cancel`, null, {});
  }

  async listBroadcastRecipients(id, type, params = {}) {
    const segment = pathSegment('id', id);
    if (typeof type !== 'string' || !type) {
      throw new Error('type is required');
    }
    const query = Object.assign({ type }, params);
    query.type = type;
    return this._marketingRequest('get', `/broadcasts/${segment}/recipients`, query);
  }

  async listBroadcastClickedLinks(id, params = {}) {
    return this._marketingRequest(
      'get',
      `/broadcasts/${pathSegment('id', id)}/clicked-links`,
      params,
    );
  }

  async listAutomations(params = {}) {
    return this._marketingRequest('get', '/automations', params);
  }

  async createAutomation(params) {
    return this._marketingRequest('post', '/automations', null, params);
  }

  async getAutomationMetrics(params = {}) {
    return this._marketingRequest('get', '/automations/metrics', params);
  }

  async getAutomation(id) {
    return this._marketingRequest('get', `/automations/${pathSegment('id', id)}`);
  }

  async updateAutomation(id, updates) {
    return this._marketingRequest('patch', `/automations/${pathSegment('id', id)}`, null, updates);
  }

  async deleteAutomation(id) {
    return this._marketingRequest('delete', `/automations/${pathSegment('id', id)}`);
  }

  async duplicateAutomation(id) {
    return this._marketingRequest(
      'post',
      `/automations/${pathSegment('id', id)}/duplicate`,
      null,
      {},
    );
  }

  async stopAutomation(id, params = {}) {
    return this._marketingRequest(
      'post',
      `/automations/${pathSegment('id', id)}/stop`,
      null,
      params,
    );
  }

  async listAutomationRuns(id, params = {}) {
    return this._marketingRequest('get', `/automations/${pathSegment('id', id)}/runs`, params);
  }

  async getAutomationRun(id, runId) {
    return this._marketingRequest(
      'get',
      `/automations/${pathSegment('id', id)}/runs/${pathSegment('runId', runId)}`,
    );
  }

  async listExports(params = {}) {
    return this._marketingRequest('get', '/exports', params);
  }

  async createExport(params) {
    return this._marketingRequest('post', '/exports', null, params);
  }

  async getExport(id) {
    return this._marketingRequest('get', `/exports/${pathSegment('id', id)}`);
  }

  async listAuditLog(params = {}) {
    return this._marketingRequest('get', '/audit-log', params);
  }

  async getSettings() {
    return this._marketingRequest('get', '/settings');
  }

  async updateSettings(updates) {
    return this._marketingRequest('patch', '/settings', null, updates);
  }

  async listTemplates(params = {}) {
    return this._marketingRequest('get', '/templates', params);
  }

  async createTemplate(params) {
    return this._marketingRequest('post', '/templates', null, params);
  }

  async getTemplate(template) {
    return this._marketingRequest('get', `/templates/${pathSegment('template', template)}`);
  }

  async updateTemplate(template, updates) {
    return this._marketingRequest(
      'patch',
      `/templates/${pathSegment('template', template)}`,
      null,
      updates,
    );
  }

  async deleteTemplate(template) {
    return this._marketingRequest('delete', `/templates/${pathSegment('template', template)}`);
  }

  async publishTemplate(template) {
    return this._marketingRequest(
      'post',
      `/templates/${pathSegment('template', template)}/publish`,
      null,
      {},
    );
  }

  async duplicateTemplate(template) {
    return this._marketingRequest(
      'post',
      `/templates/${pathSegment('template', template)}/duplicate`,
      null,
      {},
    );
  }

  async renderTemplate(template, params = {}) {
    return this._marketingRequest(
      'post',
      `/templates/${pathSegment('template', template)}/render`,
      null,
      params,
    );
  }

  async revertTemplate(template, versionId) {
    pathSegment('versionId', versionId);
    return this._marketingRequest(
      'post',
      `/templates/${pathSegment('template', template)}/revert`,
      null,
      { version_id: versionId },
    );
  }

  async listTemplateVersions(template, params = {}) {
    return this._marketingRequest(
      'get',
      `/templates/${pathSegment('template', template)}/versions`,
      params,
    );
  }

  async getTemplateVersion(template, versionId) {
    return this._marketingRequest(
      'get',
      `/templates/${pathSegment('template', template)}/versions/${pathSegment(
        'versionId',
        versionId,
      )}`,
    );
  }

  async listTemplateFolders(params = {}) {
    return this._marketingRequest('get', '/template-folders', params);
  }

  async createTemplateFolder(params) {
    return this._marketingRequest('post', '/template-folders', null, params);
  }

  async getTemplateFolder(id) {
    return this._marketingRequest('get', `/template-folders/${pathSegment('id', id)}`);
  }

  async updateTemplateFolder(id, updates) {
    return this._marketingRequest(
      'patch',
      `/template-folders/${pathSegment('id', id)}`,
      null,
      updates,
    );
  }

  async deleteTemplateFolder(id) {
    return this._marketingRequest('delete', `/template-folders/${pathSegment('id', id)}`);
  }

  async listSuppressions(params = {}) {
    return this._marketingRequest('get', '/suppressions', params);
  }

  async createSuppression(params) {
    return this._marketingRequest('post', '/suppressions', null, params);
  }

  async getSuppression(suppression) {
    return this._marketingRequest(
      'get',
      `/suppressions/${pathSegment('suppression', suppression)}`,
    );
  }

  async deleteSuppression(suppression) {
    return this._marketingRequest(
      'delete',
      `/suppressions/${pathSegment('suppression', suppression)}`,
    );
  }

  async addSuppressions(params) {
    return this._marketingRequest('post', '/suppressions/batch/add', null, params);
  }

  async removeSuppressions(params) {
    return this._marketingRequest('post', '/suppressions/batch/remove', null, params);
  }

  async _marketingRequest(method, path, params, body) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params || {})) {
      if (value != null) {
        query.set(key, Array.isArray(value) ? value.join(',') : value);
      }
    }
    const qs = query.toString();
    const url = qs ? `${path}?${qs}` : path;

    if (method === 'post' || method === 'patch') {
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        throw new Error('params is required and must be an object');
      }
    }

    try {
      if (method === 'get' || method === 'delete') {
        return await this.apiHelper[method](this.baseURL, url);
      }
      return await this.apiHelper[method](this.baseURL, url, body);
    } catch (error) {
      throw marketingError(error);
    }
  }

  createFormData(templateName = null, templateContent = null) {
    const formData = new FormData();

    if (templateName) {
      formData.append('data[name]', templateName);
    }

    if (templateContent) {
      if (Buffer.isBuffer(templateContent)) {
        // For Buffer, we can append directly
        formData.append('data[body]', templateContent, {
          filename: `${templateName || 'template'}.hbs`,
          contentType: 'text/x-handlebars-template',
        });
      } else if (templateContent instanceof Stream) {
        // For Stream, append directly
        formData.append('data[body]', templateContent, {
          filename: `${templateName || 'template'}.hbs`,
          contentType: 'text/x-handlebars-template',
        });
      } else if (typeof templateContent === 'string') {
        // For string, convert to Buffer first
        formData.append('data[body]', Buffer.from(templateContent), {
          filename: `${templateName || 'template'}.hbs`,
          contentType: 'text/x-handlebars-template',
        });
      } else {
        throw new Error('templateContent must be a Buffer, Stream, or string');
      }
    }

    return formData;
  }
}

function pathSegment(name, value) {
  if (value === undefined || value === null || value === '') {
    throw new Error(`${name} is required`);
  }
  if (typeof value !== 'string') {
    throw new Error(`${name} must be a string`);
  }
  if (value === '.' || value === '..') {
    throw new Error(`${name} is invalid`);
  }
  return encodeURIComponent(value);
}

function marketingError(error) {
  if (!error || typeof error !== 'object') {
    return error;
  }
  const data = error.response && error.response.data;
  const body = data && typeof data === 'object' ? data : {};
  const first =
    Array.isArray(body.errors) && body.errors[0] && typeof body.errors[0] === 'object'
      ? body.errors[0]
      : {};
  const text = (value) => (typeof value === 'string' && value ? value : null);
  const safe = new Error(
    text(body.message) ||
      text(first.details) ||
      text(first.title) ||
      error.message ||
      'Paubox Email API request failed',
  );
  safe.name = text(body.name) || text(first.title) || error.name || 'Error';
  if (text(first.title)) {
    safe.title = first.title;
  }
  if (text(first.details)) {
    safe.details = first.details;
  }
  if (first.code !== undefined) {
    safe.code = first.code;
  } else if (error.code !== undefined) {
    safe.code = error.code;
  }
  if (error.response) {
    safe.status = error.response.status;
    safe.response = {
      status: error.response.status,
      statusText: error.response.statusText,
      data: error.response.data,
    };
  }
  return safe;
}

function parseContentDispositionFilename(disposition) {
  if (typeof disposition !== 'string') {
    return null;
  }
  const match = /filename\s*=\s*(?:"([^"]*)"|([^;]+))/i.exec(disposition);
  if (!match) {
    return null;
  }
  const filename = (match[1] != null ? match[1] : match[2]).trim();
  return filename || null;
}

module.exports = function (options) {
  return new emailService(options);
};
