const PdfPrinter = require('pdfmake');
const fs = require('fs');
const path = require('path');

const fonts = {
  Roboto: {
    normal: path.join(__dirname, '../node_modules/pdfmake/build/vfs_fonts.js'),
    bold: path.join(__dirname, '../node_modules/pdfmake/build/vfs_fonts.js'),
    italics: path.join(__dirname, '../node_modules/pdfmake/build/vfs_fonts.js'),
    bolditalics: path.join(__dirname, '../node_modules/pdfmake/build/vfs_fonts.js')
  }
};

function generateHistoriquePDF(user, trajets, reservations, evaluations) {
  return new Promise((resolve, reject) => {
    const PdfPrinter = require('pdfmake/src/printer');
    const vfsFonts = require('pdfmake/build/vfs_fonts');

    const printer = new PdfPrinter({
      Roboto: {
        normal: Buffer.from(vfsFonts.pdfMake.vfs['Roboto-Regular.ttf'], 'base64'),
        bold: Buffer.from(vfsFonts.pdfMake.vfs['Roboto-Medium.ttf'], 'base64'),
        italics: Buffer.from(vfsFonts.pdfMake.vfs['Roboto-Italic.ttf'], 'base64'),
        bolditalics: Buffer.from(vfsFonts.pdfMake.vfs['Roboto-MediumItalic.ttf'], 'base64')
      }
    });

    const docDefinition = {
      pageSize: 'A4',
      pageMargins: [40, 60, 40, 60],
      defaultStyle: { font: 'Roboto', fontSize: 10 },
      content: [
        // En-tête
        {
          columns: [
            {
              text: 'TunisRide',
              fontSize: 28,
              bold: true,
              color: '#00B894'
            },
            {
              text: 'Historique de compte',
              fontSize: 14,
              alignment: 'right',
              color: '#1A2E4A',
              margin: [0, 10, 0, 0]
            }
          ]
        },
        { canvas: [{ type: 'line', x1: 0, y1: 5, x2: 515, y2: 5, lineWidth: 2, lineColor: '#1A2E4A' }] },
        { text: '\n' },

        // Infos utilisateur
        {
          text: 'Informations personnelles',
          fontSize: 14,
          bold: true,
          color: '#1A2E4A',
          margin: [0, 0, 0, 8]
        },
        {
          table: {
            widths: ['*', '*'],
            body: [
              [{ text: 'Nom complet', bold: true }, `${user.prenom} ${user.nom}`],
              [{ text: 'Email', bold: true }, user.email],
              [{ text: 'Téléphone', bold: true }, user.telephone || '-'],
              [{ text: 'Membre depuis', bold: true }, new Date(user.created_at).toLocaleDateString('fr-TN')],
              [{ text: 'Points fidélité', bold: true }, `${user.points_fidelite} pts (${user.niveau_fidelite})`]
            ]
          },
          layout: 'lightHorizontalLines',
          margin: [0, 0, 0, 20]
        },

        // Reservations
        {
          text: `Mes réservations (${reservations.length})`,
          fontSize: 14,
          bold: true,
          color: '#1A2E4A',
          margin: [0, 0, 0, 8]
        },
        reservations.length > 0 ? {
          table: {
            headerRows: 1,
            widths: ['*', '*', 'auto', 'auto', 'auto'],
            body: [
              [
                { text: 'Départ', bold: true, fillColor: '#1A2E4A', color: '#fff' },
                { text: 'Arrivée', bold: true, fillColor: '#1A2E4A', color: '#fff' },
                { text: 'Date', bold: true, fillColor: '#1A2E4A', color: '#fff' },
                { text: 'Prix', bold: true, fillColor: '#1A2E4A', color: '#fff' },
                { text: 'Statut', bold: true, fillColor: '#1A2E4A', color: '#fff' }
              ],
              ...reservations.map(r => [
                r.gouvernorat_depart || '-',
                r.gouvernorat_arrivee || '-',
                r.date_depart ? new Date(r.date_depart).toLocaleDateString('fr-TN') : '-',
                `${r.prix || 0} TND`,
                r.statut || '-'
              ])
            ]
          },
          layout: 'lightHorizontalLines',
          margin: [0, 0, 0, 20]
        } : { text: 'Aucune réservation.', color: '#999', margin: [0, 0, 0, 20] },

        // Evalutions
        {
          text: `Mes évaluations reçues (${evaluations.length})`,
          fontSize: 14,
          bold: true,
          color: '#1A2E4A',
          margin: [0, 0, 0, 8]
        },
        evaluations.length > 0 ? {
          table: {
            headerRows: 1,
            widths: ['auto', '*', 'auto'],
            body: [
              [
                { text: 'Note', bold: true, fillColor: '#1A2E4A', color: '#fff' },
                { text: 'Commentaire', bold: true, fillColor: '#1A2E4A', color: '#fff' },
                { text: 'Date', bold: true, fillColor: '#1A2E4A', color: '#fff' }
              ],
              ...evaluations.map(e => [
                `${e.note}/5`,
                e.commentaire || '-',
                new Date(e.created_at).toLocaleDateString('fr-TN')
              ])
            ]
          },
          layout: 'lightHorizontalLines'
        } : { text: 'Aucune évaluation reçue.', color: '#999' },

        // Pied de page
        { text: '\n\n' },
        { canvas: [{ type: 'line', x1: 0, y1: 5, x2: 515, y2: 5, lineWidth: 1, lineColor: '#ccc' }] },
        {
          text: `Document généré le ${new Date().toLocaleDateString('fr-TN')} - TunisRide`,
          fontSize: 9,
          color: '#999',
          alignment: 'center',
          margin: [0, 10, 0, 0]
        }
      ]
    };

    const pdfDoc = printer.createPdfKitDocument(docDefinition);
    const chunks = [];
    pdfDoc.on('data', chunk => chunks.push(chunk));
    pdfDoc.on('end', () => resolve(Buffer.concat(chunks)));
    pdfDoc.on('error', reject);
    pdfDoc.end();
  });
}

module.exports = { generateHistoriquePDF };
