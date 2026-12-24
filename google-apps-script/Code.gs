/*
  Lists the images in a Google Drive folder so they can be picked from a
  dropdown in the sheet.

  This runs inside Google Sheets, not on the website. SETUP.md, step 3,
  explains how to install it.
*/

// PLACEHOLDER: the code at the end of the Drive folder's address, after /folders/
const FOLDER_ID = "1SH4f8JzOpLfYYJlutYrM1lq93Fl39GmU";

// These must match the tab names in config.js
const ARTWORK_TAB = "Artwork";
const IMAGES_TAB = "Images";


// Run this once. It is safe to run again: it never deletes rows from the Artwork tab.
function setUp() {
  // Sorting Year is only for sorting the sheet. Printed Year is what the website shows,
  // so it can be an estimate like "2010s" or a range like "2008–2009".
  const artworkTab = getOrCreateTab(ARTWORK_TAB, ["Image", "Artist", "Title", "Sorting Year", "Printed Year", "Description"]);
  const imagesTab = getOrCreateTab(IMAGES_TAB, ["Path", "ID"]);

  // The dropdown in the Image column offers every path in the Images tab
  const dropdown = SpreadsheetApp.newDataValidation()
    .requireValueInRange(imagesTab.getRange("A2:A"), true)
    .setAllowInvalid(false)
    .build();
  artworkTab.getRange("A2:A").setDataValidation(dropdown);

  // Update the list every 10 minutes
  ScriptApp.getProjectTriggers().forEach((trigger) => ScriptApp.deleteTrigger(trigger));
  ScriptApp.newTrigger("updateImageList").timeBased().everyMinutes(10).create();

  updateImageList();
}


// Adds an "Artwork" menu to the sheet, for updating the list without waiting
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("Artwork")
    .addItem("Update image list", "updateImageList")
    .addToUi();
}


// Copies the path and ID of every image in the Drive folder to the Images tab
function updateImageList() {
  const tab = SpreadsheetApp.getActive().getSheetByName(IMAGES_TAB);

  const images = findImages(DriveApp.getFolderById(FOLDER_ID), "");
  renameDuplicates(images);
  images.sort((a, b) => a.path.localeCompare(b.path));

  const newRows = images.map((image) => [image.path, image.id]);
  const oldRowCount = tab.getLastRow() - 1;
  const oldRows = oldRowCount > 0 ? tab.getRange(2, 1, oldRowCount, 2).getValues() : [];
  if (JSON.stringify(newRows) === JSON.stringify(oldRows)) return;

  // Write the new rows first and clear leftovers after, so the website never sees an empty list
  if (newRows.length > 0) {
    const missingRows = newRows.length + 1 - tab.getMaxRows();
    if (missingRows > 0) tab.insertRowsAfter(tab.getMaxRows(), missingRows);
    tab.getRange(2, 1, newRows.length, 2).setNumberFormat("@").setValues(newRows);
  }
  if (oldRows.length > newRows.length) {
    tab.getRange(newRows.length + 2, 1, oldRows.length - newRows.length, 2).clearContent();
  }
}


// Finds the images in a folder and its subfolders. Paths look like "boat.jpg" or "2024/boat.jpg".
function findImages(folder, parentPath) {
  const images = [];

  const files = folder.getFiles();
  while (files.hasNext()) {
    const file = files.next();
    if (file.getMimeType().startsWith("image/")) {
      images.push({ path: parentPath + file.getName(), id: file.getId(), created: file.getDateCreated() });
    }
  }

  const subfolders = folder.getFolders();
  while (subfolders.hasNext()) {
    const subfolder = subfolders.next();
    images.push(...findImages(subfolder, `${parentPath}${subfolder.getName()}/`));
  }

  return images;
}


// Drive allows two files with the same name. The oldest keeps its name in the
// list, and later ones get part of their ID added, like "boat.jpg [x7Kq2p]".
function renameDuplicates(images) {
  images.sort((a, b) => a.created - b.created);
  const usedPaths = new Set();
  for (const image of images) {
    if (usedPaths.has(image.path)) image.path += ` [${image.id.slice(-6)}]`;
    usedPaths.add(image.path);
  }
}


function getOrCreateTab(name, headers) {
  const spreadsheet = SpreadsheetApp.getActive();
  const existingTab = spreadsheet.getSheetByName(name);
  if (existingTab) return existingTab;

  const tab = spreadsheet.insertSheet(name);
  // Plain text format stops Sheets from turning a title like "1/2" into a date
  tab.getRange(1, 1, tab.getMaxRows(), headers.length).setNumberFormat("@");
  tab.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold");
  tab.setFrozenRows(1);
  return tab;
}
