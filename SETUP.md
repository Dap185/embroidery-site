# Setting up the artwork site

The site is a few plain files with no build step. Each time someone visits, the page reads your Google Sheet and shows one artwork per row.

```
Google Drive folder  →  "Images" tab   →  dropdown in "Artwork" tab  →  website
(you drop images in)    (filled by a       (you pick an image and       (reads both tabs)
                         script)            type the details)
```

**Cost:** everything is free except the domain name, which is roughly $11–12 a year for a `.com`.

**Time:** about an hour, plus up to a day of waiting for the domain to start working.

**You need:**

- A Google account. Use a personal one. School and work accounts often block public sharing, and you may lose access to them later.
- A [GitHub](https://github.com) account.

To see the site before you start, double-click `index.html`. It shows grey sample images until step 5.

## What each file does

| File | Purpose |
| --- | --- |
| `index.html` | The page's structure and text, including the `PAGE TITLE` placeholders |
| `style.css` | Colors, fonts, spacing and columns. The common settings are at the top. |
| `config.js` | Your Google Sheet ID and API key |
| `gallery.js` | Reads the sheet and shows the artwork |
| `sample/` | Grey sample images. You can delete this after step 5. |
| `google-apps-script/Code.gs` | The script you paste into Google Sheets in step 3. The website doesn't use it. |

---

## 1. Create the image folder

1. In [Google Drive](https://drive.google.com), create a folder, for example `Website images`.
2. Right-click the folder and choose **Share → Share**.
3. Under **General access**, choose **Anyone with the link**, and leave the role as **Viewer**.
4. Open the folder and copy its ID from the address bar. It's the part after `/folders/`:

   ```
   https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOp
                                          └── folder ID ──┘
   ```

5. Drop in a few images to test with. JPG and PNG are the safest formats.

> Only put images here that you're happy to make public. The file list can be found by anyone who looks closely at the site, including images you haven't used yet.

## 2. Create the sheet

1. Create a new [Google Sheet](https://sheets.new) and name it.
2. Click **Share**, and under **General access** choose **Anyone with the link** as a **Viewer**.
3. Copy the sheet's ID from the address bar. It's the part between `/d/` and `/edit`:

   ```
   https://docs.google.com/spreadsheets/d/1QrStUvWxYz123456/edit
                                          └── sheet ID ───┘
   ```

Leave the sheet empty. The script in the next step creates the tabs and columns.

> Anyone can read every tab in this sheet, so don't keep private notes, prices or contact details in it.

## 3. Add the image dropdown

1. In the sheet, choose **Extensions → Apps Script**.
2. Delete the code that's there, and paste in everything from `google-apps-script/Code.gs`.
3. Near the top, replace `YOUR_DRIVE_FOLDER_ID` with the folder ID from step 1. Keep the quotation marks.
4. Click the **Save** icon.
5. In the toolbar, choose **setUp** from the function menu, then click **Run**.
6. Google asks for permission the first time:
   - Click **Review permissions** and choose your account.
   - On the "Google hasn't verified this app" screen, click **Advanced**, then **Go to (project name)**. You see this because the script is your own and hasn't been through Google's review.
   - If there are checkboxes, tick all of them, then continue.
7. Go back to the sheet and reload the page.

You should now see:

- An **Artwork** tab with the columns Image, Artist, Title, Sorting Year, Printed Year and Description. The Image column has a dropdown.
- An **Images** tab listing the files in your folder. The script manages this tab, so don't edit it.
- An **Artwork** menu, to the right of **Help**.

Delete the empty `Sheet1` tab, then add a test row or two in the Artwork tab.

## 4. Create the API key

The API key lets the website read the sheet. It doesn't allow editing.

1. Open the [Google Cloud console](https://console.cloud.google.com) with the same Google account and create a project. You don't need to add a payment method. Skip any offer of a free trial.
2. Open the [Google Sheets API page](https://console.cloud.google.com/apis/library/sheets.googleapis.com), check that your new project is selected at the top, and click **Enable**.
3. Go to **APIs & Services → Credentials**, then choose **Create credentials → API key**.
4. Restrict the key. If you aren't offered these options while creating it, click the key's name in the list afterwards.
   - Under **Application restrictions**, choose **Websites** and add the addresses below, with your own GitHub username and domain. If you haven't picked a domain, add those two lines in step 8.

     ```
     http://localhost:8000/*
     https://USERNAME.github.io/*
     https://example.com/*
     https://www.example.com/*
     ```

   - Under **API restrictions**, choose **Restrict key** and select only **Google Sheets API**.
5. Click **Save**, and copy the key. Changes to a key can take a few minutes to apply.

> **Is it safe for the key to be public?** Yes, with both restrictions in place. Any site that reads a sheet directly from the browser has a visible key. This one only works for the Sheets API, and it can only read sheets that are already shared publicly. Don't skip the restrictions.

## 5. Connect the site to the sheet

1. Open `config.js` and replace `YOUR_SHEET_ID` and `YOUR_API_KEY`. Keep the quotation marks.
2. In Terminal, start a local copy of the site:

   ```sh
   cd ~/Documents/personal/artwork-site
   python3 -m http.server 8000
   ```

3. Open <http://localhost:8000>. Your test rows should appear. Press `Ctrl+C` in Terminal to stop it.

From now on, use this address to preview the site. Double-clicking `index.html` no longer works, because the API key only accepts the addresses you listed.

If something is wrong, see [Troubleshooting](#troubleshooting).

## 6. Fill in the page title

In `index.html`, replace:

- `PAGE TITLE`, in two places: the browser tab and the heading
- `PAGE DESCRIPTION`, the short text search engines show

You can also delete the `sample` folder now, along with the `<script src="sample/sample.js"></script>` line near the bottom of `index.html`.

## 7. Publish with GitHub Pages

1. On GitHub, [create a new repository](https://github.com/new). Make it **Public**, which free hosting requires, and don't add any files to it.
2. In Terminal, upload the site, using your own username and repository name:

   ```sh
   cd ~/Documents/personal/artwork-site
   git init -b main
   git add .
   git commit -m "First version"
   git remote add origin https://github.com/USERNAME/REPOSITORY.git
   git push -u origin main
   ```

   If you'd rather not use Terminal, click **uploading an existing file** on the new repository's page and drag in the contents of the `artwork-site` folder.

3. In the repository, go to **Settings → Pages**. Under **Build and deployment**, set **Source** to **Deploy from a branch**, choose the `main` branch and the `/(root)` folder, and click **Save**.
4. After a minute or two, the site is live at `https://USERNAME.github.io/REPOSITORY/`.

GitHub may email you that it found a Google API key in the repository. That's expected. You can dismiss the alert as long as both restrictions from step 4 are in place.

## 8. Add your domain name

Do these in order. Adding the domain to GitHub before changing its DNS records stops anyone else from claiming it.

1. **Buy the domain.** [Porkbun](https://porkbun.com) and [Cloudflare](https://www.cloudflare.com/products/registrar/) both charge about the same for renewals as for the first year. Elsewhere, check the renewal price before buying. You don't need extras such as hosting, email or SSL.

2. **Prove to GitHub that you own it.** Click your GitHub profile picture, then **Settings → Pages → Add a domain**. GitHub shows you a TXT record. Add it in your registrar's DNS settings, wait a few minutes, then click **Verify**.

3. **Connect it to the site.** In the repository, go to **Settings → Pages**, type your domain (`example.com`) under **Custom domain**, and click **Save**.

4. **Point the domain at GitHub.** In your registrar's DNS settings, delete any existing A, AAAA, ALIAS or CNAME records for `@` and `www`. Then add these:

   | Type | Name | Value |
   | --- | --- | --- |
   | A | `@` | `185.199.108.153` |
   | A | `@` | `185.199.109.153` |
   | A | `@` | `185.199.110.153` |
   | A | `@` | `185.199.111.153` |
   | CNAME | `www` | `USERNAME.github.io` |

   Some registrars want the Name left blank instead of `@`. On Cloudflare, set each record to **DNS only** (grey cloud).

5. **Turn on HTTPS.** Back in **Settings → Pages**, tick **Enforce HTTPS**. It can take up to 24 hours before you can tick it.

6. **Check the API key.** Make sure `https://example.com/*` and `https://www.example.com/*`, with your real domain, are in the key's website list from step 4.

GitHub saves your domain in a new file called `CNAME`. Run `git pull` once before your next change, and don't delete that file.

Reference: [GitHub's custom domain guide](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).

---

## Everyday use

**Add an artwork**

1. Drop the image into the Drive folder. Subfolders work too, and show up as `2024/boat.jpg`.
2. Wait up to 10 minutes, or choose **Artwork → Update image list** in the sheet.
3. In the Artwork tab, pick the image from the dropdown. The other columns are all optional:
   - **Artist** appears on its own line above the title.
   - **Printed Year** is the year exactly as the site shows it, so it can be an estimate or a range, like `2010s`, `c. 1995` or `2008–2009`.
   - **Sorting Year** is a plain year that the site never shows. It's only for sorting the sheet (see below). For an estimate, pick a year in the middle, such as `2015` for `2010s`.
   - **Title** and **Description** appear as before.

The change appears the next time the page is loaded. You don't need to publish anything.

**Change the order.** The site follows the order of the rows. Drag a row by its number to move it.

To put everything in date order, right-click the letter above the Sorting Year column and choose **Sort sheet A to Z** (oldest first) or **Sort sheet Z to A** (newest first). The header row stays where it is. Rows without a sorting year go to the bottom. Sorting is a one-time rearrangement: after adding a new artwork, sort again or drag it into place.

**Remove an artwork.** Delete its row. The image can stay in Drive.

**Rename or move an image.** Pick it again in the dropdown afterwards, because the sheet refers to images by name.

**Replace an image.** Upload the new file with the same name and choose to replace the existing one. Returning visitors may see the old version for up to a day.

**Change the design.** Edit `index.html` or `style.css`, preview it as in step 5, then publish:

```sh
git add .
git commit -m "Describe the change"
git push
```

## Troubleshooting

When the artwork doesn't load, the exact reason is in the browser's console. In Chrome, choose **View → Developer → JavaScript Console**.

| What you see | What to do |
| --- | --- |
| Grey sample images | `YOUR_SHEET_ID` is still in `config.js`, or the change hasn't been published. |
| "API key not valid" | Copy the key into `config.js` again and check for missing characters. |
| "Requests from referer … are blocked" | Add that address to the key's website list (step 4) and wait a few minutes. |
| "The caller does not have permission" | Share the sheet with **Anyone with the link** (step 2). |
| "Google Sheets API has not been used in project…" | Enable the API in the same project as the key (step 4). |
| "Unable to parse range" | The tab names in the sheet must match those in `config.js`. |
| "Quota exceeded" | Too many visits in one minute. It clears by itself. |
| Captions appear but images are broken | Share the Drive folder with **Anyone with the link** (step 1). |
| One artwork is missing | Its image was renamed, moved or deleted. Pick it again in the dropdown. |
| A new image isn't in the dropdown | Choose **Artwork → Update image list**. Only image files in the folder are listed. |
| The domain doesn't work yet | DNS changes can take up to 24 hours. After that, check the records in step 8. |

## Limits

- **Images come straight from Google Drive.** This is widely used and free, but Google doesn't offer Drive as an official image host, so it could slow down heavy traffic or change how image links work. If that happens, the `imageUrl` function in `gallery.js` is the only place that builds image addresses, so it's the only code you'd need to change to host the images elsewhere.
- **Google allows 300 sheet reads a minute**, and each page load uses one. A personal site is unlikely to reach that.
- **GitHub Pages allows about 100 GB of traffic a month.** The images don't count towards it, because they come from Google.
