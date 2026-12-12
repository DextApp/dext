const { utils } = require('dext-core-utils');

const Conf = utils.conf;

const raw = process.argv[2] || '{}';
let payload = {};

try {
  payload = JSON.parse(raw);
} catch (err) {
  process.exit(1);
}

const key = payload.key;
const value = payload.value;

if (!key) {
  process.exit(1);
}

const config = new Conf();
config.set(key, value);
