/*
  Reads the artwork list from the Google Sheet and shows it on the page.

  The page's structure is in index.html and its appearance is in style.css.
  You should only need to edit this file to change how the site behaves.
*/

const gallery = document.getElementById("gallery");
const artworkTemplate = document.getElementById("artwork-template");

const viewer = document.getElementById("viewer");
const viewerImage = document.getElementById("viewer-image");
const viewerCaption = document.getElementById("viewer-caption");

let artworks = [];     // every artwork, in the same order as the sheet
let currentIndex = -1; // the artwork open in the viewer


/* ---------- Reading the Google Sheet ---------- */

async function loadArtworks() {
  if (CONFIG.SHEET_ID === "YOUR_SHEET_ID") {
    console.info("config.js is not filled in yet, so sample artwork is shown.");
    return SAMPLE_ARTWORKS;
  }

  const url = new URL(`https://sheets.googleapis.com/v4/spreadsheets/${CONFIG.SHEET_ID}/values:batchGet`);
  url.searchParams.append("ranges", `'${CONFIG.ARTWORK_TAB}'!A:Z`);
  url.searchParams.append("ranges", `'${CONFIG.IMAGES_TAB}'!A:B`);
  url.searchParams.append("key", CONFIG.API_KEY);

  const response = await fetch(url);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(`Google Sheets: ${data.error.message}`);
  }

  const [artworkRows, imageRows] = data.valueRanges.map((range) => rowsToObjects(range.values));

  // The Artwork tab has image paths. The Images tab has the Google Drive ID for each path.
  const driveIds = new Map(imageRows.map((row) => [row.path, row.id]));

  return artworkRows
    .filter((row) => row.image)
    .map((row) => ({ ...row, driveId: driveIds.get(row.image) }))
    .filter((row) => {
      if (!row.driveId) {
        console.warn(`Skipped "${row.image}": it is not in the ${CONFIG.IMAGES_TAB} tab.`);
      }
      return row.driveId;
    });
}

// Turns rows of cells into objects named after the header row, for example
// { image: "boat.jpg", artist: "Ann Lee", title: "Boat", "sorting year": "2015", "printed year": "2010s", description: "" }
function rowsToObjects(rows = []) {
  const [headerRow = [], ...otherRows] = rows;
  const names = headerRow.map((header) => header.trim().replace(/\s+/g, " ").toLowerCase());

  return otherRows.map((row) =>
    Object.fromEntries(names.map((name, column) => [name, (row[column] ?? "").trim()]))
  );
}


/* ---------- Showing the gallery ---------- */

// The address of an artwork's image, resized by Google to the given width in pixels
function imageUrl(artwork, width) {
  if (!artwork.driveId) return artwork.image; // sample artwork
  return `https://lh3.googleusercontent.com/d/${artwork.driveId}=w${width}`;
}

function altText(artwork) {
  return artwork.title || artwork.description || "Untitled artwork";
}

// The year as it should be written, like "2010s" or "2008–2009", from the Printed Year column.
// The Sorting Year column is only for sorting the sheet, so the site doesn't use it.
// Sheets made before Printed Year existed have a Year column instead.
function printedYear(artwork) {
  return artwork["printed year"] || artwork.year;
}

// Gives each artwork its own link, based on its image path: example.com/#boat.jpg
// If the same image is used more than once, the later ones get -2, -3 and so on.
function addLinks(list) {
  const timesUsed = {};
  for (const artwork of list) {
    const count = (timesUsed[artwork.image] ?? 0) + 1;
    timesUsed[artwork.image] = count;
    artwork.link = "#" + encodeURIComponent(artwork.image) + (count > 1 ? `-${count}` : "");
  }
}

// Fills in an element's text, or hides the element if there is no text
function setText(element, text) {
  element.textContent = text ?? "";
  element.hidden = !text;
}

function createGalleryItem(artwork) {
  const item = artworkTemplate.content.cloneNode(true);

  item.querySelector(".artwork-link").href = artwork.link;

  const image = item.querySelector(".artwork-image");
  image.alt = altText(artwork);
  // The browser picks the smallest size that looks sharp. "sizes" matches the columns in style.css.
  image.sizes = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw";
  image.srcset = [400, 800, 1200, 1600].map((width) => `${imageUrl(artwork, width)} ${width}w`).join(", ");
  image.src = imageUrl(artwork, 800);

  setText(item.querySelector(".artist"), artwork.artist);
  setText(item.querySelector(".title"), artwork.title);
  setText(item.querySelector(".year"), printedYear(artwork));

  return item;
}


/* ---------- Full-screen viewer ---------- */

// The part of the address after # decides which artwork is open, so the
// browser's back button closes the viewer and each artwork can be linked to.
function updateViewer() {
  currentIndex = artworks.findIndex((artwork) => artwork.link === location.hash);

  if (currentIndex === -1) {
    viewer.close();
    return;
  }

  const artwork = artworks[currentIndex];

  viewerImage.removeAttribute("src"); // clears the previous image while the next one loads
  viewerImage.src = imageUrl(artwork, 2000);
  viewerImage.alt = altText(artwork);

  setText(viewerCaption.querySelector(".artist"), artwork.artist);
  setText(viewerCaption.querySelector(".title"), artwork.title);
  setText(viewerCaption.querySelector(".year"), printedYear(artwork));
  setText(viewerCaption.querySelector(".description"), artwork.description);
  viewerCaption.hidden = !artwork.artist && !artwork.title && !printedYear(artwork) && !artwork.description;

  if (!viewer.open) viewer.showModal();
  viewer.scrollTop = 0;
}

// step is 1 for the next artwork, -1 for the previous one
function moveBy(step) {
  const index = (currentIndex + step + artworks.length) % artworks.length;
  location.replace(artworks[index].link);
}

document.getElementById("viewer-previous").addEventListener("click", () => moveBy(-1));
document.getElementById("viewer-next").addEventListener("click", () => moveBy(1));
document.getElementById("viewer-close").addEventListener("click", () => viewer.close());

viewer.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") moveBy(-1);
  if (event.key === "ArrowRight") moveBy(1);
});

// Runs however the viewer was closed, including with the Escape key
viewer.addEventListener("close", () => {
  viewerImage.removeAttribute("src");
  history.replaceState(null, "", location.pathname + location.search);
});

window.addEventListener("hashchange", updateViewer);


/* ---------- Start ---------- */

async function start() {
  try {
    artworks = await loadArtworks();
  } catch (error) {
    console.error(error);
    document.getElementById("message-error").hidden = false;
    return;
  }

  addLinks(artworks);
  gallery.append(...artworks.map(createGalleryItem));
  document.getElementById("message-empty").hidden = artworks.length > 0;
  updateViewer();
}

start();
