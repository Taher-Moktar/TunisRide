const QRCode = require('qrcode');

async function generateQRCode(data) {
  const qrData = JSON.stringify(data);
  const qrBase64 = await QRCode.toDataURL(qrData, {
    errorCorrectionLevel: 'H',
    type: 'image/png',
    width: 300,
    margin: 2,
    color: { dark: '#1A2E4A', light: '#FFFFFF' }
  });
  return qrBase64;
}

async function generateQRCodeBuffer(data) {
  const qrData = JSON.stringify(data);
  return QRCode.toBuffer(qrData, {
    errorCorrectionLevel: 'H',
    type: 'png',
    width: 300,
    margin: 2
  });
}

module.exports = { generateQRCode, generateQRCodeBuffer };
