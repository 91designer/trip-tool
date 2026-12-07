// Tailwind 3.4.17（與先前 CDN 版本相同）。沒有自訂主題，所以畫面與舊版一致。
// 掃描 HTML 與 JS 裡的 class 名稱；JS 字串裡新增 Tailwind class 後，請重新執行 `npm run build:css`。
module.exports = {
  content: ['./index.html', './js/**/*.js'],
  theme: { extend: {} },
  plugins: []
};
