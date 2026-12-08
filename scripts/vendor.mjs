// 把鎖定版本的前端函式庫從 node_modules 複製到 vendor/ (自家主機提供，不依賴第三方 CDN)。
// 用法：npm ci && npm run vendor；vendor/ 的輸出會一起提交。
import fs from 'node:fs';
import path from 'node:path';

const NM = 'node_modules';
const files = [
  [`${NM}/leaflet/dist/leaflet.js`, 'vendor/leaflet/leaflet.js'],
  [`${NM}/leaflet/dist/leaflet.css`, 'vendor/leaflet/leaflet.css'],
  [`${NM}/leaflet/LICENSE`, 'vendor/leaflet/LICENSE'],
  [`${NM}/leaflet.markercluster/dist/leaflet.markercluster.js`, 'vendor/markercluster/leaflet.markercluster.js'],
  [`${NM}/leaflet.markercluster/dist/MarkerCluster.css`, 'vendor/markercluster/MarkerCluster.css'],
  [`${NM}/leaflet.markercluster/MIT-LICENCE.txt`, 'vendor/markercluster/LICENSE'],
  [`${NM}/maplibre-gl/dist/maplibre-gl.js`, 'vendor/maplibre-gl/maplibre-gl.js'],
  [`${NM}/maplibre-gl/dist/maplibre-gl.css`, 'vendor/maplibre-gl/maplibre-gl.css'],
  [`${NM}/maplibre-gl/LICENSE.txt`, 'vendor/maplibre-gl/LICENSE.txt'],
  [`${NM}/@maplibre/maplibre-gl-leaflet/leaflet-maplibre-gl.js`, 'vendor/maplibre-gl-leaflet/leaflet-maplibre-gl.js'],
  [`${NM}/@maplibre/maplibre-gl-leaflet/LICENSE`, 'vendor/maplibre-gl-leaflet/LICENSE'],
];
for (const f of fs.readdirSync(`${NM}/leaflet/dist/images`)) {
  files.push([`${NM}/leaflet/dist/images/${f}`, `vendor/leaflet/images/${f}`]);
}
for (const [from, to] of files) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  if (/\.(js|css)$/.test(from)) {
    // 移除 sourceMappingURL 註解，避免瀏覽器去找不存在的 .map 檔
    const text = fs.readFileSync(from, 'utf8').replace(/\n?\/[/*]# sourceMappingURL=.*(\*\/)?\s*$/, '\n');
    fs.writeFileSync(to, text);
  } else {
    fs.copyFileSync(from, to);
  }
}
console.log(`vendored ${files.length} files`);
