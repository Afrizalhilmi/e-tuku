const SHEET_ORDERS = 'ORDERS';
const SHEET_PRODUK = 'PRODUK';

// Opsional: isi email admin untuk menerima notifikasi pesanan baru (kosongkan jika ingin pakai email pemilik spreadsheet)
const ADMIN_EMAIL = '';

/**
 * Otomatis membuat tab, header, & Dropdown Status (PENDING, LUNAS, BATAL)
 */
function setupSheets_(ss) {
  let ordersSheet = ss.getSheetByName(SHEET_ORDERS);
  if (!ordersSheet) {
    ordersSheet = ss.insertSheet(SHEET_ORDERS);
    ordersSheet.appendRow([
      'Timestamp', 'Nama', 'Email', 'Produk', 'ID Produk',
      'Kupon', 'Total', 'Status', 'Email Terkirim', 'Order ID'
    ]);
    ordersSheet.getRange('A1:J1').setFontWeight('bold');
    ordersSheet.setFrozenRows(1);

    // Data Validation Dropdown pada Kolom H (Status)
    const rule = SpreadsheetApp.newDataValidation()
      .requireValueInList(['PENDING', 'LUNAS', 'BATAL'], true)
      .setAllowInvalid(false)
      .build();
    ordersSheet.getRange('H2:H1000').setDataValidation(rule);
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

function initDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  setupSheets_(ss);
}

/**
 * Generate HTML Email Branded + Invoice + Tombol Unduh Biru Besar
 */
function buildInvoiceEmailHtml_(orderId, tanggal, nama, produkText, total, daftarProdukLink) {
  const tombolHtml = daftarProdukLink.length > 0
    ? daftarProdukLink.map(p => `
        <div style="margin-bottom: 14px; padding: 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px;">
          <p style="margin: 0 0 8px 0; font-size: 14px; font-weight: bold; color: #0f172a;">${p.name}</p>
          <a href="${p.url}" target="_blank" style="display: inline-block; background-color: #2563eb; color: #ffffff; text-decoration: none; padding: 11px 22px; border-radius: 8px; font-size: 13px; font-weight: bold;">
            Unduh Produk Sekarang
          </a>
        </div>
      `).join('')
    : '<p style="font-size: 13px; color: #64748b;">Tautan unduhan sedang disiapkan. Silakan hubungi admin melalui WhatsApp jika belum tampil.</p>';

  const totalStr = Number(total) === 0 ? 'GRATIS (Rp 0)' : 'Rp ' + Number(total).toLocaleString('id-ID');

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden; background: #ffffff;">
      <div style="background-color: #0f172a; padding: 24px 28px; text-align: center;">
        <div style="display: inline-block; background: #ffffff; color: #0f172a; font-weight: 800; font-size: 20px; width: 38px; height: 38px; line-height: 38px; border-radius: 10px; margin-bottom: 8px;">e</div>
        <h1 style="margin: 0; color: #ffffff; font-size: 20px; letter-spacing: 0.3px;">e-tuku</h1>
        <p style="margin: 4px 0 0 0; color: #cbd5e1; font-size: 12px;">Tri Afrizal Hilmi, S.Pd.</p>
      </div>

      <div style="padding: 26px 28px; color: #1e293b;">
        <p style="margin: 0 0 12px 0; font-size: 15px;">Halo <strong>${nama}</strong>,</p>
        <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.6; color: #475569;">
          Terima kasih telah memesan di <strong>e-tuku</strong>. Pesanan Anda telah selesai dan berikut adalah ringkasan invoice beserta tautan unduhan produk Anda.
        </p>

        <div style="background: #f1f5f9; border-radius: 10px; padding: 14px 16px; margin-bottom: 22px; font-size: 13px;">
          <p style="margin: 0 0 6px 0;"><strong>ID Pesanan:</strong> ${orderId}</p>
          <p style="margin: 0 0 6px 0;"><strong>Tanggal:</strong> ${tanggal}</p>
          <p style="margin: 0 0 6px 0;"><strong>Produk:</strong> ${produkText}</p>
          <p style="margin: 0;"><strong>Total Pembayaran:</strong> ${totalStr}</p>
        </div>

        <h3 style="margin: 0 0 12px 0; font-size: 14px; color: #0f172a;">Tautan Unduhan Anda</h3>
        ${tombolHtml}

        <p style="margin: 22px 0 0 0; font-size: 12px; color: #64748b; line-height: 1.5;">
          Semoga bermanfaat! Jika ada kendala saat mengunduh atau membuka file, silakan balas email ini atau hubungi admin e-tuku via WhatsApp.
        </p>
      </div>

      <div style="background: #f8fafc; padding: 14px 28px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0;">
        &copy; ${new Date().getFullYear()} e-tuku &bull; Tri Afrizal Hilmi, S.Pd.
      </div>
    </div>
  `;
}

function getProdukLinks_(ss, idList) {
  const produkSheet = ss.getSheetByName(SHEET_PRODUK);
  const produkRows = produkSheet ? produkSheet.getDataRange().getValues() : [];
  const results = [];
  idList.forEach(id => {
    const cleanId = id.trim();
    const found = produkRows.find(r => String(r[0]).trim() === cleanId);
    if (found && found[2]) {
      results.push({ name: found[1], url: found[2] });
    }
  });
  return results;
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000); // Cegah duplikasi / bentrok baris jika 2 pembeli checkout bersamaan

  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const { ordersSheet } = setupSheets_(ss);
    const data = JSON.parse(e.postData.contents);

    const isFree = Boolean(data.isFree) || Number(data.total) === 0;
    const orderId = 'ETK-' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyMMdd-HHmmss');
    const tanggalStr = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'dd/MM/yyyy HH:mm') + ' WIB';
    const produkList = data.cart.map(i => `${i.title} (${i.qty}x)`).join(', ');
    const idArr = data.cart.map(i => i.id);
    const idList = idArr.join(',');

    // Cek anti-duplikasi sederhana (email + ID produk sama dalam 1 menit terakhir)
    const lastRow = ordersSheet.getLastRow();
    if (lastRow >= 2) {
      const recentEmail = ordersSheet.getRange(lastRow, 3).getValue();
      const recentIds = ordersSheet.getRange(lastRow, 5).getValue();
      if (recentEmail === data.email && recentIds === idList && !isFree) {
        return ContentService.createTextOutput(JSON.stringify({ status: 'duplicate_skipped' }))
          .setMimeType(ContentService.MimeType.JSON);
      }
    }

    const statusAwal = isFree ? 'LUNAS' : 'PENDING';
    let statusEmail = 'BELUM';

    // Jika Produk Gratis (Lead Magnet), langsung kirim HTML Email sekarang
    if (isFree) {
      const links = getProdukLinks_(ss, idArr);
      const htmlBody = buildInvoiceEmailHtml_(orderId, tanggalStr, data.name, produkList, 0, links);
      MailApp.sendEmail({
        to: data.email,
        subject: `[e-tuku] Link Unduhan Gratis Anda (${orderId})`,
        htmlBody: htmlBody
      });
      statusEmail = 'TERKIRIM';
    } else {
      // Notifikasi Email ke Admin untuk pesanan berbayar baru
      const adminTo = ADMIN_EMAIL || Session.getActiveUser().getEmail();
      if (adminTo) {
        MailApp.sendEmail({
          to: adminTo,
          subject: `[e-tuku] Pesanan Baru Masuk (${orderId}) - Rp ${Number(data.total).toLocaleString('id-ID')}`,
          body:
            `Halo Admin e-tuku,\n\nAda pesanan baru masuk:\n` +
            `ID Pesanan: ${orderId}\n` +
            `Nama: ${data.name}\n` +
            `Email: ${data.email}\n` +
            `Produk: ${produkList}\n` +
            `Total: Rp ${Number(data.total).toLocaleString('id-ID')}\n\n` +
            `Silakan cek mutasi dan ubah Status di tab ORDERS menjadi LUNAS agar link otomatis terkirim.`
        });
      }
    }

    ordersSheet.appendRow([
      new Date(),
      data.name,
      data.email,
      produkList,
      idList,
      data.coupon || '-',
      data.total,
      statusAwal,
      statusEmail,
      orderId
    ]);

    return ContentService.createTextOutput(JSON.stringify({ status: 'ok', orderId }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

/**
 * Trigger On edit: kirim HTML Email otomatis saat Kolom H diubah menjadi LUNAS
 */
function kirimEmailOtomatis(e) {
  const sheet = e.range.getSheet();
  if (sheet.getName() !== SHEET_ORDERS) return;

  const row = e.range.getRow();
  const col = e.range.getColumn();
  if (row === 1 || col !== 8) return;

  const status = String(e.value || '').trim().toUpperCase();
  const sudahTerkirim = sheet.getRange(row, 9).getValue();

  if (status === 'LUNAS' && sudahTerkirim !== 'TERKIRIM') {
    const tglVal = sheet.getRange(row, 1).getValue();
    const tanggalStr = tglVal instanceof Date
      ? Utilities.formatDate(tglVal, 'Asia/Jakarta', 'dd/MM/yyyy HH:mm') + ' WIB'
      : String(tglVal);
    const nama = sheet.getRange(row, 2).getValue();
    const email = sheet.getRange(row, 3).getValue();
    const produkText = sheet.getRange(row, 4).getValue();
    const idList = String(sheet.getRange(row, 5).getValue()).split(',');
    const total = sheet.getRange(row, 7).getValue();
    const orderId = sheet.getRange(row, 10).getValue() || ('ETK-ROW' + row);

    const links = getProdukLinks_(e.source, idList);
    const htmlBody = buildInvoiceEmailHtml_(orderId, tanggalStr, nama, produkText, total, links);

    MailApp.sendEmail({
      to: email,
      subject: `[e-tuku] Pesanan LUNAS & Link Unduhan (${orderId})`,
      htmlBody: htmlBody
    });
    sheet.getRange(row, 9).setValue('TERKIRIM');
  }
}
