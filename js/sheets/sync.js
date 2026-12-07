// -------------------------------------------------------------
// 📊 GOOGLE SHEET 同步：JSONP 優先、CORS 代理備援
// -------------------------------------------------------------

// 顯示在同步成功訊息裡的前 3 筆景點名稱
function formatSheetSampleNames(names) {
    return names.slice(0, 3).join('、 ') + (names.length > 3 ? '...等' : '');
}

function extractSheetId(input) {
    if (!input) return googleSheetId;
    const match = input.match(/\/d\/([a-zA-Z0-9-_]+)/);
    if (match && match[1]) return match[1];
    return input.trim();
}

async function syncFromGoogleSheet(isSilent = false) {
    if (!isSilent && typeof playSfx === 'function') playSfx('click');

    const activeSheetId = extractSheetId(googleSheetId);
    
    try {
        // Method 1: Try Google Visualization API via JSONP
        const jsonpSuccess = await fetchViaJSONP(activeSheetId, isSilent);
        if (jsonpSuccess) return;

        // Method 2: Try CORS Proxy
        const proxySuccess = await fetchViaCORSProxy(activeSheetId, isSilent);
        if (proxySuccess) return;

        if (!isSilent) {
            if (typeof showCustomAlert === 'function') {
                showCustomAlert('無法從線上拉取 Google 試算表，請確認共用權限為「知道連結的任何人皆可檢視」，或使用 ⚙️ 按鈕直接貼上內容！', '⚠️');
            }
            // 使用者拒絕使用第三方代理時，要明確告訴他「為什麼」沒有同步成功
            if (!hasConsent('sheetProxy')) {
                await showNotice('尚未同步', [
                    '直接連線 Google 試算表失敗，而且你沒有同意使用第三方備援代理，所以沒有使用代理。',
                    '請確認試算表共用權限為「知道連結的任何人皆可檢視」；或在設定視窗貼上 CSV 內容手動匯入；也可以到「隱私與使用說明」同意使用備援代理後再試一次。'
                ], '⚠️');
            }
            if (typeof openSheetSettingsModal === 'function') openSheetSettingsModal();
        }
    } catch (err) {
        console.error("Sync error:", err);
        if (!isSilent && typeof showCustomAlert === 'function') {
            showCustomAlert('同步過程發生非預期錯誤，已自動保護您的現有行程資料！', '🛡️');
        }
    }
}

function fetchViaJSONP(sheetId, isSilent) {
    return new Promise((resolve) => {
        const callbackName = 'gVizCallback_' + Math.floor(Math.random() * 100000);
        let isResolved = false;

        const timeout = setTimeout(() => {
            if (!isResolved) {
                cleanup();
                resolve(false);
            }
        }, 5000);

        function cleanup() {
            try {
                delete window[callbackName];
                const script = document.getElementById(callbackName);
                if (script) script.remove();
            } catch(e){}
        }

        window[callbackName] = function(response) {
            isResolved = true;
            clearTimeout(timeout);
            cleanup();

            if (!response || !response.table) {
                resolve(false);
                return;
            }

            try {
                const table = response.table;
                const headers = (table.cols || []).map(c => (c.label || c.id || '').trim().toLowerCase());
                
                const rows = (table.rows || []).map(r => {
                    if (!r || !r.c) return [];
                    return r.c.map(cell => cell ? (cell.v !== null && cell.v !== undefined ? String(cell.v) : (cell.f || '')) : '');
                });

                const parsedData = processParsedSheetData(headers, rows);
                if (parsedData.count > 0) {
                    if (!isSilent) {
                        if (typeof playSfx === 'function') playSfx('fanfare');
                        if (typeof showCustomAlert === 'function') {
                            const sampleText = formatSheetSampleNames(parsedData.names);
                            showCustomAlert(`成功同步試算表！已載入 ${parsedData.count} 筆景點：\n${sampleText}`, '🎉');
                        }
                    }
                    resolve(true);
                } else {
                    resolve(false);
                }
            } catch (e) {
                console.warn("JSONP parse error:", e);
                resolve(false);
            }
        };

        try {
            const script = document.createElement('script');
            script.id = callbackName;
            script.src = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=responseHandler:${callbackName}`;
            script.onerror = () => {
                if (!isResolved) {
                    clearTimeout(timeout);
                    cleanup();
                    resolve(false);
                }
            };
            document.head.appendChild(script);
        } catch (e) {
            clearTimeout(timeout);
            cleanup();
            resolve(false);
        }
    });
}

async function fetchViaCORSProxy(sheetId, isSilent) {
    // 第三方代理會看到試算表編號與整份內容：沒有使用者同意就不連線。
    // 背景自動同步 (isSilent) 不會跳出對話框，也就不會使用代理；只有使用者主動按同步時才詢問。
    if (!hasConsent('sheetProxy')) {
        if (isSilent) return false;
        const agreed = await requestConsent('sheetProxy');
        if (!agreed) return false;
    }

    const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`;
    const proxies = [
        `https://api.allorigins.win/raw?url=${encodeURIComponent(csvUrl)}`,
        `https://corsproxy.io/?${encodeURIComponent(csvUrl)}`
    ];

    for (const proxyUrl of proxies) {
        try {
            const res = await fetch(proxyUrl);
            if (res.ok) {
                const csvText = await res.text();
                if (csvText && !csvText.includes('<!DOCTYPE html>') && csvText.length > 20) {
                    const parsedRows = parseCSV(csvText);
                    if (parsedRows.length >= 1) {
                        const headers = parsedRows[0].map(h => h.trim().toLowerCase());
                        const rows = parsedRows.length > 1 ? parsedRows.slice(1) : parsedRows;
                        const parsedData = processParsedSheetData(headers, rows);
                        if (parsedData.count > 0) {
                            if (!isSilent) {
                                if (typeof playSfx === 'function') playSfx('fanfare');
                                if (typeof showCustomAlert === 'function') {
                                    const sampleText = formatSheetSampleNames(parsedData.names);
                                    showCustomAlert(`[代理同步成功] 已成功整合 ${parsedData.count} 筆景點：\n${sampleText}`, '🎉');
                                }
                            }
                            return true;
                        }
                    }
                }
            }
        } catch(e) {
            console.warn("Proxy fetch error:", e);
        }
    }
    return false;
}
