import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DailyMealPlan } from '../data/dietEngine';
import { UserProfile } from '../types';

function formatDateSlug(dateStr?: string): string {
  if (dateStr) {
    const cleaned = dateStr.replace(/[^a-zA-Z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
    if (cleaned) return cleaned;
  }
  const now = new Date();
  return now.toISOString().slice(0, 10);
}

/**
 * Generates and directly downloads an A4 PDF of the user's actual HerLytics Diet Plan
 * without opening a browser print dialog.
 */
export async function downloadDietChartPdf(
  plan: DailyMealPlan,
  userProfile?: Partial<UserProfile>
): Promise<string> {
  if (!plan || !Array.isArray(plan.meals) || plan.meals.length === 0) {
    throw new Error('No meal plan data is available to export.');
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  const userName = userProfile?.name?.trim() || 'HerLytics Member';
  const userAge = plan.profileSnapshot.age || userProfile?.age || 26;
  const userHeight = plan.profileSnapshot.heightCm || userProfile?.heightCm || 162;
  const userWeight = plan.profileSnapshot.weightKg || userProfile?.weightKg || 60;
  const userBMI = plan.energyRequirement.bmi || 22.8;

  // Palette RGB tuples (Calm Lavender Theme)
  const BERRY: [number, number, number] = [118, 84, 181];      // #7654B5
  const BERRY_DEEP: [number, number, number] = [101, 68, 159]; // #65449F
  const BLUSH: [number, number, number] = [237, 228, 250];     // #EDE4FA
  const IVORY: [number, number, number] = [250, 248, 245];     // #FAF8F5
  const INK: [number, number, number] = [48, 36, 61];          // #30243D
  const MUTED: [number, number, number] = [103, 90, 114];      // #675A72
  const BORDER: [number, number, number] = [228, 220, 235];    // #E4DCEB

  let cursorY = 15;

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(...BERRY);
  doc.text('HerLytics', marginX, cursorY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED);
  doc.text('PERSONALIZED INDIAN NUTRITION & MEAL PLAN CHART', marginX, cursorY + 5);

  // Right-aligned meta
  doc.setFontSize(8.5);
  doc.setTextColor(...INK);
  doc.text(`Date: ${plan.dateGenerated}`, pageWidth - marginX, cursorY - 2, { align: 'right' });
  doc.text(`Plan ID: ${plan.planId}`, pageWidth - marginX, cursorY + 2.5, { align: 'right' });
  doc.text(`Diet: ${plan.profileSnapshot.dietPreference}`, pageWidth - marginX, cursorY + 7, { align: 'right' });

  cursorY += 10;
  doc.setDrawColor(...BERRY);
  doc.setLineWidth(0.6);
  doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
  cursorY += 5;

  // Member Profile Card
  doc.setFillColor(...IVORY);
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, cursorY, contentWidth, 16, 2, 2, 'FD');

  const colW = contentWidth / 4;
  const profileFields = [
    { label: 'MEMBER NAME', value: userName },
    { label: 'AGE / BMI', value: `${userAge} yrs (${userBMI} kg/m²)` },
    { label: 'HEIGHT / WEIGHT', value: `${userHeight} cm / ${userWeight} kg` },
    { label: 'ACTIVITY LEVEL', value: plan.profileSnapshot.activityLevel.toUpperCase() },
  ];

  profileFields.forEach((field, idx) => {
    const x = marginX + 4 + idx * colW;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...MUTED);
    doc.text(field.label, x, cursorY + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...INK);
    doc.text(field.value, x, cursorY + 11.5, { maxWidth: colW - 6 });
  });

  cursorY += 20;

  // Energy Targets Banner
  doc.setFillColor(...BLUSH);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(marginX, cursorY, contentWidth, 14, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...INK);
  doc.text(
    `Estimated Daily Energy Needs: ${plan.energyRequirement.tdee} kcal`,
    marginX + 4,
    cursorY + 6
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.text('Calculated via Mifflin-St Jeor Energy Equation', marginX + 4, cursorY + 10.5);

  // Target badge on right
  const badgeText = `Meal Plan Target: ${plan.energyRequirement.mealPlanTargetCalories} kcal`;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  const badgeW = doc.getTextWidth(badgeText) + 8;
  doc.setFillColor(...BERRY);
  doc.roundedRect(pageWidth - marginX - badgeW - 3, cursorY + 3, badgeW, 8, 1.5, 1.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.text(badgeText, pageWidth - marginX - badgeW / 2 - 3, cursorY + 8.3, { align: 'center' });

  cursorY += 19;

  // Section Title
  doc.setFillColor(...BERRY);
  doc.rect(marginX, cursorY, 1.2, 5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(...INK);
  doc.text('Daily Meals & Nutritional Breakdown', marginX + 3.5, cursorY + 4);
  cursorY += 8;

  // Build table body rows
  const tableBody: any[] = [];

  for (const meal of plan.meals) {
    tableBody.push([
      {
        content: `${meal.title} (${meal.recommendedTime})  —  Slot Total: ${meal.slotTotals.calories} kcal | ${meal.slotTotals.proteinGrams}g Protein`,
        colSpan: 8,
        styles: {
          fillColor: BLUSH,
          textColor: BERRY_DEEP,
          fontStyle: 'bold',
          fontSize: 8.5,
          cellPadding: { top: 2.5, bottom: 2.5, left: 3, right: 3 },
        },
      },
    ]);

    for (const item of meal.items) {
      const allergenText =
        item.food.allergens.length > 0 && !item.food.allergens.includes('no-allergies')
          ? ` • Allergens: ${item.food.allergens.join(', ')}`
          : '';
      const subLine = `${item.food.region.join(', ')} • ${item.food.category}${allergenText}`;
      const portionLabel = `${item.portionMultiplier !== 1.0 ? `${item.portionMultiplier}x ` : ''}${item.food.serving}`;
      const weightLabel = `${Math.round(item.food.totalWeightGrams * item.portionMultiplier)}g`;

      tableBody.push([
        `${item.food.name}\n${subLine}`,
        portionLabel,
        weightLabel,
        `${item.calculatedCalories} kcal`,
        `${item.calculatedProtein}g`,
        `${item.calculatedCarbs}g`,
        `${item.calculatedFat}g`,
        `${item.calculatedFiber}g`,
      ]);
    }
  }

  // Daily totals row
  tableBody.push([
    {
      content: 'DAILY TOTALS',
      colSpan: 3,
      styles: { fontStyle: 'bold', fillColor: IVORY, textColor: INK },
    },
    {
      content: `${plan.dailyTotals.calories} kcal`,
      styles: { fontStyle: 'bold', fillColor: IVORY, textColor: BERRY_DEEP },
    },
    {
      content: `${plan.dailyTotals.proteinGrams}g`,
      styles: { fontStyle: 'bold', fillColor: IVORY, textColor: INK },
    },
    {
      content: `${plan.dailyTotals.carbsGrams}g`,
      styles: { fontStyle: 'bold', fillColor: IVORY, textColor: INK },
    },
    {
      content: `${plan.dailyTotals.fatGrams}g`,
      styles: { fontStyle: 'bold', fillColor: IVORY, textColor: INK },
    },
    {
      content: `${plan.dailyTotals.fiberGrams}g`,
      styles: { fontStyle: 'bold', fillColor: IVORY, textColor: BERRY_DEEP },
    },
  ]);

  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX, top: 14, bottom: 18 },
    head: [['Meal / Food Item', 'Serving Portion', 'Weight', 'Energy', 'Protein', 'Carbs', 'Fats', 'Fiber']],
    body: tableBody,
    showHead: 'everyPage',
    rowPageBreak: 'avoid',
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8,
      textColor: INK,
      lineColor: BORDER,
      lineWidth: 0.25,
      cellPadding: 2.5,
      valign: 'middle',
    },
    headStyles: {
      fillColor: IVORY,
      textColor: INK,
      fontStyle: 'bold',
      fontSize: 8,
      lineColor: BORDER,
      lineWidth: 0.3,
    },
    columnStyles: {
      0: { cellWidth: 56 },
      1: { cellWidth: 28 },
      2: { cellWidth: 16, halign: 'right' },
      3: { cellWidth: 20, halign: 'right' },
      4: { cellWidth: 16, halign: 'right' },
      5: { cellWidth: 15, halign: 'right' },
      6: { cellWidth: 15, halign: 'right' },
      7: { cellWidth: 16, halign: 'right' },
    },
  });

  let finalY = ((doc as any).lastAutoTable?.finalY ?? cursorY) + 7;

  // Ensure enough space for notes + disclaimer; add page if near bottom
  if (finalY > pageHeight - 58) {
    doc.addPage();
    finalY = 16;
  }

  // Notes box
  const notesLines = [
    `• Fiber & Satiety: This meal plan provides ${plan.dailyTotals.fiberGrams}g of dietary fiber, supporting steady post-prandial glycemic response and digestive regularity.`,
    `• Portion Authenticity: Calories and macronutrients reflect recorded serving weights from the healthy Indian foods reference dataset.`,
    `• Restaurant Ordering: Restaurant preparations may use higher cooking fats, sodium, and varied ingredients compared to home-cooked formulations.`,
  ];
  if (plan.profileSnapshot.allergies.length > 0) {
    notesLines.push(
      `• Allergy Exclusions: Hard exclusion applied for ${plan.profileSnapshot.allergies.join(', ')}. Always verify ingredients with dining providers.`
    );
  }

  const wrappedNotes = notesLines.map((line) => doc.splitTextToSize(line, contentWidth - 8));
  const totalNotesHeight =
    10 + wrappedNotes.reduce((acc, lines) => acc + lines.length * 3.8 + 1.5, 0);

  doc.setFillColor(...IVORY);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(marginX, finalY, contentWidth, totalNotesHeight, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...INK);
  doc.text('Practical Meal Guidance & Glycemic Notes', marginX + 4, finalY + 5.5);

  let noteY = finalY + 10.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...MUTED);
  for (const lines of wrappedNotes) {
    doc.text(lines, marginX + 4, noteY);
    noteY += lines.length * 3.8 + 1.5;
  }

  finalY += totalNotesHeight + 5;

  if (finalY > pageHeight - 28) {
    doc.addPage();
    finalY = 16;
  }

  // Disclaimer
  const disclaimerText =
    'Medical & Nutrition Disclaimer: This personalized diet chart is generated for educational, wellness, and lifestyle informational purposes only. It does not constitute individualized clinical nutrition therapy, medical diagnosis, or treatment. Users who are pregnant, lactating, adolescent, underweight, or managing diabetes or eating disorder concerns should consult a qualified healthcare professional or registered clinical dietitian before making significant dietary changes.';
  const disclaimerLines = doc.splitTextToSize(disclaimerText, contentWidth);
  doc.setDrawColor(...BORDER);
  doc.line(marginX, finalY, pageWidth - marginX, finalY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(...MUTED);
  doc.text(disclaimerLines, marginX, finalY + 4.5);

  // Page numbers on all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(
      `HerLytics · Non-Diagnostic Wellness Report · Page ${i} of ${totalPages}`,
      pageWidth / 2,
      pageHeight - 8,
      { align: 'center' }
    );
  }

  const filename = `herlytics-diet-plan-${formatDateSlug(plan.dateGenerated)}.pdf`;
  doc.save(filename);
  return filename;
}

/**
 * Opens an A4-optimized print-preview window for users who prefer printing directly.
 */
export function openPrintableDietChart(plan: DailyMealPlan, userProfile?: Partial<UserProfile>) {
  const printWindow = window.open('', '_blank', 'width=900,height=1100');
  if (!printWindow) {
    alert('Please allow popups to open the printable Diet Chart preview.');
    return;
  }

  const userName = userProfile?.name || 'HerLytics Member';
  const userAge = plan.profileSnapshot.age || userProfile?.age || 26;
  const userHeight = plan.profileSnapshot.heightCm || userProfile?.heightCm || 162;
  const userWeight = plan.profileSnapshot.weightKg || userProfile?.weightKg || 60;
  const userBMI = plan.energyRequirement.bmi || 22.8;

  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>HerLytics Personalized Indian Diet Chart — ${userName}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 15mm;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #30243D;
      background: #FFFFFF;
      font-size: 11pt;
      line-height: 1.45;
    }
    .header {
      border-bottom: 2px solid #7654B5;
      padding-bottom: 12px;
      margin-bottom: 16px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .brand-title { font-size: 22pt; font-weight: 800; color: #7654B5; letter-spacing: -0.5px; }
    .brand-subtitle { font-size: 9pt; color: #675A72; text-transform: uppercase; letter-spacing: 1px; }
    .meta-box { text-align: right; font-size: 9pt; color: #675A72; }
    .section-title {
      font-size: 13pt; font-weight: 700; color: #30243D;
      margin: 14px 0 8px 0; border-left: 4px solid #7654B5; padding-left: 8px;
    }
    .profile-card {
      background: #FAF8F5; border: 1px solid #E4DCEB; border-radius: 8px;
      padding: 10px 14px; margin-bottom: 14px;
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; font-size: 9.5pt;
    }
    .profile-card div strong { display: block; color: #675A72; font-size: 8pt; text-transform: uppercase; }
    .targets-summary {
      background: #EDE4FA; border: 1px solid #E4DCEB; border-radius: 8px;
      padding: 10px 14px; margin-bottom: 16px;
      display: flex; justify-content: space-between; align-items: center; font-size: 10pt;
    }
    .targets-summary .target-badge {
      background: #7654B5; color: #fff; padding: 4px 10px; border-radius: 6px; font-weight: 700; font-size: 11pt;
    }
    table { width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 9pt; }
    th, td { border: 1px solid #E4DCEB; padding: 6px 8px; text-align: left; }
    th { background: #FAF8F5; color: #30243D; font-weight: 700; }
    .meal-header-row td { background: #EDE4FA; font-weight: 700; color: #65449F; }
    .totals-row td { background: #FAF8F5; font-weight: 700; border-top: 2px solid #7654B5; }
    .notes-box {
      background: #FAF8F5; border: 1px solid #E4DCEB; border-radius: 8px;
      padding: 10px 14px; font-size: 8.5pt; margin-top: 14px; color: #675A72;
    }
    .notes-box h4 { font-size: 9.5pt; color: #30243D; margin-bottom: 4px; }
    .disclaimer {
      font-size: 7.5pt; color: #675A72; border-top: 1px solid #E4DCEB;
      padding-top: 10px; margin-top: 16px; line-height: 1.35;
    }
    .print-actions { margin-bottom: 16px; text-align: right; }
    .btn-print {
      background: #7654B5; color: #fff; border: none; padding: 8px 16px;
      border-radius: 6px; font-weight: 700; cursor: pointer; font-size: 10pt;
    }
    @media print { .print-actions { display: none; } }
  </style>
</head>
<body>
  <div class="print-actions">
    <button class="btn-print" onclick="window.print()">Print Report</button>
  </div>
  <div class="header">
    <div>
      <div class="brand-title">HerLytics</div>
      <div class="brand-subtitle">Personalized Indian Nutrition & Meal Plan Chart</div>
    </div>
    <div class="meta-box">
      <div><strong>Date:</strong> ${plan.dateGenerated}</div>
      <div><strong>Plan ID:</strong> ${plan.planId}</div>
      <div><strong>Diet:</strong> ${plan.profileSnapshot.dietPreference}</div>
    </div>
  </div>
  <div class="profile-card">
    <div><strong>Member Name</strong>${userName}</div>
    <div><strong>Age / BMI</strong>${userAge} yrs (${userBMI} kg/m²)</div>
    <div><strong>Height / Weight</strong>${userHeight} cm / ${userWeight} kg</div>
    <div><strong>Activity Level</strong>${plan.profileSnapshot.activityLevel.toUpperCase()}</div>
  </div>
  <div class="targets-summary">
    <div>
      <strong>Estimated Daily Energy Needs:</strong> ${plan.energyRequirement.tdee} kcal
      <span style="display:block; font-size:8.5pt; color:#675A72;">Calculated via Mifflin-St Jeor Energy Equation</span>
    </div>
    <div class="target-badge">Meal Plan Target: ${plan.energyRequirement.mealPlanTargetCalories} kcal</div>
  </div>
  <div class="section-title">Daily Meals & Nutritional Breakdown</div>
  <table>
    <thead>
      <tr>
        <th style="width: 28%;">Meal / Food Item</th>
        <th style="width: 14%;">Serving Portion</th>
        <th style="width: 10%;">Weight</th>
        <th style="width: 10%;">Energy</th>
        <th style="width: 9%;">Protein</th>
        <th style="width: 9%;">Carbs</th>
        <th style="width: 9%;">Fats</th>
        <th style="width: 11%;">Fiber</th>
      </tr>
    </thead>
    <tbody>
      ${plan.meals
        .map(
          (m) => `
        <tr class="meal-header-row">
          <td colspan="8">${m.title} (${m.recommendedTime}) — Slot Total: ${m.slotTotals.calories} kcal | ${m.slotTotals.proteinGrams}g Protein</td>
        </tr>
        ${m.items
          .map(
            (item) => `
          <tr>
            <td>
              <strong>${item.food.name}</strong>
              <div style="font-size: 7.5pt; color: #675A72;">
                ${item.food.region.join(', ')} • ${item.food.category}
                ${
                  item.food.allergens.length > 0 && !item.food.allergens.includes('no-allergies')
                    ? ` • <span style="color:#B42318;">Allergens: ${item.food.allergens.join(', ')}</span>`
                    : ''
                }
              </div>
            </td>
            <td>${item.portionMultiplier !== 1.0 ? `${item.portionMultiplier}x ` : ''}${item.food.serving}</td>
            <td>${Math.round(item.food.totalWeightGrams * item.portionMultiplier)}g</td>
            <td><strong>${item.calculatedCalories} kcal</strong></td>
            <td>${item.calculatedProtein}g</td>
            <td>${item.calculatedCarbs}g</td>
            <td>${item.calculatedFat}g</td>
            <td><strong style="color:#65449F;">${item.calculatedFiber}g</strong></td>
          </tr>
        `
          )
          .join('')}
      `
        )
        .join('')}
      <tr class="totals-row">
        <td colspan="3"><strong>DAILY TOTALS</strong></td>
        <td><strong>${plan.dailyTotals.calories} kcal</strong></td>
        <td><strong>${plan.dailyTotals.proteinGrams}g</strong></td>
        <td><strong>${plan.dailyTotals.carbsGrams}g</strong></td>
        <td><strong>${plan.dailyTotals.fatGrams}g</strong></td>
        <td><strong style="color:#65449F;">${plan.dailyTotals.fiberGrams}g</strong></td>
      </tr>
    </tbody>
  </table>
  <div class="notes-box">
    <h4>Practical Meal Guidance & Glycemic Notes</h4>
    <ul style="padding-left: 16px;">
      <li><strong>Fiber & Satiety:</strong> This meal plan achieves ${plan.dailyTotals.fiberGrams}g of dietary fiber, supporting steady post-prandial glycemic response and regular bowel motility.</li>
      <li><strong>Portion Authenticity:</strong> All calories and macronutrients reflect exact lab-recorded serving weights from the healthy Indian foods reference dataset.</li>
      <li><strong>Swiggy & Zomato Ordering:</strong> If ordering comparable dishes externally, note that restaurant preparations may use higher cooking fats, sodium, and different ingredients compared to home-cooked formulations.</li>
      ${
        plan.profileSnapshot.allergies.length > 0
          ? `<li><strong>Allergy Exclusions:</strong> Hard exclusion applied for: ${plan.profileSnapshot.allergies.join(', ')}. Always re-verify ingredients with dining providers.</li>`
          : ''
      }
    </ul>
  </div>
  <div class="disclaimer">
    <strong>Medical & Nutrition Disclaimer:</strong> This personalized diet chart is generated for educational, wellness, and lifestyle informational purposes only. It does not constitute individualized clinical nutrition therapy, medical diagnosis, or treatment. Users who are pregnant, lactating, adolescent, underweight, or managing diabetes or eating disorder concerns should consult a qualified healthcare professional or registered clinical dietitian before making significant dietary changes.
  </div>
</body>
</html>`;

  printWindow.document.open();
  printWindow.document.write(htmlContent);
  printWindow.document.close();
}

export const generateDietChartPdf = openPrintableDietChart;
