<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE TS>
<!-- RIVEN's plain-English wording for the Calamares 3.3.14 installer (D-036).
     Each <source> must match Calamares' own English text exactly; the translation is
     what people see. Compile with installer/plain-english/build.sh (lrelease) to
     desktop/rootfs/usr/share/calamares/lang/calamares_en.qm. Keep the & mnemonics
     the automated install test presses: &Next, &Install, Lo&ck (Alt+C). -->
<TS version="2.1" language="en">
<context>
    <name>CalamaresWindow</name>
    <message>
        <source>%1 Installer</source>
        <translation>Install %1</translation>
    </message>
</context>
<context>
    <name>Calamares::ViewManager</name>
    <message>
        <source>Continue with Installation?</source>
        <comment>@title</comment>
        <translation>Ready to install?</translation>
    </message>
    <message>
        <source>The %1 installer is about to make changes to your disk in order to install %2.&lt;br/&gt;&lt;strong&gt;You will not be able to undo these changes.&lt;/strong&gt;</source>
        <comment>%1 is short product name, %2 is short product name with version</comment>
        <translation>The %1 installer will now change the disk exactly as listed on the &lt;b&gt;Check&lt;/b&gt; page and install %2.&lt;br/&gt;&lt;strong&gt;This cannot be undone.&lt;/strong&gt; Not sure? Choose &lt;b&gt;Go back&lt;/b&gt;.</translation>
    </message>
    <message>
        <source>&amp;Install Now</source>
        <comment>@button</comment>
        <translation>&amp;Install now</translation>
    </message>
    <message>
        <source>Go &amp;Back</source>
        <comment>@button</comment>
        <translation>Go &amp;back</translation>
    </message>
    <message>
        <source>Cancel Installation?</source>
        <comment>@title</comment>
        <translation>Close the installer?</translation>
    </message>
    <message>
        <source>Do you really want to cancel the current install process?
The installer will quit and all changes will be lost.</source>
        <translation>Close the installer now?
Nothing on your disk has been changed.</translation>
    </message>
    <message>
        <source>Cancel the installation process without changing the system.</source>
        <comment>@tooltip</comment>
        <translation>Close the installer. Nothing on your disk is changed.</translation>
    </message>
    <message>
        <source>The installation is complete. Close the installer.</source>
        <comment>@tooltip</comment>
        <translation>RIVEN is installed. Close the installer.</translation>
    </message>
    <message>
        <source>Installation Failed</source>
        <comment>@title</comment>
        <translation>The installation stopped</translation>
    </message>
</context>
<context>
    <name>WelcomeViewStep</name>
    <message>
        <source>Welcome</source>
        <comment>@title</comment>
        <translation>Start</translation>
    </message>
</context>
<context>
    <name>LocaleViewStep</name>
    <message>
        <source>Location</source>
        <comment>@label</comment>
        <translation>Time zone</translation>
    </message>
</context>
<context>
    <name>PartitionViewStep</name>
    <message>
        <source>Partitions</source>
        <comment>@label</comment>
        <translation>Disk</translation>
    </message>
    <message>
        <source>Gathering system information…</source>
        <comment>@status</comment>
        <translation>Looking at this computer…</translation>
    </message>
    <message>
        <source>has at least one disk device available.</source>
        <translation>has a disk to install on</translation>
    </message>
    <message>
        <source>There are no partitions to install on.</source>
        <translation>No disk was found to install on.</translation>
    </message>
    <message>
        <source>Current:</source>
        <comment>@label</comment>
        <translation>Now:</translation>
    </message>
    <message>
        <source>After:</source>
        <comment>@label</comment>
        <translation>After installing:</translation>
    </message>
    <message>
        <source>Install %1 &lt;strong&gt;alongside&lt;/strong&gt; another operating system</source>
        <comment>@label</comment>
        <translation>Install %1 &lt;strong&gt;next to&lt;/strong&gt; the system already there</translation>
    </message>
    <message>
        <source>&lt;strong&gt;Erase&lt;/strong&gt; disk and install %1</source>
        <comment>@label</comment>
        <translation>&lt;strong&gt;Delete everything&lt;/strong&gt; on the disk and install %1</translation>
    </message>
    <message>
        <source>&lt;strong&gt;Replace&lt;/strong&gt; a partition with %1</source>
        <comment>@label</comment>
        <translation>&lt;strong&gt;Replace&lt;/strong&gt; one part of the disk with %1</translation>
    </message>
    <message>
        <source>Install %1 &lt;strong&gt;alongside&lt;/strong&gt; another operating system on disk &lt;strong&gt;%2&lt;/strong&gt; (%3)</source>
        <comment>@info</comment>
        <translation>Install %1 &lt;strong&gt;next to&lt;/strong&gt; the system already on disk &lt;strong&gt;%2&lt;/strong&gt; (%3)</translation>
    </message>
    <message>
        <source>&lt;strong&gt;Erase&lt;/strong&gt; disk &lt;strong&gt;%2&lt;/strong&gt; (%3) and install %1</source>
        <comment>@info</comment>
        <translation>&lt;strong&gt;Delete everything&lt;/strong&gt; on disk &lt;strong&gt;%2&lt;/strong&gt; (%3) and install %1</translation>
    </message>
    <message>
        <source>&lt;strong&gt;Replace&lt;/strong&gt; a partition on disk &lt;strong&gt;%2&lt;/strong&gt; (%3) with %1</source>
        <comment>@info</comment>
        <translation>&lt;strong&gt;Replace&lt;/strong&gt; one part of disk &lt;strong&gt;%2&lt;/strong&gt; (%3) with %1</translation>
    </message>
    <message>
        <source>Create a swap file.</source>
        <translation>Make a swap file (disk space the PC can use as extra memory).</translation>
    </message>
</context>
<context>
    <name>UsersViewStep</name>
    <message>
        <source>Users</source>
        <translation>You</translation>
    </message>
</context>
<context>
    <name>Config</name>
    <message>
        <source>Summary</source>
        <comment>@label</comment>
        <translation>Check</translation>
    </message>
    <message>
        <source>&lt;h1&gt;Welcome to the %1 installer&lt;/h1&gt;</source>
        <translation>&lt;h1&gt;Install %1&lt;/h1&gt;</translation>
    </message>
    <message>
        <source>This program will ask you some questions and set up %2 on your computer.</source>
        <translation>%2 can go &lt;b&gt;next to Windows&lt;/b&gt;: Windows and your files stay, and each time the PC starts you pick which one to use. Or it can have the whole disk.&lt;br/&gt;&lt;br/&gt;Three short steps: &lt;b&gt;Disk&lt;/b&gt;, &lt;b&gt;You&lt;/b&gt; and &lt;b&gt;Check&lt;/b&gt;. Nothing on your disk changes until you press &lt;b&gt;Install&lt;/b&gt; on Check.&lt;br/&gt;&lt;br/&gt;&lt;b&gt;Before you start:&lt;/b&gt; back up important files, plug in a laptop, and shut Windows down fully (in Windows, hold Shift while you click Shut down).</translation>
    </message>
    <message>
        <source>This computer does not satisfy the minimum requirements for installing %1.&lt;br/&gt;Installation cannot continue.</source>
        <translation>%1 cannot be installed on this PC. The reason:</translation>
    </message>
    <message>
        <source>This computer does not satisfy some of the recommended requirements for installing %1.&lt;br/&gt;Installation can continue, but some features might be disabled.</source>
        <translation>You can install %1, but read this first:</translation>
    </message>
    <message>
        <source>The system language will be set to %1.</source>
        <comment>@info</comment>
        <translation>Language: %1</translation>
    </message>
    <message>
        <source>The numbers and dates locale will be set to %1.</source>
        <comment>@info</comment>
        <translation>Dates and numbers: %1</translation>
    </message>
    <message>
        <source>Set timezone to %1.</source>
        <comment>@action</comment>
        <translation>Time zone: %1</translation>
    </message>
    <message>
        <source>Keyboard model has been set to %1.</source>
        <comment>@label, %1 is keyboard model, as in Apple Magic Keyboard</comment>
        <translation>Keyboard type: %1</translation>
    </message>
    <message>
        <source>Keyboard layout has been set to %1/%2.</source>
        <comment>@label, %1 is layout, %2 is layout variant</comment>
        <translation>Keyboard layout: %1, %2</translation>
    </message>
    <message>
        <source>Your passwords do not match!</source>
        <translation>The two passwords are not the same.</translation>
    </message>
    <message>
        <source>OK!</source>
        <translation>OK</translation>
    </message>
    <message>
        <source>Your username is too long.</source>
        <translation>The sign-in name is too long.</translation>
    </message>
    <message>
        <source>Your username must start with a lowercase letter or underscore.</source>
        <translation>The sign-in name must start with a small letter (a to z).</translation>
    </message>
    <message>
        <source>Only lowercase letters, numbers, underscore and hyphen are allowed.</source>
        <translation>Use only small letters (a to z), numbers, - and _.</translation>
    </message>
    <message>
        <source>'%1' is not allowed as username.</source>
        <translation>“%1” cannot be used. Pick another sign-in name.</translation>
    </message>
    <message>
        <source>This is an overview of what will happen once you start the install procedure.</source>
        <translation>&lt;b&gt;Please check this.&lt;/b&gt; Nothing has been changed yet. When you press &lt;b&gt;Install&lt;/b&gt;, exactly these changes are made.</translation>
    </message>
</context>
<context>
    <name>FinishedViewStep</name>
    <message>
        <source>Finish</source>
        <comment>@label</comment>
        <translation>Done</translation>
    </message>
</context>
<context>
    <name>WelcomePage</name>
    <message>
        <source>Select application and system language</source>
        <translation>Language</translation>
    </message>
</context>
<context>
    <name>GeneralRequirements</name>
    <message>
        <source>Please ensure the system has at least %1 GiB available drive space.</source>
        <translation>RIVEN needs at least %1 GB of disk space.</translation>
    </message>
    <message>
        <source>Available drive space is all of the hard disks and SSDs connected to the system.</source>
        <translation>This counts all the disks in the PC together.</translation>
    </message>
    <message>
        <source>There is not enough drive space. At least %1 GiB is required.</source>
        <translation>Not enough disk space: RIVEN needs at least %1 GB.</translation>
    </message>
    <message>
        <source>has at least %1 GiB working memory</source>
        <translation>has at least %1 GB of memory (RAM)</translation>
    </message>
    <message>
        <source>The system does not have enough working memory. At least %1 GiB is required.</source>
        <translation>This PC has too little memory (RAM): RIVEN needs at least %1 GB.</translation>
    </message>
    <message>
        <source>is plugged in to a power source</source>
        <translation>is plugged in</translation>
    </message>
    <message>
        <source>The system is not plugged in to a power source.</source>
        <translation>Plug in the charger: if the battery runs out while installing, the installation stops halfway.</translation>
    </message>
    <message>
        <source>is running the installer as an administrator (root)</source>
        <translation>may change the disk</translation>
    </message>
    <message>
        <source>The installer is not running with administrator rights.</source>
        <translation>The installer was opened without permission to change the disk. Close it and open “Install RIVEN” from the dock.</translation>
    </message>
    <message>
        <source>has a screen large enough to show the whole installer</source>
        <translation>has a big enough screen</translation>
    </message>
    <message>
        <source>The screen is too small to display the installer.</source>
        <translation>The screen is small, so parts of the installer may be cut off.</translation>
    </message>
</context>
<context>
    <name>LocalePage</name>
    <message>
        <source>Region:</source>
        <comment>@label</comment>
        <translation>Part of the world:</translation>
    </message>
    <message>
        <source>Zone:</source>
        <comment>@label</comment>
        <translation>Nearest city:</translation>
    </message>
</context>
<context>
    <name>Page_Keyboard</name>
    <message>
        <source>Keyboard model:</source>
        <translation>Keyboard type:</translation>
    </message>
    <message>
        <source>Type here to test your keyboard</source>
        <translation>Type here to test your keys</translation>
    </message>
    <message>
        <source>Switch Keyboard:</source>
        <translation>Switch layouts with:</translation>
    </message>
</context>
<context>
    <name>ScanningDialog</name>
    <message>
        <source>Scanning storage devices…</source>
        <comment>@status</comment>
        <translation>Looking at the disks…</translation>
    </message>
    <message>
        <source>Partitioning…</source>
        <comment>@status</comment>
        <translation>Preparing the disk…</translation>
    </message>
</context>
<context>
    <name>ChoicePage</name>
    <message>
        <source>Select storage de&amp;vice:</source>
        <comment>@label</comment>
        <translation>Install on &amp;disk:</translation>
    </message>
    <message>
        <source>Current:</source>
        <comment>@label</comment>
        <translation>Now:</translation>
    </message>
    <message>
        <source>After:</source>
        <comment>@label</comment>
        <translation>After installing:</translation>
    </message>
    <message>
        <source>This storage device does not seem to have an operating system on it. What would you like to do?&lt;br/&gt;You will be able to review and confirm your choices before any change is made to the storage device.</source>
        <translation>No Windows or other system was found on this disk.&lt;br/&gt;If it holds files you need, pick another disk above or stop here. Nothing is changed until you press &lt;b&gt;Install&lt;/b&gt; at the end.</translation>
    </message>
    <message>
        <source>This storage device has %1 on it. What would you like to do?&lt;br/&gt;You will be able to review and confirm your choices before any change is made to the storage device.</source>
        <translation>This disk has &lt;b&gt;%1&lt;/b&gt; on it. Where should RIVEN go?
&lt;br/&gt;If you don't see &lt;b&gt;Next to Windows&lt;/b&gt; below, stop here: Windows is locked (BitLocker) or the disk is too full. Nothing is changed until you press &lt;b&gt;Install&lt;/b&gt; at the end.</translation>
    </message>
    <message>
        <source>This storage device already has an operating system on it. What would you like to do?&lt;br/&gt;You will be able to review and confirm your choices before any change is made to the storage device.</source>
        <translation>This disk already has a system on it, such as Windows. Where should RIVEN go?
&lt;br/&gt;If you don't see &lt;b&gt;Next to Windows&lt;/b&gt; below, stop here: Windows is locked (BitLocker) or the disk is too full. Nothing is changed until you press &lt;b&gt;Install&lt;/b&gt; at the end.</translation>
    </message>
    <message>
        <source>This storage device has multiple operating systems on it. What would you like to do?&lt;br/&gt;You will be able to review and confirm your choices before any change is made to the storage device.</source>
        <translation>This disk has more than one system on it, such as Windows. Where should RIVEN go?
&lt;br/&gt;If you don't see &lt;b&gt;Next to Windows&lt;/b&gt; below, stop here: Windows is locked (BitLocker) or the disk is too full. Nothing is changed until you press &lt;b&gt;Install&lt;/b&gt; at the end.</translation>
    </message>
    <message>
        <source>This storage device has one of its partitions &lt;strong&gt;mounted&lt;/strong&gt;.</source>
        <comment>@info</comment>
        <translation>This disk is in use right now, so RIVEN cannot go on it. Pick another disk above.</translation>
    </message>
    <message>
        <source>&lt;strong&gt;Erase disk&lt;/strong&gt;&lt;br/&gt;This will &lt;font color="red"&gt;delete&lt;/font&gt; all data currently present on the selected storage device.</source>
        <translation>&lt;strong&gt;Use the whole disk&lt;/strong&gt;&lt;br/&gt;Deletes &lt;font color="#FF6470"&gt;&lt;b&gt;everything&lt;/b&gt;&lt;/font&gt; on this disk, Windows and all files included, and puts only RIVEN there.&lt;br/&gt;Want to keep Windows but see no &lt;b&gt;Next to Windows&lt;/b&gt; above? Stop here: Windows is locked (BitLocker) or the disk is too full.</translation>
    </message>
    <message>
        <source>&lt;strong&gt;Install alongside&lt;/strong&gt;&lt;br/&gt;The installer will shrink a partition to make room for %1.</source>
        <translation>&lt;strong&gt;Next to Windows&lt;/strong&gt; (recommended)&lt;br/&gt;Keeps Windows and all your files. %1 gets part of the free space: you choose how much below. Each time the PC starts, you pick which one to use.</translation>
    </message>
    <message>
        <source>&lt;strong&gt;Replace a partition&lt;/strong&gt;&lt;br/&gt;Replaces a partition with %1.</source>
        <translation>&lt;strong&gt;Replace one part of the disk&lt;/strong&gt; (for experts)&lt;br/&gt;Deletes everything on the part you click below and puts %1 there.</translation>
    </message>
    <message>
        <source>&lt;strong&gt;Select a partition to shrink, then drag the bottom bar to resize&lt;/strong&gt;</source>
        <translation>&lt;strong&gt;Click Windows in the top bar (the biggest part). Then drag the divider below to set the sizes.&lt;/strong&gt;</translation>
    </message>
    <message>
        <source>%1 will be shrunk to %2MiB and a new %3MiB partition will be created for %4.</source>
        <comment>@info, %1 is partition name, %4 is product name</comment>
        <translation>%1 keeps %2 MiB. %4 gets %3 MiB. %4 works best with 40 GB (about 38000 MiB) or more; with less, don't copy big Windows folders into it.</translation>
    </message>
    <message>
        <source>&lt;strong&gt;Select a partition to install on&lt;/strong&gt;</source>
        <comment>@label</comment>
        <translation>&lt;strong&gt;Click the part RIVEN should replace (for example Free space). Everything on it is deleted.&lt;/strong&gt;</translation>
    </message>
    <message>
        <source>An EFI system partition cannot be found anywhere on this system. Please go back and use manual partitioning to set up %1.</source>
        <comment>@info, %1 is product name</comment>
        <translation>This disk has no startup area (EFI), so %1 cannot go next to the system on it. Use the whole disk, or another disk.</translation>
    </message>
    <message>
        <source>The EFI system partition at %1 will be used for starting %2.</source>
        <comment>@info, %1 is partition path, %2 is product name</comment>
        <translation>%2 adds its startup files to the startup area %1, which Windows uses too.</translation>
    </message>
    <message>
        <source>EFI system partition:</source>
        <comment>@label</comment>
        <translation>Startup area:</translation>
    </message>
    <message>
        <source>Bootloader location:</source>
        <comment>@label</comment>
        <translation>Put the startup menu on:</translation>
    </message>
</context>
<context>
    <name>EncryptWidget</name>
    <message>
        <source>En&amp;crypt system</source>
        <translation>Lo&amp;ck RIVEN with a disk password (asked at every start)</translation>
    </message>
    <message>
        <source>Passphrase</source>
        <translation>Disk password</translation>
    </message>
    <message>
        <source>Confirm passphrase</source>
        <translation>Disk password again</translation>
    </message>
    <message>
        <source>Please enter the same passphrase in both boxes.</source>
        <comment>@tooltip</comment>
        <translation>Type the same disk password in both boxes.</translation>
    </message>
    <message>
        <source>Password must be a minimum of %1 characters.</source>
        <comment>@tooltip</comment>
        <translation>Use at least %1 characters.</translation>
    </message>
</context>
<context>
    <name>PartitionLabelsView</name>
    <message>
        <source>Root</source>
        <translation>RIVEN</translation>
    </message>
    <message>
        <source>EFI system</source>
        <comment>@label</comment>
        <translation>Startup files</translation>
    </message>
    <message>
        <source>New partition for %1</source>
        <comment>@label</comment>
        <translation>New: %1</translation>
    </message>
    <message>
        <source>New partition</source>
        <comment>@label</comment>
        <translation>New part</translation>
    </message>
</context>
<context>
    <name>PartitionModel</name>
    <message>
        <source>Free Space</source>
        <comment>@title</comment>
        <translation>Free space</translation>
    </message>
</context>
<context>
    <name>ResizePartitionJob</name>
    <message>
        <source>Resize &lt;strong&gt;%2MiB&lt;/strong&gt; partition &lt;strong&gt;%1&lt;/strong&gt; to &lt;strong&gt;%3MiB&lt;/strong&gt;</source>
        <comment>@info</comment>
        <translation>Shrink &lt;strong&gt;%1&lt;/strong&gt; from &lt;strong&gt;%2 MiB&lt;/strong&gt; to &lt;strong&gt;%3 MiB&lt;/strong&gt; to make room</translation>
    </message>
</context>
<context>
    <name>CreatePartitionJob</name>
    <message>
        <source>Create new &lt;strong&gt;%2MiB&lt;/strong&gt; partition on &lt;strong&gt;%4&lt;/strong&gt; (%3) with file system &lt;strong&gt;%1&lt;/strong&gt;</source>
        <comment>@info</comment>
        <translation>Make a new &lt;strong&gt;%2 MiB&lt;/strong&gt; part on &lt;strong&gt;%4&lt;/strong&gt; (%3) with &lt;strong&gt;%1&lt;/strong&gt;</translation>
    </message>
    <message>
        <source>Create new &lt;strong&gt;%1MiB&lt;/strong&gt; partition on &lt;strong&gt;%3&lt;/strong&gt; (%2)</source>
        <comment>@info</comment>
        <translation>Make a new &lt;strong&gt;%1 MiB&lt;/strong&gt; part on &lt;strong&gt;%3&lt;/strong&gt; (%2)</translation>
    </message>
    <message>
        <source>Create new &lt;strong&gt;%1MiB&lt;/strong&gt; partition on &lt;strong&gt;%3&lt;/strong&gt; (%2) with entries &lt;em&gt;%4&lt;/em&gt;</source>
        <comment>@info</comment>
        <translation>Make a new &lt;strong&gt;%1 MiB&lt;/strong&gt; part on &lt;strong&gt;%3&lt;/strong&gt; (%2), named &lt;em&gt;%4&lt;/em&gt;</translation>
    </message>
    <message>
        <source>Create new %1MiB partition on %3 (%2) with entries %4</source>
        <comment>@title</comment>
        <translation>Make a new %1 MiB part on %3 (%2), named %4</translation>
    </message>
</context>
<context>
    <name>FormatPartitionJob</name>
    <message>
        <source>Format &lt;strong&gt;%3MiB&lt;/strong&gt; partition &lt;strong&gt;%1&lt;/strong&gt; with file system &lt;strong&gt;%2&lt;/strong&gt;</source>
        <comment>@info</comment>
        <translation>Wipe &lt;strong&gt;%1&lt;/strong&gt; (%3 MiB) and set it up as &lt;strong&gt;%2&lt;/strong&gt;</translation>
    </message>
</context>
<context>
    <name>DeletePartitionJob</name>
    <message>
        <source>Deleting partition &lt;strong&gt;%1&lt;/strong&gt;…</source>
        <comment>@status</comment>
        <translation>Delete &lt;strong&gt;%1&lt;/strong&gt; and everything on it</translation>
    </message>
</context>
<context>
    <name>CreatePartitionTableJob</name>
    <message>
        <source>Creating new &lt;strong&gt;%1&lt;/strong&gt; partition table on &lt;strong&gt;%2&lt;/strong&gt; (%3)…</source>
        <comment>@status</comment>
        <translation>Start disk &lt;strong&gt;%2&lt;/strong&gt; (%3) from empty (new %1 layout)</translation>
    </message>
</context>
<context>
    <name>FillGlobalStorageJob</name>
    <message>
        <source>Install %1 on &lt;strong&gt;new&lt;/strong&gt; %2 system partition</source>
        <comment>@info</comment>
        <translation>Install %1 on the &lt;strong&gt;new&lt;/strong&gt; %2 part</translation>
    </message>
    <message>
        <source>Install %1 on &lt;strong&gt;new&lt;/strong&gt; %2 system partition with features &lt;em&gt;%3&lt;/em&gt;</source>
        <comment>@info</comment>
        <translation>Install %1 on the &lt;strong&gt;new&lt;/strong&gt; %2 part (&lt;em&gt;%3&lt;/em&gt;)</translation>
    </message>
    <message>
        <source>Set up &lt;strong&gt;new&lt;/strong&gt; %2 partition with mount point &lt;strong&gt;%1&lt;/strong&gt;%3</source>
        <comment>@info</comment>
        <translation>Set up the &lt;strong&gt;new&lt;/strong&gt; %2 part for &lt;strong&gt;%1&lt;/strong&gt;%3</translation>
    </message>
    <message>
        <source>Set up %3 partition &lt;strong&gt;%1&lt;/strong&gt; with mount point &lt;strong&gt;%2&lt;/strong&gt;%4…</source>
        <comment>@info</comment>
        <translation>Use the existing %3 part &lt;strong&gt;%1&lt;/strong&gt; for &lt;strong&gt;%2&lt;/strong&gt;%4</translation>
    </message>
    <message>
        <source>Install %2 on %3 system partition &lt;strong&gt;%1&lt;/strong&gt;</source>
        <comment>@info</comment>
        <translation>Install %2 on the %3 part &lt;strong&gt;%1&lt;/strong&gt;</translation>
    </message>
    <message>
        <source>Install boot loader on &lt;strong&gt;%1&lt;/strong&gt;…</source>
        <comment>@info</comment>
        <translation>Put the startup menu (pick RIVEN or Windows) on &lt;strong&gt;%1&lt;/strong&gt;</translation>
    </message>
</context>
<context>
    <name>SetPartFlagsJob</name>
    <message>
        <source>Set flags on new partition to &lt;strong&gt;%1&lt;/strong&gt;</source>
        <comment>@info</comment>
        <translation>Mark the new part as &lt;strong&gt;%1&lt;/strong&gt;</translation>
    </message>
    <message>
        <source>Set flags on partition &lt;strong&gt;%1&lt;/strong&gt; to &lt;strong&gt;%2&lt;/strong&gt;</source>
        <comment>@info</comment>
        <translation>Mark &lt;strong&gt;%1&lt;/strong&gt; as &lt;strong&gt;%2&lt;/strong&gt;</translation>
    </message>
    <message>
        <source>Set flags on %1MiB &lt;strong&gt;%2&lt;/strong&gt; partition to &lt;strong&gt;%3&lt;/strong&gt;</source>
        <comment>@info</comment>
        <translation>Mark the %1 MiB &lt;strong&gt;%2&lt;/strong&gt; part as &lt;strong&gt;%3&lt;/strong&gt;</translation>
    </message>
</context>
<context>
    <name>ChangeFilesystemLabelJob</name>
    <message>
        <source>Set filesystem label &lt;strong&gt;%1&lt;/strong&gt; to partition &lt;strong&gt;%2&lt;/strong&gt;</source>
        <comment>@info</comment>
        <translation>Name the part &lt;strong&gt;%2&lt;/strong&gt; &lt;strong&gt;%1&lt;/strong&gt;</translation>
    </message>
</context>
<context>
    <name>Page_UserSetup</name>
    <message>
        <source>What is your name?</source>
        <translation>Your name</translation>
    </message>
    <message>
        <source>Your Full Name</source>
        <translation>For example: Alex Morgan</translation>
    </message>
    <message>
        <source>What name do you want to use to log in?</source>
        <translation>Sign-in name (made from your name; you can change it)</translation>
    </message>
    <message>
        <source>login</source>
        <translation>alex</translation>
    </message>
    <message>
        <source>Choose a password to keep your account safe.</source>
        <translation>Use at least 4 characters. A longer password is safer for this administrator account.</translation>
    </message>
    <message>
        <source>&lt;small&gt;Enter the same password twice, so that it can be checked for typing errors. A good password will contain a mixture of letters, numbers and punctuation, should be at least eight characters long, and should be changed at regular intervals.&lt;/small&gt;</source>
        <translation>&lt;small&gt;Type it twice, so a typing mistake is caught.&lt;/small&gt;</translation>
    </message>
    <message>
        <source>Repeat Password</source>
        <translation>Same password again</translation>
    </message>
    <message>
        <source>Log in automatically without asking for the password.</source>
        <translation>Sign in automatically (then anyone at this PC gets in without the password)</translation>
    </message>
</context>
<context>
    <name>UsersPage</name>
    <message>
        <source>&lt;small&gt;If more than one person will use this computer, you can create multiple accounts after installation.&lt;/small&gt;</source>
        <translation>&lt;small&gt;More people using this PC? You can add their accounts later.&lt;/small&gt;</translation>
    </message>
</context>
<context>
    <name>PWQ</name>
    <message>
        <source>Password is too short</source>
        <translation>Use at least 4 characters.</translation>
    </message>
</context>
<context>
    <name>FinishedPage</name>
    <message>
        <source>&lt;h1&gt;All done.&lt;/h1&gt;&lt;br/&gt;%1 has been installed on your computer.&lt;br/&gt;You may now restart into your new system, or continue using the %2 Live environment.</source>
        <comment>@info</comment>
        <translation>&lt;h1&gt;Done&lt;/h1&gt;%1 is installed.&lt;br/&gt;&lt;br/&gt;Restart the PC. When the screen goes dark, take out the USB stick.&lt;br/&gt;&lt;br/&gt;If Windows is still on this PC, a short menu at every start lets you pick &lt;b&gt;RIVEN&lt;/b&gt; or &lt;b&gt;Windows&lt;/b&gt;. If you do nothing, RIVEN starts.&lt;br/&gt;&lt;br/&gt;(You can also keep trying %2 from the USB stick.)</translation>
    </message>
    <message>
        <source>&lt;html&gt;&lt;head/&gt;&lt;body&gt;&lt;p&gt;When this box is checked, your system will restart immediately when you click on &lt;span style="font-style:italic;"&gt;Done&lt;/span&gt; or close the installer.&lt;/p&gt;&lt;/body&gt;&lt;/html&gt;</source>
        <comment>@tooltip</comment>
        <translation>Ticked: the PC restarts when you press Done.</translation>
    </message>
    <message>
        <source>&lt;h1&gt;Installation Failed&lt;/h1&gt;&lt;br/&gt;%1 has not been installed on your computer.&lt;br/&gt;The error message was: %2.</source>
        <comment>@info, %1 is product name with version</comment>
        <translation>&lt;h1&gt;The installation stopped&lt;/h1&gt;%1 was not installed. The message was: %2.&lt;br/&gt;&lt;br/&gt;Take a photo of this screen to ask for help.</translation>
    </message>
</context>
</TS>
