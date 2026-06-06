import { colIndexToLabel } from "./utils";
import { Lead, VisitStatus } from "../types";

/**
 * Normalizes any common South American (DD/MM/YYYY, DD-MM-YY, etc) or ISO date strings 
 * back to standard "YYYY-MM-DD" for calendar inputs and HTML5 widgets.
 */
export function normalizeDateToISO(rawDate: string, sheetName = ""): string {
  if (!rawDate) return "";
  let clean = rawDate.trim();
  
  // Cut off any timestamp/time segment (e.g., "05/06/2026 15:30:00" -> "05/06/2026")
  clean = clean.split(/\s+/)[0];

  // Try matching DD/MM/YYYY, DD-MM-YYYY or DD.MM.YYYY
  const dmyMatch = clean.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})$/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, "0");
    const month = dmyMatch[2].padStart(2, "0");
    let year = dmyMatch[3];
    if (year.length === 2) {
      year = "20" + year; // e.g. 26 -> 2026
    }
    return `${year}-${month}-${day}`;
  }

  // Try matching DD/MM, DD-MM, DD.MM (append sheet's year)
  const dmMatch = clean.match(/^(\d{1,2})[\/\-\.](\d{1,2})$/);
  if (dmMatch) {
    const day = dmMatch[1].padStart(2, "0");
    const month = dmMatch[2].padStart(2, "0");
    let year = "2026"; // Fallback
    if (sheetName) {
      const parts = sheetName.split("/");
      if (parts[1] && parts[1].length === 4) {
        year = parts[1];
      }
    }
    return `${year}-${month}-${day}`;
  }

  // Try matching just day D or DD (append sheet's month and year)
  const dMatch = clean.match(/^(\d{1,2})$/);
  if (dMatch) {
    const day = dMatch[1].padStart(2, "0");
    let month = "06"; // Fallback June
    let year = "2026"; // Fallback 2026
    if (sheetName) {
      const parts = sheetName.split("/");
      if (parts[0] && parts[0].length === 2) {
        month = parts[0].padStart(2, "0");
      }
      if (parts[1] && parts[1].length === 4) {
        year = parts[1];
      }
    }
    return `${year}-${month}-${day}`;
  }

  // Try matching ISO/International YYYY-MM-DD or YYYY/MM/DD
  const ymdMatch = clean.match(/^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})$/);
  if (ymdMatch) {
    const year = ymdMatch[1];
    const month = ymdMatch[2].padStart(2, "0");
    const day = ymdMatch[3].padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  return rawDate;
}

/**
 * Formats "YYYY-MM-DD" date back to clean "DD/MM/YYYY" Brazilian style for sheets.
 */
export function formatISOToDMY(isoDate: string): string {
  if (!isoDate) return "";
  const match = isoDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    const [_, y, m, d] = match;
    return `${d}/${m}/${y}`;
  }
  return isoDate;
}

// Extract Spreadsheet ID from standard Google Sheets sharing URLs
export function extractSpreadsheetId(url: string): string | null {
  if (!url) return null;
  const match = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : url.trim();
}

/**
 * Parses Google Sheets response data (using includeGridData API structure)
 * into structured Lead objects for our CRM.
 */
export function parseGridDataToLeads(spreadsheetDetails: any): { leads: Lead[]; stores: string[] } {
  const leads: Lead[] = [];
  const storeNamesSet = new Set<string>();

  if (!spreadsheetDetails || !spreadsheetDetails.sheets) {
    return { leads, stores: [] };
  }

  // Iterate over each sheet (representing month tab e.g., "06/2026")
  for (const sheet of spreadsheetDetails.sheets) {
    const sheetName = sheet.properties.title;
    
    // Only parse sheets that match the MM/YYYY format or similar
    if (!sheetName.match(/^\d{2}\/\d{4}$/) && !sheetName.toLowerCase().includes("leads")) {
      continue;
    }

    const dataList = sheet.data;
    if (!dataList || dataList.length === 0) continue;

    const rowData = dataList[0].rowData;
    if (!rowData || rowData.length === 0) continue;

    // Detect store blocks automatically in Row 1 (first index of rowData, row index 0)
    const row1 = rowData[0]?.values || [];
    const storeColumns: { name: string; colIndex: number }[] = [];

    for (let colIdx = 0; colIdx < row1.length; colIdx++) {
      const cell = row1[colIdx];
      const val = cell?.formattedValue?.trim();
      if (val && val !== "" && !["nome", "data", "nº evento", "visita agendada"].includes(val.toLowerCase())) {
        storeColumns.push({ name: val, colIndex: colIdx });
        storeNamesSet.add(val);
      }
    }

    // Now parse rows from row 3 onwards (index 2 of rowData)
    let consecutiveEmptyRows = 0;
    for (let rowIdx = 2; rowIdx < rowData.length; rowIdx++) {
      const row = rowData[rowIdx]?.values || [];
      
      // Optimization: Fast check if the entire row is empty. 
      // This allows skipping unneeded checks across store blocks on vacant rows.
      const isRowEmpty = row.length === 0 || row.every(cell => !cell?.formattedValue?.trim());
      if (isRowEmpty) {
        consecutiveEmptyRows++;
        // If we have hit more than 20 consecutive empty rows, we assume we've hit the empty bottom 
        // of the Google Sheet, stopping further unnecessary loop iterations (huge performance boost).
        if (consecutiveEmptyRows > 20) {
          break;
        }
        continue;
      }
      consecutiveEmptyRows = 0; // Reset counter because this row has some data

      // Extract details for each store column block
      for (const store of storeColumns) {
        const startIdx = store.colIndex;
        
        // Ensure there are enough columns parsed
        const cellNome = row[startIdx];
        const cellEvento = row[startIdx + 1];
        const cellData = row[startIdx + 2];
        const cellStatus = row[startIdx + 3];

        const name = cellNome?.formattedValue?.trim() || "";

        // Skip empty lead name rows
        if (!name) continue;

        // Try to get hyperlink from cell value (hyperlink field or HYPERLINK formula result)
        let link = cellNome?.hyperlink || "";
        if (!link && cellNome?.userEnteredValue?.formulaValue) {
          const formula = cellNome.userEnteredValue.formulaValue;
          const linkMatch = formula.match(/=HYPERLINK\("([^"]+)"/i);
          if (linkMatch) {
            link = linkMatch[1];
          }
        }

        const eventNo = cellEvento?.formattedValue?.trim() || "";
        
        // Handle date strings elegantly and normalize. Original formats may vary in sheets.
        let rawDate = cellData?.formattedValue?.trim() || "";
        let formattedDate = normalizeDateToISO(rawDate, sheetName);
        
        // Map visit status safely
        let status = VisitStatus.PENDENTE;
        const rawStatus = cellStatus?.formattedValue?.trim()?.toLowerCase() || "";
        if (rawStatus.includes("agendada") || rawStatus.includes("agendado") || rawStatus === "sim") {
          status = VisitStatus.AGENDADA;
        } else if (rawStatus.includes("realizada") || rawStatus.includes("realizado") || rawStatus.includes("feito")) {
          status = VisitStatus.REALIZADA;
        }

        const id = `${sheetName.replace("/", "-")}_${store.name.replace(/\s+/g, "")}_${rowIdx}`;

        leads.push({
          id,
          storeName: store.name,
          name,
          link: link || undefined,
          eventNo,
          date: formattedDate,
          status,
          sheetName,
          rowIndex: rowIdx,
          colIndex: startIdx
        });
      }
    }
  }

  return { leads, stores: Array.from(storeNamesSet) };
}

/**
 * Builds standard layout cell values for creating/updating whole month sheets.
 */
export function buildSheetValuesPayload(leadsForSheet: Lead[], stores: string[]): any[][] {
  const rows: any[][] = [];
  
  // Row 1: Store title blocks
  const firstRow: string[] = [];
  // Row 2: Field Header row
  const secondRow: string[] = [];

  for (let sIdx = 0; sIdx < stores.length; sIdx++) {
    const storeName = stores[sIdx];
    firstRow.push(storeName, "", "", ""); // each block spans 4 cols
    secondRow.push("Nome", "Nº Evento", "Data", "Visita Agendada");
  }

  rows.push(firstRow);
  rows.push(secondRow);

  // Group leads by row index
  const leadsByRow: { [row: number]: { [col: number]: Lead } } = {};
  let maxRowIdx = 1;

  for (const lead of leadsForSheet) {
    const r = lead.rowIndex;
    if (r > maxRowIdx) maxRowIdx = r;
    
    if (!leadsByRow[r]) leadsByRow[r] = {};
    leadsByRow[r][lead.colIndex] = lead;
  }

  // Populate data rows from 2 (row 3 in spreadseheet) to maxRowIdx
  for (let r = 2; r <= Math.max(8, maxRowIdx + 1); r++) {
    const rowValues: string[] = [];
    for (let sIdx = 0; sIdx < stores.length; sIdx++) {
      const colIdx = sIdx * 4;
      const lead = leadsByRow[r]?.[colIdx];
      
      if (lead) {
        // Enforce hyperlink format if link exists
        const nameVal = lead.link 
          ? `=HYPERLINK("${lead.link}"; "${lead.name}")` 
          : lead.name;
          
        // Convert internal YYYY-MM-DD date representation back to DMY for nice spreadsheet layout
        const displayDate = formatISOToDMY(lead.date);
        rowValues.push(nameVal, lead.eventNo, displayDate, lead.status);
      } else {
        rowValues.push("", "", "", "");
      }
    }
    rows.push(rowValues);
  }

  return rows;
}

/**
 * Direct fetch client-side methods using Google OAuth access token
 */
export class RealGoogleSheetsAPI {
  private accessToken: string;

  constructor(token: string) {
    this.accessToken = token;
  }

  async getSpreadsheetData(spreadsheetId: string) {
    // Optimization: Request only the fields we actually care about to reduce payload size by 99%
    // and speed up network transmission and JSON parsing significantly.
    const fields = "properties(title),sheets(properties(title),data(rowData(values(formattedValue,hyperlink,userEnteredValue(formulaValue)))))";
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?includeGridData=true&fields=${encodeURIComponent(fields)}`;
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        "Content-Type": "application/json"
      }
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Err Sheets API (${res.status}): ${errText}`);
    }

    return await res.json();
  }

  async updateCell(spreadsheetId: string, sheetName: string, rowIndex: number, colIndex: number, value: string) {
    const rowNum = rowIndex + 1; // 1-indexed for Spreadsheet API
    const colLetter = colIndexToLabel(colIndex);
    const range = `'${sheetName}'!${colLetter}${rowNum}`;
    
    // Auto-convert YYYY-MM-DD to DD/MM/YYYY for elegant Google Sheet visual layout
    let uploadValue = value;
    if (value && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
      const parts = value.trim().split("-");
      uploadValue = `${parts[2]}/${parts[1]}/${parts[0]}`;
    }

    const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`;
    
    const res = await fetch(url, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        range,
        majorDimension: "ROWS",
        values: [[uploadValue]]
      })
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Failed to update sheet cell: ${errText}`);
    }

    return await res.json();
  }

  async createExampleSpreadsheet(stores: string[], leads: Lead[]) {
    const url = "https://sheets.googleapis.com/v4/spreadsheets";
    const body = {
      properties: {
        title: "CRM Leads - Concessionárias"
      },
      sheets: [
        { properties: { title: "06/2026" } },
        { properties: { title: "07/2026" } },
        { properties: { title: "08/2026" } }
      ]
    };

    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });

    if (!res.ok) {
      throw new Error(`Failed to create spreadsheet: ${await res.text()}`);
    }

    const sheetDetails = await res.json();
    const spreadsheetId = sheetDetails.spreadsheetId;

    // Popula each sheet with mock schema
    const payloadData: any[] = [];
    const sheetsToLoad = ["06/2026", "07/2026", "08/2026"];

    for (const sName of sheetsToLoad) {
      const sheetLeads = leads.filter(l => l.sheetName === sName);
      const rows = buildSheetValuesPayload(sheetLeads, stores);
      
      payloadData.push({
        range: `'${sName}'!A1`,
        values: rows
      });
    }

    const batchUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`;
    const batchRes = await fetch(batchUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        valueInputOption: "USER_ENTERED",
        data: payloadData
      })
    });

    if (!batchRes.ok) {
      throw new Error(`Failed to populate spreadsheet: ${await batchRes.text()}`);
    }

    return {
      spreadsheetId,
      spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`
    };
  }
}
