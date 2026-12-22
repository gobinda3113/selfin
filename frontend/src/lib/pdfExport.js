import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { formatADtoBS } from './nepaliDate'
import { LOGO_WHITE_PNG, LOGO_COLOR_PNG } from '../assets/logoBase64'

export function exportTransactionsPDF({
  title = 'Personal Financial Statement',
  period = '',
  transactions = [],
  summary = null,
  userName = 'User',
  officeName = '',
  dateMode = 'AD',
}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

  // Colors
  const primaryColor = [0, 108, 73] // Emerald #006c49
  const darkTextColor = [15, 28, 48]
  const grayTextColor = [100, 116, 139]

  // Header Banner with official web logo
  doc.setFillColor(...primaryColor)
  doc.rect(0, 0, 210, 26, 'F')

  try {
    // Official white/emerald logo embedded in banner
    doc.addImage(LOGO_WHITE_PNG, 'PNG', 14, 3.5, 25, 19)
  } catch {
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(16)
    doc.setFont('helvetica', 'bold')
    doc.text('SelfFin', 14, 15)
  }

  doc.setTextColor(255, 255, 255)
  doc.setFontSize(13)
  doc.setFont('helvetica', 'bold')
  doc.text('Personal Wealth Management Architecture', 43, 12)

  doc.setFontSize(8.5)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(200, 240, 220)
  doc.text('Confidential Financial Activity & Spend Statement • Nepal Edition', 43, 18)

  doc.setFontSize(7.5)
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.text('VERIFIED DOCUMENT', 196, 12, { align: 'right' })
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(200, 240, 220)
  doc.text(`Calendar: ${dateMode}`, 196, 17, { align: 'right' })

  // Document Title & Metadata
  doc.setTextColor(...darkTextColor)
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text(title, 14, 36)

  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...grayTextColor)
  doc.text(`Account Holder: ${userName}${officeName ? ` • Office: ${officeName}` : ''}`, 14, 42)
  if (period) {
    doc.text(`Statement Period: ${period}`, 14, 47)
  }
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, period ? 52 : 47)

  // Official color web logo mark on right side of header
  try {
    doc.addImage(LOGO_COLOR_PNG, 'PNG', 168, 31, 28, 21.3)
  } catch {}

  // Financial Summary Cards
  const startY = period ? 58 : 53
  if (summary) {
    doc.setDrawColor(226, 232, 240)
    doc.setFillColor(248, 250, 252)

    // Inflow Box
    doc.roundedRect(14, startY, 58, 18, 2, 2, 'FD')
    doc.setFontSize(8)
    doc.setTextColor(...grayTextColor)
    doc.text('TOTAL INCOME', 18, startY + 6)
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(0, 108, 73)
    doc.text(`NPR ${(summary.income || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}`, 18, startY + 13)

    // Outflow Box
    doc.roundedRect(76, startY, 58, 18, 2, 2, 'FD')
    doc.setFontSize(8)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(...grayTextColor)
    doc.text('TOTAL EXPENSE', 80, startY + 6)
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(185, 5, 56)
    doc.text(`NPR ${(summary.expense || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}`, 80, startY + 13)

    // Net Savings Box
    doc.roundedRect(138, startY, 58, 18, 2, 2, 'FD')
    doc.setFontSize(8)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(...grayTextColor)
    doc.text('NET SAVINGS', 142, startY + 6)
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    const net = (summary.income || 0) - (summary.expense || 0)
    doc.setTextColor(net >= 0 ? 0 : 185, net >= 0 ? 108 : 5, net >= 0 ? 73 : 56)
    doc.text(`NPR ${net.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, 142, startY + 13)
  }

  // Transactions Table
  const tableData = transactions.map((t, idx) => [
    idx + 1,
    dateMode === 'BS' ? formatADtoBS(t.transaction_date) : t.transaction_date,
    t.type === 'income' ? '+ Income' : '− Expense',
    t.category_name || 'Uncategorized',
    t.account_name || 'Cash',
    Number(t.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 }),
    t.description || '—',
  ])

  autoTable(doc, {
    startY: summary ? startY + 24 : startY + 4,
    head: [['#', 'Date', 'Type', 'Category', 'Account', 'Amount (NPR)', 'Description']],
    body: tableData,
    theme: 'grid',
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      textColor: darkTextColor,
      lineColor: [226, 232, 240],
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: primaryColor,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'left',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 24 },
      2: { cellWidth: 20 },
      3: { cellWidth: 28 },
      4: { cellWidth: 24 },
      5: { cellWidth: 28, halign: 'right', fontStyle: 'bold' },
      6: { cellWidth: 'auto' },
    },
    didParseCell: function (data) {
      if (data.section === 'body' && data.column.index === 2) {
        if (data.cell.raw === '+ Income') {
          data.cell.styles.textColor = [0, 108, 73]
        } else {
          data.cell.styles.textColor = [185, 5, 56]
        }
      }
    },
    margin: { top: 12, left: 14, right: 14, bottom: 14 },
    didDrawPage: function (data) {
      if (data.pageNumber > 1) {
        // Mini top header ribbon on subsequent pages with web logo
        doc.setFillColor(...primaryColor)
        doc.rect(0, 0, 210, 8, 'F')
        try {
          doc.addImage(LOGO_WHITE_PNG, 'PNG', 14, 1.2, 7.5, 5.7)
        } catch {}
        doc.setFontSize(7.5)
        doc.setTextColor(255, 255, 255)
        doc.setFont('helvetica', 'normal')
        doc.text('SelfFin — Personal Wealth Management Architecture', 24, 5.5)
        doc.text(`Calendar: ${dateMode}`, 196, 5.5, { align: 'right' })
      }

      // Footer page number & branding
      const pageCount = doc.internal.getNumberOfPages()
      doc.setFontSize(8)
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(...grayTextColor)
      doc.text(
        `Page ${data.pageNumber} of ${pageCount} — Generated by SelfFin Wealth Management Architecture (Nepal Edition)`,
        doc.internal.pageSize.getWidth() / 2,
        290,
        { align: 'center' }
      )
    },
  })

  const fileName = `selffin-statement-${(period || new Date().toISOString().slice(0, 10)).replace(/\s+/g, '-')}.pdf`
  doc.save(fileName)
}
