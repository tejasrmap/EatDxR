import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const config = JSON.parse(read('capacitor.config.json'));
assert.equal(config.plugins.SystemBars.insetsHandling, 'css');
assert.equal(config.plugins.SystemBars.hidden, false);
assert.ok(!config.plugins.StatusBar);
assert.ok(!JSON.parse(read('package.json')).dependencies['@capacitor/status-bar']);
assert.ok(!JSON.parse(read('package-lock.json')).packages['node_modules/@capacitor/status-bar']);
for (const file of ['android/app/capacitor.build.gradle', 'android/capacitor.settings.gradle', 'android/app/src/main/assets/capacitor.plugins.json']) {
  assert.doesNotMatch(read(file), /capacitor-status-bar|@capacitor\/status-bar/);
}
const main = read('android/app/src/main/java/com/madeater/app/MainActivity.java');
assert.match(main, /EdgeToEdge\.enable\(this\)/);
assert.match(main, /SDK_INT < 35 && !hasModernWebView\(\)/);
assert.match(read('android/app/src/main/AndroidManifest.xml'), /android:windowSoftInputMode="adjustResize"/);
assert.match(read('index.html'), /viewport-fit=cover/);
assert.match(read('src/components/ThemeProvider.tsx'), /SystemBars\.setStyle/);
for (const path of ['src/components/ThemeProvider.tsx','src/services/nativeService.ts']) {
  assert.doesNotMatch(read(path), /StatusBar\.setBackgroundColor|StatusBar\.setOverlaysWebView|@capacitor\/status-bar/);
}
const gradle = read('android/app/build.gradle');
assert.ok(gradle.includes('implementation "androidx.webkit:webkit:$androidxWebkitVersion"'), 'MainActivity requires WebViewCompat on the app compile classpath');
assert.ok(gradle.includes('implementation "androidx.activity:activity:$androidxActivityVersion"'), 'MainActivity requires EdgeToEdge on the app compile classpath');
assert.match(gradle, /minifyEnabled true/);
assert.match(gradle, /shrinkResources true/);
assert.match(gradle, /proguard-android-optimize\.txt/);
assert.match(read('android/app/proguard-rules.pro'), /^-repackageclasses$/m);
const css = read('src/index.css');
for (const edge of ['top','right','bottom','left']) {
  assert.ok(css.includes('--me-safe-' + edge + ': var(--safe-area-inset-' + edge), 'Missing inset fallback: ' + edge);
}
console.log('PASS: SystemBars migration, inset configuration, legacy plugin removal and R8 release settings.');
