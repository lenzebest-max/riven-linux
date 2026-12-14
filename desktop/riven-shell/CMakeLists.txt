cmake_minimum_required(VERSION 3.25)
project(riven-desktop VERSION 0.3.0 LANGUAGES CXX)

# RIVEN desktop (D-017): RIVEN Shell and RIVEN Control Center, Qt 6 / Qt Quick,
# running on KWin (D-016). Shell surfaces use wlr-layer-shell (LayerShellQt);
# the task list uses KWayland's org_kde_plasma_window_management.

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_AUTOMOC ON)

find_package(Qt6 6.8 REQUIRED COMPONENTS Core Gui OpenGL Qml Quick QuickControls2 DBus Concurrent ShaderTools Network)
find_package(LayerShellQt REQUIRED)
find_package(KWayland REQUIRED)
find_package(KF6WindowSystem REQUIRED)
find_package(KF6GlobalAccel REQUIRED)

qt_standard_project_setup(REQUIRES 6.8)
# RIVEN_RELEASE is the full OS version (e.g. 0.3.0-rc1), passed in by the package build.
set(RIVEN_RELEASE "${PROJECT_VERSION}" CACHE STRING "RIVEN release shown in the UI")
add_compile_definitions(RIVEN_VERSION="${RIVEN_RELEASE}" RIVEN_SHELL_VERSION="${RIVEN_RELEASE}")

# --- rivencore: system backends shared by the shell and RIVEN apps ------------------
add_library(rivencore STATIC
    src/core/apps.cpp          src/core/apps.h
    src/core/systemstats.cpp   src/core/systemstats.h
    src/core/settings.cpp      src/core/settings.h
    src/core/controls.cpp      src/core/controls.h
    src/core/process.cpp       src/core/process.h
    src/core/media.cpp         src/core/media.h
    src/core/search.cpp        src/core/search.h
    src/core/iconprovider.h
    src/core/lineicons.h
)
target_include_directories(rivencore PUBLIC src/core)
target_link_libraries(rivencore PUBLIC Qt6::Core Qt6::Gui Qt6::Quick Qt6::DBus Qt6::Concurrent)

# --- Riven.UI: design system (tokens, components, living wallpaper) ---------------------
qt_add_library(rivenui STATIC)
set_source_files_properties(ui/Theme.qml PROPERTIES QT_QML_SINGLETON_TYPE TRUE)
qt_add_qml_module(rivenui
    URI Riven.UI
    VERSION 1.0
    QML_FILES
        ui/Theme.qml
        ui/Glass.qml
        ui/RivenMark.qml
        ui/Glyph.qml
        ui/LineIcon.qml
        ui/lineiconnames.js
        ui/AppIcon.qml
        ui/IconButton.qml
        ui/Toggle.qml
        ui/Tile.qml
        ui/RivenSlider.qml
        ui/Sparkline.qml
        ui/DecryptText.qml
        ui/RivenMenu.qml
        ui/LivingWallpaper.qml
        ui/CheckMark.qml
        ui/RivenScrollBar.qml
    RESOURCES
        assets/riven-mark.svg
)
qt_add_shaders(rivenui "riven-shaders"
    PREFIX "/"
    FILES shaders/living.frag
)
target_link_libraries(rivenui PRIVATE Qt6::Quick)

# --- riven-shell ----------------------------------------------------------------------------
qt_add_executable(riven-shell
    src/main.cpp
    src/shellmanager.cpp   src/shellmanager.h
    src/clipboard.cpp      src/clipboard.h
    src/audiobars.cpp      src/audiobars.h
    src/launcherextras.cpp src/launcherextras.h
    src/tasks.cpp          src/tasks.h
    src/notifications.cpp  src/notifications.h
    src/workspaces.cpp     src/workspaces.h
    src/blur.cpp           src/blur.h
    src/animationdriver.cpp src/animationdriver.h
)
qt_add_qml_module(riven-shell
    URI Riven.Shell
    VERSION 1.0
    QML_FILES
        qml/Background.qml
        qml/DesktopWidgets.qml
        qml/Dock.qml
        qml/DockWeather.qml
        qml/Effects.qml
        qml/Fireflies.qml
        qml/Leviathan.qml
        qml/Clipboard.qml
        qml/emojidata.js
        qml/SnapLayouts.qml
        qml/Ambient.qml
        qml/weathercodes.js
        qml/DockButton.qml
        qml/Launcher.qml
        qml/QuickSettings.qml
        qml/NotificationPopups.qml
        qml/NotificationCenter.qml
        qml/NotificationCard.qml
        qml/OsdOverlay.qml
)
target_link_libraries(riven-shell PRIVATE
    rivencore rivenuiplugin Qt6::Quick Qt6::DBus Qt6::OpenGL
    LayerShellQt::Interface Plasma::KWaylandClient KF6::WindowSystem KF6::GlobalAccel Qt6::Network)

# --- riven-control: RIVEN Control Center ---------------------------------------------------
qt_add_executable(riven-control
    src/control/main.cpp
    src/control/backends.cpp   src/control/backends.h
    src/control/security.cpp   src/control/security.h
    src/control/games.cpp      src/control/games.h
    src/control/privacy.cpp    src/control/privacy.h
    src/control/move.cpp       src/control/move.h
    src/control/systemtools.cpp src/control/systemtools.h
    src/control/addons.cpp     src/control/addons.h
)
qt_add_qml_module(riven-control
    URI Riven.Control
    VERSION 1.0
    QML_FILES
        control/Main.qml
        control/RivenPage.qml
        control/SettingRow.qml
        control/SwitchControl.qml
        control/PillButton.qml
        control/Card.qml
        control/HeroCard.qml
        control/SystemPage.qml
        control/AppearancePage.qml
        control/EnvironmentsPage.qml
        control/DisplayPage.qml
        control/SoundPage.qml
        control/NetworkPage.qml
        control/BluetoothPage.qml
        control/PowerPage.qml
        control/ProcessesPage.qml
        control/StoragePage.qml
        control/ServicesPage.qml
        control/RecoveryPage.qml
        control/SecurityPage.qml
        control/ToolkitPage.qml
        control/GamesPage.qml
        control/PrivacyPage.qml
        control/MovePage.qml
        control/WelcomePage.qml
        control/UpdatesPage.qml
        control/StorePage.qml
        control/StoreWindow.qml
        control/DriversPage.qml
        control/DoctorPage.qml
        control/NetScopePage.qml
        control/BackupPage.qml
        control/AddonsPage.qml
    RESOURCES
        control/confetti.svg
)
target_link_libraries(riven-control PRIVATE rivencore rivenuiplugin Qt6::Quick Qt6::QuickControls2 Qt6::DBus)

# Weather: RIVEN ships KDE Weather (kweather, packages/riven-desktop.list) instead of its own app.
# The desktop weather (qml/Ambient.qml, qml/DockWeather.qml) reads its first place via Settings.weatherPlace().

# --- riven-clock: RIVEN Clock (world clocks, alarms as systemd user timers, timer, stopwatch) ----
qt_add_executable(riven-clock apps/clock/main.cpp apps/clock/clockbackend.cpp apps/clock/clockbackend.h)
target_include_directories(riven-clock PRIVATE apps/clock)
qt_add_qml_module(riven-clock
    URI Riven.Clock
    VERSION 1.0
    QML_FILES
        apps/clock/Main.qml
    RESOURCES
        apps/clock/world.svg
)
target_link_libraries(riven-clock PRIVATE rivencore rivenuiplugin Qt6::Quick Qt6::QuickControls2)

# --- riven-music: RIVEN Music (library, covers, synced lyrics, MPRIS) ----------------------------
qt_add_executable(riven-music apps/music/main.cpp apps/music/library.cpp apps/music/library.h apps/music/mpris.cpp apps/music/mpris.h)
target_include_directories(riven-music PRIVATE apps/music)
qt_add_qml_module(riven-music
    URI Riven.Music
    VERSION 1.0
    QML_FILES
        apps/music/Main.qml
)
target_link_libraries(riven-music PRIVATE rivencore rivenuiplugin Qt6::Quick Qt6::QuickControls2 Qt6::DBus Qt6::Concurrent)

# --- riven-cyberlab: RIVEN Cyber Lab (missions on local practice targets via riven-lab, toolkit, cheat sheets)
qt_add_executable(riven-cyberlab apps/cyberlab/main.cpp apps/cyberlab/labbackend.cpp apps/cyberlab/labbackend.h)
target_include_directories(riven-cyberlab PRIVATE apps/cyberlab)
qt_add_qml_module(riven-cyberlab
    URI Riven.CyberLab
    VERSION 1.0
    QML_FILES
        apps/cyberlab/Main.qml
        apps/cyberlab/cheatsheets.js
)
target_link_libraries(riven-cyberlab PRIVATE rivencore rivenuiplugin Qt6::Quick Qt6::QuickControls2)
install(TARGETS riven-cyberlab RUNTIME DESTINATION bin)
install(FILES data/org.riven.cyberlab.desktop DESTINATION share/applications)

install(TARGETS riven-shell riven-control riven-clock riven-music RUNTIME DESTINATION bin)
install(FILES data/org.riven.shell.desktop data/org.riven.control.desktop data/org.riven.store.desktop data/org.riven.clock.desktop data/org.riven.music.desktop DESTINATION share/applications)

# BUILD_TESTING defaults to ON (CTest), so a plain configure builds the test programs too.
include(CTest)
if(BUILD_TESTING)
add_executable(rivencore-test tests/rivencore_test.cpp)
target_link_libraries(rivencore-test PRIVATE rivencore)
# the shipped wrap map and org.riven.*.desktop wrappers are tested as they are in the repo
target_compile_definitions(rivencore-test PRIVATE RIVEN_ROOTFS="${CMAKE_CURRENT_SOURCE_DIR}/../rootfs")
add_test(NAME rivencore COMMAND rivencore-test)
add_executable(control-test tests/control_test.cpp src/control/backends.cpp src/control/backends.h src/control/security.cpp src/control/security.h
               src/control/move.cpp src/control/move.h src/control/addons.cpp src/control/addons.h)
target_include_directories(control-test PRIVATE src/control)
target_link_libraries(control-test PRIVATE rivencore Qt6::Gui)
add_test(NAME control COMMAND control-test)
add_executable(clock-test tests/clock_test.cpp apps/clock/clockbackend.cpp apps/clock/clockbackend.h src/clipboard.cpp src/clipboard.h src/audiobars.cpp src/audiobars.h src/launcherextras.cpp src/launcherextras.h apps/music/library.cpp apps/music/library.h)
target_include_directories(clock-test PRIVATE apps/clock apps/music src)
target_link_libraries(clock-test PRIVATE Qt6::Core Qt6::Gui Qt6::Concurrent Qt6::Network)
add_test(NAME clock COMMAND clock-test)
# RIVEN Security Center back end (Python): scanner and toolkit installer.
find_package(Python3 COMPONENTS Interpreter)
set(RIVEN_TESTS_DIR "${CMAKE_CURRENT_SOURCE_DIR}/../../tests")
if(Python3_FOUND AND EXISTS "${RIVEN_TESTS_DIR}/security/test_riven_scan.py")
    add_test(NAME riven-scan COMMAND ${Python3_EXECUTABLE} "${RIVEN_TESTS_DIR}/security/test_riven_scan.py")
    add_test(NAME riven-tools COMMAND ${Python3_EXECUTABLE} "${RIVEN_TESTS_DIR}/security/test_riven_tools.py")
    add_test(NAME riven-privacy COMMAND ${Python3_EXECUTABLE} "${RIVEN_TESTS_DIR}/privacy/test_riven_privacy.py")
    add_test(NAME browser-policy COMMAND ${Python3_EXECUTABLE} "${RIVEN_TESTS_DIR}/privacy/test_browser_policy.py")
    add_test(NAME riven-games COMMAND ${Python3_EXECUTABLE} "${RIVEN_TESTS_DIR}/gaming/test_riven_games.py")
    add_test(NAME riven-system COMMAND ${Python3_EXECUTABLE} "${RIVEN_TESTS_DIR}/system/test_riven_system.py")
    add_test(NAME riven-addons COMMAND ${Python3_EXECUTABLE} "${RIVEN_TESTS_DIR}/addons/test_riven_addons.py")
    add_test(NAME riven-move COMMAND ${Python3_EXECUTABLE} "${RIVEN_TESTS_DIR}/move/test_riven_move.py")
    add_test(NAME riven-session-start COMMAND ${Python3_EXECUTABLE} "${RIVEN_TESTS_DIR}/system/test_riven_session_start.py")
    add_test(NAME riven-settle COMMAND ${Python3_EXECUTABLE} "${RIVEN_TESTS_DIR}/system/test_riven_settle.py")
    add_test(NAME riven-wifi COMMAND ${Python3_EXECUTABLE} "${RIVEN_TESTS_DIR}/system/test_riven_wifi.py")
    add_test(NAME app-seeds COMMAND ${Python3_EXECUTABLE} "${RIVEN_TESTS_DIR}/desktop/test_app_seeds.py")
    add_test(NAME desktop-files COMMAND ${Python3_EXECUTABLE} "${RIVEN_TESTS_DIR}/desktop/test_builtin_apps.py")
    add_test(NAME store-catalog COMMAND ${Python3_EXECUTABLE} "${RIVEN_TESTS_DIR}/store/test_catalog.py")
    add_test(NAME riven-lab COMMAND ${Python3_EXECUTABLE} "${RIVEN_TESTS_DIR}/cyberlab/test_riven_lab.py")
endif()
endif()
