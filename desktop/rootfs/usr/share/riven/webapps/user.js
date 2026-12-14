// RIVEN web app window (riven-webapp writes this into the app's own LibreWolf profile at every start).
// An app, not a browser: no tabs, toolbar or start page; the site's sign-in is kept between starts.
user_pref("toolkit.legacyUserProfileCustomizations.stylesheets", true);   // chrome/userChrome.css hides the browser bars
user_pref("browser.tabs.inTitlebar", 0);                                   // normal window title bar (the tab bar is hidden)
user_pref("browser.startup.page", 1);
user_pref("browser.shell.checkDefaultBrowser", false);
user_pref("browser.tabs.warnOnClose", false);
user_pref("browser.warnOnQuit", false);
user_pref("browser.sessionstore.resume_from_crash", false);
user_pref("browser.link.open_newwindow", 2);                               // links that want a tab get their own window
user_pref("browser.link.open_newwindow.restriction", 0);
user_pref("browser.toolbars.bookmarks.visibility", "never");
user_pref("ui.key.menuAccessKeyFocuses", false);                           // Alt does not pop up the menu bar
user_pref("browser.download.useDownloadDir", true);
user_pref("browser.download.always_ask_before_handling_new_types", false);
// Keep the sign-in: LibreWolf normally deletes cookies and site data when it closes.
user_pref("privacy.sanitize.sanitizeOnShutdown", false);
user_pref("privacy.clearOnShutdown.cookies", false);
user_pref("privacy.clearOnShutdown.offlineApps", false);
user_pref("privacy.clearOnShutdown.sessions", false);
user_pref("privacy.clearOnShutdown_v2.cookiesAndStorage", false);
// Photo editors draw with WebGL and canvas; the strict fingerprinting mode would grey out pictures.
user_pref("webgl.disabled", false);
user_pref("privacy.resistFingerprinting", false);
user_pref("privacy.fingerprintingProtection", true);
