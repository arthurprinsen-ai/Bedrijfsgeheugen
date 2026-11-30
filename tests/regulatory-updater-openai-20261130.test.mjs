import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const harness = `
import importlib.util, io, json, os, sys, tempfile, datetime, urllib.error, urllib.request
spec = importlib.util.spec_from_file_location('updater', os.path.abspath('tools/regulatory-interpretation-update.py'))
updater = importlib.util.module_from_spec(spec); spec.loader.exec_module(updater)
os.chdir(tempfile.mkdtemp()); os.mkdir('data')
os.environ['OPENAI_API_KEY'] = 'test-key'
mode = sys.argv[1]
today = datetime.date.today().isoformat()
answer = {'peildatum': 'x', 'peildatumISO': today, 'fines': {}, 'stats': {},
          'deadlines': [{'date': '2027-01-0%d' % i, 'label': 'l', 'kort': 'k'} for i in range(1, 6)]}
def fake(request, timeout):
    assert request.full_url == 'https://api.openai.com/v1/responses'
    sent = json.loads(request.data)
    assert sent['store'] is False and sent['tool_choice'] == 'required'
    if mode == 'http':
        raise urllib.error.HTTPError(request.full_url, 400, 'Bad Request', {}, io.BytesIO(b'{"error":"insufficient_quota"}'))
    items = [{'type': 'message', 'content': [{'type': 'output_text', 'text': json.dumps(answer)}]}]
    if mode == 'ok':
        items.insert(0, {'type': 'web_search_call'})
    return io.BytesIO(json.dumps({'status': 'completed', 'output': items}).encode())
urllib.request.urlopen = fake
code = updater.main()
print('EXIT', code, os.path.exists(updater.BESTAND))
`;
const run = mode => execFileSync('python3', ['-B', '-c', harness, mode], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

test('a searched, valid answer writes the regulation file', () => {
  assert.match(run('ok'), /EXIT 0 True/);
});

test('an HTTP failure reports the provider cause and writes nothing', () => {
  const out = run('http');
  assert.match(out, /OPENAI_REGULATION_HTTP_400: .*insufficient_quota/);
  assert.match(out, /EXIT 1 False/);
  assert.doesNotMatch(out, /test-key/);
});

test('an answer without a web search is rejected', () => {
  assert.throws(() => run('nosearch'), /OPENAI_REGULATION_WEB_SEARCH_MISSING/);
});

test('the workflow passes only the OpenAI key', () => {
  const workflow = fs.readFileSync('.github/workflows/regelgeving-bijwerken.yml', 'utf8');
  assert.match(workflow, /OPENAI_API_KEY: \$\{\{ secrets\.OPENAI_API_KEY \}\}/);
  assert.doesNotMatch(workflow, /ANTHROPIC/);
});
