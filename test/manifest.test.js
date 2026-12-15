// DSH skips a bundle whose declared runtime range rejects the running version, so an outdated
// declaration makes the whole plugin disappear without an error screen. Keep both the
// authoritative engines.dsh range and the fallback peer range aligned with the supported line.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import semver from 'semver';

const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const dshPeers = Object.entries(manifest.peerDependencies ?? {})
  .filter(([name]) => name === '@deepseek-ai/dsh' || name.startsWith('@deepseek-ai/dsh-'));

test('the manifest declares the dsh packages it is built against', () => {
  assert.ok(dshPeers.length > 0, 'at least one @deepseek-ai/dsh* peer is required');
});

test('runtime ranges accept the verified 0.3.0-rc.2 line and later 0.3 releases', () => {
  const ranges = [['engines.dsh', manifest.engines?.dsh], ...dshPeers];
  for (const [name, range] of ranges) {
    assert.equal(typeof range, 'string', `${name} must declare a SemVer range`);
    for (const runtime of ['0.3.0-rc.2', '0.3.0-rc.3', '0.3.0', '0.3.1']) {
      assert.equal(semver.satisfies(runtime, range, { includePrerelease: true }), true,
        `${name} range ${range} must accept dsh ${runtime}`);
    }
    for (const runtime of ['0.2.1-alpha.1', '0.2.5', '0.3.0-rc.1', '0.4.0', '1.0.0']) {
      assert.equal(semver.satisfies(runtime, range, { includePrerelease: true }), false,
        `${name} range ${range} must not claim untested or incompatible dsh ${runtime}`);
    }
  }
});

// DSH 0.3 reads engines.dsh first and ignores DSH peers when it is present.
test('engines.dsh is authoritative and the peer fallback agrees with it', () => {
  assert.ok(manifest.engines?.dsh, 'engines.dsh must be declared');
  for (const [name, range] of dshPeers) assert.equal(range, manifest.engines.dsh, `${name} must match engines.dsh`);
});

test('the manifest points dsh at the bundle patch and the client entry it ships', () => {
  assert.equal(manifest.dsh?.bundle?.patch, './cordis.patch.yml');
  assert.equal(manifest.dsh?.client?.platform, 'web');
  for (const file of ['index.js', 'client.js', 'timezone.js', 'controller.js', 'policy.js']) {
    assert.ok(manifest.files.includes(file), `${file} must be published with the bundle`);
  }
});
