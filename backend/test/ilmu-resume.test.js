import assert from 'node:assert/strict';
import test from 'node:test';
import JSZip from 'jszip';
import { DeepSeekOcrError } from '../src/ai/deepseek-ocr.js';
import { createIlmuResumeClient } from '../src/ai/ilmu-resume.js';
import { loadConfig } from '../src/config.js';

async function docx(text) {
  const zip = new JSZip();
  zip.file('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  zip.file('_rels/.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  zip.file('word/document.xml', `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>${text}</w:t></w:r></w:p></w:body></w:document>`);
  return zip.generateAsync({ type: 'nodebuffer' });
}
const DOCX_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
function harness(reply) {
  const calls = [];
  const config = { ...loadConfig({ AI_PROVIDER: 'ilmu', AI_API_KEY: 'test-key' }).ai };
  const client = createIlmuResumeClient(config, {
    fetchImpl: async (url, init) => {
      calls.push({ url, init, body: JSON.parse(init.body) });
      return reply();
    }
  });
  return { client, calls };
}
const ok = content => () => new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content } }] }), { status: 200 });

test('ILMU resume client sends the document text to chat completions and parses the JSON', async () => {
  const h = harness(ok('{"personalInfo":{"fullName":"Aina"}}'));
  const result = await h.client.extract({ buffer: await docx('Aina Rahman, Excel'), filename: 'r.docx', mimetype: DOCX_TYPE, prompt: 'Extract.' });
  assert.deepEqual(result, { personalInfo: { fullName: 'Aina' } });
  assert.equal(h.calls[0].url, 'https://api.ilmu.ai/v1/chat/completions');
  assert.equal(h.calls[0].init.headers.authorization, 'Bearer test-key');
  assert.equal(h.calls[0].body.model, 'ilmu-glm-5.3');
  assert.match(h.calls[0].body.messages[1].content, /Aina Rahman, Excel/);
});

test('ILMU resume client rejects documents without readable text before calling the API', async () => {
  const h = harness(ok('{}'));
  await assert.rejects(h.client.extract({ buffer: await docx(' '), filename: 'r.docx', mimetype: DOCX_TYPE, prompt: 'x' }),
    error => error instanceof DeepSeekOcrError && error.reason === 'document');
  assert.equal(h.calls.length, 0);
});

test('ILMU resume client maps provider failures to busy, unavailable and incomplete answers', async () => {
  const file = async () => ({ buffer: await docx('Aina'), filename: 'r.docx', mimetype: DOCX_TYPE, prompt: 'x' });
  const busy = harness(() => new Response('{}', { status: 429 }));
  await assert.rejects(busy.client.extract(await file()), error => error.reason === 'busy');
  const down = harness(() => new Response('{}', { status: 401 }));
  await assert.rejects(down.client.extract(await file()), error => error.reason === 'unavailable');
  const cut = harness(() => new Response(JSON.stringify({ choices: [{ finish_reason: 'length', message: { content: '{' } }] }), { status: 200 }));
  await assert.rejects(cut.client.extract(await file()), error => error.reason === 'unavailable');
});
