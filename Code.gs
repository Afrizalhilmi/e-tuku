const SHEET_ORDERS = 'ORDERS';
const SHEET_PRODUK = 'PRODUK';

/**
 * Otomatis membuat tab & header jika belum ada
 */
function setupSheets_(ss) {
  let ordersSheet = ss.getSheetByName(SHEET_ORDERS);
  if (!ordersSheet) {
    ordersSheet = ss.insertSheet(SHEET_ORDERS);
    ordersSheet.appendRow([
      'Timestamp', 'Nama', 'Email', 'Produk', 'ID Produk',
      'Kupon', 'Total', 'Status', 'Email Terkirim'
    ]);
    ordersSheet.getRange('A1:I1').setFontWeight('bold');
    ordersSheet.setFrozenRows(1);
  }

  let produkSheet = ss.getSheetByName(SHEET_PRODUK);
  if (!produkSheet) {
    produkSheet = ss.insertSheet(SHEET_PRODUK);
    produkSheet.appendRow(['ID Produk', 'Nama Produk', 'Link Download']);
    produkSheet.getRange('A1:C1').setFontWeight('bold');
    produkSheet.setFrozenRows(1);
  }

  return { ordersSheet, produkSheet };
}

/**
 * Jalankan fungsi ini 1x (atau biarkan otomatis saat doPost pertama)
 */
function initDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  setupSheets_(ss);
}

function doPost(e) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const { ordersSheet } = setupSheets_(ss);
  const data = JSON.parse(e.postData.contents);

  const produkList = data.cart.map(i => `${i.title} (${i.qty}x)`).join(', ');
  const idList = data.cart.map(i => i.id).join(',');

  ordersSheet.appendRow([
    new Date(),
    data.name,
    data.email,
    produkList,
    idList,
    data.coupon || '-',
    data.total,
    'PENDING',
    'BELUM'
  ]);

  return ContentService.createTextOutput(JSON.stringify({ status: 'ok' }))
    .setMimeType(ContentService.MimeType.JSON);
}

function kirimEmailOtomatis(e) {
  const sheet = e.range.getSheet();
  if (sheet.getName() !== SHEET_ORDERS) return;

  const row = e.range.getRow();
  const col = e.range.getColumn();
  if (row === 1 || col !== 8) return;

  const status = String(e.value || '').trim().toUpperCase();
  const sudahTerkirim = sheet.getRange(row, 9).getValue();

  if (status === 'LUNAS' && sudahTerkirim !== 'TERKIRIM') {
    const nama = sheet.getRange(row, 2).getValue();
    const email = sheet.getRange(row, 3).getValue();
    const idList = String(sheet.getRange(row, 5).getValue()).split(',');

    const produkSheet = e.source.getSheetByName(SHEET_PRODUK);
    const produkRows = produkSheet ? produkSheet.getDataRange().getValues() : [];

    let daftarLink = '';
    idList.forEach(id => {
      const cleanId = id.trim();
      const found = produkRows.find(r => String(r[0]).trim() === cleanId);
      if (found) {
        daftarLink += `- ${found[1]}: ${found[2]}\n`;
      }
    });

    const subject = 'Pesanan e-tuku Anda Sudah LUNAS — Ini Link Unduhan Anda';
    const body =
      `Halo ${nama},\n\n` +
      `Terima kasih telah berbelanja di e-tuku (Tri Afrizal Hilmi, S.Pd.).\n` +
      `Pembayaran Anda telah kami verifikasi.\n\n` +
      `Berikut tautan unduhan produk Anda:\n` +
      `${daftarLink || '(Silakan hubungi admin jika tautan belum muncul)'}\n\n` +
      `Semoga bermanfaat!\nSalam,\nTri Afrizal Hilmi, S.Pd. — e-tuku`;

    MailApp.sendEmail(email, subject, body);
    sheet.getRange(row, 9).setValue('TERKIRIM');
  }
}
