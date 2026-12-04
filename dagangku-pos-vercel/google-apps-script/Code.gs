/**
 * DAGANGKU POS - Google Apps Script backend
 * 1) Buat Google Sheet kosong.
 * 2) Extensions > Apps Script, tempel seluruh file ini.
 * 3) Jalankan setup() sekali, lalu deploy sebagai Web app.
 */
const SHEET_NAMES = ['Products', 'Sales', 'Expenses', 'Orders'];
const HEADERS = ['id', 'payload'];

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  SHEET_NAMES.forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    if (sh.getLastRow() === 0) sh.appendRow(HEADERS);
  });
  const products = ss.getSheetByName('Products');
  if (products.getLastRow() === 1) {
    const initial = [
      { id: 'p1', name: 'Nasi Ayam', price: 18000, category: 'Makanan', emoji: '🍗' },
      { id: 'p2', name: 'Mie Goreng', price: 15000, category: 'Makanan', emoji: '🍜' },
      { id: 'p3', name: 'Roti Bakar', price: 12000, category: 'Makanan', emoji: '🍞' },
      { id: 'p4', name: 'Es Teh', price: 5000, category: 'Minuman', emoji: '🧋' },
      { id: 'p5', name: 'Kopi Susu', price: 12000, category: 'Minuman', emoji: '☕' },
      { id: 'p6', name: 'Jus Jeruk', price: 10000, category: 'Minuman', emoji: '🍊' }
    ];
    products.getRange(2, 1, initial.length, 2).setValues(
      initial.map(item => [item.id, JSON.stringify(item)])
    );
  }
  return 'DAGANGKU POS database siap digunakan.';
}

function doGet() {
  return json_({ ok: true, message: 'DAGANGKU POS API aktif. Gunakan POST melalui aplikasi.' });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    lock.waitLock(20000);
    setup();
    let data;
    switch (body.action) {
      case 'getData': data = getData_(); break;
      case 'saveProduct': upsert_('Products', body.product); data = true; break;
      case 'deleteProduct': deleteById_('Products', body.id); data = true; break;
      case 'recordSale':
        appendUnique_('Sales', body.sale);
        appendUnique_('Orders', body.order);
        data = true;
        break;
      case 'updateOrderStatus':
        updateOrder_(body.orderId, body.status);
        data = true;
        break;
      case 'addExpense': appendUnique_('Expenses', body.expense); data = true; break;
      case 'deleteExpense': deleteById_('Expenses', body.id); data = true; break;
      case 'restoreDatabase': restore_(body.db); data = true; break;
      default: throw new Error('Action tidak dikenal: ' + body.action);
    }
    return json_({ ok: true, data: data });
  } catch (err) {
    return json_({ ok: false, error: err && err.message ? err.message : String(err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function getData_() {
  return {
    products: readSheet_('Products'),
    sales: readSheet_('Sales'),
    expenses: readSheet_('Expenses'),
    orders: readSheet_('Orders')
  };
}
function readSheet_(name) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues()
    .filter(row => row[0] !== '')
    .map(row => {
      try { return JSON.parse(row[1]); } catch (_) { return null; }
    }).filter(Boolean);
}
function upsert_(sheetName, item) {
  validateItem_(item);
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  const row = findRow_(sh, item.id);
  const values = [item.id, JSON.stringify(item)];
  if (row) sh.getRange(row, 1, 1, 2).setValues([values]);
  else sh.appendRow(values);
}
function appendUnique_(sheetName, item) {
  validateItem_(item);
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  if (findRow_(sh, item.id)) throw new Error('ID data sudah digunakan: ' + item.id);
  sh.appendRow([item.id, JSON.stringify(item)]);
}
function deleteById_(sheetName, id) {
  if (!id) throw new Error('ID wajib diisi.');
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  const row = findRow_(sh, id);
  if (row) sh.deleteRow(row);
}
function updateOrder_(id, status) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Orders');
  const row = findRow_(sh, id);
  if (!row) throw new Error('Pesanan tidak ditemukan.');
  const item = JSON.parse(sh.getRange(row, 2).getValue());
  item.status = status;
  sh.getRange(row, 2).setValue(JSON.stringify(item));
}
function findRow_(sh, id) {
  if (!id || sh.getLastRow() < 2) return 0;
  const found = sh.getRange(2, 1, sh.getLastRow() - 1, 1)
    .createTextFinder(String(id)).matchEntireCell(true).findNext();
  return found ? found.getRow() : 0;
}
function validateItem_(item) {
  if (!item || !item.id) throw new Error('Data tidak valid: ID wajib tersedia.');
}
function restore_(db) {
  if (!db || !Array.isArray(db.products) || !Array.isArray(db.sales) ||
      !Array.isArray(db.expenses) || !Array.isArray(db.orders)) {
    throw new Error('Format backup tidak valid.');
  }
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const mapping = { Products: db.products, Sales: db.sales, Expenses: db.expenses, Orders: db.orders };
  Object.keys(mapping).forEach(name => {
    const sh = ss.getSheetByName(name);
    sh.clearContents();
    sh.getRange(1, 1, 1, 2).setValues([HEADERS]);
    const rows = mapping[name].map(item => {
      validateItem_(item);
      return [item.id, JSON.stringify(item)];
    });
    if (rows.length) sh.getRange(2, 1, rows.length, 2).setValues(rows);
  });
}
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
