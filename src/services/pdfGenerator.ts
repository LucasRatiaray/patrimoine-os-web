import { jsPDF } from 'jspdf';
import type { RentPayment } from '../types/rent';
import { MOCK_PROPERTIES } from './propertyService';

export function generateQuittancePDF(payment: RentPayment) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // Load property details to get exact Rent / Charges breakdown
  const property = MOCK_PROPERTIES.find((p) => p.id === payment.propertyId);
  const charges = property ? property.charges : 0;
  const rentHC = property ? property.monthlyRent : payment.amount;

  // Set font
  doc.setFont('Helvetica', 'normal');

  // Title section
  doc.setFillColor(59, 130, 246); // Brand primary color (blue)
  doc.rect(0, 0, 210, 40, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('Helvetica', 'bold');
  doc.text('QUITTANCE DE LOYER', 105, 18, { align: 'center' });

  doc.setFontSize(11);
  doc.setFont('Helvetica', 'normal');
  doc.text(`Période : ${payment.period}`, 105, 28, { align: 'center' });

  // Reset text color to primary dark
  doc.setTextColor(31, 41, 55);

  // BAILLEUR (Left column)
  doc.setFontSize(11);
  doc.setFont('Helvetica', 'bold');
  doc.text('PROPRIÉTAIRE / BAILLEUR :', 20, 55);
  doc.setFont('Helvetica', 'normal');
  doc.text('Jean Dupont', 20, 62);
  doc.text('owner@example.com', 20, 68);
  doc.text('Paris, France', 20, 74);

  // LOCATAIRE (Right column)
  doc.setFont('Helvetica', 'bold');
  doc.text('LOCATAIRE :', 120, 55);
  doc.setFont('Helvetica', 'normal');
  doc.text(payment.tenantName, 120, 62);
  doc.text(payment.propertyAddress.split(',')[0], 120, 68);
  const cityZip = payment.propertyAddress.split(',').slice(1).join(',').trim();
  if (cityZip) {
    doc.text(cityZip, 120, 74);
  }

  // Horizontal divider line
  doc.setDrawColor(229, 231, 235);
  doc.setLineWidth(0.5);
  doc.line(20, 85, 190, 85);

  // DESCRIPTION OF PAYMENT
  doc.setFontSize(12);
  doc.setFont('Helvetica', 'bold');
  doc.text('Détail du Règlement', 20, 95);

  // Table header box
  doc.setFillColor(243, 244, 246);
  doc.rect(20, 102, 170, 8, 'F');
  doc.setFontSize(9);
  doc.text('Libellé', 22, 107);
  doc.text('Montant (€)', 188, 107, { align: 'right' });

  // Table rows
  doc.setFontSize(10);
  doc.setFont('Helvetica', 'normal');
  
  // Row 1: Loyer HC
  doc.text('Loyer principal hors charges', 22, 118);
  doc.text(`${rentHC.toFixed(2)}`, 188, 118, { align: 'right' });
  doc.line(20, 122, 190, 122);

  // Row 2: Charges
  doc.text('Provision pour charges', 22, 129);
  doc.text(`${charges.toFixed(2)}`, 188, 129, { align: 'right' });
  doc.line(20, 133, 190, 133);

  // Row 3: Total
  doc.setFont('Helvetica', 'bold');
  doc.text('TOTAL REÇU', 22, 142);
  doc.text(`${payment.amount.toFixed(2)} €`, 188, 142, { align: 'right' });
  doc.line(20, 147, 190, 147);

  // Legal declaration text block
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(10);
  
  const textX = 20;
  let textY = 160;
  const maxWidth = 170;

  const declarationText = 
    `Je soussigné Jean Dupont, propriétaire du logement désigné ci-dessus, déclare avoir reçu de la part du locataire la somme mentionnée de ${payment.amount.toFixed(2)} € (dont ${charges.toFixed(2)} € de provisions pour charges) au titre du loyer et des charges pour la période du loyer de ${payment.period}.\n\nCette quittance annule tous reçus antérieurs et ne peut servir de titre de paiement que pour la période indiquée ci-dessus.`;

  const splitText = doc.splitTextToSize(declarationText, maxWidth);
  doc.text(splitText, textX, textY);

  // Signature area
  textY += 35;
  doc.text(`Fait à Paris, le ${payment.paymentDate ? formatDateString(payment.paymentDate) : formatDateString(new Date().toISOString().split('T')[0])}`, 20, textY);
  
  doc.setFont('Helvetica', 'bold');
  doc.text('Signature du Bailleur :', 140, textY);

  // Draw signature line box
  doc.rect(140, textY + 5, 50, 20);

  // Save the document
  const fileName = `Quittance_${payment.tenantName.replace(/\s+/g, '_')}_${payment.period.replace(/\s+/g, '_')}.pdf`;
  doc.save(fileName);
}

function formatDateString(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}
