// This file is not run locally — paste its contents into the Apps Script
// editor bound to your Google Sheet (Extensions > Apps Script), then deploy
// it as a Web App.

const SHEET_NAME = "Birthdays";


function getSheet(){
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
}


function doGet(e){

  const sheet = getSheet();
  const rows = sheet.getDataRange().getValues();

  rows.shift(); // drop the header row

  const people = rows
    .filter(row => row[0] !== "")
    .map(row => ({
      id: String(row[0]),
      firstName: row[1],
      role: row[2],
      dob: formatDob(row[3]),
      photo: row[4] || ""
    }));

  return jsonResponse(people);

}


function doPost(e){

  const data = JSON.parse(e.postData.contents);
  const sheet = getSheet();

  if(data.action === "add"){

    const id = String(new Date().getTime());

    sheet.appendRow([id, data.firstName, data.role, data.dob, data.photo || ""]);

    return jsonResponse({ success: true, id: id });

  }

  if(data.action === "remove"){

    const rows = sheet.getDataRange().getValues();

    for(let i = 1; i < rows.length; i++){
      if(String(rows[i][0]) === String(data.id)){
        sheet.deleteRow(i + 1);
        break;
      }
    }

    return jsonResponse({ success: true });

  }

  return jsonResponse({ success: false, error: "Unknown action: " + data.action });

}


// Google Sheets sometimes auto-detects a "YYYY-MM-DD" string as a real date —
// this normalises either case back to a plain "YYYY-MM-DD" string.
function formatDob(value){

  if(Object.prototype.toString.call(value) === "[object Date]"){
    return Utilities.formatDate(value, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }

  return value;

}


function jsonResponse(obj){

  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);

}
