# RIVEN first tester handoff, December 12

Claude / Len, please review the current package and repair kit build before choosing a USB image. The December 9 public beta ISO matches its adjacent SHA-256 file but predates the current changes. Record the exact image and kit version in the tester report.

I recommend a live USB session with no installation for the first run. Prioritize verifying the portal and Flameshot work in the repaired guest over adding more effects. Check that a screenshot opens and saves, VLC plays audio, and the browser and launcher open. Please flag any evidence that a different build is preferable.

The working tree already contained dock changes. My additional changes in DockWeather.qml reset stale forecasts on failed refresh, ignore late replies and skip the minute timer when desktop weather is absent or disabled. Rebuild the shell and check startup logs, preview rain and snow, toggle the add-on and check performance mode. Node exercises the refresh logic with mock requests. Qt runtime testing is still needed.

Send beta/site/index.html alongside the USB kit. Check the Test RIVEN button on a phone and desktop. Mark one item failed, add notes, save and open riven-feedback.txt. No report is uploaded. Keep it on a separate device or persistent storage. The page has no hosted image link.

Local checks from the repository root

    node beta/src/build.mjs
    node beta/test-site.mjs
    node tests/apps/test_weather_logic.mjs
    node tests/apps/test_dock_refresh.mjs
    python tests/design/contrast_lint.py
    python tests/design/tokens_sync.py
