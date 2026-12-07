// -------------------------------------------------------------
// ⚙️ 試算表設定視窗：連結設定、Drive 資料夾、手動貼上 CSV
// -------------------------------------------------------------

function updateDriveFolderLinks() {
    const folderUrl = googleDriveFolderUrl || DEFAULT_DRIVE_FOLDER_URL;
    const headerBtn = document.getElementById('googleDriveFolderBtn');
    const modalBtn = document.getElementById('modalDriveFolderLink');
    const codexBtn = document.getElementById('codexSheetBtn');
    const directLink = document.getElementById('sheetDirectLink');
    const sheetEditUrl = `https://docs.google.com/spreadsheets/d/${extractSheetId(googleSheetId)}/edit`;

    if (headerBtn) headerBtn.href = folderUrl;
    if (modalBtn) modalBtn.href = folderUrl;
    if (codexBtn) codexBtn.href = sheetEditUrl;
    if (directLink) directLink.href = sheetEditUrl;
}

// SHEET SETTINGS MODAL FUNCTIONS
function openSheetSettingsModal() {
    const modal = document.getElementById('sheetSettingsModal');
    const input = document.getElementById('sheetUrlInput');
    const driveUrlInput = document.getElementById('driveFolderUrlInput');

    if (input) input.value = googleSheetId;
    if (driveUrlInput) driveUrlInput.value = googleDriveFolderUrl || DEFAULT_DRIVE_FOLDER_URL;

    updateDriveFolderLinks();
    if (modal) modal.classList.remove('hidden');
}

function closeSheetSettingsModal() {
    document.getElementById('sheetSettingsModal')?.classList.add('hidden');
}

function testAndSaveSheetUrl() {
    const val = document.getElementById('sheetUrlInput')?.value.trim();
    const driveVal = document.getElementById('driveFolderUrlInput')?.value.trim();
    
    if (val) googleSheetId = extractSheetId(val);
    if (driveVal) googleDriveFolderUrl = driveVal;
    
    updateDriveFolderLinks();
    if (typeof saveData === 'function') saveData();
    closeSheetSettingsModal();
    if (val) syncFromGoogleSheet(false);
}

function importManualCsv() {
    const text = document.getElementById('manualCsvInput').value.trim();
    if (!text) {
        if (typeof showCustomAlert === 'function') showCustomAlert('請先在輸入框中貼上內容！', '⚠️');
        return;
    }

    const rows = parseCSV(text);
    if (rows.length < 1) {
        if (typeof showCustomAlert === 'function') showCustomAlert('無法解析貼上的內容！', '❌');
        return;
    }

    const headers = rows[0].map(h => h.trim().toLowerCase());
    const dataRows = rows.length > 1 ? rows.slice(1) : rows;
    const parsedData = processParsedSheetData(headers, dataRows);

    if (parsedData.count > 0) {
        if (typeof playSfx === 'function') playSfx('fanfare');
        closeSheetSettingsModal();
        const sampleText = formatSheetSampleNames(parsedData.names);
        if (typeof showCustomAlert === 'function') {
            showCustomAlert(`成功解析並整合 ${parsedData.count} 筆景點：\n${sampleText}`, '🎉');
        }
    } else {
        if (typeof showCustomAlert === 'function') showCustomAlert('貼上之內容找不到有效景點名稱！', '⚠️');
    }
}
