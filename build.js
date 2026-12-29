// Builds the website folder and the offline ZIP into dist/. Usage: npm run build
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { version } = require('./package.json');

const ROOT = __dirname;
const DIST = path.join(ROOT, 'dist');
const SITE_DIR = 'pdf-birlestirici'; // also the address: https://example.com/pdf-birlestirici/
const APP_NAME = 'pdf-sayfa-birlestirici';
const SOURCES = ['index.html', 'guide.html', 'app.js', 'merge.js', 'style.css', 'LICENSE.txt', 'vendor', 'docs'];

function collect(relative) {
  const full = path.join(ROOT, relative);
  if (!fs.statSync(full).isDirectory()) return [{ name: relative, data: fs.readFileSync(full) }];
  return fs.readdirSync(full).sort().flatMap((entry) => collect(`${relative}/${entry}`));
}

/** The source HTML is the ZIP edition; the site edition swaps the marked blocks. */
function renderHtml(html, { site, zipUrl }) {
  let result = html.replace('<!--version-->', ` · Sürüm ${version}`);
  if (site) {
    result = result
      .replace(/[ \t]*<!--zip-only-->[\s\S]*?<!--\/zip-only-->\r?\n?/g, '')
      .replace(/<!--site-only\s*([\s\S]*?)\s*site-only-->/g, '$1')
      .replaceAll('{{zipUrl}}', zipUrl)
      // Makes browsers and cache plugins fetch new files after an update.
      .replace(/(<(?:script src|link rel="stylesheet" href)=")([^":]+)"/g, `$1$2?v=${version}"`);
  } else {
    result = result
      .replace(/[ \t]*<!--site-only[\s\S]*?site-only-->\r?\n?/g, '')
      .replace(/[ \t]*<!--\/?zip-only-->\r?\n?/g, '');
  }
  if (/site-only|zip-only|\{\{/.test(result)) throw new Error('Unresolved edition marker in HTML');
  return result;
}

const renderFiles = (files, options) => files.map((file) => (file.name.endsWith('.html')
  ? { ...file, data: Buffer.from(renderHtml(file.data.toString('utf8'), options)) }
  : file));

/** Minimal ZIP writer (deflate, ASCII names), so the build needs no packages. */
function createZip(files) {
  const now = new Date();
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const body = [];
  const directory = [];
  let offset = 0;
  for (const { name, data } of files) {
    const nameBytes = Buffer.from(name, 'ascii');
    const packed = zlib.deflateRawSync(data, { level: 9 });
    const common = Buffer.alloc(26); // fields shared by the local and central headers
    common.writeUInt16LE(20, 0); // version needed to extract
    common.writeUInt16LE(8, 4); // deflate
    common.writeUInt16LE(time, 6);
    common.writeUInt16LE(date, 8);
    common.writeUInt32LE(zlib.crc32(data), 10);
    common.writeUInt32LE(packed.length, 14);
    common.writeUInt32LE(data.length, 18);
    common.writeUInt16LE(nameBytes.length, 22);
    body.push(Buffer.from('PK\x03\x04', 'latin1'), common, nameBytes, packed);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(offset, 10);
    directory.push(Buffer.from('PK\x01\x02\x14\x00', 'latin1'), common, tail, nameBytes);
    offset += 4 + common.length + nameBytes.length + packed.length;
  }
  const central = Buffer.concat(directory);
  const end = Buffer.alloc(22);
  end.write('PK\x05\x06', 0, 'latin1');
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(central.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...body, central, end]);
}

const inFolder = (folder, files) => files.map((file) => ({ ...file, name: `${folder}/${file.name}` }));

function build() {
  const sources = SOURCES.flatMap(collect);
  const zipName = `${APP_NAME}-${version}.zip`;
  const zipUrl = `download/${zipName}`;

  const userZip = createZip(inFolder(APP_NAME, renderFiles(sources, { site: false })));
  const siteFiles = inFolder(SITE_DIR, [...renderFiles(sources, { site: true, zipUrl }), { name: zipUrl, data: userZip }]);

  fs.rmSync(DIST, { recursive: true, force: true });
  for (const { name, data } of siteFiles) {
    const target = path.join(DIST, name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, data);
  }
  fs.writeFileSync(path.join(DIST, zipName), userZip);
  const siteZipName = `${SITE_DIR}-site-${version}.zip`;
  fs.writeFileSync(path.join(DIST, siteZipName), createZip(siteFiles));

  console.log(`Sürüm ${version} hazır (dist/):`);
  console.log(`  ${SITE_DIR}/  siteye yüklenecek klasör`);
  console.log(`  ${siteZipName}  aynı klasör, panelden yüklemek için`);
  console.log(`  ${zipName}  kullanıcıların indireceği sürüm`);
}

if (require.main === module) build();
module.exports = { renderHtml, createZip };
