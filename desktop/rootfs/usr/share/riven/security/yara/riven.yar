/*
 * RIVEN detection rules for the Security Center (riven-scan). Original rules written for
 * RIVEN Linux; they complement ClamAV's signatures with behaviour-style checks that work
 * offline: crypto-miners and their configs, browser miners, reverse shells, PHP web shells
 * and the harmless EICAR antivirus test file. Each rule needs several indicators together
 * to keep false alarms low.
 */

rule RIVEN_Eicar_Test
{
    meta:
        description = "EICAR standard antivirus test file (harmless, used to test scanners)"
    strings:
        $head = "X5O!P%@AP[4\\PZX54(P^)7CC)7}"
        $name = "-STANDARD-ANTIVIRUS-TEST-FILE!"
    condition:
        filesize < 256 and $head at 0 and $name
}

rule RIVEN_Miner_Config
{
    meta:
        description = "Configuration file of a crypto-miner (XMRig-style JSON or pool settings)"
    strings:
        $donate = "\"donate-level\""
        $pools = "\"pools\""
        $randomx = "\"randomx\""
        $wallet = "\"wallet\""
        $strat1 = "stratum+tcp://" nocase
        $strat2 = "stratum+ssl://" nocase
    condition:
        filesize < 1MB and (($donate and $pools) or ($pools and $randomx) or (any of ($strat*) and ($pools or $wallet)))
}

rule RIVEN_Miner_Binary
{
    meta:
        description = "Crypto-miner program (Linux or Windows executable)"
    strings:
        $a = "xmrig" nocase ascii wide
        $b = "stratum+tcp" ascii
        $c = "cryptonight" nocase ascii
        $d = "randomx" nocase ascii
        $e = "--donate-level" ascii
        $f = "mining.subscribe" ascii
        $g = "mining.authorize" ascii
    condition:
        (uint32(0) == 0x464c457f or uint16(0) == 0x5a4d) and 3 of them
}

rule RIVEN_Miner_Script
{
    meta:
        description = "Shell script that downloads or starts a crypto-miner"
    strings:
        $shebang = "#!"
        $dl = /(curl|wget)[^\n]{0,200}(xmrig|minerd|cpuminer|kdevtmpfsi|kinsing)/ nocase
        $run = /(xmrig|minerd|cpuminer)[^\n]{0,80}(-o|--url) +[^ \n]+:[0-9]{2,5}/ nocase
        $pool = /stratum\+(tcp|ssl):\/\/[a-z0-9.\-]+:[0-9]{2,5}/ nocase
    condition:
        filesize < 512KB and $shebang at 0 and ($dl or $run or $pool)
}

rule RIVEN_Web_Miner
{
    meta:
        description = "Web page or script that mines cryptocurrency in the browser"
    strings:
        $a = "coinhive.min.js" nocase
        $b = "CoinHive.Anonymous"
        $c = "crypto-loot.com" nocase
        $d = "CryptoLoot.Anonymous"
        $e = "webminepool" nocase
        $f = "authedmine" nocase
        $g = "coinimp.com" nocase
        $h = "deepMiner.Anonymous"
        $i = "cryptonight.wasm" nocase
    condition:
        filesize < 5MB and any of them
}

rule RIVEN_Reverse_Shell
{
    meta:
        description = "Script that hands a shell to a remote computer"
    strings:
        $a = /bash -i *>& *\/dev\/tcp\/[0-9.]+\/[0-9]+/
        $b = /nc(at)? +(-e|-c) +\/bin\/(ba)?sh/
        $c = /mkfifo [^\n]{0,60}\| *\/bin\/sh -i/
        $d = /socket\.socket\([^\n]{0,200}(pty\.spawn|subprocess\.call\(\[.\/bin\/(ba)?sh)/
    condition:
        filesize < 1MB and any of them
}

rule RIVEN_Webshell_PHP
{
    meta:
        description = "PHP web shell: runs commands sent by a visitor"
    strings:
        $php = "<?php"
        $e1 = /eval *\( *(base64_decode|gzinflate|str_rot13) *\(/ nocase
        $e2 = /(system|passthru|shell_exec|exec) *\( *\$_(GET|POST|REQUEST|COOKIE)\[/ nocase
        $e3 = /assert *\( *\$_(GET|POST|REQUEST)/ nocase
    condition:
        filesize < 2MB and $php and any of ($e*)
}
